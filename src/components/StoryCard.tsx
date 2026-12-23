import React, { useEffect, useRef, useState } from 'react';
import {
  EyeOff,
  Flag,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Send,
  Share2,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { CATEGORY_MAP, LANGUAGE_META, ReactionType, Story } from '../types';
import { formatDuration } from '../utils/audio';
import { DetectedEmotion, EMOTION_BADGE_STYLES, EMOTION_LABELS } from '../utils/classifier';
import { Waveform } from './Waveform';

interface StoryCardProps {
  story: Story;
  isPlaying: boolean;
  progress: number;
  elapsed: number;
  userReactions: Partial<Record<ReactionType, boolean>>;
  isMeToo: boolean;
  isReported: boolean;
  defaultExpanded?: boolean;
  hideInlineComments?: boolean;
  reasonBadge?: string;
  onTogglePlay: (story: Story) => void;
  onSeek: (story: Story, ratio: number) => void;
  onReact: (storyId: string, type: ReactionType) => void;
  onMeToo: (storyId: string) => void;
  onAddComment: (storyId: string, text: string) => void;
  onLoadComments?: (storyId: string) => void;
  onReport: (storyId: string) => void;
  onNotInterested?: (story: Story) => void;
  onShare: (story: Story) => void;
  onOpenDetail: (storyId: string) => void;
  onMarkRead: (storyId: string) => void;
  onStoryDwell?: (story: Story, durationMs: number, interacted: boolean) => void;
  onStoryFullRead?: (story: Story) => void;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  story,
  isPlaying,
  progress,
  elapsed,
  userReactions,
  isMeToo,
  isReported,
  defaultExpanded = false,
  hideInlineComments = false,
  reasonBadge,
  onTogglePlay,
  onSeek,
  onReact,
  onMeToo,
  onAddComment,
  onLoadComments,
  onReport,
  onNotInterested,
  onShare,
  onOpenDetail,
  onMarkRead,
  onStoryDwell,
  onStoryFullRead,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [showComments, setShowComments] = useState(defaultExpanded);
  const [commentText, setCommentText] = useState('');
  const [poppedKey, setPoppedKey] = useState<string | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);
  const visibleSinceRef = useRef<number | null>(null);
  const interactedRef = useRef(false);
  const dwellReportedRef = useRef(false);
  const longDwellTimerRef = useRef<number | null>(null);

  // Track viewport dwell time (<3s fast scroll vs >30s engaged read)
  useEffect(() => {
    if (!onStoryDwell || defaultExpanded) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          if (visibleSinceRef.current === null) {
            visibleSinceRef.current = Date.now();
          }
          if (!dwellReportedRef.current && longDwellTimerRef.current === null) {
            longDwellTimerRef.current = window.setTimeout(() => {
              if (!dwellReportedRef.current) {
                dwellReportedRef.current = true;
                onStoryDwell(story, 30000, interactedRef.current);
              }
              longDwellTimerRef.current = null;
            }, 30000);
          }
        } else {
          if (longDwellTimerRef.current !== null) {
            window.clearTimeout(longDwellTimerRef.current);
            longDwellTimerRef.current = null;
          }
          if (visibleSinceRef.current !== null && !dwellReportedRef.current) {
            const elapsedMs = Date.now() - visibleSinceRef.current;
            visibleSinceRef.current = null;
            if (elapsedMs >= 500 && elapsedMs < 3000 && !interactedRef.current) {
              dwellReportedRef.current = true;
              onStoryDwell(story, elapsedMs, false);
            } else if (elapsedMs >= 30000) {
              dwellReportedRef.current = true;
              onStoryDwell(story, elapsedMs, interactedRef.current);
            }
          }
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (longDwellTimerRef.current !== null) {
        window.clearTimeout(longDwellTimerRef.current);
        longDwellTimerRef.current = null;
      }
    };
  }, [onStoryDwell, defaultExpanded, story]);

  const cat = CATEGORY_MAP[story.category];
  const langInfo = LANGUAGE_META[story.lang];
  const isLong = story.text.length > 175;
  const duration = story.audioDurationSec || 32;

  const triggerPop = (key: string) => {
    setPoppedKey(key);
    window.setTimeout(() => setPoppedKey((prev) => (prev === key ? null : prev)), 380);
  };

  const handleReactClick = (type: ReactionType) => {
    interactedRef.current = true;
    triggerPop(type);
    onReact(story.id, type);
  };

  const handleMeTooClick = () => {
    interactedRef.current = true;
    triggerPop('metoo');
    onMeToo(story.id);
  };

  const handleExpandToggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next) {
      interactedRef.current = true;
      onMarkRead(story.id);
      if (onStoryFullRead) onStoryFullRead(story);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean) return;
    interactedRef.current = true;
    onAddComment(story.id, clean);
    setCommentText('');
  };

  const reactionButtons: Array<{ type: ReactionType; emoji: string; count: number; label: string }> = [
    { type: 'love', emoji: '❤️', count: story.reactions.love, label: "J'aime" },
    { type: 'laugh', emoji: '😂', count: story.reactions.laugh, label: 'Drôle' },
    { type: 'sad', emoji: '😢', count: story.reactions.sad, label: 'Triste' },
    { type: 'hug', emoji: '👥', count: story.reactions.hug, label: 'Soutien' },
  ];

  return (
    <article
      ref={cardRef}
      id={`story-${story.id}`}
      dir={langInfo.dir === 'rtl' ? 'rtl' : 'ltr'}
      className="animate-fade-up rounded-[18px] border border-[#F3E4EC] bg-white p-3.5 shadow-pink-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_-14px_rgba(255,46,122,0.2)] sm:rounded-[20px] sm:p-5 dark:border-white/10 dark:bg-[#141018]"
    >
      {/* Subtle transparent recommendation badge */}
      {reasonBadge && (
        <div
          dir="ltr"
          className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-[#D01057] sm:mb-2.5 sm:text-[11px] dark:text-[#FF8BB4]"
        >
          <Sparkles className="h-3 w-3 shrink-0" />
          <span>{reasonBadge}</span>
        </div>
      )}

      {/* Top row: Category badge + Emotion badge + timestamp • lang + share */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold tracking-[0.06em] ${cat.badgeClasses} ${cat.darkBadgeClasses}`}
          >
            {cat.badgeText}
          </span>
          {(() => {
            const rawEmotion = story.emotion as DetectedEmotion | undefined;
            if (!rawEmotion || rawEmotion === 'neutre' || !EMOTION_BADGE_STYLES[rawEmotion]) {
              return null;
            }
            const emoStyle = EMOTION_BADGE_STYLES[rawEmotion];
            return (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${emoStyle.classes}`}
              >
                <span aria-hidden="true">{emoStyle.emoji}</span>
                <span>{EMOTION_LABELS[rawEmotion]}</span>
              </span>
            );
          })()}
          <span className="text-[12px] font-medium text-[#6B5F66] dark:text-zinc-400">
            {story.createdAtLabel} • {story.lang}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            interactedRef.current = true;
            onShare(story);
          }}
          aria-label="Partager l'histoire"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6B5F66] transition-colors hover:bg-[#FFF0F6] hover:text-[#D01057] active:scale-95 sm:h-8 sm:w-8 dark:text-zinc-400 dark:hover:bg-white/10"
        >
          <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
        </button>
      </div>

      {/* Author + Story Content */}
      <div className="mt-2.5 flex items-start gap-2.5 sm:mt-3.5 sm:gap-3.5">
        <div
          style={{ background: story.avatarGradient }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm ring-2 ring-[#FFF5F9] sm:h-11 sm:w-11 dark:ring-white/10"
          aria-hidden="true"
        >
          {story.isAnonymous ? (
            <UserRound className="h-4 w-4 sm:h-5 sm:w-5" />
          ) : (
            <span className="font-display text-[13px] font-extrabold sm:text-[15px]">
              {story.author.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[13px] font-bold text-[#0A0A0A] sm:text-[13.5px] dark:text-white">
              {story.author}
            </span>
            {story.isUserCreated && (
              <span className="text-[10.5px] font-semibold text-[#D01057] sm:text-[11px] dark:text-[#FF8BB4]">
                Ta confession
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onMarkRead(story.id);
              onOpenDetail(story.id);
            }}
            className="mt-0.5 block text-left font-display text-[14.5px] font-bold leading-snug text-[#0A0A0A] transition-colors hover:text-[#D01057] sm:mt-1 sm:text-[15.5px] dark:text-zinc-100 dark:hover:text-[#FF6B9D]"
          >
            {story.title}
          </button>

          <p
            className={`mt-1 text-[13.5px] leading-[1.48] text-[#2F282C] sm:mt-1.5 sm:text-[14.5px] sm:leading-[1.6] dark:text-zinc-300 ${
              expanded ? '' : 'line-clamp-3'
            }`}
          >
            {story.text}
          </p>

          {isLong && !defaultExpanded && (
            <button
              type="button"
              onClick={handleExpandToggle}
              className="mt-1 text-[12px] font-bold text-[#D01057] hover:underline sm:mt-1.5 sm:text-[13px] dark:text-[#FF8BB4]"
            >
              {expanded ? 'Réduire' : 'Lire la suite'}
            </button>
          )}

          {(() => {
            const subCat = story.sousCategorie || story.subCategory;
            const mainCat = story.categorie || story.detectedCategory;
            const showSub = Boolean(subCat && subCat !== mainCat);
            const showTags = Boolean(story.tags && story.tags.length > 0);
            if (!showSub && !showTags) return null;
            return (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-[#6B5F66] sm:mt-2 sm:gap-x-2.5 sm:text-[11.5px] dark:text-zinc-400">
                {showSub && (
                  <span className="font-semibold text-[#5C5157] dark:text-zinc-300">
                    {subCat}
                  </span>
                )}
                {showTags && (
                  <span className="text-[#6B5F66] dark:text-zinc-400">
                    {story.tags!.map((t) => `#${t}`).join(' ')}
                  </span>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Optional Embedded Vocal Player (compact on mobile) */}
      {story.isAudio && (
        <div
          dir="ltr"
          className="mt-2.5 flex items-center gap-2 rounded-[12px] border border-[#F5E4EC] bg-[#FFF8FB] px-2 py-1.5 sm:mt-4 sm:gap-3 sm:rounded-[16px] sm:px-3 sm:py-2.5 dark:border-white/10 dark:bg-[#1C1622]"
        >
          <button
            type="button"
            onClick={() => {
              onMarkRead(story.id);
              onTogglePlay(story);
            }}
            aria-label={isPlaying ? 'Pause' : 'Écouter le vocal'}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95 sm:h-10 sm:w-10 ${
              isPlaying
                ? 'bg-pink-gradient text-white shadow-pink-btn'
                : 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
            }`}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
            ) : (
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <Waveform
              bars={story.waveform || []}
              progress={progress}
              isPlaying={isPlaying}
              onSeek={(ratio) => onSeek(story, ratio)}
              variant="light"
              height={20}
              maxBars={40}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1 text-[11px] font-semibold tabular-nums text-[#5D5158] sm:gap-1.5 sm:text-[12px] dark:text-zinc-300">
            <span>{isPlaying ? formatDuration(elapsed) : formatDuration(duration)}</span>
            <Mic className="h-3 w-3 text-[#FF2E7A] sm:h-3.5 sm:w-3.5" />
          </div>
        </div>
      )}

      {/* Reactions + Dominant Pink "Moi aussi" Button — aligned on 1 crisp row on mobile */}
      <div
        dir="ltr"
        className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F6EAF0] pt-2.5 sm:mt-4 sm:flex-wrap sm:gap-2.5 sm:pt-3.5 dark:border-white/10"
      >
        <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto sm:flex-wrap sm:gap-2 sm:overflow-visible">
          {reactionButtons.map((btn) => {
            const active = !!userReactions[btn.type];
            const popping = poppedKey === btn.type;
            return (
              <button
                key={btn.type}
                type="button"
                onClick={() => handleReactClick(btn.type)}
                aria-label={`${btn.label} (${btn.count})`}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-semibold tabular-nums transition-all active:scale-95 sm:h-9 sm:px-2.5 sm:text-[12.5px] ${
                  active
                    ? 'bg-[#FFE6F0] text-[#D8155E] ring-1 ring-[#FF2E7A]/40 dark:bg-[#3F1629] dark:text-[#FF8BB4]'
                    : 'bg-[#FAF3F6] text-[#4E4449] hover:bg-[#FFEBF3] dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10'
                }`}
              >
                <span className={`text-[13px] leading-none sm:text-[14px] ${popping ? 'animate-pop' : ''}`}>
                  {btn.emoji}
                </span>
                <span>{btn.count}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              const next = !showComments;
              setShowComments(next);
              if (next && onLoadComments) onLoadComments(story.id);
            }}
            aria-label="Commentaires"
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-semibold tabular-nums transition-all active:scale-95 sm:h-9 sm:px-2.5 sm:text-[12.5px] ${
              showComments
                ? 'bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]'
                : 'bg-[#FAF3F6] text-[#4E4449] hover:bg-[#FFEBF3] dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10'
            }`}
          >
            <MessageCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>{story.commentsCount ?? story.comments.length}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleMeTooClick}
          className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[11.5px] font-bold transition-all active:scale-95 sm:h-9 sm:gap-1.5 sm:px-4 sm:text-[12.5px] ${
            poppedKey === 'metoo' ? 'animate-pop' : ''
          } ${
            isMeToo
              ? 'bg-pink-gradient text-white shadow-pink-btn'
              : 'bg-pink-gradient text-white opacity-95 shadow-pink-btn hover:opacity-100 hover:scale-[1.02]'
          }`}
        >
          <span>{isMeToo ? 'Moi aussi ✓' : 'Moi aussi'}</span>
          <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums sm:text-[11px]">
            {story.meTooCount}
          </span>
        </button>
      </div>

      {/* Footer Meta */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5F66] sm:mt-2.5 sm:text-[11.5px] dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <span>• Lecture {story.readTimeMinutes} min</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              interactedRef.current = true;
              onOpenDetail(story.id);
            }}
            className="hover:text-[#D01057] hover:underline dark:hover:text-[#FF8BB4]"
          >
            Ouvrir la page
          </button>
        </div>

        <div className="flex items-center gap-3">
          {onNotInterested && (
            <button
              type="button"
              onClick={() => {
                interactedRef.current = true;
                onNotInterested(story);
              }}
              aria-label="Pas intéressé"
              className="inline-flex items-center gap-1 hover:text-[#0A0A0A] dark:hover:text-zinc-200"
            >
              <EyeOff className="h-3 w-3" />
              <span>Pas intéressé</span>
            </button>
          )}
          <button
            type="button"
            disabled={isReported}
            onClick={() => {
              interactedRef.current = true;
              onReport(story.id);
            }}
            className="inline-flex items-center gap-1 hover:text-[#D01057] disabled:opacity-50 dark:hover:text-[#FF8BB4]"
          >
            <Flag className="h-3 w-3" />
            <span>{isReported ? 'Signalé' : 'Signaler'}</span>
          </button>
        </div>
      </div>

      {/* Inline Expandable Comments */}
      {showComments && !hideInlineComments && (
        <div
          dir="ltr"
          className="mt-3.5 space-y-2.5 border-t border-[#F4E6ED] pt-3.5 dark:border-white/10"
        >
          {story.comments.length === 0 ? (
            <p className="text-[12.5px] text-[#6B5F66] dark:text-zinc-400">
              Aucune réponse pour l&apos;instant. Envoie un mot bienveillant anonymement.
            </p>
          ) : (
            <div className="space-y-2">
              {story.comments.map((comment) => (
                <div
                  key={comment.id}
                  className="flex items-start gap-2.5 rounded-[14px] bg-[#FFF8FB] px-3 py-2.5 dark:bg-white/[0.04]"
                >
                  <span
                    style={{ background: comment.avatarGradient }}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  >
                    {comment.author.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11.5px]">
                      <span className="font-bold text-[#0A0A0A] dark:text-zinc-100">
                        {comment.author}
                      </span>
                      <span className="text-[#6B5F66] dark:text-zinc-400">
                        {comment.createdAtLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-[#342C31] dark:text-zinc-300">
                      {comment.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Répondre avec bienveillance (anonyme)..."
              className="min-w-0 flex-1 rounded-full border border-[#ECD8E2] bg-white px-3.5 py-2.5 text-[16px] text-[#0A0A0A] placeholder:text-[#6B5F66] focus:border-[#FF2E7A] focus:outline-none sm:py-2 sm:text-[13px] dark:border-white/15 dark:bg-[#0B090D] dark:text-white dark:placeholder:text-zinc-500"
            />
            <button
              type="submit"
              aria-label="Envoyer le commentaire"
              className="bg-pink-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition-transform hover:scale-105 active:scale-95 sm:h-9 sm:w-9"
            >
              <Send className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
};
