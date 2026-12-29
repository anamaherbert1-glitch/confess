import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { MapPin, PenLine, Search, Sparkles, X } from 'lucide-react';
import { AdPlaceholder, PageAdConfig } from './components/AdPlaceholder';
import { ConfessLoader } from './components/ConfessLoader';
import { DailyChallengeCard } from './components/DailyChallengeCard';
import { ErrorPage } from './components/ErrorPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LivePulseStrip } from './components/LivePulseStrip';
import { MobileNav } from './components/MobileNav';
import { Sidebar } from './components/Sidebar';
import { StoryCard } from './components/StoryCard';
import {
  FirstConfessionBar,
  FirstConfessionInFeedCard,
  FirstConfessionPopup,
} from './components/FirstConfessionPrompt';
import { WhatWouldYouDoFeed } from './components/WhatWouldYouDoFeed';
import { INITIAL_STORIES } from './data/stories';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  checkIsUserBanned,
  markUserOffline,
  resetDeviceId,
  trackAnalyticsEvent,
  updateUserPresence,
} from './services/adminService';
import {
  DEFAULT_SITE_CONFIG,
  SiteConfig,
  subscribeSiteConfig,
} from './services/siteConfigService';
import {
  addCommentInFirestore,
  createStoryInFirestore,
  deleteCommentInFirestore,
  fetchStoriesPage,
  fetchStoryById,
  fetchStoryComments,
  fetchUserReactionTypesForStory,
  incrementStoryView,
  loadUserProfileFromFirestore,
  registerUserInFirestore,
  reportStoryInFirestore,
  saveUserProfileInFirestore,
  saveUserTasteInFirestore,
  subscribeLatestStories,
  toggleReactionInFirestore,
} from './services/storiesService';
import { fetchActuBySlug, subscribePublishedActus } from './services/actusService';
import {
  createStoryAlertOnPublish,
  enableWebPushNotifications,
  getNotificationPermissionState,
  isStoryFollowed as checkIsStoryFollowed,
  markNotificationIdsSeen,
  PushCampaignDoc,
  readLocalFollows,
  readSeenNotificationIds,
  registerPushServiceWorker,
  showLocalNotification,
  StoryAlertDoc,
  subscribeMySubscriptions,
  subscribePushCampaigns,
  subscribeRecentStoryAlerts,
  subscribeToStoryAuthor,
  unsubscribeFromStoryAuthor,
} from './services/pushService';
import {
  buildInboxItems,
  NotificationInboxItem,
} from './components/NotificationBell';
import {
  doesAlertMatchSubscriptions,
  FollowSubscriptionDoc,
} from './utils/pushAudience';
import {
  emitLiveEvent,
  emitStoryNotification,
  ensureVisitorSecretCode,
  formatLiveEventMessage,
  LiveEventDoc,
  markStoryNotificationsRead,
  pingOnlinePresence,
  recoverStoriesBySecretCode,
  StoryNotificationDoc,
  subscribeLiveEvents,
  subscribeLiveOnlineCount,
  subscribeMyPublishedStories,
  subscribeStoryNotifications,
  subscribeStoryPollsMap,
  syncSecretCodeStories,
} from './services/loopService';
import { fetchStoryPollCounts, StoryPollCounts } from './services/pollService';
import { DailyChallenge, getDailyChallenge } from './utils/dailyChallenge';
import {
  formatReturnBannerText,
  generateSecretCode,
  readAndBumpLastVisitAt,
  readRecoveredStoryIds,
  readStoredSecretCode,
  saveStoredSecretCode,
} from './utils/secretIdentity';
import {
  ActuArticle,
  AppRoute,
  AVATAR_GRADIENTS,
  CATEGORIES,
  CategoryId,
  LANGUAGE_META,
  LanguageCode,
  ReactionType,
  Story,
  StoryCategory,
  ToastItem,
  UserProfile,
} from './types';
import { trackGA4Event, trackGA4PageView, syncGA4 } from './utils/analytics';
import { fetchApproxLocation, getCachedApproxLocation } from './utils/clientMeta';
import {
  applyGoogleConsentMode,
  ConsentStatus,
  getCookieConsent,
  setCookieConsent as saveCookieConsent,
  subscribeCookieConsent,
} from './utils/consent';
import {
  formatCountryDisplayName,
  getAutoFeedHint,
  getBrowserLanguages,
  resolveVisitorLocale,
} from './utils/localeDetect';
import { checkContentModeration } from './utils/moderation';
import {
  applyClientSeo,
  buildCategoryPath,
  buildLangPath,
  buildStoryPath,
  getCategorySeoCopy,
  HOME_SEO_COPY,
  parseStoryIdFromSegment,
  slugToCategory,
  slugToLangCode,
} from './utils/seo';
import {
  applyReturnQuestionAnswer,
  buildInitialTasteFromOnboarding,
  buildPersonalizedHomeFeed,
  computeTrendingScore,
  dedupeStories,
  filterStoriesByLanguage,
  loadUserTasteLocal,
  mapLangCodeToTaste,
  mapStoryCategoryToTaste,
  mergeLiveStories,
  mergeUserTaste,
  pickStrongestFirstStory,
  recordTasteAction,
  sanitizeTasteForFirestore,
  saveUserTasteLocal,
  shouldShowReturnPrompt,
  sortFreeRubriqueStories,
  stabilizeFeedOrder,
  TasteAction,
  TasteCategory,
  TasteIntention,
  TasteLanguage,
  TasteMood,
  UserTaste,
} from './utils/userTaste';

import {
  canShowWhatsAppPopup,
  markWhatsAppPopupDismissed,
  markWhatsAppPopupJoined,
  WHATSAPP_POPUP_DELAY_MS,
} from './utils/whatsappPopup';
import {
  canShowFirstConfessionPopup,
  FIRST_CONFESSION_DELAY_MS,
  getFirstConfessionCopy,
  hasPublishedFirstConfession,
  markFirstConfessionDismissed,
  markFirstConfessionPublished,
} from './utils/firstConfession';
import {
  buildHookFeedStories,
  markWwydDismissed,
  readLocalPollVotes,
  readWwydDismissed,
  WWYD_MIN_READS_FOR_POPUP,
  WWYD_MIN_VOTES_FOR_POPUP,
} from './utils/whatWouldYouDo';
import {
  markActionTutorialDone,
  readActionTutorialDone,
  shouldStartActionTutorial,
} from './utils/actionTutorial';

// Lazy-loaded heavy modules & modals not needed on first paint
const AdminPage = lazy(() =>
  import('./components/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const ConfessModal = lazy(() =>
  import('./components/ConfessModal').then((m) => ({ default: m.ConfessModal }))
);
const CookieBanner = lazy(() =>
  import('./components/CookieBanner').then((m) => ({ default: m.CookieBanner }))
);
const OnboardingModal = lazy(() =>
  import('./components/OnboardingModal').then((m) => ({ default: m.OnboardingModal }))
);
const ShareCardModal = lazy(() =>
  import('./components/ShareCardModal').then((m) => ({ default: m.ShareCardModal }))
);
const WhatsAppChannelPopup = lazy(() =>
  import('./components/WhatsAppChannelPopup').then((m) => ({ default: m.WhatsAppChannelPopup }))
);
const CommunityPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.CommunityPage }))
);
const LegalPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.LegalPage }))
);
const ProfilePage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.ProfilePage }))
);
const StoryDetailPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.StoryDetailPage }))
);
const TrendingPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.TrendingPage }))
);
const ActusListPage = lazy(() =>
  import('./components/ActusPages').then((m) => ({ default: m.ActusListPage }))
);
const ActuDetailPage = lazy(() =>
  import('./components/ActusPages').then((m) => ({ default: m.ActuDetailPage }))
);

// Prevent multiple accounts:signUp calls (e.g. StrictMode double-mount or error retry loops)
const ANON_AUTH_FAILED_KEY = 'confess_anon_auth_failed_v1';
let anonSignInAttempted = false;
const registeredUserUids = new Set<string>();

function hasAnonAuthFailed(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(ANON_AUTH_FAILED_KEY) === '1';
  } catch {
    return false;
  }
}

function markAnonAuthFailed(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(ANON_AUTH_FAILED_KEY, '1');
    }
  } catch {
    // ignore storage restrictions
  }
}

function isCurrentRouteAdmin(): boolean {
  if (typeof window === 'undefined') return false;
  return parseRoute(window.location.pathname, window.location.hash).page === 'admin';
}

const STORAGE_PROFILE_KEY = 'confess_profile_v1';
const STORAGE_THEME_KEY = 'confess_dark_v1';
const STORAGE_CUSTOM_STORIES_KEY = 'confess_local_stories_v1';
const STORAGE_LAST_PUBLISH_KEY = 'confess_last_publish_at_v1';

const DEFAULT_PROFILE: UserProfile = {
  pseudo: '',
  avatarGradient: AVATAR_GRADIENTS[0],
  likedReactions: {},
  meTooIds: [],
  myStoryIds: [],
  readStoryIds: ['fr-01', 'fr-02'],
  reportedIds: [],
  likedCommentIds: [],
};

