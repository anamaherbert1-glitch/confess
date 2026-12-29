import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  Flame,
  Heart,
  MessageCircle,
  Scale,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { formatRelativeTimeFR } from '../services/storiesService';
import { isIosNonStandalone, PushCampaignDoc, StoryAlertDoc } from '../services/pushService';
import { StoryNotificationDoc } from '../services/loopService';
import { sanitizeClientNotificationUrl } from '../utils/pushAudience';

export interface NotificationInboxItem {
  id: string;
  title: string;
  body: string;
  url: string;
  createdAtMs: number;
  kind: 'sequel' | 'follow' | 'broadcast' | 'comment' | 'reaction' | 'trending' | 'poll_against';
  isUnread: boolean;
  isInternal?: boolean;
}

interface NotificationBellProps {
  items: NotificationInboxItem[];
  unreadCount: number;
  followedCount: number;
  permissionState: NotificationPermission | 'unsupported';
  enablingPush: boolean;
  onEnablePush: () => void;
  onMarkAllRead: () => void;
  onOpenItem: (item: NotificationInboxItem) => void;
}

export function buildInboxItems(params: {
  alerts: StoryAlertDoc[];
  campaigns: PushCampaignDoc[];
  internalNotifications?: StoryNotificationDoc[];
  seenIds: Set<string>;
  matchesAlert: (alert: StoryAlertDoc) => boolean;
}): NotificationInboxItem[] {
  const { alerts, campaigns, internalNotifications = [], seenIds, matchesAlert } = params;
  const list: NotificationInboxItem[] = [];

  for (const notif of internalNotifications) {
    const title =
      notif.type === 'comment'
        ? 'Nouveau commentaire'
        : notif.type === 'trending'
          ? 'En tendance'
          : notif.type === 'poll_against'
            ? 'Résultat de ton dilemme'
            : 'Nouvelle réaction';
    list.push({
      id: `in_${notif.id}`,
      title,
      body: notif.message,
      url: notif.storyId ? `/histoire/${notif.storyId}` : '/profil',
      createdAtMs: notif.createdAtMs,
      kind: notif.type,
      isUnread: !notif.read,
      isInternal: true,
    });
  }

  for (const alert of alerts) {
    if (!matchesAlert(alert)) continue;
    list.push({
      id: alert.id,
      title: alert.isSequel
        ? `Suite de ${alert.authorName}`
        : `Nouvelle histoire de ${alert.authorName}`,
      body: alert.storyTitle,
      url: `/histoire/${alert.storyId}`,
      createdAtMs: alert.createdAtMs,
      kind: alert.isSequel ? 'sequel' : 'follow',
      isUnread: !seenIds.has(alert.id),
    });
  }

  for (const camp of campaigns) {
    list.push({
      id: camp.id,
      title: camp.title,
      body: camp.body,
      url: sanitizeClientNotificationUrl(camp.url),
      createdAtMs: camp.createdAtMs,
      kind: 'broadcast',
      isUnread: !seenIds.has(camp.id),
    });
  }

  list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return list.slice(0, 25);
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  items,
  unreadCount,
  followedCount,
  permissionState,
  enablingPush,
  onEnablePush,
  onMarkAllRead,
  onOpenItem,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iosNeedsInstall = isIosNonStandalone();

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications et abonnements"
        aria-expanded={open}
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1A1A1A] transition-colors hover:bg-[#FCECF3] active:scale-95 md:h-9 md:w-9 dark:text-zinc-200 dark:hover:bg-white/10"
      >
        {unreadCount > 0 ? (
          <BellRing className="h-[19px] w-[19px] text-[#FF2E7A] md:h-[18px] md:w-[18px]" />
        ) : (
          <Bell className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" />
        )}
        {unreadCount > 0 ? (
          <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF2E7A] px-1 text-[10px] font-extrabold tabular-nums text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : (
          permissionState === 'granted' && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
          )
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-[60px] z-50 overflow-hidden rounded-[22px] border border-[#F0DCE6] bg-white shadow-[0_20px_50px_-15px_rgba(255,46,122,0.22)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[360px] dark:border-white/15 dark:bg-[#17121C]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#F4E6ED] px-4 py-3 dark:border-white/10">
            <div>
              <p className="font-display text-[15px] font-extrabold text-[#0A0A0A] dark:text-white">
                Notifications
              </p>
              <p className="text-[11.5px] text-[#6B5F66] dark:text-zinc-400">
                {followedCount > 0
                  ? `${followedCount} auteur${followedCount > 1 ? 's' : ''} / histoire${followedCount > 1 ? 's' : ''} suivi${followedCount > 1 ? 's' : ''}`
                  : 'Suis une histoire pour recevoir la suite'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-[#D01057] hover:bg-[#FFF0F6] dark:text-[#FF8BB4] dark:hover:bg-white/10"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Tout lire</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#6B5F66] hover:bg-[#F5E7EE] dark:text-zinc-400 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Device Web Push Opt-in Banner */}
          {permissionState !== 'granted' && (
            <div className="border-b border-[#F4E6ED] bg-[#FFF5F9] px-4 py-3 dark:border-white/10 dark:bg-[#241621]">
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF2E7A]" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold text-[#0A0A0A] dark:text-white">
                    Alertes téléphone &amp; ordinateur
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[#5C5157] dark:text-zinc-300">
                    {iosNeedsInstall
                      ? "Sur iPhone/iPad, clique sur Partager puis « Sur l'écran d'accueil » pour activer les notifications push."
                      : 'Reçois une alerte directe dès la publication d’une suite ou d’un message confess.'}
                  </p>
                  {!iosNeedsInstall && permissionState !== 'unsupported' && permissionState !== 'denied' && (
                    <button
                      type="button"
                      disabled={enablingPush}
                      onClick={onEnablePush}
                      className="bg-pink-gradient mt-2 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-bold text-white shadow-sm transition-transform hover:scale-[1.02] disabled:opacity-60"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      <span>{enablingPush ? 'Activation...' : 'Activer les notifications'}</span>
                    </button>
                  )}
                  {permissionState === 'denied' && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C81255] dark:text-[#FF8BB4]">
                      Notifications bloquées dans les réglages de ton navigateur.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* List */}
          <div className="max-h-[340px] divide-y divide-[#F6EAF0] overflow-y-auto dark:divide-white/10">
            {items.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Sparkles className="mx-auto h-6 w-6 text-[#FF2E7A]" />
                <p className="mt-2 text-[13px] font-bold text-[#0A0A0A] dark:text-white">
                  Aucune notification pour le moment
                </p>
                <p className="mt-1 text-[12px] text-[#6B5F66] dark:text-zinc-400">
                  Clique sur « Suivre » sur une histoire pour être alerté dès que la suite sort.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenItem(item);
                  }}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFF5F9] dark:hover:bg-white/5 ${
                    item.isUnread ? 'bg-[#FFF9FB] dark:bg-[#21151E]' : ''
                  }`}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFF0F6] text-[#FF2E7A] dark:bg-[#331626] dark:text-[#FF8BB4]">
                    {item.kind === 'comment' ? (
                      <MessageCircle className="h-3.5 w-3.5" />
                    ) : item.kind === 'trending' ? (
                      <Flame className="h-3.5 w-3.5" />
                    ) : item.kind === 'poll_against' ? (
                      <Scale className="h-3.5 w-3.5" />
                    ) : item.kind === 'reaction' ? (
                      <Heart className="h-3.5 w-3.5" />
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          item.isUnread ? 'bg-[#FF2E7A]' : 'bg-[#D7C3CD] dark:bg-white/25'
                        }`}
                      />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-extrabold text-[#0A0A0A] dark:text-white">
                        {item.title}
                      </span>
                      <span className="shrink-0 text-[10.5px] tabular-nums text-[#8A7B83] dark:text-zinc-400">
                        {formatRelativeTimeFR(new Date(item.createdAtMs))}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#5C5157] dark:text-zinc-300">
                      {item.body}
                    </p>
                    {item.kind === 'sequel' && (
                      <span className="mt-1 inline-block text-[10.5px] font-bold text-[#D01057] dark:text-[#FF8BB4]">
                        Suite publiée
                      </span>
                    )}
                    {item.kind === 'trending' && (
                      <span className="mt-1 inline-block text-[10.5px] font-bold text-[#D01057] dark:text-[#FF8BB4]">
                        Ton histoire monte
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
