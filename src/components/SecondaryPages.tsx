import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BellPlus,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Flame,
  Heart,
  KeyRound,
  Mail,
  MessageCircle,
  PenLine,
  Scale,
  Send,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import { LIVE_COMMUNITY_EVENTS } from '../data/stories';
import { LEGAL_CONTENT, LegalPageType } from '../data/legalContent';
import { submitContactMessage } from '../services/adminService';
import { subscribeStoryComments } from '../services/storiesService';
import {
  AVATAR_GRADIENTS,
  CATEGORY_MAP,
  LanguageCode,
  ReactionType,
  Story,
  StoryComment,
  UserProfile,
} from '../types';
import { formatCompact, formatNumberFR } from '../utils/audio';
import { computeTrendingScore } from '../utils/userTaste';
import { formatRepublishInviteText } from '../utils/secretIdentity';
import { computePollPercentages } from '../utils/whatWouldYouDo';
import { StoryPollCounts } from '../services/pollService';
import { AdPlaceholder, PageAdConfig } from './AdPlaceholder';
import { ConfessLoader } from './ConfessLoader';
import { StoryCard } from './StoryCard';

interface CommonStoryHandlers {
  profile: UserProfile;
  onReact: (storyId: string, type: ReactionType) => void;
  onMeToo: (storyId: string) => void;
  onAddComment: (storyId: string, text: string) => void;
  onLoadComments?: (storyId: string) => void;
  onReport: (storyId: string) => void;
  onShare: (story: Story) => void;
  isStoryFollowed?: (story: Story) => boolean;
  onToggleFollow?: (story: Story) => void;
  onOpenDetail: (storyId: string) => void;
  onMarkRead: (storyId: string) => void;
}

