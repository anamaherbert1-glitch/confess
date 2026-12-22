import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Flame,
  Headphones,
  Heart,
  Mail,
  MessageCircle,
  Pause,
  Play,
  Send,
  ShieldCheck,
  SkipForward,
  Trash2,
  UserRound,
} from 'lucide-react';
import { LIVE_COMMUNITY_EVENTS } from '../data/stories';
import { submitContactMessage } from '../services/adminService';
import { subscribeStoryComments } from '../services/storiesService';
import {
  AVATAR_GRADIENTS,
  CATEGORY_MAP,
  LANGUAGE_META,
  ReactionType,
  Story,
  StoryComment,
  UserProfile,
} from '../types';
import { formatCompact, formatDuration, formatNumberFR } from '../utils/audio';
import { Waveform } from './Waveform';
import { StoryCard } from './StoryCard';

interface CommonStoryHandlers {
  activeAudioId: string | null;
  isAudioPlaying: boolean;
  audioElapsed: number;
  audioDuration: number;
  profile: UserProfile;
  onTogglePlay: (story: Story) => void;
  onSeek: (story: Story, ratio: number) => void;
  onReact: (storyId: string, type: ReactionType) => void;
  onMeToo: (storyId: string) => void;
  onAddComment: (storyId: string, text: string) => void;
  onLoadComments?: (storyId: string) => void;
  onReport: (storyId: string) => void;
  onShare: (story: Story) => void;
  onOpenDetail: (storyId: string) => void;
  onMarkRead: (storyId: string) => void;
}

export const TrendingPage: React.FC<{ stories: Story[]; handlers: CommonStoryHandlers }> = ({
  stories,
  handlers,
}) => {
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
    const reactA = a.reactions.love + a.reactions.laugh + a.reactions.sad + a.reactions.hug;
    const reactB = b.reactions.love + b.reactions.laugh + b.reactions.sad + b.reactions.hug;
    const scoreA = a.views + a.meTooCount * 12 + reactA * 4;
    const scoreB = b.views + b.meTooCount * 12 + reactB * 4;
    if (period === 'all') return b.views - a.views;
    return scoreB - scoreA;
  });

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[38px] dark:text-white">
            Les plus <span className="text-pink-gradient">écoutées</span>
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
        {ranked.slice(0, 12).map((story, idx) => (
          <div key={story.id} className="relative">
            <div className="mb-1.5 flex items-center gap-2 px-1 text-[12px] font-bold text-[#6B5F66] dark:text-zinc-400">
              <span className="text-[#FF2E7A]">#{idx + 1}</span>
              <Flame className="h-3.5 w-3.5 text-[#FF6B3D]" />
              <span className="tabular-nums">{formatCompact(story.views)} lectures</span>
            </div>
            <StoryCard
              story={story}
              isPlaying={handlers.activeAudioId === story.id && handlers.isAudioPlaying}
              progress={
                handlers.activeAudioId === story.id && handlers.audioDuration > 0
                  ? handlers.audioElapsed / handlers.audioDuration
                  : 0
              }
              elapsed={handlers.activeAudioId === story.id ? handlers.audioElapsed : 0}
              userReactions={handlers.profile.likedReactions[story.id] || {}}
              isMeToo={handlers.profile.meTooIds.includes(story.id)}
              isReported={handlers.profile.reportedIds.includes(story.id)}
              onTogglePlay={handlers.onTogglePlay}
              onSeek={handlers.onSeek}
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
        ))}
      </div>
    </div>
  );
};

