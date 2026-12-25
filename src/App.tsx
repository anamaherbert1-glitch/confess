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
import { MapPin, Search, Sparkles } from 'lucide-react';
import { AdPlaceholder } from './components/AdPlaceholder';
import { ErrorPage } from './components/ErrorPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MobileNav } from './components/MobileNav';
import { Sidebar } from './components/Sidebar';
import { StoryCard } from './components/StoryCard';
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
  isValidHeroAudioUrl,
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
  uploadStoryAudio,
} from './services/storiesService';
import { fetchActuBySlug, subscribePublishedActus } from './services/actusService';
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
import { ambientAudio } from './utils/audio';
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
  filterStoriesByLanguage,
  loadUserTasteLocal,
  mapLangCodeToTaste,
  mapStoryCategoryToTaste,
  mergeLiveStories,
  mergeUserTaste,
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

// Lazy-loaded heavy modules & modals not needed on first paint
const AdminPage = lazy(() =>
  import('./components/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AudioPlayerBar = lazy(() =>
  import('./components/AudioPlayerBar').then((m) => ({ default: m.AudioPlayerBar }))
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
const VocalPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.VocalPage }))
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
    /^\/(fr|en|es|pt|ar|zh)\/herbert(?:\/|$)/.test(lower) ||
    lowerHash === '/herbert' ||
    lowerHash.startsWith('/herbert/')
  ) {
    return { page: 'admin' };
  }

  const clean = lower;
  if (clean === '/tendances') return { page: 'tendances' };
  if (clean === '/vocal') return { page: 'vocal' };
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
  const langCatMatch = clean.match(/^\/(fr|en|es|pt|ar|zh)(?:\/([a-z-]+))?$/i);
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
  // View increments tracked per session so opening/listening once adds +1 cleanly
  const viewedIdsRef = useRef<Set<string>>(new Set());
  // Track stories that already earned vocal >80% taste boost this session
  const vocalRewardedIdsRef = useRef<Set<string>>(new Set());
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
  const [shareStory, setShareStory] = useState<Story | null>(null);

  // Cookie consent state (Consent Mode v2 — gates GA4 & AdSense)
  const [cookieConsent, setCookieConsent] = useState<ConsentStatus>(() => getCookieConsent());
  const [cookieBannerOpen, setCookieBannerOpen] = useState<boolean>(
    () => getCookieConsent() === null
  );
  // WhatsApp channel popup (never on arrival; 25s, story read to bottom, or "Moi aussi")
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

  // Global Audio Player State
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioElapsed, setAudioElapsed] = useState(0);
  const realAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioTimerRef = useRef<number | null>(null);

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

  // Real-time presence/{uid} heartbeat: every 20s while visible, pauses if hidden >60s, sets online:false on leave
  const isOnboardingActive =
    route.page !== 'admin' &&
    route.page !== 'not-found' &&
    !isLegalPage(route.page) &&
    !userTaste.onboardingCompleted;

  const waPopupBlocked =
    route.page === 'admin' ||
    route.page === 'not-found' ||
    isOnboardingActive ||
    returnPromptOpen ||
    confessOpen ||
    isAudioPlaying ||
    Boolean(shareStory) ||
    cookieBannerOpen;

  const triggerWhatsAppPopup = useCallback(() => {
    if (waDismissedThisSessionRef.current || !canShowWhatsAppPopup()) return;
    setWaPopupEligible(true);
  }, []);

  // Trigger 1: 25 seconds spent on the site
  useEffect(() => {
    if (waDismissedThisSessionRef.current || !canShowWhatsAppPopup()) return;
    const timer = window.setTimeout(() => {
      setWaPopupEligible(true);
    }, WHATSAPP_POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Show/hide cleanly respecting onboarding, composer, vocal playback, and other overlays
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
    if (route.page === 'vocal') return 'vocal';
    if (route.page === 'communaute') return 'community';
    if (route.page === 'admin') return 'admin';
    return route.page;
  }, [route.page]);

  useEffect(() => {
    const mode: 'reading' | 'listening' = isAudioPlaying ? 'listening' : 'reading';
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
  }, [authUser, currentPageLabel, isAudioPlaying, activeLang, profile.pseudo]);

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

  // Lazy-load the full 184-story multilingual library (FR: 10/cat, EN/ES/PT: 3/cat, AR/ZH: 2/cat)
  useEffect(() => {
    if (!shouldLoadFeed) return;
    let cancelled = false;
    void Promise.all([
      import('./data/seedHelper'),
      import('./data/storiesExtraFrPart1'),
      import('./data/storiesExtraFrPart2'),
      import('./data/storiesExtraEn'),
      import('./data/storiesExtraEs'),
      import('./data/storiesExtraPt'),
      import('./data/storiesExtraArZh'),
    ])
      .then(([helper, fr1, fr2, en, es, pt, arZh]) => {
        if (cancelled) return;
        const hydrated = helper.hydrateSeedStories([
          ...fr1.EXTRA_FR_PART_1,
          ...fr2.EXTRA_FR_PART_2,
          ...en.EXTRA_EN_STORIES,
          ...es.EXTRA_ES_STORIES,
          ...pt.EXTRA_PT_STORIES,
          ...arZh.EXTRA_AR_ZH_STORIES,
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
  const onlineCount = authUser ? 1 : 0;
  const listeningCount = isAudioPlaying ? 1 : 0;
  const storiesToday = storiesTodayReal;

  // Session reading timer
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => {
      setSessionMinutes(Math.max(1, Math.floor((Date.now() - started) / 60000) + 1));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Audio helpers (strictly in activeLang)
  const audioStories = useMemo(() => langStories.filter((s) => s.isAudio), [langStories]);
  const featuredStory = useMemo(() => {
    const base =
      siteConfig.heroMode === 'pinned' && siteConfig.heroStoryId
        ? langStories.find((s) => s.id === siteConfig.heroStoryId) ||
          audioStories[0] ||
          langStories[0] ||
          INITIAL_STORIES[4]
        : audioStories[0] || langStories[0] || INITIAL_STORIES[4];

    if (siteConfig.heroAudioUrl && isValidHeroAudioUrl(siteConfig.heroAudioUrl)) {
      return {
        ...base,
        isAudio: true,
        audioUrl: siteConfig.heroAudioUrl,
        audioDurationSec: siteConfig.heroAudioDurationSec || base.audioDurationSec || 47,
        title: siteConfig.heroAudioTitle.trim() ? siteConfig.heroAudioTitle.trim() : base.title,
      };
    }
    return base;
  }, [
    siteConfig.heroMode,
    siteConfig.heroStoryId,
    siteConfig.heroAudioUrl,
    siteConfig.heroAudioTitle,
    siteConfig.heroAudioDurationSec,
    langStories,
    audioStories,
  ]);
  const activeStory = useMemo(() => {
    if (!activeAudioId) return null;
    if (featuredStory && activeAudioId === featuredStory.id) return featuredStory;
    return stories.find((s) => s.id === activeAudioId) || null;
  }, [stories, activeAudioId, featuredStory]);
  const activeDuration = activeStory?.audioDurationSec || 40;

  const trackView = useCallback((story: Story) => {
    if (viewedIdsRef.current.has(story.id)) return;
    viewedIdsRef.current.add(story.id);
    void trackAnalyticsEvent('storyReads', story.lang, story.category);
    trackGA4Event('story_view', {
      lang: story.lang,
      category: story.category,
      is_audio: story.isAudio,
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

  const playNextVocal = useCallback(() => {
    if (audioStories.length === 0) return;
    const currentIdx = audioStories.findIndex((s) => s.id === activeAudioId);
    const next = audioStories[(currentIdx + 1) % audioStories.length];
    setActiveAudioId(next.id);
    setAudioElapsed(0);
    setIsAudioPlaying(true);
    trackView(next);
    pushToast('Vocal suivant en lecture', `${next.author} • ${next.lang}`, 'dark');
  }, [audioStories, activeAudioId, pushToast, trackView]);

  // Sync audio playback timer + real Firebase Storage <audio> element or ambient fallback
  useEffect(() => {
    if (audioTimerRef.current !== null) {
      window.clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }

    if (!activeStory || !isAudioPlaying) {
      ambientAudio.stop();
      if (realAudioRef.current) realAudioRef.current.pause();
      return;
    }

    if (activeStory.audioUrl) {
      ambientAudio.stop();
      if (!realAudioRef.current) {
        realAudioRef.current = new Audio(activeStory.audioUrl);
      } else if (realAudioRef.current.src !== activeStory.audioUrl) {
        realAudioRef.current.src = activeStory.audioUrl;
      }
      realAudioRef.current.currentTime = audioElapsed;
      void realAudioRef.current.play().catch(() => {});
      realAudioRef.current.onended = () => {
        playNextVocal();
      };
    } else {
      const idx = audioStories.findIndex((s) => s.id === activeStory.id);
      ambientAudio.start(idx >= 0 ? idx : 0);
    }

    audioTimerRef.current = window.setInterval(() => {
      if (activeStory.audioUrl && realAudioRef.current && !realAudioRef.current.paused) {
        setAudioElapsed(Math.floor(realAudioRef.current.currentTime));
        return;
      }
      setAudioElapsed((prev) => {
        const total = activeStory.audioDurationSec || 40;
        if (prev + 1 >= total) {
          window.setTimeout(() => playNextVocal(), 50);
          return total;
        }
        return prev + 1;
      });
    }, 1000);

    return () => {
      if (audioTimerRef.current !== null) {
        window.clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAudioId, isAudioPlaying]);

  useEffect(() => {
    return () => {
      ambientAudio.stop();
      if (realAudioRef.current) realAudioRef.current.pause();
    };
  }, []);

  // Reward vocal listen > 80% (+4 and reinforce prefereVocal)
  useEffect(() => {
    if (!activeStory || !isAudioPlaying) return;
    if (activeDuration <= 0) return;
    if (vocalRewardedIdsRef.current.has(activeStory.id)) return;
    if (audioElapsed / activeDuration >= 0.8) {
      vocalRewardedIdsRef.current.add(activeStory.id);
      learnTaste('vocal80', activeStory);
      trackGA4Event('audio_80pct', {
        lang: activeStory.lang,
        category: activeStory.category,
      });
    }
  }, [activeStory, isAudioPlaying, audioElapsed, activeDuration, learnTaste]);

  const handleTogglePlay = useCallback(
    (story: Story) => {
      if (activeAudioId === story.id) {
        setIsAudioPlaying((prev) => !prev);
      } else {
        setActiveAudioId(story.id);
        setAudioElapsed(0);
        setIsAudioPlaying(true);
        trackView(story);
        void trackAnalyticsEvent('audioPlays', story.lang, story.category);
        trackGA4Event('audio_play', {
          lang: story.lang,
          category: story.category,
        });
      }
    },
    [activeAudioId, trackView]
  );

  const handleSeek = useCallback(
    (story: Story, ratio: number) => {
      const duration = story.audioDurationSec || 40;
      const targetSec = Math.max(0, Math.min(duration, Math.floor(ratio * duration)));
      if (activeAudioId !== story.id) {
        setActiveAudioId(story.id);
        setIsAudioPlaying(true);
      }
      setAudioElapsed(targetSec);
      if (story.audioUrl && realAudioRef.current) {
        realAudioRef.current.currentTime = targetSec;
      }
    },
    [activeAudioId]
  );

  const handleForward15 = useCallback(() => {
    if (!activeStory) return;
    const nextSec = Math.min(activeDuration, audioElapsed + 15);
    setAudioElapsed(nextSec);
    if (activeStory.audioUrl && realAudioRef.current) {
      realAudioRef.current.currentTime = nextSec;
    }
  }, [activeStory, activeDuration, audioElapsed]);

  const handleClosePlayer = useCallback(() => {
    setIsAudioPlaying(false);
    setActiveAudioId(null);
    setAudioElapsed(0);
    ambientAudio.stop();
    if (realAudioRef.current) realAudioRef.current.pause();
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
    [stories, profile.meTooIds, ensureSignedIn, pushToast, triggerWhatsAppPopup]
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
    },
    [learnTaste]
  );

  const handleShare = useCallback((story: Story) => {
    setShareStory(story);
  }, []);

  const handleMarkRead = useCallback(
    (storyId: string) => {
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

  // ── Publish Story: saves remotely when signed in, seamlessly saves locally if auth isn't ready ──
  const handlePublish = useCallback(
    async (story: Story, audioBlob?: Blob | null) => {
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

      // Un vocal ne peut pas être conservé localement : on arrête et on prévient
      const audioFailure = 'Ton vocal n’a pas pu être envoyé. Ton histoire n’est pas publiée, réessaie.';
      if (audioBlob && !ok) throw new Error(audioFailure);

      if (ok) {
        let remoteAudioUrl = '';
        if (audioBlob) {
          try {
            remoteAudioUrl = await uploadStoryAudio(
              story.id,
              audioBlob,
              siteConfig.maxAudioSizeMB ?? 10
            );
          } catch (err) {
            console.error('Audio upload failed:', err);
            throw new Error(audioFailure);
          }
        }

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
            audioUrl: remoteAudioUrl,
            audioDurationSec: remoteAudioUrl ? story.audioDurationSec || 0 : 0,
            detectedCategory: story.detectedCategory,
            subCategory: story.subCategory,
            sousCategorie: story.sousCategorie,
            emotion: story.emotion,
            intensite: story.intensite,
            confiance: story.confiance,
            tags: story.tags,
            transcription: story.transcription,
          });
          publishedRemotely = true;
        } catch {
          if (audioBlob) throw new Error(audioFailure);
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
        is_audio: Boolean(audioBlob),
      });
      setProfile((prev) => ({
        ...prev,
        myStoryIds: [story.id, ...prev.myStoryIds],
      }));
      setSelectedCategory('tout');
      setSearchQuery('');
      navigate('/');
      pushToast('Confession publiée !', 'Elle est déjà visible en haut du feed', 'pink');
    },
    [
      ensureSignedIn,
      navigate,
      pushToast,
      isBanned,
      siteConfig.maintenancePublish,
      siteConfig.maintenanceMessage,
      siteConfig.publishCooldownSec,
      siteConfig.maxAudioSizeMB,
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
    return sortFreeRubriqueStories(matched);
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
      { rootMargin: '260px' }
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

  const commonHandlers = {
    activeAudioId,
    isAudioPlaying,
    audioElapsed,
    audioDuration: activeDuration,
    profile,
    onTogglePlay: handleTogglePlay,
    onSeek: handleSeek,
    onReact: (id: string, type: ReactionType) => void handleReact(id, type),
    onMeToo: (id: string) => void handleMeToo(id),
    onAddComment: (id: string, text: string) => void handleAddComment(id, text),
    onLoadComments: (id: string) => void handleLoadComments(id),
    onReport: (id: string) => void handleReport(id),
    onNotInterested: handleNotInterested,
    onShare: handleShare,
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

  return (
    <div
      className={
        isAdminRoute
          ? 'min-h-screen bg-[#FFF9FB] text-[#0A0A0A]'
          : 'min-h-screen bg-[#FFF9FB] text-[#0A0A0A] transition-colors duration-200 dark:bg-[#0B090D] dark:text-[#F8F5F7]'
      }
    >
      {!isAdminRoute && !isOnboardingActive && (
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
          onShowLivePulse={() =>
            pushToast(
              onlineCount > 1
                ? `${onlineCount.toLocaleString('fr-FR')} personnes en ligne`
                : 'Communauté active',
              listeningCount > 1
                ? `${listeningCount.toLocaleString('fr-FR')} écoutent un vocal en ce moment`
                : `${storiesToday.toLocaleString('fr-FR')} histoire${storiesToday > 1 ? 's' : ''} publiée${storiesToday > 1 ? 's' : ''} aujourd'hui`,
              'pink'
            )
          }
        />
      )}

      {siteConfig.announcementEnabled &&
        siteConfig.announcementText.trim() &&
        !isAdminRoute &&
        !isOnboardingActive && (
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

      <main className={isAdminRoute || isOnboardingActive ? '' : activeStory ? 'pb-[148px] md:pb-24' : 'pb-[82px] md:pb-6'}>
        {route.page === 'home' && !isOnboardingActive && (
          <>
            <Hero
              featuredStory={featuredStory}
              totalStories={totalStories}
              activeLang={activeLang}
              countryLabel={detectedCountryLabel}
              onlineCount={onlineCount}
              listeningCount={listeningCount}
              storiesToday={storiesToday}
              isFeaturedPlaying={activeAudioId === featuredStory.id && isAudioPlaying}
              featuredProgress={
                activeAudioId === featuredStory.id && activeDuration > 0
                  ? audioElapsed / activeDuration
                  : 0.42
              }
              featuredElapsed={activeAudioId === featuredStory.id ? audioElapsed : 0}
              onToggleFeaturedPlay={() => handleTogglePlay(featuredStory)}
              onSeekFeatured={(ratio) => handleSeek(featuredStory, ratio)}
              onMeTooFeatured={() => void handleMeToo(featuredStory.id)}
              isFeaturedMeToo={profile.meTooIds.includes(featuredStory.id)}
              onReadFirst={() =>
                feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              onOpenVocal={() => navigate('/vocal')}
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
                {/* Quiet read-only detected region & language banner */}
                <div
                  dir={activeLang === 'AR' ? 'rtl' : 'ltr'}
                  className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#F3E4EC] bg-white px-3 py-1.5 text-[11.5px] shadow-pink-soft md:mb-4 md:rounded-[16px] md:px-4 md:py-2.5 md:text-[12.5px] dark:border-white/10 dark:bg-[#141018]"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A0A0A] md:gap-2 dark:text-white">
                    <span aria-hidden="true" className="text-[14px] md:text-[16px]">
                      {LANGUAGE_META[activeLang].flag}
                    </span>
                    <span>{LANGUAGE_META[activeLang].name}</span>
                    {detectedCountryLabel && (
                      <span className="inline-flex items-center gap-1 font-normal text-[#6B5F66] dark:text-zinc-400">
                        <MapPin className="h-3 w-3 text-[#FF2E7A] md:h-3.5 md:w-3.5" />
                        {detectedCountryLabel}
                      </span>
                    )}
                  </span>
                  <span className="hidden text-[12px] font-medium text-[#6B5F66] sm:inline dark:text-zinc-400">
                    {getAutoFeedHint(activeLang)}
                  </span>
                </div>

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
                          isPlaying={activeAudioId === story.id && isAudioPlaying}
                          progress={
                            activeAudioId === story.id && activeDuration > 0
                              ? audioElapsed / activeDuration
                              : 0
                          }
                          elapsed={activeAudioId === story.id ? audioElapsed : 0}
                          userReactions={profile.likedReactions[story.id] || {}}
                          isMeToo={profile.meTooIds.includes(story.id)}
                          isReported={profile.reportedIds.includes(story.id)}
                          reasonBadge={reasonBadge}
                          onTogglePlay={handleTogglePlay}
                          onSeek={handleSeek}
                          onReact={(id, type) => void handleReact(id, type)}
                          onMeToo={(id) => void handleMeToo(id)}
                          onAddComment={(id, text) => void handleAddComment(id, text)}
                          onLoadComments={(id) => void handleLoadComments(id)}
                          onReport={(id) => void handleReport(id)}
                          onNotInterested={handleNotInterested}
                          onShare={handleShare}
                          onOpenDetail={openStoryDetail}
                          onMarkRead={handleMarkRead}
                          onStoryDwell={handleStoryDwell}
                          onStoryFullRead={handleStoryFullRead}
                        />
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
                  dir={activeLang === 'AR' ? 'rtl' : 'ltr'}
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

        <Suspense fallback={null}>
          {route.page === 'tendances' && !isOnboardingActive && (
            <TrendingPage stories={langStories} handlers={commonHandlers} />
          )}

          {route.page === 'vocal' && !isOnboardingActive && (
            <VocalPage
              stories={langStories}
              activeAudioId={activeAudioId}
              isAudioPlaying={isAudioPlaying}
              audioElapsed={audioElapsed}
              audioDuration={activeDuration}
              listeningCount={listeningCount}
              onTogglePlay={handleTogglePlay}
              onSeek={handleSeek}
              onNextVocal={playNextVocal}
              onMeToo={(id) => void handleMeToo(id)}
              meTooIds={profile.meTooIds}
            />
          )}

          {route.page === 'communaute' && !isOnboardingActive && (
            <CommunityPage
              onlineCount={onlineCount}
              listeningCount={listeningCount}
              readCount={profile.readStoryIds.length}
              onOpenConfess={() => setConfessOpen(true)}
            />
          )}

          {route.page === 'actus' && !isOnboardingActive && (
            <ActusListPage
              articles={actusList}
              loading={actusLoading}
              onNavigate={navigate}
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
              />
            );
          })()}

          {route.page === 'profil' && !isOnboardingActive && (
            <ProfilePage
              profile={profile}
              stories={stories}
              onUpdateProfile={(pseudo, avatarGradient) => {
                setProfile((prev) => ({ ...prev, pseudo, avatarGradient }));
                if (authReady && authUser) {
                  void saveUserProfileInFirestore(pseudo, avatarGradient);
                }
                pushToast('Profil mis à jour', pseudo || 'Mode anonyme actif', 'success');
              }}
              onOpenConfess={() => setConfessOpen(true)}
              handlers={commonHandlers}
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
                related={filterStoriesByLanguage(visibleStories, detailLang).filter(
                  (s) => s.id !== route.id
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

      {route.page !== 'admin' && !isOnboardingActive && (
        <Footer
          lang={activeLang}
          onNavigate={navigate}
          onOpenCookies={() => setCookieBannerOpen(true)}
        />
      )}

      {!isAdminRoute && !isOnboardingActive && activeStory && (
        <Suspense fallback={null}>
          <AudioPlayerBar
            story={activeStory}
            isPlaying={isAudioPlaying}
            elapsed={audioElapsed}
            duration={activeDuration}
            onTogglePlay={() => setIsAudioPlaying((p) => !p)}
            onSeek={(ratio) => handleSeek(activeStory, ratio)}
            onForward15={handleForward15}
            onNext={playNextVocal}
            onClose={handleClosePlayer}
            onOpenStory={openStoryDetail}
          />
        </Suspense>
      )}

      {!isAdminRoute && !isOnboardingActive && (
        <MobileNav
          route={route}
          onNavigate={navigate}
          onOpenConfess={() => setConfessOpen(true)}
        />
      )}

      {confessOpen && (
        <Suspense fallback={null}>
          <ConfessModal
            isOpen={confessOpen}
            defaultLang={activeLang}
            userPseudo={profile.pseudo}
            userAvatarGradient={profile.avatarGradient}
            maxAudioDurationSec={siteConfig.maxAudioDurationSec}
            maxAudioSizeMB={siteConfig.maxAudioSizeMB ?? 10}
            maxTextLength={siteConfig.maxTextLength}
            forbiddenWords={siteConfig.forbiddenWords}
            maintenancePublish={siteConfig.maintenancePublish}
            maintenanceMessage={siteConfig.maintenanceMessage}
            isBanned={isBanned}
            onClose={() => setConfessOpen(false)}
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

      {route.page !== 'admin' &&
        route.page !== 'not-found' &&
        !isLegalPage(route.page) &&
        (!userTaste.onboardingCompleted || returnPromptOpen) && (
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
                persistTaste(nextTaste, true);
                pushToast('Fil mis à jour', 'Adapté à ton mood du jour', 'pink');
              }}
              onSkipReturn={() => {
                const nextTaste: UserTaste = {
                  ...userTaste,
                  lastReturnPromptAt: Date.now(),
                  lastActiveAt: Date.now(),
                  returnPromptCount: userTaste.returnPromptCount + 1,
                };
                setUserTaste(nextTaste);
                setReturnPromptOpen(false);
                persistTaste(nextTaste, true);
              }}
            />
          </Suspense>
        )}

      {route.page !== 'admin' &&
        cookieBannerOpen &&
        (isLegalPage(route.page) || (userTaste.onboardingCompleted && !returnPromptOpen)) && (
          <Suspense fallback={null}>
            <CookieBanner
              isOpen
              lang={activeLang}
              onAccept={() => {
                saveCookieConsent('accepted');
                setCookieConsent('accepted');
                setCookieBannerOpen(false);
              }}
              onRefuse={() => {
                saveCookieConsent('refused');
                setCookieConsent('refused');
                setCookieBannerOpen(false);
              }}
              onOpenPrivacy={() => {
                setCookieBannerOpen(false);
                navigate('/confidentialite');
              }}
            />
          </Suspense>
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
