import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Flame,
  Heart,
  MessageCircle,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { CATEGORY_MAP, LanguageCode, ReactionType, Story } from '../types';
import { formatCompact } from '../utils/audio';
import {
  castStoryPollVoteInFirestore,
  fetchStoryPollCounts,
  StoryPollCounts,
} from '../services/pollService';
import {
  computePollPercentages,
  formatPollSummarySentence,
  getPollPromptForStory,
  PollChoice,
  readLocalPollVotes,
  readStoryCommentsCount,
  readTotalStoryReactions,
  saveLocalPollVote,
  splitStoryPreview,
} from '../utils/whatWouldYouDo';
import { ActionTutorialBubble } from './ActionTutorialBubble';
import {
  ACTION_TUTORIAL_COPY,
  ActionTutorialStep,
  markActionTutorialDone,
  recordFlameBirth,
} from '../utils/actionTutorial';

interface WhatWouldYouDoFeedProps {
  stories: Story[];
  lang: LanguageCode;
  likedReactions: Record<string, Partial<Record<ReactionType, boolean>>>;
  meTooIds: string[];
  onReact: (storyId: string, type: ReactionType) => void;
  onMeToo: (storyId: string) => void;
  onOpenDetail: (storyId: string) => void;
  onStoryRead: (storyId: string) => void;
  onVoteCast: (storyId: string, choice: PollChoice) => void;
  onOpenConfess: () => void;
  onExitToSite: () => void;
  onlineCount?: number;
  trendingIds?: Set<string>;
  latestEventText?: string | null;
  showTutorial?: boolean;
  onTutorialComplete?: () => void;
  onTutorialSkip?: () => void;
}

const CATEGORY_GLOW: Record<string, string> = {
  amour: 'rgba(255, 46, 122, 0.28)',
  famille: 'rgba(59, 130, 246, 0.24)',
  argent: 'rgba(22, 163, 74, 0.24)',
  triste: 'rgba(139, 92, 246, 0.26)',
  drole: 'rgba(249, 115, 22, 0.24)',
  secrets: 'rgba(20, 184, 166, 0.24)',
  nuit: 'rgba(79, 70, 229, 0.28)',
  travail: 'rgba(148, 163, 184, 0.22)',
};

