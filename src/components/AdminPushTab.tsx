import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  CheckCircle2,
  Send,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  dispatchAdminPushCampaign,
  fetchServerPushConfig,
  PushCampaignDoc,
  StoryAlertDoc,
} from '../services/pushService';
import { formatRelativeTimeFR } from '../services/storiesService';
import { CATEGORIES, CATEGORY_MAP, StoryCategory } from '../types';
import {
  analyzePushAudience,
  FollowSubscriptionDoc,
  PushDeviceDoc,
  PushTargetMode,
} from '../utils/pushAudience';

interface AdminPushTabProps {
  pushDevices: PushDeviceDoc[];
  subscriptions: FollowSubscriptionDoc[];
  storyAlerts: StoryAlertDoc[];
  campaigns: PushCampaignDoc[];
  onNotify: (msg: string, sub?: string, tone?: 'pink' | 'dark' | 'success') => void;
}

const STORY_CATEGORIES = CATEGORIES.filter(
  (c): c is (typeof CATEGORIES)[number] & { id: StoryCategory } => c.id !== 'tout'
);

export const AdminPushTab: React.FC<AdminPushTabProps> = ({
  pushDevices,
  subscriptions,
  storyAlerts,
  campaigns,
  onNotify,
}) => {
  const [vapidConfigured, setVapidConfigured] = useState<boolean | null>(null);
  const [targetMode, setTargetMode] = useState<PushTargetMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<StoryCategory>('amour');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('/');
  const [sending, setSending] = useState(false);
  const [sendingAlertId, setSendingAlertId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchServerPushConfig().then((cfg) => {
      if (active) setVapidConfigured(cfg.configured);
    });
    return () => {
      active = false;
    };
  }, []);

  const audience = useMemo(
    () =>
      analyzePushAudience({
        targetMode,
        selectedCategory: targetMode === 'category' ? selectedCategory : undefined,
        pushDevices,
        followSubscriptions: subscriptions,
      }),
    [targetMode, selectedCategory, pushDevices, subscriptions]
  );

  const pendingAlerts = useMemo(
    () => storyAlerts.filter((a) => !a.pushedAtMs).slice(0, 12),
    [storyAlerts]
  );

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      onNotify('Champs incomplets', 'Ajoute un titre et un message avant d’envoyer.', 'dark');
      return;
    }

    setSending(true);
    try {
      const res = await dispatchAdminPushCampaign({
        title: cleanTitle,
        body: cleanBody,
        url: url.trim() || '/',
        targetMode,
        targetCategory: targetMode === 'category' ? selectedCategory : '',
        recipientCount: audience.totalUniqueUsers,
        devices: audience.matchedDevices,
      });

      if (res.configured) {
        onNotify(
          'Notification envoyée !',
          `${res.sent} appareil(s) push atteint(s) · Visible aussi dans la cloche en ligne`,
          'success'
        );
      } else {
        onNotify(
          'Message diffusé en direct',
          res.message || 'Ajoute les clés VAPID pour activer le push écran éteint.',
          'pink'
        );
      }
      setTitle('');
      setBody('');
      setUrl('/');
    } catch (err) {
      onNotify(
        'Échec de l’envoi',
        err instanceof Error ? err.message : 'Erreur inattendue.',
        'dark'
      );
    } finally {
      setSending(false);
    }
  };

  const handlePushAlertFollowers = async (alert: StoryAlertDoc) => {
    setSendingAlertId(alert.id);
    try {
      const followers = analyzePushAudience({
        targetMode: 'followers',
        targetAuthorId: alert.authorId,
        targetStoryId: alert.storyId,
        targetParentStoryId: alert.parentStoryId || undefined,
        pushDevices,
        followSubscriptions: subscriptions,
      });

      const res = await dispatchAdminPushCampaign({
        title: alert.isSequel
          ? `Suite de ${alert.authorName}`
          : `Nouvelle histoire de ${alert.authorName}`,
        body: alert.storyTitle,
        url: `/histoire/${alert.storyId}`,
        targetMode: 'followers',
        targetCategory: alert.category,
        targetAuthorId: alert.authorId,
        targetStoryId: alert.storyId,
        recipientCount: followers.totalUniqueUsers,
        devices: followers.matchedDevices,
        alertIdToMark: alert.id,
      });

      onNotify(
        'Abonnés notifiés',
        res.configured
          ? `${res.sent} push envoyé(s) sur ${followers.totalUniqueUsers} abonné(s)`
          : 'Alerte marquée comme envoyée dans la cloche en ligne.',
        'success'
      );
    } catch (err) {
      onNotify(
        'Erreur d’envoi',
        err instanceof Error ? err.message : 'Impossible de notifier les abonnés.',
        'dark'
      );
    } finally {
      setSendingAlertId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* VAPID Server Status */}
      {vapidConfigured === false && (
        <div className="flex items-start gap-3 rounded-[18px] border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-bold">
              Push écran éteint (navigateur fermé) à activer avec les clés VAPID
            </p>
            <p className="text-[12.5px] leading-relaxed text-amber-800">
              Les alertes en direct dans la cloche fonctionnent déjà immédiatement. Pour recevoir aussi les notifications système sur téléphone et PC quand le site est fermé, ajoute{' '}
              <code className="rounded bg-amber-100 px-1 font-mono text-[11.5px]">VAPID_PUBLIC_KEY</code>{' '}
              et{' '}
              <code className="rounded bg-amber-100 px-1 font-mono text-[11.5px]">VAPID_PRIVATE_KEY</code>{' '}
              dans les variables d&apos;environnement Vercel (générées via{' '}
              <code className="rounded bg-amber-100 px-1 font-mono text-[11.5px]">npx web-push generate-vapid-keys</code>).
            </p>
          </div>
        </div>
      )}

      {vapidConfigured === true && (
        <div className="flex items-center gap-2.5 rounded-[16px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-900">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
          <span>Web Push téléphone &amp; ordinateur actif (clés VAPID détectées).</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[#7A6B73]">
            <Smartphone className="h-4 w-4 text-[#FF2E7A]" />
            <span>Appareils push</span>
          </div>
          <p className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A]">
            {pushDevices.length}
          </p>
        </div>

        <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[#7A6B73]">
            <Users className="h-4 w-4 text-[#FF2E7A]" />
            <span>Abonnements auteurs</span>
          </div>
          <p className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A]">
            {subscriptions.length}
          </p>
        </div>

        <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[#7A6B73]">
            <BellRing className="h-4 w-4 text-[#FF2E7A]" />
            <span>Suites à notifier</span>
          </div>
          <p className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A]">
            {pendingAlerts.length}
          </p>
        </div>

        <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[#7A6B73]">
            <Bell className="h-4 w-4 text-[#FF2E7A]" />
            <span>Campagnes envoyées</span>
          </div>
          <p className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A]">
            {campaigns.length}
          </p>
        </div>
      </div>

      {/* Main Composer with Smart Audience Analyzer */}
      <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[18px] font-extrabold text-[#0A0A0A]">
              Envoyer une notification push
            </h2>
            <p className="text-[12.5px] text-[#7A6B73]">
              Cible tous les lecteurs ou analyse automatiquement ceux qui préfèrent ou suivent une catégorie.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSendCampaign(e)} className="space-y-4">
          {/* Target Mode */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTargetMode('all')}
              className={`rounded-[14px] border p-3.5 text-left transition-all ${
                targetMode === 'all'
                  ? 'border-[#FF2E7A] bg-[#FFF2F7]'
                  : 'border-[#F0DCE6] bg-white hover:border-[#FF2E7A]/40'
              }`}
            >
              <p className="text-[13px] font-extrabold text-[#0A0A0A]">Tous les abonnés</p>
              <p className="text-[11.5px] text-[#6B5F66]">
                Diffuse à tous les appareils inscrits et dans la cloche en ligne.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setTargetMode('category')}
              className={`rounded-[14px] border p-3.5 text-left transition-all ${
                targetMode === 'category'
                  ? 'border-[#FF2E7A] bg-[#FFF2F7]'
                  : 'border-[#F0DCE6] bg-white hover:border-[#FF2E7A]/40'
              }`}
            >
              <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-[#0A0A0A]">
                <Sparkles className="h-3.5 w-3.5 text-[#FF2E7A]" />
                <span>Par catégorie (analyse intelligente)</span>
              </p>
              <p className="text-[11.5px] text-[#6B5F66]">
                Combine les préférences + les abonnés qui suivent un auteur de cette catégorie.
              </p>
            </button>
          </div>

          {targetMode === 'category' && (
            <div className="flex flex-wrap gap-2">
              {STORY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-[#0A0A0A] text-white'
                      : 'border border-[#EED8E3] bg-[#FFF9FB] text-[#5C5157] hover:border-[#FF2E7A]'
                  }`}
                >
                  <span aria-hidden="true">{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Live Analyzed Audience Preview */}
          <div className="rounded-[14px] border border-[#F5D6E4] bg-[#FFF5F9] px-4 py-3 text-[12.5px] text-[#4E4449]">
            <p className="font-bold text-[#0A0A0A]">
              Audience détectée :{' '}
              <span className="text-[#D01057]">
                {audience.totalUniqueUsers} destinataire{audience.totalUniqueUsers > 1 ? 's' : ''} unique{audience.totalUniqueUsers > 1 ? 's' : ''}
              </span>{' '}
              · {audience.totalWithDevicePush} appareil{audience.totalWithDevicePush > 1 ? 's' : ''} push actif{audience.totalWithDevicePush > 1 ? 's' : ''}
            </p>
            {targetMode === 'category' && (
              <p className="mt-0.5 text-[11.5px] text-[#6B5F66]">
                {audience.byPreferenceCount} par préférence « {CATEGORY_MAP[selectedCategory].label} » ·{' '}
                {audience.byFollowingCount} qui suivent un auteur/histoire « {CATEGORY_MAP[selectedCategory].label} » (doublons fusionnés).
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-bold text-[#4E4449]">
                Titre de la notification
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Ex. Nouvelle confession virale ce soir"
                className="w-full rounded-[12px] border border-[#EED8E3] bg-[#FFF9FB] px-3.5 py-2.5 text-[13.5px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-bold text-[#4E4449]">
                Lien ouvert au clic
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                maxLength={240}
                placeholder="/ ou /tendances ou /histoire/..."
                className="w-full rounded-[12px] border border-[#EED8E3] bg-[#FFF9FB] px-3.5 py-2.5 text-[13.5px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-bold text-[#4E4449]">
              Message
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={320}
              rows={3}
              placeholder="Écris un court message accrocheur pour les lecteurs..."
              className="w-full resize-none rounded-[12px] border border-[#EED8E3] bg-[#FFF9FB] px-3.5 py-2.5 text-[13.5px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending || !title.trim() || !body.trim()}
              className="bg-pink-gradient shadow-pink-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[13.5px] font-extrabold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{sending ? 'Envoi en cours...' : 'Envoyer la notification'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Pending Sequel / New Post Alerts Queue */}
      <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
        <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
          Alertes de suites &amp; nouveaux posts ({pendingAlerts.length})
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#7A6B73]">
          Les lecteurs abonnés en ligne reçoivent déjà l&apos;alerte instantanément. Clique ci-dessous pour pousser aussi la notification sur téléphone / PC fermé.
        </p>

        {pendingAlerts.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#7A6B73]">
            Aucune alerte de suite en attente.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#F6ECF1]">
            {pendingAlerts.map((alert) => {
              const followers = analyzePushAudience({
                targetMode: 'followers',
                targetAuthorId: alert.authorId,
                targetStoryId: alert.storyId,
                targetParentStoryId: alert.parentStoryId || undefined,
                pushDevices,
                followSubscriptions: subscriptions,
              });
              return (
                <div
                  key={alert.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {alert.isSequel && (
                        <span className="rounded-full bg-[#FFEAF2] px-2 py-0.5 text-[10px] font-extrabold text-[#D01057]">
                          SUITE
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-[#7A6B73]">
                        {CATEGORY_MAP[alert.category]?.label || alert.category} · {alert.authorName} ·{' '}
                        {formatRelativeTimeFR(new Date(alert.createdAtMs))}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[13.5px] font-bold text-[#0A0A0A]">
                      {alert.storyTitle}
                    </p>
                    <p className="text-[11.5px] text-[#6B5F66]">
                      {followers.totalUniqueUsers} abonné{followers.totalUniqueUsers > 1 ? 's' : ''} ({followers.totalWithDevicePush} push actif{followers.totalWithDevicePush > 1 ? 's' : ''})
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sendingAlertId === alert.id}
                    onClick={() => void handlePushAlertFollowers(alert)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#FF2E7A]/40 bg-[#FFF0F6] px-4 py-2 text-[12px] font-bold text-[#D01057] transition-colors hover:bg-[#FF2E7A] hover:text-white disabled:opacity-50"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    <span>
                      {sendingAlertId === alert.id ? 'Envoi...' : 'Notifier les abonnés (Push)'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Campaign History */}
      <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
        <h2 className="mb-3 font-display text-[17px] font-extrabold text-[#0A0A0A]">
          Historique des campagnes ({campaigns.length})
        </h2>
        {campaigns.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#7A6B73]">
            Aucune campagne envoyée pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#F2E4EC] text-[11px] uppercase tracking-wide text-[#8A7B83]">
                  <th className="pb-2 pr-3 font-bold">Message</th>
                  <th className="pb-2 pr-3 font-bold">Cible</th>
                  <th className="pb-2 pr-3 font-bold">Audience</th>
                  <th className="pb-2 pr-3 font-bold">Push livrés</th>
                  <th className="pb-2 font-bold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6ECF1]">
                {campaigns.map((camp) => (
                  <tr key={camp.id}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#0A0A0A]">{camp.title}</p>
                      <p className="line-clamp-1 text-[11.5px] text-[#6B5F66]">{camp.body}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-[10.5px] font-bold text-[#D01057]">
                        {camp.targetMode === 'all' && 'Tous'}
                        {camp.targetMode === 'category' &&
                          (CATEGORY_MAP[camp.targetCategory as StoryCategory]?.label || camp.targetCategory)}
                        {camp.targetMode === 'followers' && 'Abonnés auteur'}
                      </span>
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-[#0A0A0A]">
                      {camp.recipientCount}
                    </td>
                    <td className="py-3 pr-3 tabular-nums">
                      <span className="font-bold text-emerald-700">{camp.pushSentCount}</span>
                      {camp.pushFailedCount > 0 && (
                        <span className="ml-1 text-[11px] text-[#8A7B83]">
                          ({camp.pushFailedCount} échec{camp.pushFailedCount > 1 ? 's' : ''})
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-[11.5px] text-[#8A7B83]">
                      {formatRelativeTimeFR(new Date(camp.createdAtMs))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