function parseRoute(pathname: string, hash = ''): AppRoute {
  const cleanHash = (hash || '').replace(/^#/, '').trim().replace(/\/+$/, '');
  const raw = pathname.replace(/\/+$/, '') || '/';
  const lower = raw.toLowerCase();
  const lowerHash = cleanHash.toLowerCase();

  // Support /herbert, /herbert/, /Herbert, /herbert/*, /:lang/herbert, and #/herbert on any host
  // (/admin no longer exposes the dashboard)
  if (
    lower === '/herbert' ||
    lower.startsWith('/herbert/') ||
    /^\/(fr|en)\/herbert(?:\/|$)/.test(lower) ||
    lowerHash === '/herbert' ||
    lowerHash.startsWith('/herbert/')
  ) {
    return { page: 'admin' };
  }

  const clean = lower;
  if (clean === '/tendances') return { page: 'tendances' };
  if (clean === '/communaute') return { page: 'communaute' };
  if (clean === '/actus') return { page: 'actus' };
  const actuMatch = raw.match(/^\/actus\/([^/]+)$/i);
  if (actuMatch) {
    return { page: 'actu', slug: decodeURIComponent(actuMatch[1]).trim().toLowerCase() };
  }
  if (clean === '/profil') return { page: 'profil' };
  if (clean === '/regles') return { page: 'regles' };
  if (clean === '/confidentialite') return { page: 'confidentialite' };
  if (clean === '/conditions') return { page: 'conditions' };
  if (clean === '/a-propos') return { page: 'a-propos' };
  if (clean === '/contact') return { page: 'contact' };
  const storyMatch = raw.match(/^\/histoire\/([^/]+)$/i);
  if (storyMatch) {
    const seg = storyMatch[1];
    return { page: 'histoire', id: parseStoryIdFromSegment(seg), slug: seg };
  }
  const langCatMatch = clean.match(/^\/(fr|en)(?:\/([a-z-]+))?$/i);
  if (langCatMatch) {
    const lang = slugToLangCode(langCatMatch[1]);
    if (lang) {
      const catSlug = langCatMatch[2];
      const category = catSlug ? slugToCategory(lang, catSlug) || undefined : undefined;
      return { page: 'home', lang, category };
    }
  }
  if (clean === '/' || clean === '') return { page: 'home' };
  return { page: 'not-found', path: raw };
}

function isLegalPage(page: AppRoute['page']): boolean {
  return (
    page === 'regles' ||
    page === 'confidentialite' ||
    page === 'conditions' ||
    page === 'a-propos' ||
    page === 'contact'
  );
}

function loadStoredProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<UserProfile>) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadStoredCustomStories(): Story[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Story[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname, window.location.hash)
  );

  // Auth state (anonymous silently in background, optional Google)
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Stories state: live stories merged with any locally saved confessions; starter stories shown when empty
  const [firestoreStories, setFirestoreStories] = useState<Story[]>([]);
  const [localCustomStories, setLocalCustomStories] = useState<Story[]>(loadStoredCustomStories);
  const [localSampleStories, setLocalSampleStories] = useState<Story[]>(INITIAL_STORIES);
  const [lastCursor, setLastCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreRemote, setHasMoreRemote] = useState(false);

  // Comments loaded lazily per Firestore story ID
  const [loadedCommentsMap, setLoadedCommentsMap] = useState<Record<string, boolean>>({});
  // Editorial Actus state (subscribed lazily when visiting /actus or /actus/:slug)
  const [actusList, setActusList] = useState<ActuArticle[]>([]);
  const [actusLoading, setActusLoading] = useState(false);
  const [activeActuDetail, setActiveActuDetail] = useState<ActuArticle | null>(null);
  const [missingActuSlug, setMissingActuSlug] = useState<string | null>(null);
  // View increments tracked per session so opening once adds +1 cleanly
  const viewedIdsRef = useRef<Set<string>>(new Set());
  // Track stories that already reported dwell time this session
  const dwellLearnedIdsRef = useRef<Set<string>>(new Set());

  const [profile, setProfile] = useState<UserProfile>(loadStoredProfile);
  // Personalized taste profile (localStorage + Firestore)
  const [userTaste, setUserTaste] = useState<UserTaste>(loadUserTasteLocal);
  const [feedTasteSnapshot, setFeedTasteSnapshot] = useState<UserTaste>(() => loadUserTasteLocal());
  const [returnPromptOpen, setReturnPromptOpen] = useState<boolean>(() => {
    const initial = loadUserTasteLocal();
    return shouldShowReturnPrompt(initial);
  });
  const tasteSyncTimerRef = useRef<number | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  // Automatic visitor locale (URL route -> country via /api/geo -> browser language -> FR)
  const [detectedCountryCode, setDetectedCountryCode] = useState<string>(
    () => getCachedApproxLocation().countryCode
  );
  const [activeLang, setActiveLang] = useState<LanguageCode>(() => {
    const initial = parseRoute(window.location.pathname);
    return resolveVisitorLocale({
      routeLang: initial.page === 'home' ? initial.lang || null : null,
      countryCode: getCachedApproxLocation().countryCode,
      browserLanguages: getBrowserLanguages(),
    }).lang;
  });
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(() => {
    const initial = parseRoute(window.location.pathname);
    return initial.page === 'home' && initial.category ? initial.category : 'tout';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [confessOpen, setConfessOpen] = useState(false);
  const [confessInitialDraft, setConfessInitialDraft] = useState('');
  const [confessInitialCategory, setConfessInitialCategory] = useState<StoryCategory | null>(null);
  const [shareStory, setShareStory] = useState<Story | null>(null);

  // Anonymous secret identity & real-time addictive loop state
  const [secretCode, setSecretCode] = useState<string>(
    () => readStoredSecretCode() || saveStoredSecretCode(generateSecretCode())
  );
  const [recoveredStoryIds, setRecoveredStoryIds] = useState<string[]>(() =>
    readRecoveredStoryIds()
  );
  const [myRemoteStories, setMyRemoteStories] = useState<Story[]>([]);
  const [myPollCounts, setMyPollCounts] = useState<Record<string, StoryPollCounts>>({});
  const [internalNotifications, setInternalNotifications] = useState<StoryNotificationDoc[]>([]);
  const [liveEvents, setLiveEvents] = useState<LiveEventDoc[]>([]);
  const [liveOnlineCount, setLiveOnlineCount] = useState<number>(1);
  const [returnBannerDismissed, setReturnBannerDismissed] = useState<boolean>(false);
  const previousVisitAtRef = useRef<number | null>(null);
  const eligibleForTutorialRef = useRef<boolean | null>(null);
  if (previousVisitAtRef.current === null && typeof window !== 'undefined') {
    const prevVisit = readAndBumpLastVisitAt();
    previousVisitAtRef.current = prevVisit || 0;
    const storedForTutorial = loadStoredProfile();
    const eligible = shouldStartActionTutorial({
      isTutorialDone: readActionTutorialDone(),
      isWwydDismissed: readWwydDismissed(),
      hasPriorVisit: prevVisit !== null,
      hasPriorVotes: Object.keys(readLocalPollVotes()).length > 0,
      hasPublishedStories: storedForTutorial.myStoryIds.length > 0,
    });
    eligibleForTutorialRef.current = eligible;
    if (!eligible && !readActionTutorialDone()) {
      markActionTutorialDone();
    }
  }
  const trendingNotifiedRef = useRef<Set<string>>(new Set());

  // Follow / Sequel subscriptions & real-time notification center
  const [followSubscriptions, setFollowSubscriptions] = useState<FollowSubscriptionDoc[]>(
    () => readLocalFollows()
  );
  const [storyAlerts, setStoryAlerts] = useState<StoryAlertDoc[]>([]);
  const [pushCampaigns, setPushCampaigns] = useState<PushCampaignDoc[]>([]);
  const [seenNotificationIds, setSeenNotificationIds] = useState<Set<string>>(() =>
    readSeenNotificationIds()
  );
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermissionState());
  const [enablingPush, setEnablingPush] = useState(false);
  const seenAlertIdsRef = useRef<Set<string> | null>(null);
  const seenCampaignIdsRef = useRef<Set<string> | null>(null);
  const seenInternalNotifIdsRef = useRef<Set<string> | null>(null);
  const followSubsRef = useRef<FollowSubscriptionDoc[]>(followSubscriptions);
  followSubsRef.current = followSubscriptions;

  // First confession conversion system (shown only until the visitor publishes their first story)
  const [firstPostDone, setFirstPostDone] = useState<boolean>(() =>
    hasPublishedFirstConfession(loadStoredProfile().myStoryIds.length)
  );
  const [firstPostPopupEligible, setFirstPostPopupEligible] = useState(false);
  const [firstPostPopupOpen, setFirstPostPopupOpen] = useState(false);
  const firstPostDismissedThisSessionRef = useRef(false);
  const engagedStoriesCountRef = useRef(0);

  // Cookie consent state (Consent Mode v2 — gates GA4 & AdSense; never pops up in first 25s)
  const [cookieConsent, setCookieConsent] = useState<ConsentStatus>(() => getCookieConsent());
  const [cookieBannerOpen, setCookieBannerOpen] = useState<boolean>(
    () => getCookieConsent() === null
  );
  const [cookieManuallyOpened, setCookieManuallyOpened] = useState(false);
  // Zero-popup grace period: nothing interrupts a new visitor during the first 25+ seconds
  const [popupGraceElapsed, setPopupGraceElapsed] = useState(false);
  // Onboarding only surfaces after the visitor has read their first story (never blocks entry)
  const [hasReadFirstStory, setHasReadFirstStory] = useState<boolean>(
    () => loadStoredProfile().readStoryIds.length > 0
  );
  const [onboardingDeferredShown, setOnboardingDeferredShown] = useState(false);
  // "Tu aurais fait quoi ?" full-screen welcome experience for new visitors
  const [wwydDismissed, setWwydDismissed] = useState<boolean>(() => readWwydDismissed());
  const wwydReadIdsRef = useRef<Set<string>>(new Set());
  const wwydVoteIdsRef = useRef<Set<string>>(new Set(Object.keys(readLocalPollVotes())));
  const wwydOrderRef = useRef<{ lang: LanguageCode; ids: string[] }>({ lang: 'FR', ids: [] });
  const [wwydReadCount, setWwydReadCount] = useState<number>(0);
  const [wwydVotesCount, setWwydVotesCount] = useState<number>(
    () => Object.keys(readLocalPollVotes()).length
  );
  // WhatsApp channel popup (never on arrival; >= 3rd story read or 2nd vote)
  const [waPopupEligible, setWaPopupEligible] = useState(false);
  const [waPopupOpen, setWaPopupOpen] = useState(false);
  const waDismissedThisSessionRef = useRef(false);
  const [missingStoryId, setMissingStoryId] = useState<string | null>(null);

  // Infinite scroll visible count (for sample fallback mode)
  const [visibleCount, setVisibleCount] = useState(10);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const feedTopRef = useRef<HTMLDivElement | null>(null);
  const liveWindowIdsRef = useRef<Set<string>>(new Set());
  const feedOrderRef = useRef<{ signature: string; ids: string[] }>({ signature: '', ids: [] });

  // Dynamic site configuration (siteConfig/global) & moderation ban status
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [isBanned, setIsBanned] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState<{ code: string; message: string } | null>(
    null
  );
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const trackedPageViewsRef = useRef<Set<string>>(new Set());

  const [sessionMinutes, setSessionMinutes] = useState(1);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((message: string, subtext?: string, tone: ToastItem['tone'] = 'pink') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, subtext, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  // ── 1. Firebase Auth bootstrap: Google redirect check + Anonymous by default ──
  useEffect(() => {
    let active = true;
    let redirectSettled = false;

    const redirectPromise = getRedirectResult(auth)
      .then((cred) => {
        if (!active) return null;
        if (cred?.user) {
          setAdminAuthError(null);
          setAuthUser(cred.user);
          setAuthReady(true);
          pushToast(
            'Connecté avec Google',
            cred.user.email || cred.user.displayName || '',
            'success'
          );
          return cred.user;
        }
        return null;
      })
      .catch((err: unknown) => {
        if (!active) return null;
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code: unknown }).code)
            : 'auth/unknown';
        const rawMessage = err instanceof Error ? err.message : String(err);
        console.error('Google redirect sign-in error:', code, rawMessage);
        setAdminAuthError({ code, message: rawMessage });
        return null;
      })
      .finally(() => {
        redirectSettled = true;
      });

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (user) {
        setAuthUser(user);
        setAuthReady(true);
        // Ensure every user (including anonymous visitors) exists in users/{uid} for real-time /admin tracking
        if (!registeredUserUids.has(user.uid)) {
          registeredUserUids.add(user.uid);
          void registerUserInFirestore({
            uid: user.uid,
            isAnonymous: user.isAnonymous,
            displayName: user.displayName,
          });
        }
        // Check bannedUsers status for this uid
        void checkIsUserBanned(user.uid).then(setIsBanned);
        // Load remote user profile preferences & userTaste if saved
        const remote = await loadUserProfileFromFirestore(user.uid);
        if (remote) {
          setProfile((prev) => ({
            ...prev,
            pseudo: remote.pseudo || prev.pseudo || user.displayName || '',
            avatarGradient: remote.avatarGradient || prev.avatarGradient,
          }));
          if (remote.userTaste) {
            setUserTaste((prev) => {
              const merged = mergeUserTaste(prev, remote.userTaste as Partial<UserTaste>);
              saveUserTasteLocal(merged);
              setFeedTasteSnapshot(merged);
              return merged;
            });
          }
        } else if (user.displayName && !user.isAnonymous) {
          setProfile((prev) => ({
            ...prev,
            pseudo: prev.pseudo || user.displayName || '',
          }));
        }
      } else {
        setIsBanned(false);
        if (!redirectSettled) {
          const redirectedUser = await redirectPromise;
          if (!active || redirectedUser || auth.currentUser) return;
        }
        // Never trigger anonymous sign-in on /admin or after a previous 400/auth error in this session
        if (!isCurrentRouteAdmin() && !anonSignInAttempted && !hasAnonAuthFailed() && !auth.currentUser) {
          anonSignInAttempted = true;
          try {
            await signInAnonymously(auth);
          } catch (err) {
            markAnonAuthFailed();
            console.warn('Anonymous auth skipped:', err instanceof Error ? err.message : err);
            if (active) {
              setAuthUser(null);
              setAuthReady(true);
            }
          }
        } else {
          setAuthUser(null);
          setAuthReady(true);
        }
      }
    });
    const safetyTimer = window.setTimeout(() => {
      if (active) setAuthReady(true);
    }, 4000);
    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
      unsub();
    };
  }, [pushToast]);

  // Subscribe to global admin configuration (siteConfig/global)
  useEffect(() => {
    const unsub = subscribeSiteConfig((cfg) => {
      setSiteConfig(cfg);
    });
    return () => unsub();
  }, []);

  // Resolve visitor country automatically via /api/geo (edge CDN headers) and apply strict language feed
  useEffect(() => {
    let active = true;
    void fetchApproxLocation().then((geo) => {
      if (!active || !geo.countryCode) return;
      setDetectedCountryCode(geo.countryCode);
      const current = parseRoute(window.location.pathname, window.location.hash);
      const explicitUrlLang = current.page === 'home' ? current.lang || null : null;
      const resolved = resolveVisitorLocale({
        routeLang: explicitUrlLang,
        countryCode: geo.countryCode,
        browserLanguages: getBrowserLanguages(),
      });
      setActiveLang((prev) => (prev === resolved.lang ? prev : resolved.lang));
      if (!explicitUrlLang) {
        const tasteLang = mapLangCodeToTaste(resolved.lang);
        setUserTaste((prev) => (prev.langue === tasteLang ? prev : { ...prev, langue: tasteLang }));
        setFeedTasteSnapshot((prev) =>
          prev.langue === tasteLang ? prev : { ...prev, langue: tasteLang }
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep <html lang="..."> synced with the auto-detected language
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeLang.toLowerCase();
    }
  }, [activeLang]);

  // Enforce a strict 26s zero-popup grace period on arrival (no cookie banner, onboarding, WhatsApp, or prompts)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPopupGraceElapsed(true);
    }, 26_000);
    return () => window.clearTimeout(timer);
  }, []);

  // Entry is never blocked by onboarding: visitors immediately land on a strong full-screen story
  const isOnboardingActive = false;

  // Popup unlock rule: ZERO popups during the first 3 stories.
  // WhatsApp unlocks only after the 3rd story read OR the 2nd vote (when in WWYD mode or not yet read).
  const hasPassedWwydGate =
    wwydReadCount >= WWYD_MIN_READS_FOR_POPUP || wwydVotesCount >= WWYD_MIN_VOTES_FOR_POPUP;
  const popupGateOpen = wwydDismissed ? popupGraceElapsed : hasPassedWwydGate;

  const isWwydViewCandidate =
    route.page === 'home' &&
    selectedCategory === 'tout' &&
    searchQuery.trim() === '' &&
    !wwydDismissed;

  const isDeferredOnboardingVisible =
    route.page !== 'admin' &&
    route.page !== 'not-found' &&
    !isLegalPage(route.page) &&
    !isWwydViewCandidate &&
    popupGraceElapsed &&
    hasReadFirstStory &&
    !onboardingDeferredShown &&
    (!userTaste.onboardingCompleted || returnPromptOpen);

  const isCookieBannerVisible =
    route.page !== 'admin' &&
    cookieBannerOpen &&
    (cookieManuallyOpened ||
      (popupGateOpen && !isWwydViewCandidate && (isLegalPage(route.page) || !isDeferredOnboardingVisible)));

  const openConfessWithDraft = useCallback((draft?: string, category?: StoryCategory | null) => {
    setConfessInitialDraft(draft || '');
    setConfessInitialCategory(category || null);
    setFirstPostPopupOpen(false);
    setConfessOpen(true);
  }, []);

  const handleStartDailyChallenge = useCallback(
    (challenge: DailyChallenge) => {
      openConfessWithDraft(challenge.starterDraft, challenge.category);
    },
    [openConfessWithDraft]
  );

  const firstPostPopupBlocked =
    !popupGateOpen ||
    isWwydViewCandidate ||
    route.page === 'admin' ||
    route.page === 'not-found' ||
    isDeferredOnboardingVisible ||
    confessOpen ||
    Boolean(shareStory) ||
    isCookieBannerVisible ||
    firstPostDone ||
    profile.myStoryIds.length > 0;

  const waPopupBlocked =
    !hasPassedWwydGate && !wwydDismissed
      ? true
      : !popupGateOpen ||
        route.page === 'admin' ||
        route.page === 'not-found' ||
        isDeferredOnboardingVisible ||
        confessOpen ||
        Boolean(shareStory) ||
        isCookieBannerVisible ||
        firstPostPopupOpen;

  const triggerFirstPostPopup = useCallback(() => {
    if (
      firstPostDone ||
      profile.myStoryIds.length > 0 ||
      firstPostDismissedThisSessionRef.current ||
      !canShowFirstConfessionPopup(profile.myStoryIds.length)
    ) {
      return;
    }
    setFirstPostPopupEligible(true);
  }, [firstPostDone, profile.myStoryIds.length]);

  const triggerWhatsAppPopup = useCallback(() => {
    if (waDismissedThisSessionRef.current || !canShowWhatsAppPopup()) return;
    setWaPopupEligible(true);
  }, []);

  // Trigger 1 for first confession popup: 12 seconds on the site after onboarding
  useEffect(() => {
    if (
      firstPostDone ||
      profile.myStoryIds.length > 0 ||
      isOnboardingActive ||
      firstPostDismissedThisSessionRef.current ||
      !canShowFirstConfessionPopup(profile.myStoryIds.length)
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setFirstPostPopupEligible(true);
    }, FIRST_CONFESSION_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [firstPostDone, profile.myStoryIds.length, isOnboardingActive]);

  // Show/hide first confession popup cleanly
  useEffect(() => {
    if (!firstPostPopupEligible) return;
    if (
      firstPostDone ||
      profile.myStoryIds.length > 0 ||
      firstPostDismissedThisSessionRef.current ||
      !canShowFirstConfessionPopup(profile.myStoryIds.length)
    ) {
      setFirstPostPopupOpen(false);
      return;
    }
    if (firstPostPopupBlocked) {
      setFirstPostPopupOpen(false);
      return;
    }
    setFirstPostPopupOpen(true);
  }, [firstPostPopupEligible, firstPostPopupBlocked, firstPostDone, profile.myStoryIds.length]);

  const handleDismissFirstPostPopup = useCallback(() => {
    markFirstConfessionDismissed();
    firstPostDismissedThisSessionRef.current = true;
    setFirstPostPopupOpen(false);
  }, []);

  // Trigger WhatsApp only after the 3rd story read or 2nd vote for new visitors,
  // or after the 25s timer for returning visitors who already exited WWYD.
  useEffect(() => {
    if (!wwydDismissed) {
      if (hasPassedWwydGate && !waDismissedThisSessionRef.current && canShowWhatsAppPopup()) {
        setWaPopupEligible(true);
      }
      return;
    }
    if (waDismissedThisSessionRef.current || !canShowWhatsAppPopup()) return;
    const timer = window.setTimeout(() => {
      setWaPopupEligible(true);
    }, WHATSAPP_POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [wwydDismissed, hasPassedWwydGate]);

  // Show/hide cleanly respecting WWYD gate, onboarding, composer, first-post prompt, and other overlays
  useEffect(() => {
    if (!waPopupEligible) return;
    if (waDismissedThisSessionRef.current || !canShowWhatsAppPopup()) {
      setWaPopupOpen(false);
      return;
    }
    if (waPopupBlocked) {
      setWaPopupOpen(false);
      return;
    }
    setWaPopupOpen(true);
  }, [waPopupEligible, waPopupBlocked]);

  const handleDismissWhatsAppPopup = useCallback(() => {
    markWhatsAppPopupDismissed();
    waDismissedThisSessionRef.current = true;
    setWaPopupOpen(false);
  }, []);

  const handleJoinWhatsAppPopup = useCallback(() => {
    markWhatsAppPopupJoined();
    waDismissedThisSessionRef.current = true;
    setWaPopupOpen(false);
  }, []);

  const currentPageLabel = useMemo(() => {
    if (route.page === 'home') return 'feed';
    if (route.page === 'histoire') return 'story';
    if (route.page === 'profil') return 'profile';
    if (route.page === 'tendances') return 'trending';
    if (route.page === 'communaute') return 'community';
    if (route.page === 'admin') return 'admin';
    return route.page;
  }, [route.page]);

  useEffect(() => {
    const mode: 'reading' | 'listening' = 'reading';
    const displayName =
      profile.pseudo.trim() ||
      (authUser && !authUser.isAnonymous && authUser.displayName ? authUser.displayName : 'Anonyme');

    let hiddenSinceMs: number | null =
      typeof document !== 'undefined' && document.hidden ? Date.now() : null;

    const sendPresence = (online: boolean) => {
      void updateUserPresence({
        displayName,
        language: activeLang,
        currentPage: currentPageLabel,
        mode,
        online,
      });
    };

    if (typeof document === 'undefined' || !document.hidden) {
      sendPresence(true);
    }

    const intervalId = window.setInterval(() => {
      if (document.hidden) {
        if (hiddenSinceMs === null) hiddenSinceMs = Date.now();
        // Do not write to Firestore if tab has been hidden for more than 60s
        if (Date.now() - hiddenSinceMs > 60_000) return;
        return;
      }
      hiddenSinceMs = null;
      sendPresence(true);
    }, 20_000);

    const handleVisibility = () => {
      if (document.hidden) {
        hiddenSinceMs = Date.now();
        sendPresence(false);
      } else {
        hiddenSinceMs = null;
        sendPresence(true);
      }
    };

    const handleBeforeUnload = () => {
      sendPresence(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, [authUser, currentPageLabel, activeLang, profile.pseudo]);

  // Subscribe to cookie consent changes & sync Google Consent Mode v2
  useEffect(() => {
    if (cookieConsent !== null) {
      applyGoogleConsentMode(cookieConsent);
    }
    return subscribeCookieConsent((status) => {
      setCookieConsent(status);
      if (status !== null) setCookieBannerOpen(false);
    });
  }, [cookieConsent]);

  // Sync optional GA4 strictly when configured in /admin AND cookies accepted
  useEffect(() => {
    syncGA4(siteConfig.ga4MeasurementId, cookieConsent);
  }, [siteConfig.ga4MeasurementId, cookieConsent]);

  // Track internal daily pageViews + consent-gated GA4 page_view
  useEffect(() => {
    const pagePath = window.location.pathname || '/';
    if (route.page !== 'admin' && route.page !== 'not-found') {
      trackGA4PageView(pagePath, document.title);
    }
    if (!authReady || !authUser || route.page === 'admin' || route.page === 'not-found') return;
    const key = route.page === 'histoire' ? `histoire:${route.id}` : `${route.page}:${pagePath}`;
    if (trackedPageViewsRef.current.has(key)) return;
    trackedPageViewsRef.current.add(key);
    void trackAnalyticsEvent('pageViews', activeLang);
  }, [authReady, authUser, route, activeLang, cookieConsent, siteConfig.ga4MeasurementId]);

  const handleGoogleRedirectSignIn = useCallback(async () => {
    setAdminAuthError(null);
    setAdminAuthLoading(true);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : 'auth/unknown';
      const rawMessage = err instanceof Error ? err.message : String(err);
      console.error('Google redirect error:', code, rawMessage);
      setAdminAuthError({ code, message: rawMessage });
      setAdminAuthLoading(false);
    }
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAdminAuthError(null);
    setAdminAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAuthUser(cred.user);
      setAdminAuthError(null);
      if (cred.user.displayName) {
        setProfile((prev) => ({
          ...prev,
          pseudo: prev.pseudo || cred.user.displayName || '',
        }));
      }
      pushToast('Connecté avec Google', cred.user.email || cred.user.displayName || '', 'success');
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : 'auth/unknown';
      const rawMessage = err instanceof Error ? err.message : String(err);
      console.error('Google popup sign-in error:', code, rawMessage);

      // On standalone domains (like Vercel mobile), automatically fall back to redirect when popups are blocked
      const isTopWindow = (() => {
        try {
          return window.self === window.top;
        } catch {
          return false;
        }
      })();
      if (
        isTopWindow &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          const rCode =
            typeof redirectErr === 'object' && redirectErr !== null && 'code' in redirectErr
              ? String((redirectErr as { code: unknown }).code)
              : 'auth/unknown';
          const rMessage =
            redirectErr instanceof Error ? redirectErr.message : String(redirectErr);
          setAdminAuthError({ code: rCode, message: rMessage });
          return;
        }
      }

      setAdminAuthError({ code, message: rawMessage });
    } finally {
      setAdminAuthLoading(false);
    }
  }, [pushToast]);

  const handleSignOut = useCallback(async () => {
    try {
      setAdminAuthError(null);
      if (auth.currentUser) {
        await markUserOffline(
          activeLang,
          currentPageLabel,
          profile.pseudo.trim() || undefined
        );
      }
      await signOut(auth);
      resetDeviceId();
      pushToast('Déconnecté', 'Retour en mode anonyme', 'dark');
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  }, [pushToast, activeLang, currentPageLabel, profile.pseudo]);

  // ── 2. Single real-time Firestore feed listener (skipped behind onboarding & /admin) ──
  const shouldLoadFeed = !isOnboardingActive && route.page !== 'admin' && route.page !== 'not-found';

  useEffect(() => {
    if (!shouldLoadFeed) return;
    const unsub = subscribeLatestStories(
      (latest, meta) => {
        setFirestoreStories((prev) => {
          const { merged, nextLiveIds } = mergeLiveStories(
            prev,
            latest,
            liveWindowIdsRef.current
          );
          liveWindowIdsRef.current = nextLiveIds;
          return merged;
        });
        if (meta) {
          setLastCursor((prev) => prev || meta.lastDoc);
          setHasMoreRemote(meta.hasMore);
        }
      },
      () => {},
      20
    );

    return () => {
      unsub();
    };
  }, [shouldLoadFeed]);

  // Lazy-load the FR & EN story library
  useEffect(() => {
    if (!shouldLoadFeed) return;
    let cancelled = false;
    void Promise.all([
      import('./data/seedHelper'),
      import('./data/storiesExtraFrPart1'),
      import('./data/storiesExtraFrPart2'),
      import('./data/storiesExtraEn'),
    ])
      .then(([helper, fr1, fr2, en]) => {
        if (cancelled) return;
        const hydrated = helper.hydrateSeedStories([
          ...fr1.EXTRA_FR_PART_1,
          ...fr2.EXTRA_FR_PART_2,
          ...en.EXTRA_EN_STORIES,
        ]);
        setLocalSampleStories((prev) => {
          const seen = new Set(prev.map((s) => s.id));
          const unique = hydrated.filter((s) => !seen.has(s.id));
          return unique.length > 0 ? [...prev, ...unique] : prev;
        });
      })
      .catch(() => {
        // Keep starter stories if dynamic chunk fails to load
      });
    return () => {
      cancelled = true;
    };
  }, [shouldLoadFeed]);

  // Combined active stories list: locally posted + live Firestore stories FIRST,
  // complemented by the curated library so every language/category stays richly populated
  const stories = useMemo(() => {
    const merged: Story[] = [];
    const seen = new Set<string>();
    for (const s of [...localCustomStories, ...firestoreStories, ...localSampleStories]) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      merged.push(s);
    }
    return merged;
  }, [localCustomStories, firestoreStories, localSampleStories]);

  // Persist locally posted confessions safely (strip ephemeral blob: URLs)
  useEffect(() => {
    try {
      const serializable = localCustomStories.map((s) =>
        s.audioUrl && s.audioUrl.startsWith('blob:') ? { ...s, audioUrl: '' } : s
      );
      localStorage.setItem(STORAGE_CUSTOM_STORIES_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota error
    }
  }, [localCustomStories]);

  // Track my Firestore stories IDs automatically when signed in
  useEffect(() => {
    if (!authUser?.uid || firestoreStories.length === 0) return;
    const mine = firestoreStories.filter((s) => s.authorId === authUser.uid).map((s) => s.id);
    if (mine.length > 0) {
      setProfile((prev) => {
        const merged = Array.from(new Set([...mine, ...prev.myStoryIds]));
        return merged.length === prev.myStoryIds.length ? prev : { ...prev, myStoryIds: merged };
      });
    }
  }, [authUser?.uid, firestoreStories]);

  // Sync dark mode class on <html> (keep /admin strictly in its clean light palette)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', route.page === 'admin' ? false : darkMode);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? '1' : '0');
    } catch {
      // Ignore storage error
    }
  }, [darkMode, route.page]);

  // Persist user profile locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota error
    }
  }, [profile]);

  // Persist userTaste locally and sync to Firestore (debounced for rapid events)
  const persistTaste = useCallback(
    (next: UserTaste, immediateRemote = false) => {
      saveUserTasteLocal(next);
      if (tasteSyncTimerRef.current !== null) {
        window.clearTimeout(tasteSyncTimerRef.current);
        tasteSyncTimerRef.current = null;
      }
      const clean = sanitizeTasteForFirestore(next) as unknown as Record<string, unknown>;
      if (immediateRemote) {
        if (auth.currentUser) {
          void saveUserTasteInFirestore(clean);
        }
        return;
      }
      tasteSyncTimerRef.current = window.setTimeout(() => {
        if (auth.currentUser) {
          void saveUserTasteInFirestore(clean);
        }
        tasteSyncTimerRef.current = null;
      }, 900);
    },
    []
  );

  const learnTaste = useCallback(
    (action: TasteAction, story?: Story, categoryOverride?: TasteCategory, immediate = false) => {
      setUserTaste((prev) => {
        const next = recordTasteAction(prev, action, story, categoryOverride);
        persistTaste(next, immediate);
        return next;
      });
    },
    [persistTaste]
  );

  useEffect(() => {
    return () => {
      if (tasteSyncTimerRef.current !== null) {
        window.clearTimeout(tasteSyncTimerRef.current);
      }
    };
  }, []);

  // Preload secondary route chunks during browser idle time so page transitions feel instant
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const preload = () => {
      void import('./components/SecondaryPages');
      void import('./components/ActusPages');
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(preload, { timeout: 2500 });
      return () => {
        if (typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(id);
        }
      };
    }
    const timer = window.setTimeout(preload, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Browser back/forward routing (keeps auto-detected language when URL has no explicit /:lang)
  useEffect(() => {
    const onPop = () => {
      const next = parseRoute(window.location.pathname, window.location.hash);
      setRoute(next);
      if (next.page === 'home') {
        if (next.lang) {
          setActiveLang(next.lang);
        } else {
          setActiveLang(
            resolveVisitorLocale({
              countryCode: detectedCountryCode,
              browserLanguages: getBrowserLanguages(),
            }).lang
          );
        }
        setSelectedCategory(next.category || 'tout');
      }
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, [detectedCountryCode]);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    const nextRoute = parseRoute(path);
    setRoute(nextRoute);
    if (nextRoute.page === 'home') {
      if (nextRoute.lang) setActiveLang(nextRoute.lang);
      if (nextRoute.category) setSelectedCategory(nextRoute.category);
      else if (!nextRoute.lang && path === '/') {
        setSelectedCategory('tout');
      }
      setFeedTasteSnapshot((prev) => {
        const latest = loadUserTasteLocal();
        return latest.lastActiveAt >= prev.lastActiveAt ? latest : prev;
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const detectedCountryLabel = useMemo(
    () => formatCountryDisplayName(detectedCountryCode, activeLang),
    [detectedCountryCode, activeLang]
  );

  // Lazily subscribe to published editorial Actus only when visiting /actus or /actus/:slug
  useEffect(() => {
    if (route.page !== 'actus' && route.page !== 'actu') return;
    setActusLoading(true);
    const unsub = subscribePublishedActus(
      (items) => {
        setActusList(items);
        setActusLoading(false);
      },
      () => {
        setActusLoading(false);
      }
    );
    return () => unsub();
  }, [route.page]);

  // Direct single-doc fetch fallback for deep-linked /actus/:slug visits
  useEffect(() => {
    if (route.page !== 'actu') {
      setActiveActuDetail(null);
      setMissingActuSlug(null);
      return;
    }
    const found = actusList.find((a) => a.slug === route.slug);
    if (found) {
      setActiveActuDetail(found);
      setMissingActuSlug(null);
      return;
    }
    let cancelled = false;
    void fetchActuBySlug(route.slug).then((item) => {
      if (cancelled) return;
      if (item) {
        setActiveActuDetail(item);
        setMissingActuSlug(null);
      } else {
        setActiveActuDetail(null);
        setMissingActuSlug(route.slug);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [route, actusList]);

  // Dynamic SEO metadata, canonical, hreflang, OG/Twitter, JSON-LD per route
  useEffect(() => {
    const currentStory =
      route.page === 'histoire' ? stories.find((s) => s.id === route.id) || null : null;
    const currentActu =
      route.page === 'actu'
        ? actusList.find((a) => a.slug === route.slug) ||
          (activeActuDetail?.slug === route.slug ? activeActuDetail : null)
        : null;
    applyClientSeo({
      route,
      activeLang,
      activeCategory: selectedCategory,
      story: currentStory,
      storyNotFound: route.page === 'histoire' && missingStoryId === route.id && !currentStory,
      actu: currentActu,
      actuNotFound: route.page === 'actu' && missingActuSlug === route.slug && !currentActu,
    });
  }, [
    route,
    activeLang,
    selectedCategory,
    stories,
    missingStoryId,
    actusList,
    activeActuDetail,
    missingActuSlug,
  ]);

  // Real story counts strictly isolated to the visitor's detected language
  const visibleStories = useMemo(() => stories.filter((s) => !s.isHidden), [stories]);
  const langStories = useMemo(
    () => filterStoriesByLanguage(visibleStories, activeLang),
    [visibleStories, activeLang]
  );
  const totalStories = langStories.length;
  const storiesTodayReal = useMemo(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return langStories.filter((s) => (s.createdAtMs || 0) >= dayAgo).length;
  }, [langStories]);
  const onlineCount = Math.max(liveOnlineCount, authUser ? 1 : 0);
  const storiesToday = storiesTodayReal;

  // Session reading timer
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => {
      setSessionMinutes(Math.max(1, Math.floor((Date.now() - started) / 60000) + 1));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Featured story helper (strictly in activeLang, always picking the strongest high-engagement story when not pinned)
  const featuredStory = useMemo(() => {
    if (siteConfig.heroMode === 'pinned' && siteConfig.heroStoryId) {
      const pinned = langStories.find((s) => s.id === siteConfig.heroStoryId);
      if (pinned) return pinned;
    }
    return (
      pickStrongestFirstStory(langStories) ||
      langStories[0] ||
      INITIAL_STORIES[4]
    );
  }, [siteConfig.heroMode, siteConfig.heroStoryId, langStories]);

  const trackView = useCallback((story: Story) => {
    if (viewedIdsRef.current.has(story.id)) return;
    viewedIdsRef.current.add(story.id);
    void trackAnalyticsEvent('storyReads', story.lang, story.category);
    trackGA4Event('story_view', {
      lang: story.lang,
      category: story.category,
      is_audio: false,
    });
    if (story.isFromFirestore) {
      setFirestoreStories((prev) =>
        prev.map((s) => (s.id === story.id ? { ...s, views: s.views + 1 } : s))
      );
      void incrementStoryView(story.id);
    } else {
      setLocalSampleStories((prev) =>
        prev.map((s) => (s.id === story.id ? { ...s, views: s.views + 1 } : s))
      );
    }
  }, []);

  // Direct Firestore fetch when visiting /histoire/:id-slug directly (shared links / SEO)
  useEffect(() => {
    if (route.page !== 'histoire') return;
    const existsLocal =
      localCustomStories.some((s) => s.id === route.id) ||
      firestoreStories.some((s) => s.id === route.id) ||
      localSampleStories.some((s) => s.id === route.id);
    if (existsLocal) {
      setMissingStoryId(null);
      return;
    }
    let cancelled = false;
    void fetchStoryById(route.id)
      .then((fetched) => {
        if (cancelled) return;
        if (!fetched) {
          setMissingStoryId(route.id);
          return;
        }
        setMissingStoryId(null);
        setFirestoreStories((prev) =>
          prev.some((s) => s.id === fetched.id) ? prev : [fetched, ...prev]
        );
      })
      .catch(() => {
        if (!cancelled) setMissingStoryId(route.id);
      });
    return () => {
      cancelled = true;
    };
  }, [route, localCustomStories, firestoreStories, localSampleStories]);

  // Load user reaction markers when opening a Firestore story detail page
  useEffect(() => {
    if (route.page !== 'histoire' || !authUser) return;
    const target = firestoreStories.find((s) => s.id === route.id);
    if (!target) return;
    trackView(target);
    void fetchUserReactionTypesForStory(route.id).then((types) => {
      if (types.size === 0) return;
      setProfile((prev) => ({
        ...prev,
        likedReactions: {
          ...prev.likedReactions,
          [route.id]: {
            love: types.has('love'),
            laugh: types.has('laugh'),
            sad: types.has('sad'),
            hug: types.has('hug'),
          },
        },
        meTooIds: types.has('moiAussi')
          ? Array.from(new Set([...prev.meTooIds, route.id]))
          : prev.meTooIds,
      }));
    });
  }, [route, authUser, firestoreStories, trackView]);

  const handleDeleteComment = useCallback(
    async (storyId: string, commentId: string) => {
      const target = stories.find((s) => s.id === storyId);
      if (target?.isFromFirestore) {
        try {
          await deleteCommentInFirestore(storyId, commentId);
        } catch {
          // Silently remove from local view
        }
        setFirestoreStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? {
                  ...s,
                  comments: s.comments.filter((c) => c.id !== commentId),
                  commentsCount: Math.max(0, (s.commentsCount ?? s.comments.length) - 1),
                }
              : s
          )
        );
      } else {
        setLocalCustomStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? {
                  ...s,
                  comments: s.comments.filter((c) => c.id !== commentId),
                  commentsCount: Math.max(0, (s.commentsCount ?? s.comments.length) - 1),
                }
              : s
          )
        );
        setLocalSampleStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? { ...s, comments: s.comments.filter((c) => c.id !== commentId) }
              : s
          )
        );
      }
      pushToast('Commentaire supprimé', undefined, 'dark');
    },
    [stories, pushToast]
  );

  // ── Silent auth helper: runs signInAnonymously at most once, never loops or runs on /admin ──
  const ensureSignedIn = useCallback(async (): Promise<boolean> => {
    if (auth.currentUser) return true;
    if (isCurrentRouteAdmin() || anonSignInAttempted || hasAnonAuthFailed()) return false;
    anonSignInAttempted = true;
    try {
      await signInAnonymously(auth);
      return Boolean(auth.currentUser);
    } catch (err) {
      markAnonAuthFailed();
      console.warn('Anonymous auth unavailable:', err instanceof Error ? err.message : err);
      return false;
    }
  }, []);

  // ── Story Reactions & Moi aussi (syncs remotely when signed in, seamless local fallback otherwise) ──
  const handleReact = useCallback(
    async (storyId: string, type: ReactionType) => {
      const target = stories.find((s) => s.id === storyId);
      const already = !!profile.likedReactions[storyId]?.[type];
      const delta = already ? -1 : 1;

      setProfile((prev) => ({
        ...prev,
        likedReactions: {
          ...prev.likedReactions,
          [storyId]: { ...(prev.likedReactions[storyId] || {}), [type]: !already },
        },
      }));

      if (!already && target) {
        learnTaste('like', target);
        trackGA4Event('reaction', {
          lang: target.lang,
          category: target.category,
          reaction_type: type,
        });
      }

      if (target?.isFromFirestore) {
        setFirestoreStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? { ...s, reactions: { ...s.reactions, [type]: Math.max(0, s.reactions[type] + delta) } }
              : s
          )
        );
        const ok = await ensureSignedIn();
        if (ok) {
          try {
            await toggleReactionInFirestore(storyId, type, already);
            if (!already && target) {
              void emitLiveEvent({
                type,
                category: target.category,
                lang: target.lang,
                storyId: target.id,
                storyTitle: target.title,
              });
              if (target.authorId) {
                const actorKey = (auth.currentUser?.uid || 'u').slice(0, 16);
                void emitStoryNotification({
                  recipientAuthorId: target.authorId,
                  storyId: target.id,
                  storyTitle: target.title,
                  type: 'reaction',
                  notifId: `react_${target.id}_${actorKey}_${type}`.slice(0, 120),
                  message: `Quelqu’un a réagi à « ${target.title.slice(0, 80)} »`,
                });
              }
            }
          } catch {
            // Keep smooth optimistic state without showing errors
          }
        }
      } else {
        setLocalCustomStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? { ...s, reactions: { ...s.reactions, [type]: Math.max(0, s.reactions[type] + delta) } }
              : s
          )
        );
        setLocalSampleStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? { ...s, reactions: { ...s.reactions, [type]: Math.max(0, s.reactions[type] + delta) } }
              : s
          )
        );
      }
    },
    [stories, profile.likedReactions, ensureSignedIn]
  );

  const handleMeToo = useCallback(
    async (storyId: string) => {
      const target = stories.find((s) => s.id === storyId);
      const already = profile.meTooIds.includes(storyId);
      const newCount = Math.max(0, (target?.meTooCount || 0) + (already ? -1 : 1));

      setProfile((prev) => ({
        ...prev,
        meTooIds: already ? prev.meTooIds.filter((id) => id !== storyId) : [...prev.meTooIds, storyId],
      }));
      if (!already) {
        if (target) {
          learnTaste('moiAussi', target);
          trackGA4Event('me_too', {
            lang: target.lang,
            category: target.category,
          });
        }
        triggerFirstPostPopup();
        triggerWhatsAppPopup();
        pushToast(`${newCount} personnes ont dit « Moi aussi »`, 'Tu viens de te sentir moins seul·e', 'pink');
      }

      if (target?.isFromFirestore) {
        setFirestoreStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, meTooCount: newCount } : s))
        );
        const ok = await ensureSignedIn();
        if (ok) {
          try {
            await toggleReactionInFirestore(storyId, 'moiAussi', already);
            if (!already && target) {
              void emitLiveEvent({
                type: 'moiAussi',
                category: target.category,
                lang: target.lang,
                storyId: target.id,
                storyTitle: target.title,
              });
              if (target.authorId) {
                const actorKey = (auth.currentUser?.uid || 'u').slice(0, 16);
                void emitStoryNotification({
                  recipientAuthorId: target.authorId,
                  storyId: target.id,
                  storyTitle: target.title,
                  type: 'reaction',
                  notifId: `metoo_${target.id}_${actorKey}`.slice(0, 120),
                  message: `Quelqu’un a dit « Moi aussi » sur « ${target.title.slice(0, 80)} »`,
                });
              }
            }
          } catch {
            // Keep smooth optimistic state without showing errors
          }
        }
      } else {
        setLocalCustomStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, meTooCount: newCount } : s))
        );
        setLocalSampleStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, meTooCount: newCount } : s))
        );
      }
    },
    [stories, profile.meTooIds, ensureSignedIn, pushToast, triggerFirstPostPopup, triggerWhatsAppPopup]
  );

  const handleLoadComments = useCallback(
    async (storyId: string) => {
      const target = firestoreStories.find((s) => s.id === storyId);
      if (!target || loadedCommentsMap[storyId]) return;
      try {
        const list = await fetchStoryComments(storyId);
        setFirestoreStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, comments: list } : s))
        );
        setLoadedCommentsMap((prev) => ({ ...prev, [storyId]: true }));
      } catch {
        // Leave empty
      }
    },
    [firestoreStories, loadedCommentsMap]
  );

  const handleAddComment = useCallback(
    async (storyId: string, text: string) => {
      if (isBanned) {
        pushToast('Compte suspendu', 'Tu ne peux plus commenter pour le moment', 'dark');
        return;
      }
      const target = stories.find((s) => s.id === storyId);
      const mod = checkContentModeration('', text, {
        forbiddenWords: siteConfig.forbiddenWords,
        maxTextLength: siteConfig.maxTextLength,
        lang: target?.lang || activeLang,
      });
      if (!mod.ok) {
        pushToast(mod.reason || 'Commentaire bloqué', undefined, 'dark');
        return;
      }
      const authorName = profile.pseudo || 'Anonyme';

      const appendLocalComment = (
        id: string,
        createdAtLabel = "à l'instant"
      ) => {
        const newComment = {
          id,
          author: authorName,
          avatarGradient: profile.avatarGradient,
          text,
          createdAtLabel,
          likes: 0,
        };
        if (target?.isFromFirestore) {
          setFirestoreStories((prev) =>
            prev.map((s) =>
              s.id === storyId
                ? {
                    ...s,
                    comments: [...s.comments, newComment],
                    commentsCount: (s.commentsCount ?? s.comments.length) + 1,
                  }
                : s
            )
          );
        } else {
          setLocalCustomStories((prev) =>
            prev.map((s) =>
              s.id === storyId
                ? {
                    ...s,
                    comments: [...s.comments, newComment],
                    commentsCount: (s.commentsCount ?? s.comments.length) + 1,
                  }
                : s
            )
          );
          setLocalSampleStories((prev) =>
            prev.map((s) =>
              s.id === storyId
                ? {
                    ...s,
                    comments: [...s.comments, newComment],
                    commentsCount: (s.commentsCount ?? s.comments.length) + 1,
                  }
                : s
            )
          );
        }
      };

      if (target?.isFromFirestore) {
        const ok = await ensureSignedIn();
        if (ok) {
          try {
            const added = await addCommentInFirestore(
              storyId,
              authorName,
              profile.avatarGradient,
              text
            );
            setFirestoreStories((prev) =>
              prev.map((s) =>
                s.id === storyId
                  ? {
                      ...s,
                      comments: [...s.comments, added],
                      commentsCount: (s.commentsCount ?? s.comments.length) + 1,
                    }
                  : s
              )
            );
            if (target) {
              learnTaste('comment', target);
              trackGA4Event('comment', { lang: target.lang, category: target.category });
              void emitLiveEvent({
                type: 'comment',
                category: target.category,
                lang: target.lang,
                storyId: target.id,
                storyTitle: target.title,
              });
              if (target.authorId) {
                void emitStoryNotification({
                  recipientAuthorId: target.authorId,
                  storyId: target.id,
                  storyTitle: target.title,
                  type: 'comment',
                  notifId: `com_${added.id}`.slice(0, 120),
                  message: `Quelqu’un a commenté ton histoire « ${target.title.slice(0, 80)} »`,
                });
              }
            }
            pushToast('Réponse publiée anonymement', 'Merci pour ta bienveillance', 'success');
            return;
          } catch {
            // Fall through smoothly to local append without error toast
          }
        }
      }

      appendLocalComment(`c-${Date.now()}`);
      if (target) {
        learnTaste('comment', target);
        trackGA4Event('comment', { lang: target.lang, category: target.category });
      }
      pushToast('Réponse publiée anonymement', 'Merci pour ta bienveillance', 'success');
    },
    [stories, profile.pseudo, profile.avatarGradient, ensureSignedIn, pushToast, learnTaste, isBanned, siteConfig.forbiddenWords, siteConfig.maxTextLength]
  );

  const handleReport = useCallback(
    async (storyId: string) => {
      if (profile.reportedIds.includes(storyId)) return;
      const target = stories.find((s) => s.id === storyId);
      setProfile((prev) => ({ ...prev, reportedIds: [...prev.reportedIds, storyId] }));

      if (target?.isFromFirestore) {
        const ok = await ensureSignedIn();
        if (ok) {
          try {
            const { autoHidden } = await reportStoryInFirestore(
              storyId,
              target.reportsCount || 0,
              'Contenu inapproprié',
              siteConfig.autoHideThreshold
            );
            if (autoHidden) {
              setFirestoreStories((prev) => prev.filter((s) => s.id !== storyId));
              pushToast(
                'Histoire masquée automatiquement',
                `Seuil de ${siteConfig.autoHideThreshold} signalements atteint`,
                'dark'
              );
              return;
            }
          } catch {
            // Silent fallback
          }
        }
      }
      if (target) learnTaste('report', target, undefined, true);
      pushToast('Histoire signalée', 'Merci pour ta vigilance', 'dark');
    },
    [profile.reportedIds, stories, ensureSignedIn, pushToast, learnTaste, siteConfig.autoHideThreshold]
  );

  const handleNotInterested = useCallback(
    (story: Story) => {
      learnTaste('notInterested', story, undefined, true);
      setFeedTasteSnapshot((prev) => ({
        ...prev,
        dislikedIds: Array.from(new Set([...prev.dislikedIds, story.id])),
        histoiresVues: Array.from(new Set([...prev.histoiresVues, story.id])),
      }));
      pushToast('Compris', 'On te proposera moins d’histoires comme celle-ci', 'dark');
    },
    [learnTaste, pushToast]
  );

  const handleStoryDwell = useCallback(
    (story: Story, durationMs: number, interacted: boolean) => {
      const key = `${story.id}_${durationMs < 3000 ? 'fast' : 'long'}`;
      if (dwellLearnedIdsRef.current.has(key)) return;
      dwellLearnedIdsRef.current.add(key);
      if (durationMs < 3000 && !interacted) {
        learnTaste('fastScroll', story);
      } else if (durationMs >= 30000) {
        learnTaste('readFull', story);
      }
    },
    [learnTaste]
  );

  const handleStoryFullRead = useCallback(
    (story: Story) => {
      learnTaste('readFull', story);
      setHasReadFirstStory(true);
      if (!wwydReadIdsRef.current.has(story.id)) {
        wwydReadIdsRef.current.add(story.id);
        setWwydReadCount(wwydReadIdsRef.current.size);
      }
      engagedStoriesCountRef.current += 1;
      if (engagedStoriesCountRef.current >= 2) {
        triggerFirstPostPopup();
      }
    },
    [learnTaste, triggerFirstPostPopup]
  );

  const handleShare = useCallback((story: Story) => {
    setShareStory(story);
  }, []);

  const handleMarkRead = useCallback(
    (storyId: string) => {
      setHasReadFirstStory(true);
      if (!wwydReadIdsRef.current.has(storyId)) {
        wwydReadIdsRef.current.add(storyId);
        setWwydReadCount(wwydReadIdsRef.current.size);
      }
      const target = stories.find((s) => s.id === storyId);
      if (target) {
        trackView(target);
        learnTaste('markSeen', target);
      }
      setProfile((prev) => {
        if (prev.readStoryIds.includes(storyId)) return prev;
        const nextIds = [...prev.readStoryIds, storyId];
        if (nextIds.length === 5) {
          pushToast('Badge « Auditeur fidèle » débloqué !', 'Merci de faire vivre confess.', 'pink');
        }
        return { ...prev, readStoryIds: nextIds };
      });
    },
    [stories, trackView, learnTaste, pushToast]
  );

  const handleWwydVote = useCallback(
    (storyId: string) => {
      if (!wwydVoteIdsRef.current.has(storyId)) {
        wwydVoteIdsRef.current.add(storyId);
        setWwydVotesCount(wwydVoteIdsRef.current.size);
      }
      const target = stories.find((s) => s.id === storyId);
      if (!target || !target.isFromFirestore) return;
      void emitLiveEvent({
        type: 'vote',
        category: target.category,
        lang: target.lang,
        storyId: target.id,
        storyTitle: target.title,
      });
      if (target.authorId) {
        void fetchStoryPollCounts(storyId).then((counts) => {
          if (!counts) return;
          const total = counts.countA + counts.countB;
          if (total < 2) return;
          const pctAgainst = Math.round((counts.countB / total) * 100);
          if (pctAgainst < 50) return;
          const bucket = Math.floor(total / 3);
          void emitStoryNotification({
            recipientAuthorId: target.authorId || '',
            storyId: target.id,
            storyTitle: target.title,
            type: 'poll_against',
            percentAgainst: pctAgainst,
            notifId: `poll_${target.id}_${bucket}`.slice(0, 120),
            message: `${pctAgainst}% des gens ont voté contre toi sur « ${target.title.slice(0, 70)} »`,
          });
        });
      }
    },
    [stories]
  );

  const handleExitWwyd = useCallback(() => {
    markWwydDismissed();
    setWwydDismissed(true);
  }, []);

  // Register Service Worker softly on load (supports mobile & desktop Web Push)
  useEffect(() => {
    void registerPushServiceWorker();
  }, []);

  // Ensure anonymous secret recovery code (confess-XXXX) & sync published story IDs
  useEffect(() => {
    if (!authReady || !authUser?.uid || route.page === 'admin') return;
    let active = true;
    void ensureVisitorSecretCode(authUser.uid, profile.myStoryIds).then((code) => {
      if (active && code) setSecretCode(code);
    });
    return () => {
      active = false;
    };
  }, [authReady, authUser?.uid, route.page]);

  useEffect(() => {
    if (!authReady || !authUser?.uid || !secretCode || profile.myStoryIds.length === 0) return;
    void syncSecretCodeStories(secretCode, profile.myStoryIds, authUser.uid);
  }, [authReady, authUser?.uid, secretCode, profile.myStoryIds]);

  // Real-time "Mes histoires" & poll counts subscriptions
  useEffect(() => {
    if (!authReady || !authUser?.uid || route.page === 'admin') return;
    return subscribeMyPublishedStories(authUser.uid, recoveredStoryIds, (list) => {
      setMyRemoteStories(list);
      if (list.length > 0) {
        const ids = list.map((s) => s.id);
        setProfile((prev) => {
          const merged = Array.from(new Set([...ids, ...prev.myStoryIds]));
          return merged.length === prev.myStoryIds.length ? prev : { ...prev, myStoryIds: merged };
        });
      }
    });
  }, [authReady, authUser?.uid, recoveredStoryIds, route.page]);

  const myPollStoryIdsKey = useMemo(
    () =>
      myRemoteStories
        .filter((s) => s.isFromFirestore)
        .slice(0, 10)
        .map((s) => s.id)
        .join(','),
    [myRemoteStories]
  );

  useEffect(() => {
    if (!myPollStoryIdsKey || route.page === 'admin') return;
    const ids = myPollStoryIdsKey.split(',').filter(Boolean);
    return subscribeStoryPollsMap(ids, (countsMap) => {
      setMyPollCounts(countsMap);
    });
  }, [myPollStoryIdsKey, route.page]);

  // Real-time internal author notifications (comments, reactions, trending, votes against)
  useEffect(() => {
    if (!authReady || !authUser?.uid || route.page === 'admin') return;
    return subscribeStoryNotifications(authUser.uid, (list) => {
      setInternalNotifications(list);
      if (seenInternalNotifIdsRef.current === null) {
        seenInternalNotifIdsRef.current = new Set(list.map((n) => n.id));
        return;
      }
      for (const n of list) {
        if (seenInternalNotifIdsRef.current.has(n.id)) continue;
        seenInternalNotifIdsRef.current.add(n.id);
        if (!n.read) {
          pushToast(
            n.type === 'comment'
              ? 'Nouveau commentaire'
              : n.type === 'trending'
                ? 'En tendance !'
                : n.type === 'poll_against'
                  ? 'Résultat de ton dilemme'
                  : 'Nouvelle réaction',
            n.message,
            'pink'
          );
        }
      }
    });
  }, [authReady, authUser?.uid, route.page, pushToast]);

  // Real-time public signs of life (zero-PII online pings + latest reactions stream)
  useEffect(() => {
    if (route.page === 'admin') return;
    const unsubEvents = subscribeLiveEvents((events) => {
      setLiveEvents(events);
    }, 8);
    const unsubOnline = subscribeLiveOnlineCount((count) => {
      setLiveOnlineCount(count);
    });
    return () => {
      unsubEvents();
      unsubOnline();
    };
  }, [route.page]);

  useEffect(() => {
    if (!authReady || !authUser?.uid || route.page === 'admin') return;
    const pingIfVisible = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        void pingOnlinePresence();
      }
    };
    pingIfVisible();
    const id = window.setInterval(pingIfVisible, 60_000);
    return () => window.clearInterval(id);
  }, [authReady, authUser?.uid, route.page]);

  const handleRecoverByCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; count: number; error?: string }> => {
      const res = await recoverStoriesBySecretCode(rawCode);
      if (!res.ok) return { ok: false, count: 0, error: res.error };
      setSecretCode(res.code);
      setRecoveredStoryIds(res.storyIds);
      if (res.stories.length > 0) {
        setMyRemoteStories((prev) => {
          const map = new Map<string, Story>();
          [...res.stories, ...prev].forEach((s) => map.set(s.id, s));
          return Array.from(map.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        });
        setProfile((prev) => ({
          ...prev,
          myStoryIds: Array.from(new Set([...res.storyIds, ...prev.myStoryIds])),
        }));
      }
      pushToast('Code retrouvé', `${res.stories.length} histoire(s) synchronisée(s)`, 'success');
      return { ok: true, count: res.stories.length };
    },
    [pushToast]
  );

  // Subscribe to the signed-in reader's followed authors/stories
  useEffect(() => {
    if (!authReady || !authUser?.uid) return;
    const unsub = subscribeMySubscriptions(authUser.uid, (list) => {
      setFollowSubscriptions(list);
    });
    return () => unsub();
  }, [authReady, authUser?.uid]);

  // Listen to recent story/sequel alerts & admin push broadcasts (skip toast on initial load)
  useEffect(() => {
    const unsubAlerts = subscribeRecentStoryAlerts((list) => {
      setStoryAlerts(list);
      if (seenAlertIdsRef.current === null) {
        seenAlertIdsRef.current = new Set(list.map((a) => a.id));
        return;
      }
      for (const alert of list) {
        if (seenAlertIdsRef.current.has(alert.id)) continue;
        seenAlertIdsRef.current.add(alert.id);
        if (authUser?.uid && alert.authorId === authUser.uid) continue;
        if (doesAlertMatchSubscriptions(alert, followSubsRef.current)) {
          const notifTitle = alert.isSequel
            ? `Suite de ${alert.authorName}`
            : `Nouvelle histoire de ${alert.authorName}`;
          pushToast(notifTitle, alert.storyTitle, 'pink');
          void showLocalNotification(notifTitle, alert.storyTitle, `/histoire/${alert.storyId}`);
        }
      }
    }, 30);

    const unsubCampaigns = subscribePushCampaigns((list) => {
      setPushCampaigns(list);
      if (seenCampaignIdsRef.current === null) {
        seenCampaignIdsRef.current = new Set(list.map((c) => c.id));
        return;
      }
      for (const camp of list) {
        if (seenCampaignIdsRef.current.has(camp.id)) continue;
        seenCampaignIdsRef.current.add(camp.id);
        pushToast(camp.title, camp.body, 'pink');
        void showLocalNotification(camp.title, camp.body, camp.url);
      }
    }, 20);

    return () => {
      unsubAlerts();
      unsubCampaigns();
    };
  }, [authUser?.uid, pushToast]);

  const isStoryFollowed = useCallback(
    (story: Story) => checkIsStoryFollowed(story, followSubscriptions),
    [followSubscriptions]
  );

  const handleToggleFollow = useCallback(
    async (story: Story) => {
      const currentlyFollowed = checkIsStoryFollowed(story, followSubscriptions);
      if (currentlyFollowed) {
        setFollowSubscriptions((prev) =>
          prev.filter((s) => s.storyId !== story.id && s.authorId !== story.authorId)
        );
        await unsubscribeFromStoryAuthor(story);
        pushToast('Abonnement retiré', `Tu ne suis plus ${story.author}.`, 'dark');
        return;
      }
      await ensureSignedIn();
      const created = await subscribeToStoryAuthor(story);
      if (created) {
        setFollowSubscriptions((prev) => [
          created,
          ...prev.filter((s) => s.targetId !== created.targetId),
        ]);
        pushToast(
          `Abonné à ${story.author}`,
          'Tu seras alerté dès la publication de la suite.',
          'pink'
        );
      }
    },
    [followSubscriptions, ensureSignedIn, pushToast]
  );

  const handleEnablePush = useCallback(async () => {
    setEnablingPush(true);
    try {
      await ensureSignedIn();
      const tasteToStoryCategory: Partial<Record<TasteCategory, StoryCategory>> = {
        Amour: 'amour',
        Famille: 'famille',
        Drôle: 'drole',
        Triste: 'triste',
        Secret: 'secrets',
        Argent: 'argent',
        Travail: 'travail',
        Nuit: 'nuit',
      };
      const topCategories = Array.from(
        new Set(
          (Object.entries(userTaste.scoresCategories || {}) as Array<[TasteCategory, number]>)
            .filter(([, score]) => score > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([cat]) => tasteToStoryCategory[cat])
            .filter((cat): cat is StoryCategory => Boolean(cat))
        )
      ).slice(0, 8);
      const res = await enableWebPushNotifications(topCategories, activeLang);
      setNotificationPermission(getNotificationPermissionState());
      pushToast(
        res.ok ? 'Notifications activées' : 'Information notifications',
        res.message,
        res.ok ? 'success' : 'dark'
      );
    } finally {
      setEnablingPush(false);
    }
  }, [ensureSignedIn, userTaste.scoresCategories, activeLang, pushToast]);

  const notificationItems = useMemo(
    () =>
      buildInboxItems({
        alerts: storyAlerts,
        campaigns: pushCampaigns,
        internalNotifications,
        seenIds: seenNotificationIds,
        matchesAlert: (alert) =>
          !(authUser?.uid && alert.authorId === authUser.uid) &&
          doesAlertMatchSubscriptions(alert, followSubscriptions),
      }),
    [
      storyAlerts,
      pushCampaigns,
      internalNotifications,
      seenNotificationIds,
      followSubscriptions,
      authUser?.uid,
    ]
  );

  const unreadNotifications = useMemo(
    () => notificationItems.filter((item) => item.isUnread).length,
    [notificationItems]
  );

  const unreadInternalCount = useMemo(
    () => internalNotifications.filter((n) => !n.read).length,
    [internalNotifications]
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    const publicIds = notificationItems.filter((i) => !i.isInternal).map((i) => i.id);
    const next = markNotificationIdsSeen(publicIds);
    setSeenNotificationIds(next);
    const unreadInternalIds = internalNotifications.filter((n) => !n.read).map((n) => n.id);
    if (authUser?.uid && unreadInternalIds.length > 0) {
      setInternalNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      void markStoryNotificationsRead(authUser.uid, unreadInternalIds).catch(() => {});
    }
  }, [notificationItems, internalNotifications, authUser?.uid]);

  const handleOpenNotificationItem = useCallback(
    (item: NotificationInboxItem) => {
      if (item.isInternal && authUser?.uid) {
        const rawId = item.id.replace(/^in_/, '');
        setInternalNotifications((prev) =>
          prev.map((n) => (n.id === rawId ? { ...n, read: true } : n))
        );
        void markStoryNotificationsRead(authUser.uid, [rawId]).catch(() => {});
      } else {
        const next = markNotificationIdsSeen([item.id]);
        setSeenNotificationIds(next);
      }
      navigate(item.url || '/');
    },
    [navigate, authUser?.uid]
  );

  // ── Publish Story: saves remotely when signed in, seamlessly saves locally if auth isn't ready ──
  const handlePublish = useCallback(
    async (story: Story) => {
      if (isBanned) {
        pushToast('Compte suspendu', 'Tu ne peux plus publier pour le moment', 'dark');
        throw new Error('Ton compte est suspendu.');
      }
      if (siteConfig.maintenancePublish) {
        pushToast('Maintenance en cours', siteConfig.maintenanceMessage, 'dark');
        throw new Error(siteConfig.maintenanceMessage);
      }

      // Anti-spam publish cooldown piloted from /admin
      const cooldownMs = Math.max(0, (siteConfig.publishCooldownSec ?? 30) * 1000);
      if (cooldownMs > 0) {
        try {
          const lastAt = Number(localStorage.getItem(STORAGE_LAST_PUBLISH_KEY) || 0);
          const remainingSec = Math.ceil((lastAt + cooldownMs - Date.now()) / 1000);
          if (remainingSec > 0) {
            const msg = `Patiente encore ${remainingSec} s avant de publier une nouvelle histoire.`;
            pushToast('Pause anti-spam', msg, 'dark');
            throw new Error(msg);
          }
        } catch (err) {
          if (err instanceof Error && err.message.startsWith('Patiente')) throw err;
        }
      }

      let publishedRemotely = false;
      const ok = await ensureSignedIn();

      if (ok) {
        try {
          await createStoryInFirestore({
            id: story.id,
            title: story.title,
            text: story.text,
            lang: story.lang,
            langue: story.langue,
            category: story.category,
            categorie: story.categorie,
            author: story.author,
            isAnonymous: story.isAnonymous,
            avatarGradient: story.avatarGradient,
            audioUrl: '',
            audioDurationSec: 0,
            detectedCategory: story.detectedCategory,
            subCategory: story.subCategory,
            sousCategorie: story.sousCategorie,
            emotion: story.emotion,
            intensite: story.intensite,
            confiance: story.confiance,
            tags: story.tags,
            parentStoryId: story.parentStoryId,
            isSequel: story.isSequel,
          });
          void createStoryAlertOnPublish(story);
          void emitLiveEvent({
            type: 'publish',
            category: story.category,
            lang: story.lang,
            storyId: story.id,
            storyTitle: story.title,
          });
          if (secretCode && auth.currentUser?.uid) {
            void syncSecretCodeStories(
              secretCode,
              [story.id, ...profile.myStoryIds],
              auth.currentUser.uid
            );
          }
          publishedRemotely = true;
        } catch {
          // Fall back seamlessly to local publication with zero error banner
          publishedRemotely = false;
        }
      }

      if (!publishedRemotely) {
        setLocalCustomStories((prev) => [story, ...prev]);
      }

      try {
        localStorage.setItem(STORAGE_LAST_PUBLISH_KEY, String(Date.now()));
      } catch {
        // Ignore storage error
      }

      void trackAnalyticsEvent('publishes', story.lang, story.category);
      trackGA4Event('publish_story', {
        lang: story.lang,
        category: story.category,
        is_audio: false,
      });
      const isFirstPublish = !firstPostDone && profile.myStoryIds.length === 0;
      if (isFirstPublish) {
        markFirstConfessionPublished();
        setFirstPostDone(true);
        setFirstPostPopupOpen(false);
      }

      setProfile((prev) => ({
        ...prev,
        myStoryIds: [story.id, ...prev.myStoryIds],
      }));
      setConfessInitialDraft('');
      setConfessInitialCategory(null);
      setSelectedCategory('tout');
      setSearchQuery('');
      navigate('/');
      if (isFirstPublish) {
        const copy = getFirstConfessionCopy(story.lang);
        pushToast(copy.firstToastTitle, copy.firstToastSubtext, 'success');
      } else {
        pushToast('Confession publiée !', 'Elle est déjà visible en haut du feed', 'pink');
      }
    },
    [
      ensureSignedIn,
      firstPostDone,
      profile.myStoryIds,
      secretCode,
      navigate,
      pushToast,
      isBanned,
      siteConfig.maintenancePublish,
      siteConfig.maintenanceMessage,
      siteConfig.publishCooldownSec,
    ]
  );

  const openStoryDetail = useCallback(
    (id: string) => {
      const target = stories.find((s) => s.id === id);
      navigate(buildStoryPath(id, target?.title));
    },
    [stories, navigate]
  );

  const isPersonalizedHome = selectedCategory === 'tout' && searchQuery.trim() === '';

  // Personalized Home feed strictly locked to the visitor's detected language
  const personalizedItems = useMemo(() => {
    if (!isPersonalizedHome) return [];
    const baseTaste: UserTaste = {
      ...feedTasteSnapshot,
      langue: mapLangCodeToTaste(activeLang),
      dislikedIds: Array.from(
        new Set([...feedTasteSnapshot.dislikedIds, ...userTaste.dislikedIds])
      ),
    };
    return buildPersonalizedHomeFeed(langStories, baseTaste, {
      maxItems: Math.max(visibleCount, 20),
      searchQuery,
      strictLanguage: true,
      excludeIds: langStories.length > 1 && featuredStory?.id ? [featuredStory.id] : [],
      algoWeights: {
        personalizedPct: siteConfig.algoPersonalizedPct,
        discoveryPct: siteConfig.algoDiscoveryPct,
        trendingPct: siteConfig.algoTrendingPct,
        vocalBonus: siteConfig.algoVocalBonus,
      },
    });
  }, [
    isPersonalizedHome,
    langStories,
    featuredStory?.id,
    activeLang,
    feedTasteSnapshot,
    userTaste.dislikedIds,
    visibleCount,
    searchQuery,
    siteConfig.algoPersonalizedPct,
    siteConfig.algoDiscoveryPct,
    siteConfig.algoTrendingPct,
    siteConfig.algoVocalBonus,
  ]);

  // Category & search filtering strictly locked to the visitor's detected language
  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = langStories.filter((s) => {
      if (selectedCategory !== 'tout') {
        const catMatch = s.category === selectedCategory;
        const rawCat = (s.categorie || s.detectedCategory || '').toLowerCase();
        const detectedCatMatch =
          (selectedCategory === 'amour' && rawCat === 'amour') ||
          (selectedCategory === 'famille' && rawCat === 'famille') ||
          (selectedCategory === 'drole' && (rawCat === 'drôle' || rawCat === 'drole')) ||
          (selectedCategory === 'triste' && rawCat === 'triste') ||
          (selectedCategory === 'argent' && rawCat === 'argent') ||
          (selectedCategory === 'travail' &&
            (rawCat === 'travail' || rawCat === 'école' || rawCat === 'ecole')) ||
          (selectedCategory === 'secrets' &&
            (rawCat === 'secret' || rawCat === 'amitié' || rawCat === 'amitie' || rawCat === 'autre')) ||
          (selectedCategory === 'nuit' && rawCat === 'nuit');
        const emotionMatch =
          (selectedCategory === 'triste' && s.emotion === 'tristesse') ||
          (selectedCategory === 'amour' && s.emotion === 'amour') ||
          (selectedCategory === 'drole' && s.emotion === 'joie');
        if (!catMatch && !detectedCatMatch && !emotionMatch) return false;
      }
      if (q) {
        const hay = [
          s.title,
          s.text,
          s.transcription || '',
          s.author,
          s.category,
          s.categorie || '',
          s.detectedCategory || '',
          s.sousCategorie || s.subCategory || '',
          s.emotion || '',
          (s.tags || []).join(' '),
          s.lang,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortFreeRubriqueStories(dedupeStories(matched));
  }, [langStories, selectedCategory, searchQuery]);

  // Feed items (locked order while reading so view increments & pagination never jump cards around)
  const feedSignature = useMemo(
    () =>
      [
        activeLang,
        selectedCategory,
        searchQuery.trim().toLowerCase(),
        isPersonalizedHome ? 'p' : 'f',
        feedTasteSnapshot.lastActiveAt,
        siteConfig.algoPersonalizedPct,
        siteConfig.algoDiscoveryPct,
        siteConfig.algoTrendingPct,
        siteConfig.algoVocalBonus,
      ].join('|'),
    [
      activeLang,
      selectedCategory,
      searchQuery,
      isPersonalizedHome,
      feedTasteSnapshot.lastActiveAt,
      siteConfig.algoPersonalizedPct,
      siteConfig.algoDiscoveryPct,
      siteConfig.algoTrendingPct,
      siteConfig.algoVocalBonus,
    ]
  );

  const feedItems = useMemo<Array<{ key: string; story: Story; reasonBadge?: string }>>(() => {
    let rawItems: Array<{ key: string; story: Story; reasonBadge?: string }>;
    if (isPersonalizedHome) {
      rawItems = personalizedItems.map((item) => ({
        key: item.key,
        story: item.story,
        reasonBadge: item.reasonBadge,
      }));
    } else if (firestoreStories.length > 0) {
      rawItems = filteredStories.map((story) => ({ key: story.id, story }));
    } else if (filteredStories.length === 0) {
      rawItems = [];
    } else {
      rawItems = filteredStories.slice(0, visibleCount).map((story) => ({ key: story.id, story }));
    }

    const prevIds =
      feedOrderRef.current.signature === feedSignature ? feedOrderRef.current.ids : [];
    const stabilized = stabilizeFeedOrder(prevIds, rawItems);
    feedOrderRef.current = { signature: feedSignature, ids: stabilized.orderIds };
    return stabilized.items;
  }, [
    isPersonalizedHome,
    personalizedItems,
    firestoreStories.length,
    filteredStories,
    visibleCount,
    feedSignature,
  ]);

  // IntersectionObserver: paginate Firestore cursor or expand sample feed
  useEffect(() => {
    if (route.page !== 'home') return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || loadingMore) return;

        if (firestoreStories.length > 0) {
          if (!hasMoreRemote || !lastCursor) return;
          setLoadingMore(true);
          fetchStoriesPage({ pageSize: 12, cursor: lastCursor })
            .then((res) => {
              setFirestoreStories((prev) => {
                const seen = new Set(prev.map((s) => s.id));
                return [...prev, ...res.stories.filter((s) => !seen.has(s.id))];
              });
              setLastCursor(res.lastDoc);
              setHasMoreRemote(res.hasMore);
            })
            .catch(() => {})
            .finally(() => setLoadingMore(false));
        } else if (filteredStories.length > 0) {
          setLoadingMore(true);
          window.setTimeout(() => {
            setVisibleCount((prev) => prev + 6);
            setLoadingMore(false);
          }, 260);
        }
      },
      { rootMargin: '450px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [route.page, loadingMore, firestoreStories.length, hasMoreRemote, lastCursor, filteredStories.length]);

  const trendingStories = useMemo(() => {
    const now = Date.now();
    return [...langStories]
      .sort((a, b) => computeTrendingScore(b, now) - computeTrendingScore(a, now))
      .slice(0, 5);
  }, [langStories]);

  const trendingIdSet = useMemo(
    () => new Set(trendingStories.map((s) => s.id)),
    [trendingStories]
  );

  // Notify author once if one of their published Firestore stories enters top trending
  useEffect(() => {
    if (!authReady || !authUser?.uid || route.page === 'admin') return;
    for (const s of trendingStories.slice(0, 3)) {
      if (!s.isFromFirestore || s.authorId !== authUser.uid) continue;
      const totalEng =
        s.reactions.love +
        s.reactions.laugh +
        s.reactions.sad +
        s.reactions.hug +
        s.meTooCount +
        (s.commentsCount ?? s.comments.length);
      if (totalEng < 2 || trendingNotifiedRef.current.has(s.id)) continue;
      trendingNotifiedRef.current.add(s.id);
      void emitStoryNotification({
        recipientAuthorId: authUser.uid,
        storyId: s.id,
        storyTitle: s.title,
        type: 'trending',
        notifId: `trend_${s.id}`.slice(0, 120),
        message: `Ton histoire « ${s.title.slice(0, 75)} » monte en tendance`,
        reactionCount: totalEng,
        allowSelf: true,
      });
    }
  }, [authReady, authUser?.uid, trendingStories, route.page]);

  const dailyChallenge = useMemo(() => getDailyChallenge(activeLang), [activeLang]);

  const latestLiveEvent = useMemo(() => {
    const match = liveEvents.find((ev) => ev.lang === activeLang) || liveEvents[0] || null;
    return match;
  }, [liveEvents, activeLang]);

  const latestLiveEventText = useMemo(
    () => (latestLiveEvent ? formatLiveEventMessage(latestLiveEvent, activeLang) : null),
    [latestLiveEvent, activeLang]
  );

  const pageAdConfig: PageAdConfig = {
    enabled: siteConfig.adsEnabled && userTaste.onboardingCompleted,
    consentAccepted: cookieConsent === 'accepted',
    pubId: siteConfig.adsensePubId,
    slotFeed: siteConfig.adsenseSlotFeed,
    slotSidebar: siteConfig.adsenseSlotSidebar,
    feedFrequency: Math.max(1, siteConfig.adFeedFrequency || 5),
  };

  const commonHandlers = {
    profile,
    onReact: (id: string, type: ReactionType) => void handleReact(id, type),
    onMeToo: (id: string) => void handleMeToo(id),
    onAddComment: (id: string, text: string) => void handleAddComment(id, text),
    onLoadComments: (id: string) => void handleLoadComments(id),
    onReport: (id: string) => void handleReport(id),
    onNotInterested: handleNotInterested,
    onShare: handleShare,
    isStoryFollowed,
    onToggleFollow: (s: Story) => void handleToggleFollow(s),
    onOpenDetail: openStoryDetail,
    onMarkRead: handleMarkRead,
    onStoryDwell: handleStoryDwell,
    onStoryFullRead: handleStoryFullRead,
  };

  const activeSeoIntro =
    selectedCategory !== 'tout'
      ? getCategorySeoCopy(activeLang, selectedCategory as StoryCategory)
      : HOME_SEO_COPY[activeLang];

  const isAdminRoute = route.page === 'admin';

  // Ranked, deduplicated, high-engagement stories for the full-screen "Tu aurais fait quoi ?" arrival feed
  const wwydStories = useMemo(() => {
    const ranked = buildHookFeedStories(langStories, activeLang);
    if (ranked.length === 0) return [];
    const prevIds = wwydOrderRef.current.lang === activeLang ? wwydOrderRef.current.ids : [];
    const map = new Map(ranked.map((s) => [s.id, s]));
    const ordered: Story[] = [];
    const seen = new Set<string>();
    for (const id of prevIds) {
      const s = map.get(id);
      if (s && !seen.has(id)) {
        ordered.push(s);
        seen.add(id);
      }
    }
    for (const s of ranked) {
      if (!seen.has(s.id)) {
        ordered.push(s);
        seen.add(s.id);
      }
    }
    wwydOrderRef.current = { lang: activeLang, ids: ordered.map((s) => s.id) };
    return ordered;
  }, [langStories, activeLang]);

  const isWwydActive = isWwydViewCandidate && wwydStories.length > 0;

  return (
    <div
      className={
        isAdminRoute
          ? 'min-h-screen bg-[#FFF9FB] text-[#0A0A0A]'
          : 'min-h-screen bg-[#FFF9FB] text-[#0A0A0A] transition-colors duration-200 dark:bg-[#0B090D] dark:text-[#F8F5F7]'
      }
    >
      {isWwydActive && (
        <WhatWouldYouDoFeed
          stories={wwydStories}
          lang={activeLang}
          likedReactions={profile.likedReactions}
          meTooIds={profile.meTooIds}
          onlineCount={onlineCount}
          trendingIds={trendingIdSet}
          latestEventText={latestLiveEventText}
          onReact={(id, type) => void handleReact(id, type)}
          onMeToo={(id) => void handleMeToo(id)}
          onOpenDetail={(id) => {
            handleExitWwyd();
            openStoryDetail(id);
          }}
          onStoryRead={handleMarkRead}
          onVoteCast={(storyId) => handleWwydVote(storyId)}
          onOpenConfess={() => {
            setConfessInitialCategory(null);
            setConfessInitialDraft('');
            setConfessOpen(true);
          }}
          onExitToSite={handleExitWwyd}
          showTutorial={Boolean(eligibleForTutorialRef.current)}
          onTutorialComplete={() => {
            eligibleForTutorialRef.current = false;
            markActionTutorialDone();
          }}
          onTutorialSkip={() => {
            eligibleForTutorialRef.current = false;
            markActionTutorialDone();
          }}
        />
      )}

      {!isAdminRoute && !isOnboardingActive && !isWwydActive && (
        <Header
          route={route}
          onNavigate={navigate}
          detectedLang={activeLang}
          countryLabel={detectedCountryLabel}
          onlineCount={onlineCount}
          searchOpen={searchOpen}
          onToggleSearch={setSearchOpen}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (route.page !== 'home' && q.trim()) navigate('/');
          }}
          onOpenConfess={() => setConfessOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          notificationItems={notificationItems}
          unreadNotifications={unreadNotifications}
          followedCount={followSubscriptions.length}
          notificationPermission={notificationPermission}
          enablingPush={enablingPush}
          onEnablePush={() => void handleEnablePush()}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onOpenNotificationItem={handleOpenNotificationItem}
        />
      )}

      {!isAdminRoute &&
        !isOnboardingActive &&
        !isWwydActive &&
        !returnBannerDismissed &&
        unreadInternalCount > 0 && (() => {
          const copy = formatReturnBannerText(unreadInternalCount, activeLang);
          return (
            <div className="border-b border-[#F2DCE6] bg-[#FFF4F8] px-4 py-2 text-[12.5px] dark:border-[#FF2E7A]/20 dark:bg-[#1E1420]">
              <div className="mx-auto flex max-w-[1260px] items-center justify-between gap-3">
                <p className="min-w-0 truncate font-medium text-[#0A0A0A] dark:text-zinc-100">
                  {copy.headline}
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReturnBannerDismissed(true);
                      navigate('/profil');
                    }}
                    className="font-bold text-[#D01057] hover:underline dark:text-[#FF8BB4]"
                  >
                    {copy.cta}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReturnBannerDismissed(true)}
                    aria-label="Fermer"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#6B5F66] hover:bg-[#F3E2EA] dark:text-zinc-400 dark:hover:bg-white/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {siteConfig.announcementEnabled &&
        siteConfig.announcementText.trim() &&
        !isAdminRoute &&
        !isOnboardingActive &&
        !isWwydActive && (
          <div className="bg-pink-gradient px-4 py-2 text-center text-[12.5px] font-semibold text-white">
            <span>{siteConfig.announcementText}</span>
            {siteConfig.announcementLink.trim() && (
              <a
                href={siteConfig.announcementLink.trim()}
                onClick={(e) => {
                  const link = siteConfig.announcementLink.trim();
                  if (link.startsWith('/')) {
                    e.preventDefault();
                    navigate(link);
                  }
                }}
                className="ml-2 underline underline-offset-2 hover:opacity-90"
              >
                En savoir plus
              </a>
            )}
          </div>
        )}

      <main className={isAdminRoute || isOnboardingActive || isWwydActive ? '' : 'pb-[82px] md:pb-6'}>
        {route.page === 'home' && !isOnboardingActive && !isWwydActive && (
          <>
            <Hero
              featuredStory={featuredStory}
              totalStories={totalStories}
              activeLang={activeLang}
              countryLabel={detectedCountryLabel}
              onlineCount={onlineCount}
              storiesToday={storiesToday}
              onMeTooFeatured={() => void handleMeToo(featuredStory.id)}
              isFeaturedMeToo={profile.meTooIds.includes(featuredStory.id)}
              onReadFirst={() =>
                feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              onOpenFeatured={() => openStoryDetail(featuredStory.id)}
              onOpenConfess={() => setConfessOpen(true)}
            />

            <div
              ref={feedTopRef}
              className="sticky top-[54px] z-30 mx-auto max-w-[1260px] scroll-mt-20 border-b border-[#F2E3EB]/70 bg-[#FFF9FB]/92 px-3 py-1.5 backdrop-blur-md md:static md:border-b-0 md:bg-transparent md:px-6 md:py-0 md:backdrop-blur-none dark:border-white/10 dark:bg-[#0B090D]/92 md:dark:bg-transparent"
            >
              <div className="flex min-h-[40px] items-center justify-between gap-2 md:min-h-[48px] md:gap-3">
                <div className="no-scrollbar touch-scroll-x flex min-h-[38px] flex-1 snap-x items-center gap-1.5 overflow-x-auto py-0.5 md:min-h-[46px] md:gap-2 md:py-1">
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setVisibleCount(10);
                          const nextPath =
                            cat.id === 'tout'
                              ? buildLangPath(activeLang)
                              : buildCategoryPath(activeLang, cat.id as StoryCategory);
                          window.history.pushState({}, '', nextPath);
                          setRoute({
                            page: 'home',
                            lang: activeLang,
                            category: cat.id === 'tout' ? undefined : (cat.id as StoryCategory),
                          });
                          const tasteCat = mapStoryCategoryToTaste(cat.id);
                          if (tasteCat) {
                            learnTaste('rubriqueClick', undefined, tasteCat);
                          }
                        }}
                        className={`inline-flex h-[34px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-bold transition-all active:scale-95 md:h-[38px] md:px-4 md:text-[13px] ${
                          active
                            ? 'bg-[#0A0A0A] text-white shadow-sm dark:bg-[#FF2E7A] dark:text-white'
                            : 'border border-[#EFE0E8] bg-white text-[#3F373B] hover:border-[#FF6B9D] hover:text-[#0A0A0A] dark:border-white/10 dark:bg-[#17121C] dark:text-zinc-300 dark:hover:text-white'
                        }`}
                      >
                        {cat.emoji && <span>{cat.emoji}</span>}
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mx-auto mt-2.5 grid max-w-[1260px] grid-cols-1 gap-4 px-3 md:mt-5 md:gap-6 md:px-6 lg:grid-cols-[1fr_336px]">
              <div className="min-w-0">
                {/* Clear 1-line value proposition visible on both mobile & desktop */}
                <div
                  dir="ltr"
                  className="mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[14px] border border-[#F3E4EC] bg-white px-3 py-2 text-[12px] shadow-pink-soft md:mb-4 md:rounded-[16px] md:px-4 md:py-2.5 md:text-[13px] dark:border-white/10 dark:bg-[#141018]"
                >
                  <p className="font-semibold leading-snug text-[#0A0A0A] dark:text-zinc-100">
                    {activeLang === 'EN'
                      ? 'Real, 100% anonymous confessions — read freely, react, or share your own.'
                      : 'Confessions vraies et 100 % anonymes — lis sans compte, réagis ou raconte la tienne.'}
                  </p>
                  <span className="hidden shrink-0 items-center gap-1.5 text-[11.5px] font-medium text-[#6B5F66] sm:inline-flex dark:text-zinc-400">
                    <span aria-hidden="true">{LANGUAGE_META[activeLang].flag}</span>
                    <span>{LANGUAGE_META[activeLang].name}</span>
                    {detectedCountryLabel && (
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="h-3 w-3 text-[#FF2E7A]" />
                        {detectedCountryLabel}
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{getAutoFeedHint(activeLang)}</span>
                  </span>
                </div>

                {/* Live real-time signs of life (online count, latest event, trending flame) */}
                <LivePulseStrip
                  onlineCount={onlineCount}
                  latestEvent={latestLiveEvent}
                  trendingCount={trendingStories.length}
                  lang={activeLang}
                  onOpenStory={openStoryDetail}
                  onOpenTrending={() => navigate('/tendances')}
                />

                {/* Daily rotating challenge */}
                <DailyChallengeCard
                  challenge={dailyChallenge}
                  onStart={handleStartDailyChallenge}
                />

                {!firstPostDone && profile.myStoryIds.length === 0 && (
                  <FirstConfessionBar lang={activeLang} onStart={openConfessWithDraft} />
                )}

                {(selectedCategory !== 'tout' || searchQuery.trim()) && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#F5DCE8] bg-white px-4 py-2.5 text-[12.5px] dark:border-white/10 dark:bg-[#17121C]">
                    <span className="font-medium text-[#52484E] dark:text-zinc-300">
                      <strong className="text-[#0A0A0A] dark:text-white">
                        {filteredStories.length}
                      </strong>{' '}
                      confession{filteredStories.length > 1 ? 's' : ''} affichée
                      {filteredStories.length > 1 ? 's' : ''}
                      {selectedCategory !== 'tout' ? ` • ${selectedCategory}` : ''}
                      {searchQuery.trim() ? ` • « ${searchQuery.trim()} »` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('tout');
                        setSearchQuery('');
                      }}
                      className="font-bold text-[#D01057] hover:underline dark:text-[#FF8BB4]"
                    >
                      Réinitialiser
                    </button>
                  </div>
                )}

                {feedItems.length === 0 ? (
                  <div className="rounded-[22px] border border-dashed border-[#E6CFD9] bg-white p-10 text-center dark:border-white/15 dark:bg-[#141018]">
                    <Sparkles className="mx-auto h-7 w-7 text-[#FF2E7A]" />
                    <p className="mt-3 font-display text-[17px] font-bold text-[#0A0A0A] dark:text-white">
                      Aucune confession trouvée
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#6B5F66] dark:text-zinc-400">
                      Essaie un autre mot-clé ou sois la première personne à raconter cette histoire.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfessOpen(true)}
                      className="bg-pink-gradient shadow-pink-btn mt-4 rounded-full px-5 py-2.5 text-[13px] font-bold text-white"
                    >
                      Écrire anonymement
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {feedItems.map(({ key, story, reasonBadge }, idx) => (
                      <React.Fragment key={key}>
                        <StoryCard
                          story={story}
                          userReactions={profile.likedReactions[story.id] || {}}
                          isMeToo={profile.meTooIds.includes(story.id)}
                          isReported={profile.reportedIds.includes(story.id)}
                          isFollowed={isStoryFollowed(story)}
                          isTrending={trendingIdSet.has(story.id)}
                          reasonBadge={reasonBadge}
                          onReact={(id, type) => void handleReact(id, type)}
                          onMeToo={(id) => void handleMeToo(id)}
                          onAddComment={(id, text) => void handleAddComment(id, text)}
                          onLoadComments={(id) => void handleLoadComments(id)}
                          onReport={(id) => void handleReport(id)}
                          onNotInterested={handleNotInterested}
                          onShare={handleShare}
                          onToggleFollow={(s) => void handleToggleFollow(s)}
                          onOpenDetail={openStoryDetail}
                          onMarkRead={handleMarkRead}
                          onStoryDwell={handleStoryDwell}
                          onStoryFullRead={handleStoryFullRead}
                        />
                        {!firstPostDone &&
                          profile.myStoryIds.length === 0 &&
                          (idx === 1 || (feedItems.length === 1 && idx === 0)) && (
                            <FirstConfessionInFeedCard
                              lang={activeLang}
                              onStart={openConfessWithDraft}
                            />
                          )}
                        {userTaste.onboardingCompleted &&
                          (idx + 1) % Math.max(1, siteConfig.adFeedFrequency || 5) === 0 && (
                            <AdPlaceholder
                              variant="feed"
                              enabled={siteConfig.adsEnabled}
                              consentAccepted={cookieConsent === 'accepted'}
                              pubId={siteConfig.adsensePubId}
                              slot={siteConfig.adsenseSlotFeed}
                            />
                          )}
                      </React.Fragment>
                    ))}
                  </div>
                )}

                <div ref={sentinelRef} className="mt-6 flex flex-col items-center justify-center py-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#F0DFE8] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#5C5157] shadow-sm dark:border-white/10 dark:bg-[#17121C] dark:text-zinc-300">
                    {loadingMore ? (
                      <>
                        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#FF2E7A]" />
                        <span>Chargement de nouvelles histoires...</span>
                      </>
                    ) : firestoreStories.length > 0 && !hasMoreRemote ? (
                      <span>Tu as lu toutes les histoires récentes. Écris la suivante !</span>
                    ) : (
                      <span>↓ On t&apos;a gardé ta place, continue à scroller</span>
                    )}
                  </div>
                </div>

                {/* Visible SEO intro section in active language/category */}
                <section
                  dir="ltr"
                  className="mt-6 rounded-[20px] border border-[#F3E4EC] bg-white/80 px-5 py-4 text-left dark:border-white/10 dark:bg-[#141018]/75"
                >
                  <h2 className="font-display text-[15px] font-extrabold text-[#0A0A0A] dark:text-white">
                    {activeSeoIntro.heading}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#5C5157] dark:text-zinc-400">
                    {activeSeoIntro.intro}
                  </p>
                </section>
              </div>

              <Sidebar
                trendingStories={trendingStories}
                onlineCount={onlineCount}
                sessionMinutes={sessionMinutes}
                readCount={profile.readStoryIds.length}
                adConfig={{
                  enabled: siteConfig.adsEnabled && userTaste.onboardingCompleted,
                  consentAccepted: cookieConsent === 'accepted',
                  pubId: siteConfig.adsensePubId,
                  slotSidebar: siteConfig.adsenseSlotSidebar,
                }}
                onOpenStory={openStoryDetail}
                onOpenConfess={() => setConfessOpen(true)}
                onOpenProfile={() => navigate('/profil')}
                onOpenCommunity={() => navigate('/communaute')}
              />
            </div>
          </>
        )}

        <Suspense fallback={<ConfessLoader variant="page" label="Chargement…" />}>
          {route.page === 'tendances' && !isOnboardingActive && (
            <TrendingPage stories={langStories} handlers={commonHandlers} adConfig={pageAdConfig} />
          )}

          {route.page === 'communaute' && !isOnboardingActive && (
            <CommunityPage
              onlineCount={onlineCount}
              readCount={profile.readStoryIds.length}
              onOpenConfess={() => setConfessOpen(true)}
              adConfig={pageAdConfig}
            />
          )}

          {route.page === 'actus' && !isOnboardingActive && (
            <ActusListPage
              articles={actusList}
              loading={actusLoading}
              onNavigate={navigate}
              adConfig={pageAdConfig}
            />
          )}

          {route.page === 'actu' && !isOnboardingActive && (() => {
            const detail =
              actusList.find((a) => a.slug === route.slug) ||
              (activeActuDetail?.slug === route.slug ? activeActuDetail : null);
            return (
              <ActuDetailPage
                article={detail}
                loading={!detail && missingActuSlug !== route.slug}
                related={actusList.filter((a) => a.slug !== route.slug)}
                onNavigate={navigate}
                adConfig={pageAdConfig}
              />
            );
          })()}

          {route.page === 'profil' && !isOnboardingActive && (
            <ProfilePage
              profile={profile}
              stories={stories}
              myRemoteStories={myRemoteStories}
              myPollCounts={myPollCounts}
              trendingIds={trendingIdSet}
              secretCode={secretCode}
              lang={activeLang}
              onRecoverByCode={handleRecoverByCode}
              onUpdateProfile={(pseudo, avatarGradient) => {
                setProfile((prev) => ({ ...prev, pseudo, avatarGradient }));
                if (authReady && authUser) {
                  void saveUserProfileInFirestore(pseudo, avatarGradient);
                }
                pushToast('Profil mis à jour', pseudo || 'Mode anonyme actif', 'success');
              }}
              onOpenConfess={() => setConfessOpen(true)}
              handlers={commonHandlers}
              adConfig={pageAdConfig}
            />
          )}

          {route.page === 'admin' && (
            <AdminPage
              authUser={authUser}
              authReady={authReady}
              authError={adminAuthError}
              authLoading={adminAuthLoading}
              siteConfig={siteConfig}
              onGoogleSignIn={handleGoogleSignIn}
              onGoogleRedirectSignIn={handleGoogleRedirectSignIn}
              onSignOut={handleSignOut}
              onBack={() => navigate('/')}
              onConfigSaved={(cfg) => setSiteConfig(cfg)}
              onNotify={pushToast}
            />
          )}

          {route.page === 'histoire' && !isOnboardingActive && (() => {
            const currentDetailStory = stories.find((s) => s.id === route.id);
            const detailLang = currentDetailStory?.lang || activeLang;
            return (
              <StoryDetailPage
                story={currentDetailStory}
                loading={!currentDetailStory && missingStoryId !== route.id}
                related={dedupeStories(
                  filterStoriesByLanguage(visibleStories, detailLang).filter(
                    (s) => s.id !== route.id
                  )
                )}
                currentUid={authUser?.uid || null}
                isAdmin={Boolean(
                  authUser &&
                    !authUser.isAnonymous &&
                    (authUser.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
                    authUser.emailVerified
                )}
                onDeleteComment={(sId, cId) => void handleDeleteComment(sId, cId)}
                onStoryReadToEnd={triggerWhatsAppPopup}
                onBack={() => navigate('/')}
                handlers={commonHandlers}
                adConfig={pageAdConfig}
              />
            );
          })()}

          {(route.page === 'regles' ||
            route.page === 'confidentialite' ||
            route.page === 'conditions' ||
            route.page === 'a-propos' ||
            route.page === 'contact') && (
            <LegalPage
              type={route.page}
              lang={activeLang}
              onBack={() => navigate('/')}
              onNotify={(msg) => pushToast(msg, undefined, 'success')}
              adConfig={pageAdConfig}
            />
          )}
          {route.page === 'not-found' && (
            <ErrorPage
              code="404"
              errorType="HTTP 404 • Page introuvable"
              title="Cette page ne fonctionne pas"
              description="L'adresse que tu as ouverte est introuvable, déplacée ou n'existe pas sur confess."
              detail={`Chemin : ${route.path}`}
              onGoHome={() => navigate('/')}
              onRetry={() => window.location.reload()}
            />
          )}
        </Suspense>
      </main>

      {route.page !== 'admin' && !isOnboardingActive && !isWwydActive && (
        <Footer
          lang={activeLang}
          onNavigate={navigate}
          onOpenCookies={() => {
            setCookieManuallyOpened(true);
            setCookieBannerOpen(true);
          }}
        />
      )}

      {!isAdminRoute && !isOnboardingActive && !isWwydActive && (
        <MobileNav
          route={route}
          lang={activeLang}
          unreadStoriesBadge={unreadInternalCount}
          onNavigate={navigate}
          onOpenConfess={() => {
            setConfessInitialCategory(null);
            setConfessInitialDraft('');
            setConfessOpen(true);
          }}
        />
      )}

      {/* Desktop always-visible compact bottom CTA */}
      {!isAdminRoute && !isOnboardingActive && !isWwydActive && (
        <button
          type="button"
          onClick={() => {
            setConfessInitialCategory(null);
            setConfessInitialDraft('');
            setConfessOpen(true);
          }}
          className="bg-pink-gradient shadow-pink-btn fixed bottom-5 right-5 z-40 hidden min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-extrabold text-white transition-transform hover:scale-[1.03] active:scale-[0.97] md:inline-flex"
        >
          <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeLang === 'EN' ? 'Share your secret' : 'Raconte ton secret'}</span>
        </button>
      )}

      {confessOpen && (
        <Suspense fallback={null}>
          <ConfessModal
            isOpen={confessOpen}
            defaultLang={activeLang}
            userPseudo={profile.pseudo}
            userAvatarGradient={profile.avatarGradient}
            maxTextLength={siteConfig.maxTextLength}
            forbiddenWords={siteConfig.forbiddenWords}
            maintenancePublish={siteConfig.maintenancePublish}
            maintenanceMessage={siteConfig.maintenanceMessage}
            isBanned={isBanned}
            initialDraft={confessInitialDraft}
            initialCategory={confessInitialCategory}
            isFirstConfession={!firstPostDone && profile.myStoryIds.length === 0}
            myStories={stories.filter((s) => profile.myStoryIds.includes(s.id))}
            onClose={() => {
              setConfessOpen(false);
              setConfessInitialDraft('');
              setConfessInitialCategory(null);
            }}
            onPublish={handlePublish}
          />
        </Suspense>
      )}

      {shareStory && (
        <Suspense fallback={null}>
          <ShareCardModal
            story={shareStory}
            onClose={() => setShareStory(null)}
            onShared={(s) => {
              learnTaste('share', s);
              void trackAnalyticsEvent('shares', s.lang, s.category);
              trackGA4Event('share_card', {
                lang: s.lang,
                category: s.category,
              });
            }}
            onNotify={pushToast}
          />
        </Suspense>
      )}

      {isDeferredOnboardingVisible && (
        <Suspense fallback={null}>
          <OnboardingModal
            mode={!userTaste.onboardingCompleted ? 'onboarding' : 'return'}
            initialTaste={userTaste}
            detectedLang={activeLang}
            detectedCountryLabel={detectedCountryLabel}
            onCompleteOnboarding={(data: {
              langue: TasteLanguage;
              intention: TasteIntention;
              humeur: TasteMood;
              categories: TasteCategory[];
              prefereVocal: boolean;
            }) => {
              const nextTaste = buildInitialTasteFromOnboarding(data);
              setUserTaste(nextTaste);
              setFeedTasteSnapshot(nextTaste);
              setReturnPromptOpen(false);
              setOnboardingDeferredShown(true);
              persistTaste(nextTaste, true);
              trackGA4Event('onboarding_complete', {
                lang: data.langue.toUpperCase(),
                intention: data.intention,
                mood: data.humeur,
              });
              pushToast('Ton fil est prêt !', 'Personnalisé selon tes envies', 'pink');
            }}
            onCompleteReturn={(update) => {
              const nextTaste = applyReturnQuestionAnswer(userTaste, update);
              setUserTaste(nextTaste);
              setFeedTasteSnapshot(nextTaste);
              setReturnPromptOpen(false);
              setOnboardingDeferredShown(true);
              persistTaste(nextTaste, true);
              pushToast('Fil mis à jour', 'Adapté à ton mood du jour', 'pink');
            }}
            onSkipReturn={() => {
              const nextTaste: UserTaste = {
                ...userTaste,
                onboardingCompleted: true,
                lastReturnPromptAt: Date.now(),
                lastActiveAt: Date.now(),
                returnPromptCount: userTaste.returnPromptCount + 1,
              };
              setUserTaste(nextTaste);
              setReturnPromptOpen(false);
              setOnboardingDeferredShown(true);
              persistTaste(nextTaste, true);
            }}
            onStartFirstConfession={(data: {
              langue: TasteLanguage;
              intention: TasteIntention;
              humeur: TasteMood;
              categories: TasteCategory[];
              prefereVocal: boolean;
            }) => {
              const nextTaste = buildInitialTasteFromOnboarding(data);
              setUserTaste(nextTaste);
              setFeedTasteSnapshot(nextTaste);
              setReturnPromptOpen(false);
              setOnboardingDeferredShown(true);
              persistTaste(nextTaste, true);
              trackGA4Event('onboarding_complete', {
                lang: data.langue.toUpperCase(),
                intention: data.intention,
                mood: data.humeur,
              });
              openConfessWithDraft();
            }}
          />
        </Suspense>
      )}

      {isCookieBannerVisible && (
        <Suspense fallback={null}>
          <CookieBanner
            isOpen
            lang={activeLang}
            onAccept={() => {
              saveCookieConsent('accepted');
              setCookieConsent('accepted');
              setCookieBannerOpen(false);
              setCookieManuallyOpened(false);
            }}
            onRefuse={() => {
              saveCookieConsent('refused');
              setCookieConsent('refused');
              setCookieBannerOpen(false);
              setCookieManuallyOpened(false);
            }}
            onOpenPrivacy={() => {
              setCookieBannerOpen(false);
              setCookieManuallyOpened(false);
              navigate('/confidentialite');
            }}
          />
        </Suspense>
      )}

      {firstPostPopupOpen && !firstPostPopupBlocked && (
        <FirstConfessionPopup
          isOpen
          lang={activeLang}
          onStart={openConfessWithDraft}
          onDismiss={handleDismissFirstPostPopup}
        />
      )}

      {waPopupOpen && !waPopupBlocked && (
        <Suspense fallback={null}>
          <WhatsAppChannelPopup
            isOpen
            onJoin={handleJoinWhatsAppPopup}
            onDismiss={handleDismissWhatsAppPopup}
          />
        </Suspense>
      )}

      <div
        aria-live="polite"
        className="pointer-events-none fixed right-3 top-[84px] z-50 flex flex-col gap-2 sm:right-5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-toast-in pointer-events-auto max-w-[300px] rounded-[16px] px-4 py-3 text-[12.5px] shadow-xl ${
              toast.tone === 'pink'
                ? 'bg-pink-gradient text-white shadow-pink-btn'
                : toast.tone === 'success'
                  ? 'bg-[#0A0A0A] text-white ring-1 ring-emerald-400/40'
                  : 'bg-[#0B0A0D] text-white ring-1 ring-white/15'
            }`}
          >
            <p className="font-bold leading-snug">{toast.message}</p>
            {toast.subtext && <p className="mt-0.5 text-[11px] opacity-85">{toast.subtext}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