export const WhatWouldYouDoFeed: React.FC<WhatWouldYouDoFeedProps> = ({
  stories,
  lang,
  likedReactions,
  meTooIds,
  onReact,
  onMeToo,
  onOpenDetail,
  onStoryRead,
  onVoteCast,
  onOpenConfess,
  onExitToSite,
  onlineCount = 1,
  trendingIds,
  latestEventText = null,
  showTutorial = false,
  onTutorialComplete,
  onTutorialSkip,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const tutorialTimerRef = useRef<number | null>(null);
  const fetchedPollIdsRef = useRef<Set<string>>(new Set());
  const readReportedRef = useRef<Set<string>>(new Set());

  const [activeIndex, setActiveIndex] = useState(0);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [userVotes, setUserVotes] = useState<Record<string, PollChoice>>(() => readLocalPollVotes());
  const [pollCountsMap, setPollCountsMap] = useState<Record<string, StoryPollCounts>>({});
  const [advancingFromId, setAdvancingFromId] = useState<string | null>(null);
  const [hasScrolledOnce, setHasScrolledOnce] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<ActionTutorialStep>(() =>
    showTutorial ? 1 : 'done'
  );
  const [flameAtTop, setFlameAtTop] = useState(false);
  const tutorialStepRef = useRef<ActionTutorialStep>(tutorialStep);
  tutorialStepRef.current = tutorialStep;

  const tutorialCopy = ACTION_TUTORIAL_COPY[lang] || ACTION_TUTORIAL_COPY.FR;
  const visibleStories = useMemo(() => stories.slice(0, 20), [stories]);

  const clearTutorialTimer = useCallback(() => {
    if (tutorialTimerRef.current !== null) {
      window.clearTimeout(tutorialTimerRef.current);
      tutorialTimerRef.current = null;
    }
  }, []);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setAdvancingFromId(null);
  }, []);

  const finishTutorial = useCallback(
    (skipped = false) => {
      clearTutorialTimer();
      markActionTutorialDone();
      tutorialStepRef.current = 'done';
      setTutorialStep('done');
      setFlameAtTop(false);
      if (skipped) {
        onTutorialSkip?.();
      } else {
        onTutorialComplete?.();
      }
    },
    [clearTutorialTimer, onTutorialComplete, onTutorialSkip]
  );

  const startTutorialStep4 = useCallback(
    (fromConfessCta = false) => {
      clearTutorialTimer();
      clearAutoAdvance();
      recordFlameBirth();
      markActionTutorialDone();
      setFlameAtTop(fromConfessCta);
      tutorialStepRef.current = 4;
      setTutorialStep(4);
      tutorialTimerRef.current = window.setTimeout(() => {
        finishTutorial(false);
      }, 4500);
    },
    [clearTutorialTimer, clearAutoAdvance, finishTutorial]
  );

  const startTutorialStep3 = useCallback(() => {
    clearTutorialTimer();
    clearAutoAdvance();
    tutorialStepRef.current = 3;
    setTutorialStep(3);
    // Keep total tutorial brisk even if the visitor pauses before clicking the bottom button
    tutorialTimerRef.current = window.setTimeout(() => {
      if (tutorialStepRef.current === 3) {
        startTutorialStep4(false);
      }
    }, 6500);
  }, [clearTutorialTimer, clearAutoAdvance, startTutorialStep4]);

  useEffect(() => {
    return () => {
      clearAutoAdvance();
      clearTutorialTimer();
    };
  }, [clearAutoAdvance, clearTutorialTimer]);

  // If the very first story has no hidden ending, jump straight to Step 2 (vote bubble)
  useEffect(() => {
    if (tutorialStep !== 1 || visibleStories.length === 0) return;
    const { ending } = splitStoryPreview(visibleStories[0].text);
    if (ending.length === 0) {
      tutorialStepRef.current = 2;
      setTutorialStep(2);
    }
  }, [tutorialStep, visibleStories]);

  const markStoryReadOnce = useCallback(
    (storyId: string) => {
      if (readReportedRef.current.has(storyId)) return;
      readReportedRef.current.add(storyId);
      onStoryRead(storyId);
    },
    [onStoryRead]
  );

  // Track which full-screen story is currently in view and fetch its real Firestore poll counts lazily
  useEffect(() => {
    const root = containerRef.current;
    if (!root || visibleStories.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number((entry.target as HTMLElement).dataset.index || '0');
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              if (idx > 0) setHasScrolledOnce(true);
            }
          }
        }
      },
      { root, threshold: [0.55, 0.8] }
    );

    slideRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [visibleStories.length]);

  // Lazy-fetch poll counts only for active + next slide (fast & read-light)
  useEffect(() => {
    const toFetch = [visibleStories[activeIndex], visibleStories[activeIndex + 1]].filter(
      (s): s is Story => Boolean(s) && !fetchedPollIdsRef.current.has(s.id)
    );
    if (toFetch.length === 0) return;

    for (const s of toFetch) {
      fetchedPollIdsRef.current.add(s.id);
      void fetchStoryPollCounts(s.id).then((counts) => {
        if (!counts) return;
        setPollCountsMap((prev) => {
          const existing = prev[s.id];
          if (existing && existing.countA + existing.countB > counts.countA + counts.countB) {
            return prev;
          }
          return { ...prev, [s.id]: counts };
        });
      });
    }
  }, [activeIndex, visibleStories]);

  // Mark story read gently once viewed for 1.8s
  useEffect(() => {
    const current = visibleStories[activeIndex];
    if (!current) return;
    const t = window.setTimeout(() => {
      markStoryReadOnce(current.id);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [activeIndex, visibleStories, markStoryReadOnce]);

  const scrollToSlide = useCallback(
    (targetIdx: number) => {
      clearAutoAdvance();
      const target = slideRefs.current[targetIdx];
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [clearAutoAdvance]
  );

  const handleReveal = useCallback(
    (storyId: string) => {
      setRevealedIds((prev) => {
        if (prev.has(storyId)) return prev;
        const next = new Set(prev);
        next.add(storyId);
        return next;
      });
      markStoryReadOnce(storyId);
      if (tutorialStepRef.current === 1) {
        tutorialStepRef.current = 2;
        setTutorialStep(2);
      }
    },
    [markStoryReadOnce]
  );

  const handleVote = useCallback(
    (story: Story, slideIdx: number, choice: PollChoice) => {
      if (userVotes[story.id]) return;
      clearAutoAdvance();

      // Immediate optimistic update so percentage bar animates with 0ms lag
      const nextVotes = saveLocalPollVote(story.id, choice);
      setUserVotes(nextVotes);
      setPollCountsMap((prev) => {
        const cur = prev[story.id] || { countA: 0, countB: 0 };
        return {
          ...prev,
          [story.id]: {
            countA: choice === 'A' ? cur.countA + 1 : cur.countA,
            countB: choice === 'B' ? cur.countB + 1 : cur.countB,
          },
        };
      });

      markStoryReadOnce(story.id);
      onVoteCast(story.id, choice);

      // Persist atomically in Firestore
      void castStoryPollVoteInFirestore(story.id, choice).then((serverCounts) => {
        if (!serverCounts) return;
        setPollCountsMap((prev) => ({
          ...prev,
          [story.id]: serverCounts,
        }));
      });

      // Validate tutorial step 2 immediately and hold auto-advance so steps 3 & 4 stay readable
      if (tutorialStepRef.current === 2) {
        startTutorialStep3();
        return;
      }

      if (tutorialStepRef.current !== 'done') {
        return;
      }

      // Automatically glide up to the next full-screen story after letting the visitor see the result
      if (slideIdx + 1 < visibleStories.length) {
        setAdvancingFromId(story.id);
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setAdvancingFromId(null);
          scrollToSlide(slideIdx + 1);
        }, 2300);
      }
    },
    [
      userVotes,
      clearAutoAdvance,
      markStoryReadOnce,
      onVoteCast,
      visibleStories.length,
      scrollToSlide,
      startTutorialStep3,
    ]
  );

  const handleExitWithTutorialCleanup = useCallback(() => {
    if (tutorialStepRef.current !== 'done') {
      finishTutorial(true);
    }
    onExitToSite();
  }, [finishTutorial, onExitToSite]);

  if (visibleStories.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 h-[100dvh] w-full bg-[#0B090D] text-white"
      role="region"
      aria-label={lang === 'EN' ? 'What would you have done?' : 'Tu aurais fait quoi ?'}
    >
      {/* Discreet floating top bar — no menu, no clutter, always skippable */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 bg-gradient-to-b from-[#0B090D]/90 via-[#0B090D]/45 to-transparent px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={handleExitWithTutorialCleanup}
          className="pointer-events-auto flex items-center gap-2 transition-opacity hover:opacity-85"
          aria-label="confess."
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-[10px_10px_10px_3px] bg-pink-gradient text-[13px] font-black leading-none text-white shadow-pink-btn">
            “
          </span>
          <span className="font-display text-[19px] font-extrabold tracking-[-0.04em] text-white">
            confess<span className="text-[#FF2E7A]">.</span>
          </span>
        </button>

        <div className="flex items-center gap-2" aria-hidden="true">
          {onlineCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-zinc-200">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF2E7A] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FF2E7A]" />
              </span>
              <span className="tabular-nums">{onlineCount}</span>
              <span className="hidden text-zinc-400 sm:inline">
                {lang === 'EN' ? 'online' : 'en ligne'}
              </span>
            </span>
          )}
          <span className="h-3 w-px bg-white/15" />
          <div className="flex items-center gap-1">
            {activeIndex < 3 ? (
              [0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    dot === activeIndex
                      ? 'w-5 bg-[#FF2E7A]'
                      : dot < activeIndex
                        ? 'w-2.5 bg-white/55'
                        : 'w-2.5 bg-white/20'
                  }`}
                />
              ))
            ) : (
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400">
                {lang === 'EN' ? 'Vote' : 'Vote'}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleExitWithTutorialCleanup}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[12.5px] font-bold text-white backdrop-blur-md transition-colors hover:border-[#FF2E7A] hover:bg-[#FF2E7A]/20"
        >
          <span>{tutorialCopy.skipLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </header>

      {/* Vertical TikTok-style full-screen snap feed */}
      <div
        ref={containerRef}
        onTouchStart={clearAutoAdvance}
        onWheel={clearAutoAdvance}
        className="no-scrollbar h-[100dvh] w-full snap-y snap-mandatory overflow-y-scroll overscroll-y-contain"
      >
        {visibleStories.map((story, idx) => {
          const catMeta = CATEGORY_MAP[story.category];
          const glow = CATEGORY_GLOW[story.category] || CATEGORY_GLOW.amour;
          const { opening, ending } = splitStoryPreview(story.text);
          const isRevealed = revealedIds.has(story.id) || ending.length === 0;
          const userChoice = userVotes[story.id] || null;
          const prompt = getPollPromptForStory(story, lang);
          const counts = pollCountsMap[story.id] || { countA: 0, countB: 0 };
          const { pctA, pctB, total } = computePollPercentages(counts.countA, counts.countB);
          const isLiked = Boolean(likedReactions[story.id]?.love);
          const isMeToo = meTooIds.includes(story.id);
          const totalReactions = readTotalStoryReactions(story);
          const commentsCount = readStoryCommentsCount(story);
          const hasNext = idx + 1 < visibleStories.length;

          return (
            <section
              key={story.id}
              data-index={idx}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              className="relative flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-between overflow-hidden px-5 pt-[66px] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8"
            >
              {/* Subtle atmospheric category glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-24 h-72 w-72 rounded-full blur-[90px]"
                style={{ background: glow }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#FF2E7A]/12 blur-[90px]"
              />

              {/* Centered story stage */}
              <div className="relative mx-auto flex min-h-0 w-full max-w-[620px] flex-1 flex-col justify-center overflow-y-auto no-scrollbar py-2">
                {/* Category + Meta + Trending flame */}
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold tracking-wide ${catMeta?.badgeClasses || 'bg-[#FF2E7A] text-white'}`}
                  >
                    {catMeta?.emoji && <span aria-hidden="true">{catMeta.emoji}</span>}
                    <span>{catMeta?.badgeText || story.category.toUpperCase()}</span>
                  </span>
                  {trendingIds?.has(story.id) && (
                    <span className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#FF8BB4]">
                      <Flame className="h-3.5 w-3.5 text-[#FF2E7A]" aria-hidden="true" />
                      <span>{lang === 'EN' ? 'Trending' : 'Tendance'}</span>
                    </span>
                  )}
                  <span className="text-[12px] font-medium text-zinc-400">
                    {story.author} · {story.createdAtLabel}
                  </span>
                </div>
                {latestEventText && idx === activeIndex && (
                  <p className="mb-2 truncate text-[11.5px] font-medium text-zinc-400">
                    {latestEventText}
                  </p>
                )}

                {/* HUGE title */}
                <h1 className="font-display text-[clamp(1.65rem,6.4vw,2.65rem)] font-extrabold leading-[1.07] tracking-[-0.03em] text-white">
                  {story.title}
                </h1>

                {/* Opening text + Blurred ending teaser with smooth blur-to-clear reveal */}
                <div className="relative mt-4 sm:mt-5">
                  <p className="text-[15.5px] leading-[1.6] text-zinc-100 whitespace-pre-line sm:text-[17px]">
                    {opening}
                  </p>

                  {ending && (
                    <div className="relative mt-1.5 overflow-hidden rounded-b-xl">
                      <p
                        aria-hidden={!isRevealed}
                        className={`whitespace-pre-line text-[15.5px] leading-[1.6] transition-all duration-700 ease-out sm:text-[17px] ${
                          isRevealed
                            ? 'select-text text-zinc-100 opacity-100 blur-0'
                            : 'pointer-events-none max-h-[112px] select-none overflow-hidden text-zinc-300/80 opacity-80 blur-[7px]'
                        }`}
                      >
                        {ending}
                      </p>
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#0B090D]/60 to-[#0B090D] transition-opacity duration-700 ease-out ${
                          isRevealed ? 'opacity-0' : 'opacity-100'
                        }`}
                      />
                    </div>
                  )}
                </div>

                {/* Before reveal: 2 primary buttons */}
                {!isRevealed ? (
                  <div className="mt-5 grid grid-cols-1 items-start gap-2.5 sm:mt-6 sm:grid-cols-[1.35fr_1fr]">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => handleReveal(story.id)}
                        className="bg-pink-gradient shadow-pink-btn inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-extrabold text-white transition-transform hover:scale-[1.015] active:scale-[0.97]"
                      >
                        <span>{lang === 'EN' ? 'Read the rest' : 'Je lis la suite'}</span>
                        <ChevronDown className="h-4.5 w-4.5" />
                      </button>

                      {idx === 0 && tutorialStep === 1 && (
                        <ActionTutorialBubble
                          text={tutorialCopy.step1}
                          pointer="up"
                          handDirection="up"
                          stepIndex={1}
                          className="mt-2.5"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onMeToo(story.id)}
                      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border px-5 py-3.5 text-[14.5px] font-bold transition-all active:scale-[0.97] ${
                        isMeToo
                          ? 'border-[#FF2E7A] bg-[#FF2E7A]/20 text-[#FF8BB4]'
                          : 'border-white/20 bg-white/[0.07] text-white hover:border-white/40 hover:bg-white/[0.12]'
                      }`}
                    >
                      <span>{lang === 'EN' ? 'Me too' : 'Moi aussi'}</span>
                      <span className="tabular-nums opacity-85">
                        {formatCompact(story.meTooCount)}
                      </span>
                    </button>
                  </div>
                ) : (
                  /* After reveal: inline 2-choice dilemma poll + animated percentage results */
                  <div className="animate-fade-up mt-5 rounded-[22px] border border-white/12 bg-white/[0.05] p-4 backdrop-blur-md sm:mt-6 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#FF6B9D]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{prompt.question}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onMeToo(story.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                          isMeToo
                            ? 'bg-[#FF2E7A] text-white'
                            : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                        }`}
                      >
                        <span>{lang === 'EN' ? 'Me too' : 'Moi aussi'}</span>
                        <span className="tabular-nums">{formatCompact(story.meTooCount)}</span>
                      </button>
                    </div>

                    {!userChoice ? (
                      <div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => handleVote(story, idx, 'A')}
                            className="group min-h-[52px] rounded-[16px] border border-white/20 bg-white/[0.08] px-4 py-3 text-center font-display text-[15px] font-extrabold text-white transition-all hover:border-[#FF2E7A] hover:bg-[#FF2E7A]/20 active:scale-[0.97]"
                          >
                            {prompt.optionA}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVote(story, idx, 'B')}
                            className="group min-h-[52px] rounded-[16px] border border-white/20 bg-white/[0.08] px-4 py-3 text-center font-display text-[15px] font-extrabold text-white transition-all hover:border-[#FF2E7A] hover:bg-[#FF2E7A]/20 active:scale-[0.97]"
                          >
                            {prompt.optionB}
                          </button>
                        </div>

                        {idx === 0 && tutorialStep === 2 && (
                          <ActionTutorialBubble
                            text={tutorialCopy.step2}
                            pointer="up"
                            handDirection="up"
                            stepIndex={2}
                            className="mt-3"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="font-display text-[17px] font-extrabold leading-snug text-white sm:text-[18.5px]">
                          {formatPollSummarySentence(prompt, counts, userChoice, lang)}
                        </p>

                        <div className="space-y-2">
                          {/* Option A Bar */}
                          <div className="relative overflow-hidden rounded-[14px] border border-white/10 bg-white/[0.06] px-3.5 py-2.5">
                            <div
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out ${
                                userChoice === 'A'
                                  ? 'bg-gradient-to-r from-[#FF2E7A]/70 to-[#FF6B9D]/45'
                                  : 'bg-white/15'
                              }`}
                              style={{ width: `${pctA}%` }}
                            />
                            <div className="relative flex items-center justify-between gap-2 text-[13.5px] font-bold">
                              <span className="truncate text-white">
                                {prompt.optionA}
                                {userChoice === 'A' ? ' ✓' : ''}
                              </span>
                              <span className="shrink-0 tabular-nums text-white">{pctA}%</span>
                            </div>
                          </div>

                          {/* Option B Bar */}
                          <div className="relative overflow-hidden rounded-[14px] border border-white/10 bg-white/[0.06] px-3.5 py-2.5">
                            <div
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out ${
                                userChoice === 'B'
                                  ? 'bg-gradient-to-r from-[#FF2E7A]/70 to-[#FF6B9D]/45'
                                  : 'bg-white/15'
                              }`}
                              style={{ width: `${pctB}%` }}
                            />
                            <div className="relative flex items-center justify-between gap-2 text-[13.5px] font-bold">
                              <span className="truncate text-white">
                                {prompt.optionB}
                                {userChoice === 'B' ? ' ✓' : ''}
                              </span>
                              <span className="shrink-0 tabular-nums text-white">{pctB}%</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            clearAutoAdvance();
                            if (tutorialStepRef.current === 3) {
                              startTutorialStep4(true);
                            }
                            onOpenConfess();
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-[14px] border border-[#FF2E7A]/40 bg-[#FF2E7A]/12 px-3.5 py-2.5 text-[12.5px] font-bold text-[#FF8BB4] transition-colors hover:bg-[#FF2E7A]/22 hover:text-white active:scale-[0.98]"
                        >
                          <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'EN'
                              ? 'Has this happened to you? Share anonymously'
                              : 'Et toi, ça t’est déjà arrivé ? Raconte en anonyme'}
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[12px] text-zinc-400">
                          <span className="tabular-nums">
                            {total} {total > 1 ? 'votes' : 'vote'}
                          </span>
                          {hasNext ? (
                            <button
                              type="button"
                              onClick={() => scrollToSlide(idx + 1)}
                              className="inline-flex items-center gap-1 font-bold text-[#FF8BB4] transition-colors hover:text-white"
                            >
                              <span>
                                {advancingFromId === story.id
                                  ? lang === 'EN'
                                    ? 'Next story coming up…'
                                    : 'Histoire suivante…'
                                  : lang === 'EN'
                                    ? 'Next story'
                                    : 'Suivante'}
                              </span>
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onExitToSite}
                              className="inline-flex items-center gap-1 font-bold text-[#FF8BB4] hover:text-white"
                            >
                              <span>{lang === 'EN' ? 'Explore all stories' : 'Voir tout le fil'}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom engagement counters visible on EVERY story */}
              <footer className="relative mx-auto flex w-full max-w-[620px] items-center justify-between gap-3 border-t border-white/10 pt-3">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onReact(story.id, 'love')}
                    className={`inline-flex items-center gap-1.5 text-[13.5px] font-bold transition-transform active:scale-90 ${
                      isLiked ? 'text-[#FF2E7A]' : 'text-zinc-200 hover:text-[#FF8BB4]'
                    }`}
                    aria-label={lang === 'EN' ? 'Reactions' : 'Réactions'}
                  >
                    <Heart
                      className={`h-4.5 w-4.5 ${isLiked ? 'fill-[#FF2E7A] text-[#FF2E7A]' : ''}`}
                    />
                    <span className="tabular-nums">{formatCompact(totalReactions)}</span>
                    <span className="hidden text-[12px] font-medium text-zinc-400 sm:inline">
                      {lang === 'EN' ? 'reactions' : 'réactions'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDetail(story.id)}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-zinc-200 transition-colors hover:text-white"
                    aria-label={lang === 'EN' ? 'Comments' : 'Commentaires'}
                  >
                    <MessageCircle className="h-4.5 w-4.5" />
                    <span className="tabular-nums">{formatCompact(commentsCount)}</span>
                    <span className="hidden text-[12px] font-medium text-zinc-400 sm:inline">
                      {lang === 'EN' ? 'comments' : 'commentaires'}
                    </span>
                  </button>
                </div>

                {idx === 0 && !hasScrolledOnce && hasNext ? (
                  <button
                    type="button"
                    onClick={() => scrollToSlide(1)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-zinc-400 transition-colors hover:text-white"
                  >
                    <span>{lang === 'EN' ? 'Swipe up' : 'Glisse'}</span>
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                  </button>
                ) : hasNext ? (
                  <button
                    type="button"
                    onClick={() => scrollToSlide(idx + 1)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-zinc-400 transition-colors hover:text-white"
                  >
                    <span>{lang === 'EN' ? 'Next' : 'Suivante'}</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onExitToSite}
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#FF8BB4] hover:text-white"
                  >
                    <span>{lang === 'EN' ? 'Full feed' : 'Tout voir'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </footer>
            </section>
          );
        })}
      </div>

      {/* Step 4 floating flame card (elevated above modal if triggered from "Raconte ton secret") */}
      {tutorialStep === 4 && flameAtTop && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[80] flex justify-center px-4">
          <ActionTutorialBubble
            text={tutorialCopy.step4}
            pointer="none"
            showFlame
            stepIndex={4}
            actionLabel={tutorialCopy.finishLabel}
            onAction={() => finishTutorial(false)}
          />
        </div>
      )}

      {/* Fixed compact bottom CTA always visible during arrival experience */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(3.6rem,calc(env(safe-area-inset-bottom)+3.25rem))] z-50 flex flex-col items-center gap-2 px-4 sm:bottom-5">
        {tutorialStep === 3 && (
          <ActionTutorialBubble
            text={tutorialCopy.step3}
            pointer="down"
            handDirection="down"
            stepIndex={3}
            actionLabel={tutorialCopy.nextLabel}
            onAction={() => startTutorialStep4(false)}
          />
        )}
        {tutorialStep === 4 && !flameAtTop && (
          <ActionTutorialBubble
            text={tutorialCopy.step4}
            pointer="none"
            showFlame
            stepIndex={4}
            actionLabel={tutorialCopy.finishLabel}
            onAction={() => finishTutorial(false)}
          />
        )}
        <button
          type="button"
          onClick={() => {
            clearAutoAdvance();
            if (tutorialStepRef.current === 3) {
              startTutorialStep4(true);
            }
            onOpenConfess();
          }}
          className="pointer-events-auto bg-pink-gradient shadow-pink-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-[12.5px] font-extrabold text-white transition-transform hover:scale-[1.03] active:scale-[0.96]"
        >
          <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{lang === 'EN' ? 'Share your secret' : 'Raconte ton secret'}</span>
        </button>
      </div>
    </div>
  );
};