export const VocalPage: React.FC<{
  stories: Story[];
  activeAudioId: string | null;
  isAudioPlaying: boolean;
  audioElapsed: number;
  audioDuration: number;
  listeningCount: number;
  onTogglePlay: (story: Story) => void;
  onSeek: (story: Story, ratio: number) => void;
  onNextVocal: () => void;
  onMeToo: (storyId: string) => void;
  meTooIds: string[];
}> = ({
  stories,
  activeAudioId,
  isAudioPlaying,
  audioElapsed,
  audioDuration,
  listeningCount,
  onTogglePlay,
  onSeek,
  onNextVocal,
  onMeToo,
  meTooIds,
}) => {
  const vocals = stories.filter((s) => s.isAudio);
  const current = vocals.find((s) => s.id === activeAudioId) || vocals[0];
  const progress =
    current && current.id === activeAudioId && audioDuration > 0
      ? Math.min(1, audioElapsed / audioDuration)
      : 0;
  const currentPlaying = current ? current.id === activeAudioId && isAudioPlaying : false;

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[32px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[38px] dark:text-white">
            Mode <span className="text-pink-gradient">Vocal</span>
          </h1>
          <p className="mt-1 text-[15px] text-[#5F545A] dark:text-zinc-400">
            Lecture enchaînée en continu. Ferme les yeux et écoute.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFE6F0] px-4 py-2 text-[12.5px] font-bold text-[#D8155E] dark:bg-[#3A1427] dark:text-[#FF8BB4]">
          <Headphones className="h-4 w-4" />
          <span className="tabular-nums">{formatNumberFR(listeningCount)} écoutent</span>
        </div>
      </div>

      {/* Big Black Spotlight Player */}
      {current && (
        <div className="mt-6 overflow-hidden rounded-[26px] bg-[#0B0A0D] p-6 text-white shadow-[0_24px_60px_-20px_rgba(255,46,122,0.35)] ring-1 ring-white/10 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#FF2E7A]/20 px-3 py-1 text-[11px] font-bold text-[#FF7DAE]">
              {CATEGORY_MAP[current.category].badgeText} • {current.lang}
            </span>
            <span className="text-[12px] text-zinc-400">
              {current.author} • {current.createdAtLabel}
            </span>
          </div>

          <h2 className="mt-4 font-display text-[24px] font-extrabold leading-tight sm:text-[28px]">
            {current.title}
          </h2>
          <p className="mt-2 max-w-[68ch] text-[15px] leading-relaxed text-zinc-300">
            {current.text}
          </p>

          <div className="mt-6">
            <Waveform
              bars={current.waveform || []}
              progress={progress}
              isPlaying={currentPlaying}
              onSeek={(ratio) => onSeek(current, ratio)}
              variant="dark"
              height={46}
              maxBars={46}
            />
            <div className="mt-2 flex justify-between text-[12px] font-semibold tabular-nums text-zinc-400">
              <span>{current.id === activeAudioId ? formatDuration(audioElapsed) : '0:00'}</span>
              <span>{formatDuration(current.audioDurationSec || 45)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onTogglePlay(current)}
                className="bg-pink-gradient shadow-pink-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white transition-transform hover:scale-[1.02] active:scale-95"
              >
                {currentPlaying ? (
                  <>
                    <Pause className="h-4.5 w-4.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4.5 w-4.5 fill-current" />
                    <span>Écouter maintenant</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onNextVocal}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-3 text-[13px] font-bold text-white hover:bg-white/20"
              >
                <SkipForward className="h-4 w-4" />
                <span>Suivant</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onMeToo(current.id)}
              className={`rounded-full px-5 py-2.5 text-[13px] font-bold transition-all ${
                meTooIds.includes(current.id)
                  ? 'bg-pink-gradient text-white shadow-pink-btn'
                  : 'bg-white/10 text-[#FF8BB4] hover:bg-white/20'
              }`}
            >
              Moi aussi {current.meTooCount}
            </button>
          </div>
        </div>
      )}

      {/* Queue List */}
      <h3 className="mt-8 font-display text-[17px] font-extrabold text-[#0A0A0A] dark:text-white">
        File d&apos;écoute ({vocals.length} vocaux)
      </h3>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {vocals.map((v) => {
          const isCurrent = current?.id === v.id;
          const vPlaying = isCurrent && isAudioPlaying && activeAudioId === v.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onTogglePlay(v)}
              className={`flex items-center gap-3 rounded-[18px] border p-3.5 text-left transition-all ${
                isCurrent
                  ? 'border-[#FF2E7A] bg-[#FFF0F6] dark:bg-[#2B1220]'
                  : 'border-[#F3E4EC] bg-white hover:border-[#FF6B9D] dark:border-white/10 dark:bg-[#141018]'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  vPlaying ? 'bg-pink-gradient text-white shadow-pink-btn' : 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
                }`}
              >
                {vPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[14px] font-bold text-[#0A0A0A] dark:text-white">
                  {v.title}
                </p>
                <p className="mt-0.5 text-[12px] text-[#6B5F66] dark:text-zinc-400">
                  {v.author} • {LANGUAGE_META[v.lang].flag} {v.lang} • {formatDuration(v.audioDurationSec || 35)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const CommunityPage: React.FC<{
  onlineCount: number;
  listeningCount: number;
  readCount: number;
  onOpenConfess: () => void;
}> = ({ onlineCount, listeningCount, readCount, onOpenConfess }) => (
  <div className="mx-auto max-w-[980px] px-4 py-6 md:px-6 md:py-8">
    <h1 className="font-display text-[32px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[38px] dark:text-white">
      Communauté <span className="text-pink-gradient">en direct</span>
    </h1>
    <p className="mt-1 text-[15px] text-[#5F545A] dark:text-zinc-400">
      Des milliers de personnes lisent, écoutent et s&apos;entraident en ce moment même.
    </p>

    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-[20px] bg-[#0B0A0D] p-5 text-white">
        <p className="text-[12px] font-semibold text-zinc-400">En ligne maintenant</p>
        <p className="mt-1 font-display text-[30px] font-extrabold tabular-nums text-white">
          {formatNumberFR(onlineCount)}
        </p>
      </div>
      <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
        <p className="text-[12px] font-semibold text-[#7A6B73] dark:text-zinc-400">Écoutent un vocal</p>
        <p className="mt-1 font-display text-[30px] font-extrabold tabular-nums text-[#FF2E7A]">
          {formatNumberFR(listeningCount)}
        </p>
      </div>
      <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
        <p className="text-[12px] font-semibold text-[#7A6B73] dark:text-zinc-400">Tes lectures session</p>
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
  </div>
);

export const ProfilePage: React.FC<{
  profile: UserProfile;
  stories: Story[];
  googleEmail?: string | null;
  onGoogleSignIn?: () => void;
  onSignOut?: () => void;
  onUpdateProfile: (pseudo: string, avatarGradient: string) => void;
  onOpenConfess: () => void;
  handlers: CommonStoryHandlers;
}> = ({
  profile,
  stories,
  googleEmail,
  onGoogleSignIn,
  onSignOut,
  onUpdateProfile,
  onOpenConfess,
  handlers,
}) => {
  const [tab, setTab] = useState<'mine' | 'metoo'>('mine');
  const [pseudoInput, setPseudoInput] = useState(profile.pseudo);

  const myStories = stories.filter((s) => profile.myStoryIds.includes(s.id));
  const meTooStories = stories.filter((s) => profile.meTooIds.includes(s.id));
  const shown = tab === 'mine' ? myStories : meTooStories;
  const badgeUnlocked = profile.readStoryIds.length >= 5;

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 md:px-6 md:py-8">
      <div className="rounded-[24px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              style={{ background: profile.avatarGradient }}
              className="flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md"
            >
              {profile.pseudo ? (
                <span className="font-display text-[24px] font-extrabold">
                  {profile.pseudo.slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <UserRound className="h-8 w-8" />
              )}
            </div>
            <div>
              <h1 className="font-display text-[22px] font-extrabold text-[#0A0A0A] dark:text-white">
                {profile.pseudo || 'Lecteur anonyme'}
              </h1>
              <p className="text-[13px] text-[#6B5F66] dark:text-zinc-400">
                {myStories.length} histoire{myStories.length > 1 ? 's' : ''} · {meTooStories.length}{' '}
                &ldquo;Moi aussi&rdquo; · {profile.readStoryIds.length} lues
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-[#FF2E7A]">
                {googleEmail ? `Connecté via Google : ${googleEmail}` : 'Session anonyme active'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {googleEmail ? (
              onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="rounded-full border border-[#E6D6DE] bg-white px-3.5 py-2 text-[12px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A] dark:border-white/15 dark:bg-white/10 dark:text-white"
                >
                  Déconnexion Google
                </button>
              )
            ) : (
              onGoogleSignIn && (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="rounded-full bg-[#0A0A0A] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-[#231E21] dark:bg-[#FF2E7A]"
                >
                  Connexion Google (optionnel)
                </button>
              )
            )}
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
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#F4E6ED] pt-5 sm:grid-cols-2 dark:border-white/10">
          <div>
            <label className="text-[12px] font-bold text-[#0A0A0A] dark:text-zinc-200">
              Ton pseudo (optionnel, sauvegardé localement)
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
                Écrire ma première confession
              </button>
            )}
          </div>
        ) : (
          shown.map((story) => (
            <StoryCard
              key={story.id}
              story={story}
              isPlaying={handlers.activeAudioId === story.id && handlers.isAudioPlaying}
              progress={
                handlers.activeAudioId === story.id && handlers.audioDuration > 0
                  ? handlers.audioElapsed / handlers.audioDuration
                  : 0
              }
              elapsed={handlers.activeAudioId === story.id ? handlers.audioElapsed : 0}
              userReactions={handlers.profile.likedReactions[story.id] || {}}
              isMeToo={handlers.profile.meTooIds.includes(story.id)}
              isReported={handlers.profile.reportedIds.includes(story.id)}
              onTogglePlay={handlers.onTogglePlay}
              onSeek={handlers.onSeek}
              onReact={handlers.onReact}
              onMeToo={handlers.onMeToo}
              onAddComment={handlers.onAddComment}
              onLoadComments={handlers.onLoadComments}
              onReport={handlers.onReport}
              onShare={handlers.onShare}
              onOpenDetail={handlers.onOpenDetail}
              onMarkRead={handlers.onMarkRead}
            />
          ))
        )}
      </div>
    </div>
  );
};

export const StoryDetailPage: React.FC<{
  story: Story | undefined;
  related: Story[];
  currentUid?: string | null;
  isAdmin?: boolean;
  onDeleteComment?: (storyId: string, commentId: string) => void;
  onBack: () => void;
  handlers: CommonStoryHandlers;
}> = ({ story, related, currentUid, isAdmin = false, onDeleteComment, onBack, handlers }) => {
  const [liveComments, setLiveComments] = useState<StoryComment[]>(story?.comments || []);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentInput, setCommentInput] = useState('');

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
              className="min-w-0 flex-1 rounded-full border border-[#EED8E3] bg-white px-3.5 py-2 text-[13px] text-[#0A0A0A] placeholder:text-[#8E7F87] focus:border-[#FF2E7A] focus:outline-none dark:border-white/15 dark:bg-[#141018] dark:text-white dark:placeholder:text-zinc-500"
            />
            <button
              type="submit"
              aria-label="Envoyer le commentaire"
              className="bg-pink-gradient shadow-pink-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Clean hairline-separated comment list, scrollable without making the page tall */}
          <div className="max-h-[420px] divide-y divide-[#F0DCE6] overflow-y-auto pr-1 lg:max-h-[calc(100vh-225px)] dark:divide-white/10">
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
        </section>

        {/* RIGHT COLUMN: Full Story Publication + Related Stories */}
        <div className="order-1 min-w-0 space-y-5 lg:order-2">
          <StoryCard
            story={{ ...story, comments: liveComments, commentsCount: liveComments.length }}
            defaultExpanded
            hideInlineComments
            isPlaying={handlers.activeAudioId === story.id && handlers.isAudioPlaying}
            progress={
              handlers.activeAudioId === story.id && handlers.audioDuration > 0
                ? handlers.audioElapsed / handlers.audioDuration
                : 0
            }
            elapsed={handlers.activeAudioId === story.id ? handlers.audioElapsed : 0}
            userReactions={handlers.profile.likedReactions[story.id] || {}}
            isMeToo={handlers.profile.meTooIds.includes(story.id)}
            isReported={handlers.profile.reportedIds.includes(story.id)}
            onTogglePlay={handlers.onTogglePlay}
            onSeek={handlers.onSeek}
            onReact={handlers.onReact}
            onMeToo={handlers.onMeToo}
            onAddComment={handlers.onAddComment}
            onLoadComments={handlers.onLoadComments}
            onReport={handlers.onReport}
            onShare={handlers.onShare}
            onOpenDetail={handlers.onOpenDetail}
            onMarkRead={handlers.onMarkRead}
          />

          {related.length > 0 && (
            <section>
              <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A] dark:text-white">
                À lire aussi
              </h2>
              <div className="mt-3 space-y-3">
                {related.slice(0, 3).map((rel) => {
                  const relCat = CATEGORY_MAP[rel.category];
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => handlers.onOpenDetail(rel.id)}
                      className="block w-full rounded-[18px] border border-[#F3E4EC] bg-white p-4 text-left shadow-pink-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF2E7A] dark:border-white/10 dark:bg-[#141018]"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${relCat.badgeClasses} ${relCat.darkBadgeClasses}`}
                        >
                          {relCat.badgeText}
                        </span>
                        <span className="text-[11.5px] font-semibold text-[#7A6B73] dark:text-zinc-400">
                          {rel.createdAtLabel} • {rel.lang}
                        </span>
                      </div>
                      <p className="mt-1.5 font-display text-[15px] font-bold leading-snug text-[#0A0A0A] dark:text-white">
                        {rel.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-[#6B5F66] dark:text-zinc-400">
                        {rel.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export const LegalPage: React.FC<{
  type: 'regles' | 'confidentialite' | 'contact';
  onBack: () => void;
  onNotify: (msg: string) => void;
}> = ({ type, onBack, onNotify }) => {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-[780px] px-4 py-6 md:px-6 md:py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#5C5157] hover:text-[#FF2E7A] dark:text-zinc-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour à l&apos;accueil</span>
      </button>

      <div className="rounded-[24px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft sm:p-8 dark:border-white/10 dark:bg-[#141018]">
        {type === 'regles' && (
          <>
            <div className="inline-flex items-center gap-2 text-[#FF2E7A]">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-[12px] font-extrabold uppercase tracking-wider">Communauté</span>
            </div>
            <h1 className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A] dark:text-white">
              Règles de la communauté
            </h1>
            <div className="mt-5 space-y-4 text-[14.5px] leading-relaxed text-[#433A3F] dark:text-zinc-300">
              <p>
                <strong>1. Bienveillance avant tout.</strong> confess. est un espace refuge. Les insultes,
                le harcèlement, la haine ou les jugements gratuits entraînent le retrait immédiat de la publication.
              </p>
              <p>
                <strong>2. Respect strict de l&apos;anonymat.</strong> Ne publie jamais de noms complets,
                de numéros de téléphone, d&apos;adresses, ni d&apos;informations permettant d&apos;identifier
                une personne réelle.
              </p>
              <p>
                <strong>3. Contenu légal et sûr.</strong> Aucun contenu illégal, violent ou incitant à
                la mise en danger n&apos;est toléré. Utilise le bouton « Signaler » sous chaque histoire pour
                alerter la modération.
              </p>
              <p>
                <strong>4. Authenticité.</strong> Partage des histoires vraies ou des ressentis sincères
                en texte ou en vocal.
              </p>
            </div>
          </>
        )}

        {type === 'confidentialite' && (
          <>
            <h1 className="font-display text-[28px] font-extrabold text-[#0A0A0A] dark:text-white">
              Politique de confidentialité
            </h1>
            <div className="mt-5 space-y-4 text-[14.5px] leading-relaxed text-[#433A3F] dark:text-zinc-300">
              <p>
                <strong>Données locales.</strong> confess. fonctionne sans inscription obligatoire. Ton
                pseudo optionnel, ton thème (clair/nuit), tes réactions et tes histoires publiées sont
                stockés localement dans ton navigateur.
              </p>
              <p>
                <strong>Microphone.</strong> L&apos;accès au micro est demandé uniquement lorsque tu
                appuies sur « Enregistrer un vocal ». Aucun son n&apos;est capté en arrière-plan.
              </p>
              <p>
                <strong>Publicité & Cookies (AdSense).</strong> Des emplacements publicitaires réservés
                (marqués AD PLACEHOLDER) permettent de financer la plateforme tout en respectant le
                confort de lecture. Conformément au RGPD, un bandeau de consentement sera affiché lors
                de l&apos;activation de régies publicitaires tierces.
              </p>
            </div>
          </>
        )}

        {type === 'contact' && (
          <>
            <div className="inline-flex items-center gap-2 text-[#FF2E7A]">
              <Mail className="h-5 w-5" />
              <span className="text-[12px] font-extrabold uppercase tracking-wider">Support</span>
            </div>
            <h1 className="mt-2 font-display text-[28px] font-extrabold text-[#0A0A0A] dark:text-white">
              Contacter confess.
            </h1>
            <p className="mt-2 text-[14.5px] text-[#5C5157] dark:text-zinc-400">
              Une question, une demande de retrait, un partenariat ou une suggestion ? Écris-nous.
            </p>
            {sent ? (
              <div className="mt-6 flex items-center gap-3 rounded-[16px] bg-[#E8FAF2] p-4 text-[14px] font-semibold text-[#0C7A4D]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>Merci ! Ton message a bien été transmis à l&apos;équipe.</span>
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
                    onNotify('Message envoyé avec succès');
                  } catch {
                    setSubmitError(
                      "Impossible d'envoyer le message pour le moment. Réessaie dans un instant."
                    );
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
                  placeholder="Ton adresse e-mail"
                  className="w-full rounded-[14px] border border-[#EED8E3] bg-[#FFF9FB] px-4 py-3 text-[14px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none dark:border-white/15 dark:bg-[#0B090D] dark:text-white"
                />
                <textarea
                  required
                  rows={4}
                  maxLength={3000}
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  placeholder="Explique-nous comment nous pouvons t'aider..."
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
                  {submitting ? 'Envoi en cours...' : 'Envoyer le message'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export const Footer: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => (
  <footer className="mt-10 border-t border-[#F2E3EB] bg-white/70 pb-24 pt-7 md:pb-10 dark:border-white/10 dark:bg-[#0E0B12]">
    <div className="mx-auto flex max-w-[1260px] flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:text-left md:px-6">
      <div>
        <span className="font-display text-[17px] font-extrabold text-[#0A0A0A] dark:text-white">
          confess<span className="text-[#FF2E7A]">.</span>
        </span>
        <span className="ml-2 text-[12.5px] text-[#7A6B73] dark:text-zinc-400">
          Des histoires vraies. 100% anonymes.
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-5 text-[12.5px] font-semibold text-[#5C5157] dark:text-zinc-400">
        <button type="button" onClick={() => onNavigate('/regles')} className="hover:text-[#FF2E7A]">
          Règles de la communauté
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/confidentialite')}
          className="hover:text-[#FF2E7A]"
        >
          Confidentialité
        </button>
        <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-[#FF2E7A]">
          Contact
        </button>
        <a href="/sitemap.xml" className="hover:text-[#FF2E7A]">
          Sitemap
        </a>
      </div>
    </div>
  </footer>
);