export const TrendingPage: React.FC<{
  stories: Story[];
  handlers: CommonStoryHandlers;
  adConfig?: PageAdConfig;
}> = ({ stories, handlers, adConfig }) => {
  const [period, setPeriod] = useState<'today' | 'week' | 'all'>('today');
  const nowMs = Date.now();

  const pool =
    period === 'today'
      ? (() => {
          const last24 = stories.filter(
            (s) => !s.createdAtMs || nowMs - s.createdAtMs <= 24 * 60 * 60 * 1000
          );
          return last24.length >= 3 ? last24 : stories;
        })()
      : period === 'week'
        ? (() => {
            const last7 = stories.filter(
              (s) => !s.createdAtMs || nowMs - s.createdAtMs <= 7 * 24 * 60 * 60 * 1000
            );
            return last7.length >= 3 ? last7 : stories;
          })()
        : stories;

  const ranked = [...pool].sort((a, b) => {
    if (period === 'all') return b.views - a.views;
    return computeTrendingScore(b, nowMs) - computeTrendingScore(a, nowMs);
  });

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[38px] dark:text-white">
            Les plus <span className="text-pink-gradient">lues</span>
          </h1>
          <p className="mt-1 text-[15px] text-[#5F545A] dark:text-zinc-400">
            Les confessions qui touchent le plus de monde en ce moment.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[#F0DFE8] bg-white p-1 dark:border-white/10 dark:bg-[#17121C]">
          {(
            [
              ['today', "Aujourd'hui"],
              ['week', 'Cette semaine'],
              ['all', 'Tout temps'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
                period === id
                  ? 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
                  : 'text-[#665B61] hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {ranked.slice(0, 12).map((story, idx) => {
          const freq = Math.max(1, adConfig?.feedFrequency || 4);
          return (
            <React.Fragment key={story.id}>
              <div className="relative">
                <div className="mb-1.5 flex items-center gap-2 px-1 text-[12px] font-bold text-[#6B5F66] dark:text-zinc-400">
                  <span className="text-[#FF2E7A]">#{idx + 1}</span>
                  <Flame className="h-3.5 w-3.5 text-[#FF6B3D]" />
                  <span className="tabular-nums">{formatCompact(story.views)} lectures</span>
                </div>
                <StoryCard
                  story={story}
                  userReactions={handlers.profile.likedReactions[story.id] || {}}
                  isMeToo={handlers.profile.meTooIds.includes(story.id)}
                  isReported={handlers.profile.reportedIds.includes(story.id)}
                  isFollowed={handlers.isStoryFollowed ? handlers.isStoryFollowed(story) : false}
                  onReact={handlers.onReact}
                  onMeToo={handlers.onMeToo}
                  onAddComment={handlers.onAddComment}
                  onLoadComments={handlers.onLoadComments}
                  onReport={handlers.onReport}
                  onShare={handlers.onShare}
                  onToggleFollow={handlers.onToggleFollow}
                  onOpenDetail={handlers.onOpenDetail}
                  onMarkRead={handlers.onMarkRead}
                />
              </div>
              {adConfig && (idx + 1) % freq === 0 && (
                <AdPlaceholder
                  variant="feed"
                  enabled={adConfig.enabled}
                  consentAccepted={adConfig.consentAccepted}
                  pubId={adConfig.pubId}
                  slot={adConfig.slotFeed}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {adConfig && ranked.slice(0, 12).length % Math.max(1, adConfig.feedFrequency || 4) !== 0 && (
        <AdPlaceholder
          variant="feed"
          enabled={adConfig.enabled}
          consentAccepted={adConfig.consentAccepted}
          pubId={adConfig.pubId}
          slot={adConfig.slotFeed}
          className="mt-6"
        />
      )}
    </div>
  );
};

export const CommunityPage: React.FC<{
  onlineCount: number;
  readCount: number;
  onOpenConfess: () => void;
  adConfig?: PageAdConfig;
}> = ({ onlineCount, readCount, onOpenConfess, adConfig }) => (
  <div className="mx-auto max-w-[980px] px-4 py-6 md:px-6 md:py-8">
    <h1 className="font-display text-[32px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[38px] dark:text-white">
      Communauté <span className="text-pink-gradient">en direct</span>
    </h1>
    <p className="mt-1 text-[15px] text-[#5F545A] dark:text-zinc-400">
      Un espace anonyme et bienveillant pour lire, partager et s&apos;entraider sans jugement.
    </p>

    <div className={`mt-6 grid grid-cols-1 gap-4 ${onlineCount > 1 ? 'sm:grid-cols-2' : 'sm:grid-cols-1'}`}>
      {onlineCount > 1 && (
        <div className="rounded-[20px] bg-[#0B0A0D] p-5 text-white">
          <p className="text-[12px] font-semibold text-zinc-400">En ligne maintenant</p>
          <p className="mt-1 font-display text-[30px] font-extrabold tabular-nums text-white">
            {formatNumberFR(onlineCount)}
          </p>
        </div>
      )}
      <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
        <p className="text-[12px] font-semibold text-[#6B5F66] dark:text-zinc-400">Tes lectures session</p>
        <p className="mt-1 font-display text-[30px] font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
          {readCount}
        </p>
      </div>
    </div>

    <div className="mt-6 rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
      <h2 className="font-display text-[17px] font-bold text-[#0A0A0A] dark:text-white">
        Activité récente
      </h2>
      <ul className="mt-4 divide-y divide-[#F6EAF0] dark:divide-white/10">
        {LIVE_COMMUNITY_EVENTS.map((ev, i) => (
          <li key={i} className="flex items-center gap-3 py-3 text-[13.5px]">
            <span
              style={{ background: AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length] }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
            >
              {ev.user.slice(0, 1)}
            </span>
            <span className="flex-1 text-[#332B30] dark:text-zinc-200">
              <strong>{ev.user}</strong> {ev.action} • <span className="font-semibold">{ev.lang}</span>
            </span>
            <span className="text-[12px] text-[#8A7B83] dark:text-zinc-500">{ev.time}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onOpenConfess}
        className="bg-pink-gradient shadow-pink-btn mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white"
      >
        <span>Partager mon histoire</span>
        <Heart className="h-4 w-4 fill-white" />
      </button>
    </div>

    {adConfig && (
      <AdPlaceholder
        variant="feed"
        enabled={adConfig.enabled}
        consentAccepted={adConfig.consentAccepted}
        pubId={adConfig.pubId}
        slot={adConfig.slotFeed}
        className="mt-6"
      />
    )}
  </div>
);

export const ProfilePage: React.FC<{
  profile: UserProfile;
  stories: Story[];
  myRemoteStories?: Story[];
  myPollCounts?: Record<string, StoryPollCounts>;
  trendingIds?: Set<string>;
  secretCode?: string;
  lang?: LanguageCode;
  onRecoverByCode?: (code: string) => Promise<{ ok: boolean; count: number; error?: string }>;
  onUpdateProfile: (pseudo: string, avatarGradient: string) => void;
  onOpenConfess: () => void;
  handlers: CommonStoryHandlers;
  adConfig?: PageAdConfig;
}> = ({
  profile,
  stories,
  myRemoteStories = [],
  myPollCounts = {},
  trendingIds,
  secretCode = '',
  lang = 'FR',
  onRecoverByCode,
  onUpdateProfile,
  onOpenConfess,
  handlers,
  adConfig,
}) => {
  const [tab, setTab] = useState<'mine' | 'metoo'>('mine');
  const [pseudoInput, setPseudoInput] = useState(profile.pseudo);
  const [copiedCode, setCopiedCode] = useState(false);
  const [recoverInput, setRecoverInput] = useState('');
  const [recoverBusy, setRecoverBusy] = useState(false);
  const [recoverMsg, setRecoverMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Merge live Firestore "my stories" with local/cached IDs so views, hearts, comments update in real time
  const myStories = React.useMemo(() => {
    const map = new Map<string, Story>();
    for (const s of stories) {
      if (profile.myStoryIds.includes(s.id)) map.set(s.id, s);
    }
    for (const s of myRemoteStories) {
      map.set(s.id, s);
    }
    return Array.from(map.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }, [stories, myRemoteStories, profile.myStoryIds]);

  const meTooStories = stories.filter((s) => profile.meTooIds.includes(s.id));
  const shown = tab === 'mine' ? myStories : meTooStories;
  const badgeUnlocked = profile.readStoryIds.length >= 5;

  const totalMyReactions = myStories.reduce(
    (sum, s) =>
      sum +
      s.reactions.love +
      s.reactions.laugh +
      s.reactions.sad +
      s.reactions.hug +
      s.meTooCount,
    0
  );
  const totalMyViews = myStories.reduce((sum, s) => sum + s.views, 0);
  const totalMyComments = myStories.reduce(
    (sum, s) => sum + (s.commentsCount ?? s.comments.length),
    0
  );
  const totalMyVotes = myStories.reduce((sum, s) => {
    const p = myPollCounts[s.id];
    return sum + (p ? p.countA + p.countB : 0);
  }, 0);

  const handleCopySecretCode = () => {
    if (!secretCode) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(secretCode).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRecoverByCode || !recoverInput.trim() || recoverBusy) return;
    setRecoverBusy(true);
    setRecoverMsg(null);
    try {
      const res = await onRecoverByCode(recoverInput.trim());
      if (res.ok) {
        setRecoverInput('');
        setRecoverMsg({
          ok: true,
          text:
            res.count > 0
              ? `${res.count} histoire${res.count > 1 ? 's' : ''} retrouvée${res.count > 1 ? 's' : ''} en temps réel.`
              : 'Code reconnu. Aucune histoire publiée pour le moment.',
        });
      } else {
        setRecoverMsg({ ok: false, text: res.error || 'Code introuvable.' });
      }
    } finally {
      setRecoverBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 md:px-6 md:py-8">
      <div className="rounded-[24px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft sm:p-6 dark:border-white/10 dark:bg-[#141018]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              style={{ background: profile.avatarGradient }}
              className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-md sm:h-16 sm:w-16"
            >
              {profile.pseudo ? (
                <span className="font-display text-[24px] font-extrabold">
                  {profile.pseudo.slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <UserRound className="h-7 w-7 sm:h-8 sm:w-8" />
              )}
            </div>
            <div>
              <h1 className="font-display text-[22px] font-extrabold text-[#0A0A0A] dark:text-white">
                {lang === 'EN' ? 'My stories' : 'Mes histoires'}
              </h1>
              <p className="text-[13px] text-[#6B5F66] dark:text-zinc-400">
                <span className="tabular-nums">{myStories.length}</span> histoire
                {myStories.length > 1 ? 's' : ''} ·{' '}
                <span className="tabular-nums">{meTooStories.length}</span> « Moi aussi » ·{' '}
                <span className="tabular-nums">{profile.readStoryIds.length}</span> lues
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-[#D01057] dark:text-[#FF8BB4]">
                Sans compte · Suivi en temps réel
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-bold ${
              badgeUnlocked
                ? 'bg-[#FFE6F0] text-[#D8155E] dark:bg-[#3A1427] dark:text-[#FF8BB4]'
                : 'bg-[#F5ECF0] text-[#7D6E76] dark:bg-white/10 dark:text-zinc-400'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>{badgeUnlocked ? 'Auditeur fidèle ✓' : 'Badge en cours'}</span>
          </div>
        </div>

        {/* Secret Personal Code Box */}
        {secretCode && (
          <div className="mt-5 rounded-[18px] border border-[#F2DCE6] bg-[#FFF8FB] p-4 dark:border-white/10 dark:bg-[#1C1523]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#D01057] dark:text-[#FF8BB4]">
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'EN' ? 'Your secret code' : 'Ton code personnel secret'}</span>
                </p>
                <p className="mt-1 font-display text-[22px] font-extrabold tracking-tight tabular-nums text-[#0A0A0A] dark:text-white">
                  {secretCode}
                </p>
                <p className="mt-0.5 text-[12px] text-[#5C5157] dark:text-zinc-400">
                  {lang === 'EN'
                    ? 'Keep it to find your stories from any device without creating an account.'
                    : 'Garde-le pour retrouver tes histoires sur n’importe quel appareil, sans créer de compte.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopySecretCode}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-[#E7CFD9] bg-white px-4 py-2 text-[12.5px] font-bold text-[#0A0A0A] transition-colors hover:border-[#FF2E7A] hover:text-[#D01057] dark:border-white/15 dark:bg-[#141018] dark:text-white"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{lang === 'EN' ? 'Copied' : 'Copié'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{lang === 'EN' ? 'Copy code' : 'Copier'}</span>
                  </>
                )}
              </button>
            </div>

            {onRecoverByCode && (
              <form
                onSubmit={(e) => void handleRecoverSubmit(e)}
                className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F2DCE6] pt-3 dark:border-white/10"
              >
                <input
                  type="text"
                  value={recoverInput}
                  onChange={(e) => setRecoverInput(e.target.value)}
                  maxLength={24}
                  placeholder={lang === 'EN' ? 'Restore a code (e.g. confess-4821)' : 'Retrouver un code (ex. confess-4821)'}
                  className="min-w-[200px] flex-1 rounded-full border border-[#EED8E3] bg-white px-3.5 py-2 text-[13px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none dark:border-white/15 dark:bg-[#0B090D] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={recoverBusy || !recoverInput.trim()}
                  className="rounded-full bg-[#0A0A0A] px-4 py-2 text-[12px] font-bold text-white transition-opacity disabled:opacity-50 dark:bg-[#FF2E7A]"
                >
                  {recoverBusy
                    ? 'Recherche…'
                    : lang === 'EN'
                      ? 'Restore'
                      : 'Retrouver'}
                </button>
              </form>
            )}
            {recoverMsg && (
              <p
                className={`mt-2 text-[12px] font-semibold ${
                  recoverMsg.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-[#C81255] dark:text-[#FF8BB4]'
                }`}
              >
                {recoverMsg.text}
              </p>
            )}
          </div>
        )}

        {/* Real-time aggregate stats row when the visitor has published at least 1 story */}
        {myStories.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-[14px] border border-[#F3E4EC] bg-[#FFF9FB] px-3.5 py-2.5 dark:border-white/10 dark:bg-[#19131F]">
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B5F66] dark:text-zinc-400">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'EN' ? 'Views' : 'Vues'}</span>
              </p>
              <p className="mt-0.5 font-display text-[20px] font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatCompact(totalMyViews)}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#F3E4EC] bg-[#FFF9FB] px-3.5 py-2.5 dark:border-white/10 dark:bg-[#19131F]">
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B5F66] dark:text-zinc-400">
                <Heart className="h-3.5 w-3.5 text-[#FF2E7A]" aria-hidden="true" />
                <span>{lang === 'EN' ? 'Reactions' : 'Réactions'}</span>
              </p>
              <p className="mt-0.5 font-display text-[20px] font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatCompact(totalMyReactions)}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#F3E4EC] bg-[#FFF9FB] px-3.5 py-2.5 dark:border-white/10 dark:bg-[#19131F]">
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B5F66] dark:text-zinc-400">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'EN' ? 'Comments' : 'Commentaires'}</span>
              </p>
              <p className="mt-0.5 font-display text-[20px] font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatCompact(totalMyComments)}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#F3E4EC] bg-[#FFF9FB] px-3.5 py-2.5 dark:border-white/10 dark:bg-[#19131F]">
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B5F66] dark:text-zinc-400">
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Votes</span>
              </p>
              <p className="mt-0.5 font-display text-[20px] font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatCompact(totalMyVotes)}
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#F4E6ED] pt-5 sm:grid-cols-2 dark:border-white/10">
          <div>
            <label className="text-[12px] font-bold text-[#0A0A0A] dark:text-zinc-200">
              Ton pseudo (optionnel)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={pseudoInput}
                onChange={(e) => setPseudoInput(e.target.value)}
                maxLength={24}
                placeholder="Ex. LuneDouce"
                className="flex-1 rounded-full border border-[#EED8E3] bg-[#FFF9FB] px-4 py-2 text-[13.5px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none dark:border-white/15 dark:bg-[#0B090D] dark:text-white"
              />
              <button
                type="button"
                onClick={() => onUpdateProfile(pseudoInput.trim(), profile.avatarGradient)}
                className="rounded-full bg-[#0A0A0A] px-4 py-2 text-[12.5px] font-bold text-white dark:bg-[#FF2E7A]"
              >
                Enregistrer
              </button>
            </div>
          </div>

          <div>
            <span className="text-[12px] font-bold text-[#0A0A0A] dark:text-zinc-200">
              Couleur de ton avatar
            </span>
            <div className="mt-2 flex items-center gap-2">
              {AVATAR_GRADIENTS.map((grad) => (
                <button
                  key={grad}
                  type="button"
                  aria-label="Choisir cet avatar"
                  onClick={() => onUpdateProfile(pseudoInput.trim() || profile.pseudo, grad)}
                  style={{ background: grad }}
                  className={`h-8 w-8 rounded-full transition-transform hover:scale-110 ${
                    profile.avatarGradient === grad ? 'ring-2 ring-[#0A0A0A] ring-offset-2 dark:ring-white' : ''
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Republish invitation after receiving reactions */}
      {totalMyReactions > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#F2DCE6] bg-[#FFF5F9] px-4 py-3.5 dark:border-[#FF2E7A]/25 dark:bg-[#221520]">
          <p className="text-[13.5px] font-semibold text-[#0A0A0A] dark:text-zinc-100">
            {formatRepublishInviteText(totalMyReactions, lang)}
          </p>
          <button
            type="button"
            onClick={onOpenConfess}
            className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-[0.97]"
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'EN' ? 'Share another secret' : 'Raconte ton secret'}</span>
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('mine')}
          className={`rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
            tab === 'mine'
              ? 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
              : 'bg-white text-[#5C5157] dark:bg-white/10 dark:text-zinc-300'
          }`}
        >
          Mes histoires ({myStories.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('metoo')}
          className={`rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
            tab === 'metoo'
              ? 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
              : 'bg-white text-[#5C5157] dark:bg-white/10 dark:text-zinc-300'
          }`}
        >
          Mes &ldquo;Moi aussi&rdquo; ({meTooStories.length})
        </button>
      </div>

      <div className="mt-4 space-y-4">
        {shown.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[#E6CFD9] bg-white p-8 text-center dark:border-white/15 dark:bg-[#141018]">
            <p className="text-[14.5px] font-semibold text-[#5C5157] dark:text-zinc-300">
              {tab === 'mine'
                ? "Tu n'as encore publié aucune confession."
                : 'Tu n’as encore cliqué sur aucun « Moi aussi ».'}
            </p>
            {tab === 'mine' && (
              <button
                type="button"
                onClick={onOpenConfess}
                className="bg-pink-gradient shadow-pink-btn mt-4 rounded-full px-5 py-2.5 text-[13px] font-bold text-white"
              >
                Raconte ton secret
              </button>
            )}
          </div>
        ) : (
          shown.map((story) => {
            const poll = myPollCounts[story.id];
            const pollPct = poll ? computePollPercentages(poll.countA, poll.countB) : null;
            const totalReactions =
              story.reactions.love +
              story.reactions.laugh +
              story.reactions.sad +
              story.reactions.hug +
              story.meTooCount;
            const isHot = trendingIds?.has(story.id);
            return (
              <div key={story.id} className="space-y-1.5">
                {tab === 'mine' && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[12px] font-medium text-[#5C5157] dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatCompact(story.views)} vues
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Heart className="h-3.5 w-3.5 text-[#FF2E7A]" aria-hidden="true" />
                      {formatCompact(totalReactions)} cœurs
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatCompact(story.commentsCount ?? story.comments.length)} com.
                    </span>
                    {pollPct && pollPct.total > 0 && (
                      <span className="inline-flex items-center gap-1 tabular-nums text-[#0A0A0A] dark:text-zinc-200">
                        <Scale className="h-3.5 w-3.5 text-[#FF2E7A]" aria-hidden="true" />
                        {pollPct.total} vote{pollPct.total > 1 ? 's' : ''} ({pollPct.pctA}% / {pollPct.pctB}%)
                      </span>
                    )}
                    {isHot && (
                      <span className="inline-flex items-center gap-0.5 font-bold text-[#D01057] dark:text-[#FF8BB4]">
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        Tendance
                      </span>
                    )}
                  </div>
                )}
                <StoryCard
                  story={story}
                  userReactions={handlers.profile.likedReactions[story.id] || {}}
                  isMeToo={handlers.profile.meTooIds.includes(story.id)}
                  isReported={handlers.profile.reportedIds.includes(story.id)}
                  isTrending={isHot}
                  onReact={handlers.onReact}
                  onMeToo={handlers.onMeToo}
                  onAddComment={handlers.onAddComment}
                  onLoadComments={handlers.onLoadComments}
                  onReport={handlers.onReport}
                  onShare={handlers.onShare}
                  onOpenDetail={handlers.onOpenDetail}
                  onMarkRead={handlers.onMarkRead}
                />
              </div>
            );
          })
        )}
      </div>

      {adConfig && (
        <AdPlaceholder
          variant="feed"
          enabled={adConfig.enabled}
          consentAccepted={adConfig.consentAccepted}
          pubId={adConfig.pubId}
          slot={adConfig.slotFeed}
          className="mt-6"
        />
      )}
    </div>
  );
};

export const StoryDetailPage: React.FC<{
  story: Story | undefined;
  loading?: boolean;
  related: Story[];
  currentUid?: string | null;
  isAdmin?: boolean;
  onDeleteComment?: (storyId: string, commentId: string) => void;
  onStoryReadToEnd?: (storyId: string) => void;
  onBack: () => void;
  handlers: CommonStoryHandlers;
  adConfig?: PageAdConfig;
}> = ({
  story,
  loading = false,
  related,
  currentUid,
  isAdmin = false,
  onDeleteComment,
  onStoryReadToEnd,
  onBack,
  handlers,
  adConfig,
}) => {
  const [liveComments, setLiveComments] = useState<StoryComment[]>(story?.comments || []);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [visibleRelatedCount, setVisibleRelatedCount] = useState(1);
  const storyEndRef = useRef<HTMLDivElement | null>(null);
  const nextSentinelRef = useRef<HTMLDivElement | null>(null);
  const firedEndForRef = useRef<string | null>(null);

  useEffect(() => {
    setVisibleRelatedCount(1);
  }, [story?.id]);

  useEffect(() => {
    if (related.length <= visibleRelatedCount) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const node = nextSentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleRelatedCount((prev) => Math.min(related.length, prev + 1));
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [related.length, visibleRelatedCount]);

  useEffect(() => {
    if (!story?.id || !onStoryReadToEnd) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const node = storyEndRef.current;
    if (!node) return;
    let ready = false;
    const readyTimer = window.setTimeout(() => {
      ready = true;
    }, 1500);
    const observer = new IntersectionObserver(
      (entries) => {
        if (!ready) return;
        if (entries.some((entry) => entry.isIntersecting) && firedEndForRef.current !== story.id) {
          firedEndForRef.current = story.id;
          onStoryReadToEnd(story.id);
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(node);
    return () => {
      window.clearTimeout(readyTimer);
      observer.disconnect();
    };
  }, [story?.id, onStoryReadToEnd]);

  // Keep synced with local sample comments or real-time Firestore subscription
  useEffect(() => {
    if (!story) return;
    if (story.isFromFirestore) {
      setLoadingComments(true);
      const unsub = subscribeStoryComments(
        story.id,
        (list) => {
          setLiveComments(list);
          setLoadingComments(false);
        },
        () => {
          setLoadingComments(false);
        }
      );
      return () => unsub();
    } else {
      setLiveComments(story.comments);
      setLoadingComments(false);
    }
  }, [story?.id, story?.isFromFirestore, story?.comments]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!story) return;
    const clean = commentInput.trim();
    if (!clean) return;
    handlers.onAddComment(story.id, clean);
    setCommentInput('');
  };

  if (!story && loading) {
    return <ConfessLoader variant="page" label="Chargement de l’histoire…" />;
  }

  if (!story) {
    return (
      <div className="mx-auto max-w-[740px] px-4 py-12 text-center">
        <h1 className="font-display text-[26px] font-extrabold text-[#0A0A0A] dark:text-white">
          Histoire introuvable
        </h1>
        <p className="mt-2 text-[#6B5F66] dark:text-zinc-400">
          Cette confession a peut-être été supprimée ou modérée.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="bg-pink-gradient mt-5 rounded-full px-6 py-2.5 text-sm font-bold text-white"
        >
          Retour à l&apos;accueil
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-5 md:px-6 md:py-6">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#5C5157] transition-colors hover:text-[#FF2E7A] dark:text-zinc-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour au feed</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr] lg:items-start lg:gap-8">
        {/* LEFT COLUMN: Borderless Comments directly on page background (NO card box) */}
        <section
          aria-label="Commentaires de l'histoire"
          className="animate-fade-up order-2 flex flex-col lg:sticky lg:top-[84px] lg:order-1"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4.5 w-4.5 text-[#FF2E7A]" />
              <h2 className="font-display text-[17.5px] font-extrabold text-[#0A0A0A] dark:text-white">
                Commentaires ({liveComments.length})
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#D8155E] dark:text-[#FF8BB4]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF2E7A]" />
              En direct
            </span>
          </div>

          {/* Fixed reply input at top — always visible without scrolling */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-b border-[#EFE0E8] pb-3.5 dark:border-white/10"
          >
            <span
              style={{ background: handlers.profile.avatarGradient }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            >
              {(handlers.profile.pseudo || 'A').slice(0, 1).toUpperCase()}
            </span>
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              maxLength={1000}
              placeholder="Écrire un commentaire..."
              className="min-w-0 flex-1 rounded-full border border-[#EED8E3] bg-white px-3.5 py-2.5 text-[16px] text-[#0A0A0A] placeholder:text-[#8E7F87] focus:border-[#FF2E7A] focus:outline-none sm:py-2 sm:text-[13px] dark:border-white/15 dark:bg-[#141018] dark:text-white dark:placeholder:text-zinc-500"
            />
            <button
              type="submit"
              aria-label="Envoyer le commentaire"
              className="bg-pink-gradient shadow-pink-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 sm:h-9 sm:w-9"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Clean hairline-separated comment list, scrollable without making the page tall */}
          <div className="max-h-[360px] divide-y divide-[#F0DCE6] overflow-y-auto pr-1 lg:max-h-[420px] dark:divide-white/10">
            {loadingComments ? (
              <p className="py-6 text-center text-[13px] text-[#7D6E76] dark:text-zinc-400">
                Chargement des commentaires...
              </p>
            ) : liveComments.length === 0 ? (
              <div className="py-6">
                <p className="text-[13.5px] font-semibold text-[#5C5157] dark:text-zinc-300">
                  Aucun commentaire pour l&apos;instant.
                </p>
                <p className="mt-0.5 text-[12px] text-[#8A7B83] dark:text-zinc-500">
                  Sois la première personne à répondre anonymement.
                </p>
              </div>
            ) : (
              liveComments.map((comment) => {
                const canDelete = Boolean(
                  onDeleteComment &&
                    (isAdmin || (currentUid && comment.authorId === currentUid))
                );
                return (
                  <div key={comment.id} className="flex items-start gap-2.5 py-3">
                    <span
                      style={{ background: comment.avatarGradient }}
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold text-white"
                    >
                      {comment.author.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 text-[12px]">
                          <strong className="font-bold text-[#0A0A0A] dark:text-white">
                            {comment.author}
                          </strong>
                          <span className="text-[11px] text-[#8A7B83] dark:text-zinc-500">
                            {comment.createdAtLabel}
                          </span>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment && onDeleteComment(story.id, comment.id)}
                            aria-label="Supprimer ce commentaire"
                            className="text-[#9A8991] transition-colors hover:text-[#FF2E7A]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap text-[13.5px] leading-snug text-[#2F282C] dark:text-zinc-200">
                        {comment.text}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {adConfig && (
            <AdPlaceholder
              variant="sidebar"
              enabled={adConfig.enabled}
              consentAccepted={adConfig.consentAccepted}
              pubId={adConfig.pubId}
              slot={adConfig.slotSidebar}
              className="mt-5"
            />
          )}
        </section>

        {/* RIGHT COLUMN: Full Story Publication + Related Stories */}
        <div className="order-1 min-w-0 space-y-5 lg:order-2">
          <StoryCard
            story={{ ...story, comments: liveComments, commentsCount: liveComments.length }}
            defaultExpanded
            hideInlineComments
            userReactions={handlers.profile.likedReactions[story.id] || {}}
            isMeToo={handlers.profile.meTooIds.includes(story.id)}
            isReported={handlers.profile.reportedIds.includes(story.id)}
            isFollowed={handlers.isStoryFollowed ? handlers.isStoryFollowed(story) : false}
            onReact={handlers.onReact}
            onMeToo={handlers.onMeToo}
            onAddComment={handlers.onAddComment}
            onLoadComments={handlers.onLoadComments}
            onReport={handlers.onReport}
            onShare={handlers.onShare}
            onToggleFollow={handlers.onToggleFollow}
            onOpenDetail={handlers.onOpenDetail}
            onMarkRead={handlers.onMarkRead}
          />
          {handlers.onToggleFollow && (() => {
            const followed = handlers.isStoryFollowed ? handlers.isStoryFollowed(story) : false;
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#F5D6E4] bg-[#FFF5F9] px-4 py-3.5 dark:border-[#FF2E7A]/30 dark:bg-[#241621]">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-extrabold text-[#0A0A0A] dark:text-white">
                    {followed
                      ? `Tu suis ${story.author}`
                      : `Cette histoire n'est pas finie ?`}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5C5157] dark:text-zinc-300">
                    {followed
                      ? 'Tu seras alerté dès que cet auteur publiera la suite ou une nouvelle histoire.'
                      : `Abonne-toi à ${story.author} pour recevoir une alerte sur téléphone et ordinateur dès que la suite sort.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handlers.onToggleFollow?.(story)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold transition-transform active:scale-95 ${
                    followed
                      ? 'border border-[#FF2E7A]/40 bg-white text-[#D01057] dark:bg-[#17121C] dark:text-[#FF8BB4]'
                      : 'bg-pink-gradient shadow-pink-btn text-white hover:scale-[1.02]'
                  }`}
                >
                  {followed ? (
                    <>
                      <BellRing className="h-4 w-4" />
                      <span>Abonné</span>
                    </>
                  ) : (
                    <>
                      <BellPlus className="h-4 w-4" />
                      <span>S&apos;abonner pour la suite</span>
                    </>
                  )}
                </button>
              </div>
            );
          })()}
          <div ref={storyEndRef} aria-hidden="true" className="h-px w-full" />

          {adConfig && (
            <AdPlaceholder
              variant="feed"
              enabled={adConfig.enabled}
              consentAccepted={adConfig.consentAccepted}
              pubId={adConfig.pubId}
              slot={adConfig.slotFeed}
            />
          )}

          {related.length > 0 && (
            <section aria-label="Histoires suivantes en continu" className="space-y-6 pt-2">
              {related.slice(0, visibleRelatedCount).map((rel, relIdx) => (
                <div key={rel.id} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-[#F0DCE6] dark:bg-white/10" aria-hidden="true" />
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
                      {relIdx === 0 ? 'Histoire suivante' : 'À la suite'}
                    </span>
                    <span className="h-px flex-1 bg-[#F0DCE6] dark:bg-white/10" aria-hidden="true" />
                  </div>
                  <StoryCard
                    story={rel}
                    defaultExpanded
                    userReactions={handlers.profile.likedReactions[rel.id] || {}}
                    isMeToo={handlers.profile.meTooIds.includes(rel.id)}
                    isReported={handlers.profile.reportedIds.includes(rel.id)}
                    isFollowed={handlers.isStoryFollowed ? handlers.isStoryFollowed(rel) : false}
                    onReact={handlers.onReact}
                    onMeToo={handlers.onMeToo}
                    onAddComment={handlers.onAddComment}
                    onLoadComments={handlers.onLoadComments}
                    onReport={handlers.onReport}
                    onShare={handlers.onShare}
                    onToggleFollow={handlers.onToggleFollow}
                    onOpenDetail={handlers.onOpenDetail}
                    onMarkRead={handlers.onMarkRead}
                  />
                </div>
              ))}
              {visibleRelatedCount < related.length && (
                <div
                  ref={nextSentinelRef}
                  aria-hidden="true"
                  className="flex items-center justify-center py-4 text-[12px] font-semibold text-[#7A6B73] dark:text-zinc-400"
                >
                  <span>↓ L&apos;histoire suivante commence automatiquement...</span>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export const LegalPage: React.FC<{
  type: LegalPageType;
  lang: LanguageCode;
  onBack: () => void;
  onNotify: (msg: string) => void;
  adConfig?: PageAdConfig;
}> = ({ type, lang, onBack, onNotify, adConfig }) => {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const locale = LEGAL_CONTENT[lang] || LEGAL_CONTENT.FR;
  const dir = 'ltr';

  return (
    <div dir={dir} className="mx-auto max-w-[780px] px-4 py-6 md:px-6 md:py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#5C5157] hover:text-[#FF2E7A] dark:text-zinc-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{locale.back}</span>
      </button>

      <div className="rounded-[24px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft sm:p-8 dark:border-white/10 dark:bg-[#141018]">
        {type !== 'contact' ? (
          <>
            <div className="inline-flex items-center gap-2 text-[#FF2E7A]">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-[12px] font-extrabold uppercase tracking-wider">
                {locale.pages[type].badge}
              </span>
            </div>
            <h1 className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A] dark:text-white">
              {locale.pages[type].title}
            </h1>
            <p className="mt-1 text-[12.5px] font-medium text-[#7A6B73] dark:text-zinc-400">
              {locale.pages[type].updated}
            </p>
            <div className="mt-6 space-y-5 text-[14.5px] leading-relaxed text-[#433A3F] dark:text-zinc-300">
              {locale.pages[type].sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="font-display text-[16px] font-extrabold text-[#0A0A0A] dark:text-white">
                    {section.heading}
                  </h2>
                  <p className="mt-1.5">{section.body}</p>
                </section>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-2 text-[#FF2E7A]">
              <Mail className="h-5 w-5" />
              <span className="text-[12px] font-extrabold uppercase tracking-wider">
                {locale.contact.badge}
              </span>
            </div>
            <h1 className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A] dark:text-white">
              {locale.contact.title}
            </h1>
            <p className="mt-2 text-[14.5px] text-[#5C5157] dark:text-zinc-400">
              {locale.contact.subtitle}
            </p>
            {sent ? (
              <div className="mt-6 flex items-center gap-3 rounded-[16px] bg-[#E8FAF2] p-4 text-[14px] font-semibold text-[#0C7A4D]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{locale.contact.sent}</span>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!email.trim() || !msg.trim() || submitting) return;
                  setSubmitError(null);
                  setSubmitting(true);
                  try {
                    await submitContactMessage(email, msg);
                    setSent(true);
                    setEmail('');
                    setMsg('');
                    onNotify(locale.contact.sent);
                  } catch {
                    setSubmitError(locale.contact.error);
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="mt-5 space-y-4"
              >
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={locale.contact.emailPlaceholder}
                  className="w-full rounded-[14px] border border-[#EED8E3] bg-[#FFF9FB] px-4 py-3 text-[14px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none dark:border-white/15 dark:bg-[#0B090D] dark:text-white"
                />
                <textarea
                  required
                  rows={4}
                  maxLength={3000}
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  placeholder={locale.contact.messagePlaceholder}
                  className="w-full rounded-[14px] border border-[#EED8E3] bg-[#FFF9FB] px-4 py-3 text-[14px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none dark:border-white/15 dark:bg-[#0B090D] dark:text-white"
                />
                {submitError && (
                  <p className="rounded-[12px] bg-[#FFE6F0] px-3.5 py-2 text-[12.5px] font-semibold text-[#C81255] dark:bg-[#3F1629] dark:text-[#FF8BB4]">
                    {submitError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-pink-gradient shadow-pink-btn rounded-full px-6 py-3 text-[14px] font-bold text-white disabled:opacity-60"
                >
                  {submitting ? locale.contact.submitting : locale.contact.submit}
                </button>
              </form>
            )}
          </>
        )}
      </div>

      {adConfig && (
        <AdPlaceholder
          variant="feed"
          enabled={adConfig.enabled}
          consentAccepted={adConfig.consentAccepted}
          pubId={adConfig.pubId}
          slot={adConfig.slotFeed}
          className="mt-6"
        />
      )}
    </div>
  );
};

export { Footer } from './Footer';
