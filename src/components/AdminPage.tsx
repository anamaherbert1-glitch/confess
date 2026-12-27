import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Activity,
  ArrowLeft,
  Ban,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Newspaper,
  Pin,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { firebaseConfig, isAuthorizedAdmin } from '../firebase';
import {
  adminBanUser,
  AdminCommentItem,
  adminDeleteContactMessage,
  adminFetchStoryReports,
  AdminLogItem,
  AdminReactionItem,
  AdminReportItem,
  adminUnbanUser,
  adminUpdateContactStatus,
  adminUpdateReportStatus,
  adminUpdateStoryCategory,
  AdminUserSummary,
  AnalyticsDailyDoc,
  BannedUserItem,
  ContactMessageItem,
  getOrCreateDeviceId,
  logAdminAction,
  PresenceSnapshot,
  PresenceUserItem,
  PRESENCE_MAX_DISPLAY_AGE_MS,
  PRESENCE_ONLINE_WINDOW_MS,
  computePresenceSnapshot,
  ReportStatus,
  subscribeAdminAnalyticsDaily,
  subscribeAdminBannedUsers,
  subscribeAdminComments,
  subscribeAdminContactMessages,
  subscribeAdminLogs,
  subscribeAdminPresence,
  subscribeAdminReactions,
  subscribeAdminReports,
  subscribeAdminUsers,
} from '../services/adminService';
import {
  DEFAULT_SITE_CONFIG,
  saveSiteConfig,
  SiteConfig,
} from '../services/siteConfigService';
import {
  adminDeleteStory,
  adminSetStoryHidden,
  adminSubscribeAllStories,
  deleteCommentInFirestore,
  formatRelativeTimeFR,
} from '../services/storiesService';
import { subscribeAllActusAdmin } from '../services/actusService';
import {
  PushCampaignDoc,
  StoryAlertDoc,
  subscribeAdminAllSubscriptions,
  subscribeAdminPushDevices,
  subscribePushCampaigns,
  subscribeRecentStoryAlerts,
} from '../services/pushService';
import { FollowSubscriptionDoc, PushDeviceDoc } from '../utils/pushAudience';
import { AdminActusTab } from './AdminActusTab';
import { AdminPushTab } from './AdminPushTab';
import {
  ActuArticle,
  ALL_LANGUAGES,
  CATEGORIES,
  CATEGORY_MAP,
  Story,
  StoryCategory,
} from '../types';
import { formatCompact } from '../utils/audio';

type AdminTab =
  | 'overview'
  | 'visits'
  | 'stories'
  | 'actus'
  | 'notifications'
  | 'comments'
  | 'reports'
  | 'messages'
  | 'users'
  | 'adsense'
  | 'settings'
  | 'logs';

interface AdminPageProps {
  authUser: User | null;
  authReady?: boolean;
  authError?: { code: string; message: string } | null;
  authLoading?: boolean;
  siteConfig?: SiteConfig;
  onGoogleSignIn: () => Promise<void>;
  onGoogleRedirectSignIn?: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
  onConfigSaved?: (cfg: SiteConfig) => void;
  onNotify: (msg: string, sub?: string, tone?: 'pink' | 'dark' | 'success') => void;
}

const DONUT_COLORS = ['#0A0A0A', '#FF2E7A', '#F9A8C6', '#FAD6E4', '#8B5CF6', '#3B82F6', '#14B8A6', '#F97316'];

const LANG_NAMES: Record<string, string> = {
  FR: 'Français',
  EN: 'English',
};

function buildDateSeries(days: AnalyticsDailyDoc[], rangeDays: number): AnalyticsDailyDoc[] {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const out: AnalyticsDailyDoc[] = [];
  const now = new Date();
  let effectiveDays = rangeDays;
  if (rangeDays >= 365 && days.length > 0) {
    const earliest = [...days].map((d) => d.date).sort()[0];
    const [y, m, d] = earliest.split('-').map(Number);
    if (y && m && d) {
      const startMs = Date.UTC(y, m - 1, d);
      const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      const diffDays = Math.floor((todayMs - startMs) / (24 * 60 * 60 * 1000)) + 1;
      effectiveDays = Math.min(365, Math.max(1, diffDays));
    }
  }
  for (let i = effectiveDays - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    out.push(
      byDate.get(key) || {
        date: key,
        pageViews: 0,
        storyReads: 0,
        audioPlays: 0,
        shares: 0,
        publishes: 0,
        byLang: {},
        byCategory: {},
      }
    );
  }
  return out;
}

function formatShortDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  const months = ['jan.', 'fév.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${Number(d)} ${months[Math.max(0, Number(m) - 1)] || ''}`;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  authUser,
  authReady = true,
  authError = null,
  authLoading = false,
  siteConfig,
  onGoogleSignIn,
  onGoogleRedirectSignIn,
  onSignOut,
  onBack,
  onConfigSaved,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveStatus, setLiveStatus] = useState<'connecting' | 'live' | 'reconnecting'>('connecting');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Real-time Firestore datasets (one onSnapshot listener per collection)
  const [stories, setStories] = useState<Story[]>([]);
  const [actus, setActus] = useState<ActuArticle[]>([]);
  const [comments, setComments] = useState<AdminCommentItem[]>([]);
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [reactions, setReactions] = useState<AdminReactionItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [rawUsers, setRawUsers] = useState<Omit<AdminUserSummary, 'isBanned'>[]>([]);
  const [bannedUsers, setBannedUsers] = useState<BannedUserItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsDailyDoc[]>([]);
  const [rawPresence, setRawPresence] = useState<PresenceUserItem[]>([]);
  const [presenceNowMs, setPresenceNowMs] = useState<number>(() => Date.now());
  const [logs, setLogs] = useState<AdminLogItem[]>([]);
  const [pushDevices, setPushDevices] = useState<PushDeviceDoc[]>([]);
  const [followSubs, setFollowSubs] = useState<FollowSubscriptionDoc[]>([]);
  const [storyAlerts, setStoryAlerts] = useState<StoryAlertDoc[]>([]);
  const [pushCampaigns, setPushCampaigns] = useState<PushCampaignDoc[]>([]);
  const [config, setConfig] = useState<SiteConfig>(siteConfig || DEFAULT_SITE_CONFIG);
  const [forbiddenDraft, setForbiddenDraft] = useState<string>(
    (siteConfig || DEFAULT_SITE_CONFIG).forbiddenWords.join(', ')
  );
  const [savingConfig, setSavingConfig] = useState(false);

  // Filters & interactive states
  const [storyFilter, setStoryFilter] = useState<'all' | 'reported' | 'hidden'>('all');
  const [msgFilter, setMsgFilter] = useState<'all' | 'nouveau' | 'traite' | 'archive'>('all');
  const [chartRange, setChartRange] = useState<7 | 30 | 90>(30);
  const [chartMetric, setChartMetric] = useState<'pageViews' | 'storyReads' | 'shares' | 'publishes'>('pageViews');
  const [visitsRange, setVisitsRange] = useState<7 | 30 | 90 | 365>(30);
  const [visitsOnlyActive, setVisitsOnlyActive] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [expandedReports, setExpandedReports] = useState<Record<string, AdminReportItem[]>>({});
  const [banReasonDraft, setBanReasonDraft] = useState('');
  const [banUidDraft, setBanUidDraft] = useState('');

  const isVerifiedAdmin = isAuthorizedAdmin(authUser);

  // Keep local config editor synced with the single shared siteConfig/global listener from App.tsx
  useEffect(() => {
    if (!siteConfig || savingConfig) return;
    setConfig(siteConfig);
    setForbiddenDraft(siteConfig.forbiddenWords.join(', '));
  }, [siteConfig, savingConfig]);

  // Monitor browser online/offline state for the discrete live indicator
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setLiveStatus('live');
    const handleOffline = () => setLiveStatus('reconnecting');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Real-time Firestore subscriptions (strictly gated on verified admin; 1 listener per collection)
  useEffect(() => {
    if (!authReady || !isVerifiedAdmin) {
      setLiveStatus('connecting');
      return;
    }

    setError(null);
    setLiveStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'reconnecting' : 'connecting');

    const failedStreams = new Set<string>();
    const markOk = (stream: string) => {
      failedStreams.delete(stream);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLiveStatus('reconnecting');
        return;
      }
      if (failedStreams.size === 0) {
        setLiveStatus('live');
        setError(null);
      }
    };
    const markErr = (stream: string, err: unknown) => {
      console.error(`[Admin live listener error: ${stream}]`, err);
      failedStreams.add(stream);
      setLiveStatus('reconnecting');
      const rawMsg = err instanceof Error ? err.message : String(err);
      setError(`Erreur temps réel (${stream}) : ${rawMsg}`);
    };

    const unsubscribers = [
      adminSubscribeAllStories(
        (list) => {
          setStories(list);
          markOk('stories');
        },
        (err) => markErr('stories', err)
      ),
      subscribeAdminUsers(
        (list) => {
          setRawUsers(list);
          markOk('users');
        },
        (err) => markErr('users', err)
      ),
      subscribeAdminBannedUsers(
        (list) => {
          setBannedUsers(list);
          markOk('bannedUsers');
        },
        (err) => markErr('bannedUsers', err)
      ),
      subscribeAdminReports(
        (list) => {
          setReports(list);
          markOk('reports');
        },
        (err) => markErr('reports', err)
      ),
      subscribeAdminComments(
        (list) => {
          setComments(list);
          markOk('comments');
        },
        (err) => markErr('comments', err)
      ),
      subscribeAdminReactions(
        (list) => {
          setReactions(list);
          markOk('reactions');
        },
        (err) => markErr('reactions', err)
      ),
      subscribeAdminContactMessages(
        (list) => {
          setMessages(list);
          markOk('contactMessages');
        },
        (err) => markErr('contactMessages', err)
      ),
      subscribeAdminPresence(
        (_snap, rawItems) => {
          setRawPresence(rawItems);
          setPresenceNowMs(Date.now());
          markOk('presence');
        },
        (err) => markErr('presence', err)
      ),
      subscribeAdminAnalyticsDaily(
        (list) => {
          setAnalytics(list);
          markOk('analyticsDaily');
        },
        (err) => markErr('analyticsDaily', err),
        365
      ),
      subscribeAdminLogs(
        (list) => {
          setLogs(list);
          markOk('adminLogs');
        },
        (err) => markErr('adminLogs', err),
        80
      ),
      subscribeAllActusAdmin(
        (list) => {
          setActus(list);
          markOk('actus');
        },
        (err) => markErr('actus', err)
      ),
      subscribeAdminPushDevices(
        (list) => {
          setPushDevices(list);
          markOk('pushSubscriptions');
        },
        (err) => markErr('pushSubscriptions', err)
      ),
      subscribeAdminAllSubscriptions(
        (list) => {
          setFollowSubs(list);
          markOk('subscriptions');
        },
        (err) => markErr('subscriptions', err)
      ),
      subscribeRecentStoryAlerts(
        (list) => {
          setStoryAlerts(list);
        },
        50
      ),
      subscribePushCampaigns(
        (list) => {
          setPushCampaigns(list);
        },
        40
      ),
    ];

    // Re-evaluate online/offline cutoff every 10s so stale sessions drop to 0 within 60s
    const presenceTicker = window.setInterval(() => {
      setPresenceNowMs(Date.now());
    }, 10_000);

    return () => {
      window.clearInterval(presenceTicker);
      unsubscribers.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // ignore teardown errors
        }
      });
    };
  }, [authReady, isVerifiedAdmin]);

  const currentDeviceId = useMemo(() => getOrCreateDeviceId(), []);

  // Real-time per-device presence snapshot (online = true && lastSeen < 60s, ignores >24h docs)
  const presence: PresenceSnapshot = useMemo(
    () => computePresenceSnapshot(rawPresence, presenceNowMs),
    [rawPresence, presenceNowMs]
  );

  // Merge live bannedUsers set into live users list without duplicating listeners
  const users = useMemo(() => {
    const bannedSet = new Set(bannedUsers.map((b) => b.userId));
    return rawUsers.map((u) => ({ ...u, isBanned: bannedSet.has(u.uid) }));
  }, [rawUsers, bannedUsers]);

  // ── Computed Real KPIs (100% live from Firestore snapshots) ───────────────
  const kpis = useMemo(() => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const totalStories = stories.length;
    const audioStories = stories.filter((s) => s.isAudio).length;
    const textStories = totalStories - audioStories;
    const totalComments =
      comments.length > 0
        ? comments.length
        : stories.reduce((sum, s) => sum + (s.commentsCount ?? s.comments.length), 0);
    const totalReactions =
      reactions.length > 0
        ? reactions.filter((r) => r.type !== 'moiAussi').length
        : stories.reduce(
            (sum, s) => sum + s.reactions.love + s.reactions.laugh + s.reactions.sad + s.reactions.hug,
            0
          );
    const totalMeToo =
      reactions.length > 0
        ? reactions.filter((r) => r.type === 'moiAussi').length
        : stories.reduce((sum, s) => sum + s.meTooCount, 0);
    const pendingReports =
      reports.length > 0
        ? reports.filter((r) => r.status === 'en_attente').length
        : stories.filter((s) => (s.reportsCount || 0) > 0 && !s.isHidden).length;
    const hiddenStories = stories.filter((s) => Boolean(s.isHidden)).length;
    const newMessages = messages.filter((m) => m.status === 'nouveau').length;

    const active24h = users.filter((u) => now - u.lastActiveMs <= day).length;
    const active7d = users.filter((u) => now - u.lastActiveMs <= 7 * day).length;
    const active30d = users.filter((u) => now - u.lastActiveMs <= 30 * day).length;
    const onboardingDone = users.filter((u) => u.onboardingCompleted).length;

    const totalViews = stories.reduce((sum, s) => sum + (s.views || 0), 0);

    return {
      totalStories,
      audioStories,
      textStories,
      totalComments,
      totalReactions,
      totalMeToo,
      pendingReports,
      hiddenStories,
      newMessages,
      active24h,
      active7d,
      active30d,
      onboardingDone,
      totalViews,
    };
  }, [stories, comments, reactions, reports, messages, users]);

  const langBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of ALL_LANGUAGES) counts[l] = 0;
    for (const s of stories) {
      counts[s.lang] = (counts[s.lang] || 0) + 1;
    }
    const total = Math.max(1, stories.length);
    return ALL_LANGUAGES.map((code) => ({
      code,
      name: LANG_NAMES[code] || code,
      count: counts[code] || 0,
      pct: Math.round(((counts[code] || 0) / total) * 100),
    })).sort((a, b) => b.count - a.count);
  }, [stories]);

  const categoryBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of stories) {
      const cat = CATEGORY_MAP[s.category]?.label || s.category;
      counts[cat] = (counts[cat] || 0) + 1;
    }
    const total = Math.max(1, stories.length);
    return Object.entries(counts)
      .map(([label, count]) => ({ label, count, pct: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count);
  }, [stories]);

  const emotionBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of stories) {
      const emo = (s.emotion || 'neutre').toLowerCase();
      counts[emo] = (counts[emo] || 0) + 1;
    }
    const total = Math.max(1, stories.length);
    return Object.entries(counts)
      .map(([label, count]) => ({ label, count, pct: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count);
  }, [stories]);

  const chartSeries = useMemo(() => buildDateSeries(analytics, chartRange), [analytics, chartRange]);

  const chartTotals = useMemo(() => {
    return chartSeries.reduce(
      (acc, d) => ({
        pageViews: acc.pageViews + d.pageViews,
        storyReads: acc.storyReads + d.storyReads,
        audioPlays: acc.audioPlays + d.audioPlays,
        shares: acc.shares + d.shares,
        publishes: acc.publishes + d.publishes,
      }),
      { pageViews: 0, storyReads: 0, audioPlays: 0, shares: 0, publishes: 0 }
    );
  }, [chartSeries]);

  const visitsSeries = useMemo(() => {
    const raw = buildDateSeries(analytics, visitsRange);
    return [...raw].reverse().map((d) => {
      const byLang = d.byLang || {};
      const fr = Number(byLang.FR) || 0;
      const en = Number(byLang.EN) || 0;
      const other = Object.entries(byLang).reduce(
        (sum, [code, count]) => (code !== 'FR' && code !== 'EN' ? sum + (Number(count) || 0) : sum),
        0
      );
      const readRate = d.pageViews > 0 ? Math.round((d.storyReads / d.pageViews) * 100) : null;
      return {
        ...d,
        fr,
        en,
        other,
        readRate,
      };
    });
  }, [analytics, visitsRange]);

  const visitsRows = useMemo(() => {
    if (!visitsOnlyActive) return visitsSeries;
    return visitsSeries.filter(
      (d) => d.pageViews > 0 || d.storyReads > 0 || d.shares > 0 || d.publishes > 0
    );
  }, [visitsSeries, visitsOnlyActive]);

  const visitsTotals = useMemo(() => {
    let pageViews = 0;
    let fr = 0;
    let en = 0;
    let other = 0;
    let storyReads = 0;
    let shares = 0;
    let publishes = 0;
    let peakDay: { date: string; pageViews: number } | null = null;
    for (const d of visitsSeries) {
      pageViews += d.pageViews;
      fr += d.fr;
      en += d.en;
      other += d.other;
      storyReads += d.storyReads;
      shares += d.shares;
      publishes += d.publishes;
      if (d.pageViews > 0 && (!peakDay || d.pageViews > peakDay.pageViews)) {
        peakDay = { date: d.date, pageViews: d.pageViews };
      }
    }
    const dayCount = Math.max(1, visitsSeries.length);
    const maxViews = Math.max(1, peakDay?.pageViews || 1);
    const avgPerDay = Math.round((pageViews / dayCount) * 10) / 10;
    const readRate = pageViews > 0 ? Math.round((storyReads / pageViews) * 100) : null;
    return {
      pageViews,
      fr,
      en,
      other,
      storyReads,
      shares,
      publishes,
      peakDay,
      avgPerDay,
      maxViews,
      readRate,
      hasOtherLang: other > 0,
      dayCount: visitsSeries.length,
    };
  }, [visitsSeries]);

  const recentVisitors24h = useMemo(() => {
    const bySession = new Map<string, PresenceUserItem>();
    for (const item of rawPresence) {
      const key = item.sessionId || item.uid;
      if (!key || item.lastSeenMs <= 0) continue;
      if (presenceNowMs - item.lastSeenMs > PRESENCE_MAX_DISPLAY_AGE_MS) continue;
      const prev = bySession.get(key);
      if (!prev || item.lastSeenMs >= prev.lastSeenMs) {
        bySession.set(key, item);
      }
    }
    return Array.from(bySession.values())
      .map((u) => {
        const isOnlineNow = u.online && presenceNowMs - u.lastSeenMs < PRESENCE_ONLINE_WINDOW_MS;
        return {
          ...u,
          isOnlineNow,
          lastSeenLabel: formatRelativeTimeFR(new Date(u.lastSeenMs)),
        };
      })
      .sort((a, b) => b.lastSeenMs - a.lastSeenMs);
  }, [rawPresence, presenceNowMs]);

  // ── Actions (all logged to adminLogs) ─────────────────────────────────────

  const handleToggleHidden = async (story: Story) => {
    try {
      const nextHidden = !story.isHidden;
      await adminSetStoryHidden(story.id, nextHidden);
      await logAdminAction(
        nextHidden ? 'story_hide' : 'story_unhide',
        story.id,
        story.title
      );
      onNotify(
        nextHidden ? 'Histoire cachée' : 'Histoire republiée',
        story.title,
        nextHidden ? 'dark' : 'success'
      );
    } catch (err) {
      console.error('Toggle hidden error:', err);
      onNotify('Erreur lors de la mise à jour', undefined, 'dark');
    }
  };

  const handleDeleteStory = async (story: Story) => {
    try {
      await adminDeleteStory(story.id, story.audioUrl);
      await logAdminAction('story_delete', story.id, story.title);
      onNotify('Histoire supprimée', 'Confession retirée définitivement', 'dark');
    } catch (err) {
      console.error('Delete story error:', err);
      onNotify('Impossible de supprimer', undefined, 'dark');
    }
  };

  const handleChangeCategory = async (story: Story, nextCat: StoryCategory) => {
    try {
      const label = CATEGORY_MAP[nextCat]?.label || nextCat;
      await adminUpdateStoryCategory(story.id, nextCat, label);
      await logAdminAction('story_category', story.id, `${story.category} -> ${nextCat}`);
      onNotify('Catégorie mise à jour', label, 'success');
    } catch (err) {
      console.error('Change category error:', err);
      onNotify('Impossible de modifier la catégorie', undefined, 'dark');
    }
  };

  const handlePinHero = async (story: Story) => {
    const nextCfg: SiteConfig = { ...config, heroMode: 'pinned', heroStoryId: story.id };
    setSavingConfig(true);
    try {
      await saveSiteConfig(nextCfg);
      setConfig(nextCfg);
      if (onConfigSaved) onConfigSaved(nextCfg);
      await logAdminAction('hero_pin', story.id, story.title);
      onNotify('Histoire épinglée dans le Hero', story.title, 'pink');
    } catch (err) {
      console.error('Pin hero error:', err);
      onNotify('Erreur lors de l’épinglage', undefined, 'dark');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleLoadReports = async (storyId: string) => {
    if (expandedReports[storyId]) {
      setExpandedReports((prev) => {
        const copy = { ...prev };
        delete copy[storyId];
        return copy;
      });
      return;
    }
    const liveItems = reports.filter((r) => r.storyId === storyId);
    const items = liveItems.length > 0 ? liveItems : await adminFetchStoryReports(storyId);
    setExpandedReports((prev) => ({ ...prev, [storyId]: items }));
  };

  const handleReportStatus = async (report: AdminReportItem, status: ReportStatus) => {
    try {
      await adminUpdateReportStatus(report.storyId, report.userId, status);
      await logAdminAction('report_status', `${report.storyId}/${report.userId}`, `status -> ${status}`);
      onNotify(
        status === 'traite' ? 'Signalement traité' : status === 'rejete' ? 'Signalement rejeté' : 'Signalement en attente',
        report.reason,
        status === 'traite' ? 'success' : 'dark'
      );
    } catch (err) {
      console.error('Report status update error:', err);
      onNotify('Impossible de mettre à jour ce signalement', undefined, 'dark');
    }
  };

  const handleDeleteComment = async (c: AdminCommentItem) => {
    try {
      await deleteCommentInFirestore(c.storyId, c.id);
      await logAdminAction('comment_delete', `${c.storyId}/${c.id}`, c.text.slice(0, 120));
      onNotify('Commentaire supprimé', c.author, 'dark');
    } catch (err) {
      console.error('Delete comment error:', err);
      onNotify('Impossible de supprimer ce commentaire', undefined, 'dark');
    }
  };

  const handleContactStatus = async (
    msg: ContactMessageItem,
    status: 'nouveau' | 'traite' | 'archive'
  ) => {
    try {
      await adminUpdateContactStatus(msg.id, status);
      await logAdminAction('contact_status', msg.id, `status -> ${status}`);
      onNotify('Statut mis à jour', status, 'success');
    } catch (err) {
      console.error('Contact status error:', err);
      onNotify('Erreur de mise à jour', undefined, 'dark');
    }
  };

  const handleDeleteContact = async (msg: ContactMessageItem) => {
    try {
      await adminDeleteContactMessage(msg.id);
      await logAdminAction('contact_delete', msg.id, msg.email);
      onNotify('Message supprimé', msg.email, 'dark');
    } catch (err) {
      console.error('Contact delete error:', err);
      onNotify('Erreur de suppression', undefined, 'dark');
    }
  };

  const handleBanToggle = async (uid: string, currentlyBanned: boolean, reason = '') => {
    if (!uid.trim()) return;
    try {
      if (currentlyBanned) {
        await adminUnbanUser(uid);
        await logAdminAction('user_unban', uid, 'Débanni depuis le dashboard');
        onNotify('Utilisateur débanni', uid.slice(0, 12), 'success');
      } else {
        const cleanReason = reason.trim() || 'Non-respect des règles';
        await adminBanUser(uid, cleanReason);
        setBanUidDraft('');
        setBanReasonDraft('');
        await logAdminAction('user_ban', uid, cleanReason);
        onNotify('Utilisateur banni', uid.slice(0, 12), 'dark');
      }
    } catch (err) {
      console.error('Ban toggle error:', err);
      onNotify('Action impossible sur cet UID', undefined, 'dark');
    }
  };

  const handleSaveConfig = async (label: string) => {
    setSavingConfig(true);
    try {
      const nextWords = forbiddenDraft
        .split(/[\n,;]+/)
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean);
      const payload: SiteConfig = { ...config, forbiddenWords: nextWords };
      await saveSiteConfig(payload);
      setConfig(payload);
      if (onConfigSaved) onConfigSaved(payload);
      await logAdminAction('config_update', 'siteConfig/global', label);
      onNotify('Configuration enregistrée', label, 'success');
    } catch {
      onNotify('Erreur lors de la sauvegarde', undefined, 'dark');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleExportCsv = () => {
    const header = 'date,pageViews,storyReads,audioPlays,shares,publishes\n';
    const rows = chartSeries
      .map((d) => `${d.date},${d.pageViews},${d.storyReads},${d.audioPlays},${d.shares},${d.publishes}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `confess-analytics-${chartRange}j.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportVisitsCsv = () => {
    const header = 'Date,Visites,FR,EN,Autres,Lectures,Partages,Publications,TauxLecture\n';
    const rows = visitsRows
      .map((d) => {
        const rate = d.readRate === null ? '' : `${d.readRate}%`;
        return `${d.date},${d.pageViews},${d.fr},${d.en},${d.other},${d.storyReads},${d.shares},${d.publishes},${rate}`;
      })
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `confess-visites-${visitsRange === 365 ? 'tout' : `${visitsRange}j`}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ── Session restoring state (avoids flashing login gate online) ───────────
  if (!authReady) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FFF9FB] px-4 text-[#0A0A0A]">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0A0A0A] text-white shadow-sm">
            <span className="text-[18px] font-black leading-none">“</span>
          </span>
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#5C5157]">
            <RefreshCw className="h-4 w-4 animate-spin text-[#FF2E7A]" />
            <span>Chargement du tableau de bord...</span>
          </div>
        </div>
      </div>
    );
  }

  // ── Clean "Accès refusé" screen if signed in with a non-admin account ─────
  if (authUser && !authUser.isAnonymous && !isVerifiedAdmin) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FFF9FB] px-4 py-12 text-[#0A0A0A]">
        <div className="w-full max-w-[460px] rounded-[24px] border border-[#F3E4EC] bg-white p-7 text-center shadow-pink-soft sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE6F0] text-[#C81255]">
            <Shield className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-[26px] font-extrabold text-[#0A0A0A]">
            Accès refusé
          </h1>
          <p className="mt-2 text-[14px] text-[#6B5F66]">
            Le compte <strong>{authUser.email || 'connecté'}</strong> n&apos;est pas autorisé à accéder à l&apos;administration confess.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3 text-[13.5px] font-bold text-white"
            >
              <LogOut className="h-4 w-4" />
              <span>Déconnexion</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E6D6DE] bg-white px-5 py-3 text-[13.5px] font-bold text-[#0A0A0A]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Retour au site</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Login Gate if not verified admin ──────────────────────────────────────
  if (!isVerifiedAdmin) {
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
    const isUnauthorizedDomain = authError?.code === 'auth/unauthorized-domain';
    const isPopupIssue =
      authError?.code === 'auth/popup-blocked' ||
      authError?.code === 'auth/popup-closed-by-user' ||
      authError?.code === 'auth/cancelled-popup-request' ||
      authError?.code === 'auth/operation-not-supported-in-this-environment';
    const firebaseAuthConsoleUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

    const authErrorLabel = (() => {
      if (!authError) return '';
      switch (authError.code) {
        case 'auth/unauthorized-domain':
          return `Ce domaine (${currentHost}) n'est pas encore autorisé dans Firebase Authentication.`;
        case 'auth/operation-not-allowed':
          return 'La connexion Google est désactivée dans Firebase Console → Authentication → Sign-in method.';
        case 'auth/popup-blocked':
          return 'La fenêtre Google a été bloquée par ton navigateur. Essaie la connexion par redirection.';
        case 'auth/popup-closed-by-user':
          return 'La fenêtre de connexion Google a été fermée avant la fin.';
        case 'auth/cancelled-popup-request':
          return 'Une autre tentative de connexion était déjà en cours. Réessaie.';
        case 'auth/network-request-failed':
          return 'Erreur réseau. Vérifie ta connexion Internet puis réessaie.';
        case 'auth/internal-error':
          return 'Erreur interne Firebase. Vérifie les domaines autorisés et la configuration OAuth.';
        default:
          return `Connexion Google refusée (${authError.code}).`;
      }
    })();

    const handleCopyDomain = () => {
      if (!currentHost) return;
      void navigator.clipboard?.writeText(currentHost).then(() => {
        setCopiedDomain(true);
        window.setTimeout(() => setCopiedDomain(false), 2000);
      });
    };

    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FFF9FB] px-4 py-12 text-[#0A0A0A]">
        <div className="w-full max-w-[460px]">
          <button
            type="button"
            onClick={onBack}
            className="mb-5 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#5C5157] hover:text-[#FF2E7A]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour au site</span>
          </button>

          <div className="rounded-[24px] border border-[#F3E4EC] bg-white p-7 text-center shadow-pink-soft sm:p-8">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE6F0] text-[#FF2E7A]">
              <Shield className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-[26px] font-extrabold text-[#0A0A0A]">
              Admin <span className="text-pink-gradient">confess.</span>
            </h1>
            <p className="mt-2 text-[14px] text-[#6B5F66]">
              Connecte-toi avec le compte Google administrateur autorisé pour accéder au tableau de bord.
            </p>

            {authError && (
              <div className="mt-4 rounded-[14px] border border-[#FBCFE0] bg-[#FFF2F7] p-3.5 text-left text-[12.5px] text-[#9D174D]">
                <p className="font-bold">{authErrorLabel}</p>
                <p className="mt-1 font-mono text-[11px] opacity-80">{authError.code}</p>
                {isUnauthorizedDomain && currentHost && (
                  <div className="mt-3 space-y-2 border-t border-[#FBCFE0] pt-2.5 text-[12px] text-[#5C5157]">
                    <p>
                      Ajoute ce domaine dans{' '}
                      <strong className="text-[#0A0A0A]">
                        Firebase Console → Authentication → Settings → Authorized domains
                      </strong>{' '}
                      :
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 truncate rounded-[8px] border border-[#F3E4EC] bg-white px-2.5 py-1.5 font-mono text-[11.5px] font-semibold text-[#0A0A0A]">
                        {currentHost}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyDomain}
                        className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#E6D6DE] bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A]"
                      >
                        {copiedDomain ? (
                          <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedDomain ? 'Copié' : 'Copier'}</span>
                      </button>
                    </div>
                    <a
                      href={firebaseAuthConsoleUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#FF2E7A] hover:underline"
                    >
                      <span>Ouvrir Firebase Authentication</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onGoogleSignIn()}
                className="bg-pink-gradient shadow-pink-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white disabled:opacity-60"
              >
                {authLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>{authLoading ? 'Connexion...' : 'Se connecter avec Google'}</span>
              </button>
              {authUser && !authUser.isAnonymous && (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E6D6DE] bg-white px-5 py-3 text-[13.5px] font-bold text-[#0A0A0A]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Déconnexion</span>
                </button>
              )}
            </div>

            {onGoogleRedirectSignIn && (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onGoogleRedirectSignIn()}
                className={`mt-3 text-[12.5px] font-semibold transition-colors disabled:opacity-50 ${
                  isPopupIssue
                    ? 'text-[#FF2E7A] underline'
                    : 'text-[#8C7D85] hover:text-[#FF2E7A]'
                }`}
              >
                Problème de fenêtre popup ? Connexion par redirection
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Filtered lists ────────────────────────────────────────────────────────
  const q = searchQuery.trim().toLowerCase();
  const filteredStories = stories.filter((s) => {
    if (storyFilter === 'reported' && (s.reportsCount || 0) === 0) return false;
    if (storyFilter === 'hidden' && !s.isHidden) return false;
    if (q) {
      return `${s.title} ${s.text} ${s.author} ${s.id} ${s.category} ${s.lang}`.toLowerCase().includes(q);
    }
    return true;
  });

  const reportedStories = stories.filter((s) => (s.reportsCount || 0) > 0 || s.isHidden);
  const filteredMessages = messages.filter((m) => {
    if (msgFilter !== 'all' && m.status !== msgFilter) return false;
    if (q) return `${m.email} ${m.message}`.toLowerCase().includes(q);
    return true;
  });
  const filteredUsers = users.filter((u) =>
    q ? `${u.pseudo} ${u.uid} ${u.langue}`.toLowerCase().includes(q) : true
  );

  // ── Smooth SVG Area Chart Geometry ────────────────────────────────────────
  const svgW = 680;
  const svgH = 220;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const values = chartSeries.map((d) => d[chartMetric]);
  const maxVal = Math.max(4, ...values);
  const pts = chartSeries.map((d, i) => ({
    x: padL + (chartSeries.length > 1 ? (i / (chartSeries.length - 1)) * plotW : plotW / 2),
    y: padT + plotH - (d[chartMetric] / maxVal) * plotH,
    val: d[chartMetric],
    date: d.date,
  }));

  const buildSmoothPath = (list: typeof pts) => {
    if (list.length === 0) return '';
    if (list.length === 1) return `M ${list[0].x} ${list[0].y}`;
    let d = `M ${list[0].x} ${list[0].y}`;
    for (let i = 0; i < list.length - 1; i++) {
      const p0 = list[i];
      const p1 = list[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };
  const linePath = buildSmoothPath(pts);
  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x} ${padT + plotH} L ${pts[0].x} ${padT + plotH} Z`
      : '';

  // Donut Ring math
  const donutTop = categoryBreakdown.slice(0, 5);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let donutOffset = 0;

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Tableau de bord', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'visits', label: 'Visites', icon: <Eye className="h-4 w-4" />, badge: visitsTotals.pageViews || undefined },
    { id: 'stories', label: 'Histoires', icon: <FileText className="h-4 w-4" /> },
    { id: 'actus', label: 'Actus & RSS', icon: <Newspaper className="h-4 w-4" />, badge: actus.length || undefined },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: storyAlerts.filter((a) => !a.pushedAtMs).length || undefined,
    },
    { id: 'comments', label: 'Commentaires', icon: <MessageCircle className="h-4 w-4" /> },
    { id: 'reports', label: 'Signalements', icon: <Flag className="h-4 w-4" />, badge: kpis.pendingReports || undefined },
    { id: 'messages', label: 'Messages', icon: <Mail className="h-4 w-4" />, badge: kpis.newMessages || undefined },
    { id: 'users', label: 'Utilisateurs', icon: <Users className="h-4 w-4" /> },
    { id: 'adsense', label: 'AdSense & Trafic', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'settings', label: 'Paramètres', icon: <Settings className="h-4 w-4" /> },
    { id: 'logs', label: 'Journal', icon: <Activity className="h-4 w-4" /> },
  ];

  const metricLabels: Record<typeof chartMetric, string> = {
    pageViews: 'Pages vues',
    storyReads: 'Lectures',
    shares: 'Partages',
    publishes: 'Publications',
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9FB] text-[#0A0A0A] lg:grid lg:grid-cols-[248px_1fr]">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar matching validated mockup */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col justify-between border-r border-[#F2E4EC] bg-white p-4 transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between px-1">
            <button type="button" onClick={onBack} className="flex items-center gap-2.5 text-left">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A0A0A] text-white">
                <span className="text-[16px] font-black leading-none">“</span>
              </span>
              <div>
                <p className="font-display text-[18px] font-black leading-none tracking-tight text-[#0A0A0A]">
                  confess<span className="text-[#FF2E7A]">.</span>
                </p>
                <p className="mt-0.5 text-[10.5px] font-semibold text-[#8A7B83]">
                  Administration
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-full p-1.5 text-[#7A6B73] lg:hidden"
              aria-label="Fermer le menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-[13.5px] font-bold transition-colors ${
                    active
                      ? 'bg-[#FFEAF2] text-[#D8155E]'
                      : 'text-[#4E4449] hover:bg-[#FFF5F9] hover:text-[#0A0A0A]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={active ? 'text-[#FF2E7A]' : 'text-[#8A7B83]'}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-[#FFE0EC] px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#D8155E]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4">
          <div className="rounded-[18px] border border-[#F3E4EC] bg-[#FFF7FA] p-3.5 text-[12px]">
            <p className="font-bold text-[#0A0A0A]">Liens SEO & Régie</p>
            <div className="mt-2 flex flex-col gap-1.5 font-semibold text-[#D8155E]">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <span>/sitemap.xml</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="/rss.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <span>/rss.xml</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="/ads.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <span>/ads.txt</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-[16px] border border-[#F3E4EC] bg-white px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-extrabold text-[#0A0A0A]">Admin</p>
              <p className="truncate text-[10.5px] text-[#8A7B83]">{authUser?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void onSignOut()}
              aria-label="Déconnexion"
              className="rounded-full p-1.5 text-[#7A6B73] hover:bg-[#FFF0F6] hover:text-[#FF2E7A]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="mx-auto w-full min-w-0 max-w-[1320px] px-4 py-5 sm:px-6 md:px-8 md:py-6">
        {/* Top Bar */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE0E8] bg-white lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div>
              <h1 className="font-display text-[24px] font-extrabold tracking-tight text-[#0A0A0A] sm:text-[28px]">
                {activeTab === 'overview' && 'Bonjour, Admin'}
                {activeTab === 'visits' && 'Récapitulatif des visites'}
                {activeTab === 'stories' && 'Histoires & Vocaux'}
                {activeTab === 'actus' && 'Actus & Flux RSS'}
                {activeTab === 'notifications' && 'Notifications Push'}
                {activeTab === 'comments' && 'Modération commentaires'}
                {activeTab === 'reports' && 'Signalements'}
                {activeTab === 'messages' && 'Messages de contact'}
                {activeTab === 'users' && 'Utilisateurs & Bans'}
                {activeTab === 'adsense' && 'AdSense & Trafic'}
                {activeTab === 'settings' && 'Paramètres globaux'}
                {activeTab === 'logs' && 'Journal d’audit'}
              </h1>
              <p className="text-[13px] text-[#7A6B73]">
                Appareils en ligne : <strong className="text-[#0A0A0A]">{presence.onlineCount}</strong> ({presence.anonCount} anonyme{presence.anonCount > 1 ? 's' : ''} · {presence.registeredCount} inscrit{presence.registeredCount > 1 ? 's' : ''})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A8991]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher histoire, pseudo..."
                className="w-[220px] rounded-full border border-[#EFE0E8] bg-white py-2 pl-9 pr-3.5 text-[12.5px] focus:border-[#FF2E7A] focus:outline-none"
              />
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] font-bold ${
                liveStatus === 'live'
                  ? 'border-[#BFEAD5] bg-[#E8FAF2] text-[#0C7A4D]'
                  : 'border-[#F7D7B5] bg-[#FFF4E8] text-[#B45309]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveStatus === 'live' ? 'bg-[#16A34A]' : 'animate-pulse bg-[#F59E0B]'
                }`}
              />
              <span>{liveStatus === 'live' ? 'En direct' : 'Reconnexion...'}</span>
            </span>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-2 text-[12.5px] font-bold text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour site</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-5 rounded-[14px] bg-[#FFE6F0] px-4 py-3 text-[13px] font-semibold text-[#C81255]">
            {error}
          </div>
        )}

        {/* ═══════════════ TAB: VISITS RECAP (LIVE FIRESTORE) ═══════════════ */}
        {activeTab === 'visits' && (
          <div className="space-y-5">
            {/* Period & Export Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    [7, '7 jours'],
                    [30, '30 jours'],
                    [90, '90 jours'],
                    [365, 'Tout'],
                  ] as const
                ).map(([days, label]) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setVisitsRange(days)}
                    className={`rounded-full px-3.5 py-2 text-[12.5px] font-bold transition-colors ${
                      visitsRange === days
                        ? 'bg-[#0A0A0A] text-white'
                        : 'bg-[#FFF5F9] text-[#5C5157] hover:bg-[#FFEAF2] hover:text-[#D8155E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-[#5C5157]">
                  <input
                    type="checkbox"
                    checked={visitsOnlyActive}
                    onChange={(e) => setVisitsOnlyActive(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#FF2E7A]"
                  />
                  <span>Jours avec visites seulement</span>
                </label>

                <button
                  type="button"
                  onClick={handleExportVisitsCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE0E8] bg-white px-4 py-2 text-[12.5px] font-bold text-[#0A0A0A] transition-colors hover:border-[#FF2E7A] hover:text-[#D8155E]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exporter CSV</span>
                </button>
              </div>
            </div>

            {/* KPI Recap Strip */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">Total visites</p>
                <p className="mt-2 font-display text-[26px] font-extrabold leading-none tabular-nums text-[#0A0A0A]">
                  {visitsTotals.pageViews.toLocaleString('fr-FR')}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#7A6B73] tabular-nums">
                  {visitsTotals.dayCount} jour{visitsTotals.dayCount > 1 ? 's' : ''}
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">Moyenne / jour</p>
                <p className="mt-2 font-display text-[26px] font-extrabold leading-none tabular-nums text-[#0A0A0A]">
                  {visitsTotals.avgPerDay.toLocaleString('fr-FR')}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#7A6B73]">visites quotidiennes</p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">Jour record</p>
                <p className="mt-2 font-display text-[26px] font-extrabold leading-none tabular-nums text-[#FF2E7A]">
                  {visitsTotals.peakDay ? visitsTotals.peakDay.pageViews.toLocaleString('fr-FR') : '0'}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#7A6B73]">
                  {visitsTotals.peakDay ? formatShortDate(visitsTotals.peakDay.date) : 'Aucune donnée'}
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">FR / EN</p>
                <p className="mt-2 font-display text-[20px] font-extrabold leading-tight tabular-nums text-[#0A0A0A]">
                  {visitsTotals.fr.toLocaleString('fr-FR')} <span className="text-[#C7B3BE]">/</span>{' '}
                  {visitsTotals.en.toLocaleString('fr-FR')}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#7A6B73] tabular-nums">
                  {visitsTotals.fr + visitsTotals.en > 0
                    ? `${Math.round((visitsTotals.fr / (visitsTotals.fr + visitsTotals.en)) * 100)}% FR · ${Math.round((visitsTotals.en / (visitsTotals.fr + visitsTotals.en)) * 100)}% EN`
                    : '—'}
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">Lectures</p>
                <p className="mt-2 font-display text-[26px] font-extrabold leading-none tabular-nums text-[#0A0A0A]">
                  {visitsTotals.storyReads.toLocaleString('fr-FR')}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#7A6B73] tabular-nums">
                  {visitsTotals.readRate !== null ? `Taux : ${visitsTotals.readRate}%` : '—'}
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">Actions</p>
                <p className="mt-2 font-display text-[20px] font-extrabold leading-tight tabular-nums text-[#0A0A0A]">
                  {visitsTotals.shares.toLocaleString('fr-FR')}{' '}
                  <span className="text-[12px] font-semibold text-[#8A7B83]">partages</span>
                </p>
                <p className="mt-1.5 text-[11.5px] text-[#7A6B73] tabular-nums">
                  {visitsTotals.publishes.toLocaleString('fr-FR')} publication{visitsTotals.publishes > 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {/* Daily Visits Recap Table */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                    Visites par jour ({visitsRows.length} ligne{visitsRows.length > 1 ? 's' : ''})
                  </h2>
                  <p className="text-[12.5px] text-[#7A6B73]">
                    Synchronisé en direct avec Firestore (<span className="font-mono text-[11.5px]">analyticsDaily</span>)
                  </p>
                </div>
                {visitsTotals.hasOtherLang && (
                  <span className="rounded-full bg-[#FFF5F9] px-3 py-1 text-[11.5px] font-semibold text-[#7A6B73]">
                    Inclut {visitsTotals.other.toLocaleString('fr-FR')} visite{visitsTotals.other > 1 ? 's' : ''} d’anciennes langues
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#F3E4EC] text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">
                      <th className="pb-2.5 pr-4">Date</th>
                      <th className="pb-2.5 pr-4">Visites</th>
                      <th className="pb-2.5 pr-4 text-right">Français</th>
                      <th className="pb-2.5 pr-4 text-right">Anglais</th>
                      {visitsTotals.hasOtherLang && (
                        <th className="pb-2.5 pr-4 text-right">Autres</th>
                      )}
                      <th className="pb-2.5 pr-4 text-right">Lectures</th>
                      <th className="pb-2.5 pr-4 text-right">Partages</th>
                      <th className="pb-2.5 pr-4 text-right">Publications</th>
                      <th className="pb-2.5 text-right">Taux lecture</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6ECF1] tabular-nums">
                    {visitsRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={visitsTotals.hasOtherLang ? 9 : 8}
                          className="py-10 text-center text-[13.5px] text-[#7A6B73]"
                        >
                          Aucune visite enregistrée sur cette période.
                        </td>
                      </tr>
                    ) : (
                      visitsRows.map((row) => {
                        const barPct =
                          row.pageViews > 0
                            ? Math.max(4, Math.round((row.pageViews / visitsTotals.maxViews) * 100))
                            : 0;
                        return (
                          <tr key={row.date} className="hover:bg-[#FFF9FB]">
                            <td className="py-2.5 pr-4">
                              <p className="font-bold text-[#0A0A0A]">{formatShortDate(row.date)}</p>
                              <p className="font-mono text-[10.5px] text-[#8A7B83]">{row.date}</p>
                            </td>
                            <td className="py-2.5 pr-4">
                              <div className="flex min-w-[130px] items-center gap-2.5">
                                <span className="w-10 font-extrabold text-[#0A0A0A]">
                                  {row.pageViews.toLocaleString('fr-FR')}
                                </span>
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F8ECF2]">
                                  {barPct > 0 && (
                                    <div
                                      className="h-full rounded-full bg-[#FF2E7A]"
                                      style={{ width: `${barPct}%` }}
                                    />
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 text-right font-semibold text-[#3E363B]">
                              {row.fr.toLocaleString('fr-FR')}
                            </td>
                            <td className="py-2.5 pr-4 text-right font-semibold text-[#3E363B]">
                              {row.en.toLocaleString('fr-FR')}
                            </td>
                            {visitsTotals.hasOtherLang && (
                              <td className="py-2.5 pr-4 text-right text-[#7A6B73]">
                                {row.other.toLocaleString('fr-FR')}
                              </td>
                            )}
                            <td className="py-2.5 pr-4 text-right font-semibold text-[#0A0A0A]">
                              {row.storyReads.toLocaleString('fr-FR')}
                            </td>
                            <td className="py-2.5 pr-4 text-right text-[#5C5157]">
                              {row.shares.toLocaleString('fr-FR')}
                            </td>
                            <td className="py-2.5 pr-4 text-right text-[#5C5157]">
                              {row.publishes.toLocaleString('fr-FR')}
                            </td>
                            <td className="py-2.5 text-right font-bold text-[#D8155E]">
                              {row.readRate !== null ? `${row.readRate}%` : '—'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[#EED9E4] bg-[#FFF5F9] text-[13px] font-extrabold text-[#0A0A0A] tabular-nums">
                      <td className="py-3 pl-2 pr-4">TOTAL</td>
                      <td className="py-3 pr-4">{visitsTotals.pageViews.toLocaleString('fr-FR')}</td>
                      <td className="py-3 pr-4 text-right">{visitsTotals.fr.toLocaleString('fr-FR')}</td>
                      <td className="py-3 pr-4 text-right">{visitsTotals.en.toLocaleString('fr-FR')}</td>
                      {visitsTotals.hasOtherLang && (
                        <td className="py-3 pr-4 text-right">
                          {visitsTotals.other.toLocaleString('fr-FR')}
                        </td>
                      )}
                      <td className="py-3 pr-4 text-right">
                        {visitsTotals.storyReads.toLocaleString('fr-FR')}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        {visitsTotals.shares.toLocaleString('fr-FR')}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        {visitsTotals.publishes.toLocaleString('fr-FR')}
                      </td>
                      <td className="py-3 pr-2 text-right text-[#D8155E]">
                        {visitsTotals.readRate !== null ? `${visitsTotals.readRate}%` : '—'}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Secondary Table: Recent Visitors (24 h) from live Firestore presence */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                    Visiteurs récents — 24 h ({recentVisitors24h.length})
                  </h2>
                  <p className="text-[12.5px] text-[#7A6B73]">
                    Sessions actives en direct (<span className="font-mono text-[11.5px]">presence</span>) ·{' '}
                    <strong className="text-[#0C7A4D]">{presence.onlineCount} en ligne</strong> maintenant
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#F3E4EC] text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">
                      <th className="pb-2.5 pr-4">Appareil</th>
                      <th className="pb-2.5 pr-4">Localisation</th>
                      <th className="pb-2.5 pr-4">Langue</th>
                      <th className="pb-2.5 pr-4">Page</th>
                      <th className="pb-2.5 pr-4">Statut</th>
                      <th className="pb-2.5 text-right">Dernière activité</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6ECF1]">
                    {recentVisitors24h.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[13.5px] text-[#7A6B73]">
                          Aucun visiteur détecté au cours des dernières 24 heures.
                        </td>
                      </tr>
                    ) : (
                      recentVisitors24h.map((v) => (
                        <tr key={v.sessionId || v.uid} className="hover:bg-[#FFF9FB]">
                          <td className="py-2.5 pr-4">
                            <p className="inline-flex items-center gap-1.5 font-bold text-[#0A0A0A]">
                              <Smartphone className="h-3.5 w-3.5 text-[#8A7B83]" />
                              <span>{v.deviceLabel || 'Appareil inconnu'}</span>
                              {v.sessionId === currentDeviceId && (
                                <span className="rounded-full bg-[#FFEAF2] px-2 py-0.5 text-[10px] font-extrabold text-[#D8155E]">
                                  Toi
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="py-2.5 pr-4 text-[#5C5157]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                              <span>{v.locationLabel || 'Non détecté'}</span>
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 font-bold uppercase text-[#3E363B]">
                            {v.language || 'FR'}
                          </td>
                          <td className="max-w-[180px] truncate py-2.5 pr-4 font-mono text-[11.5px] text-[#5C5157]">
                            {v.currentPage || '/'}
                          </td>
                          <td className="py-2.5 pr-4">
                            {v.isOnlineNow ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8FAF2] px-2.5 py-0.5 text-[11px] font-bold text-[#0C7A4D]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                <span>En ligne</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4ECF0] px-2.5 py-0.5 text-[11px] font-bold text-[#7A6B73]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#9A8991]" />
                                <span>Hors ligne</span>
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 text-right text-[12px] text-[#7A6B73]">
                            {v.lastSeenLabel}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: OVERVIEW ═══════════════ */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* 4 KPI Cards matching validated mockup */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F6] text-[#FF2E7A]">
                    <FileText className="h-4.5 w-4.5" />
                  </span>
                  <span className="rounded-full bg-[#E8FAF2] px-2.5 py-0.5 text-[11px] font-bold text-[#0C7A4D]">
                    {kpis.textStories} texte{kpis.textStories > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="mt-4 font-display text-[32px] font-extrabold leading-none tabular-nums">
                  {kpis.totalStories.toLocaleString('fr-FR')}
                </p>
                <p className="mt-1.5 text-[12.5px] font-medium text-[#7A6B73]">
                  Histoires · {formatCompact(kpis.totalViews)} vues totales
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F6] text-[#FF2E7A]">
                    <MessageCircle className="h-4.5 w-4.5" />
                  </span>
                  <span className="rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-[11px] font-bold text-[#D8155E]">
                    {formatCompact(kpis.totalMeToo)} Moi aussi
                  </span>
                </div>
                <p className="mt-4 font-display text-[32px] font-extrabold leading-none tabular-nums">
                  {(kpis.totalReactions + kpis.totalComments).toLocaleString('fr-FR')}
                </p>
                <p className="mt-1.5 text-[12.5px] font-medium text-[#7A6B73]">
                  {kpis.totalComments} commentaires · {kpis.totalReactions} réactions
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8FAF2] text-[#0C7A4D]">
                    <Users className="h-4.5 w-4.5" />
                  </span>
                  <span className="rounded-full bg-[#E8FAF2] px-2.5 py-0.5 text-[11px] font-bold text-[#0C7A4D]">
                    {presence.anonCount} anonyme{presence.anonCount > 1 ? 's' : ''} · {presence.registeredCount} inscrit{presence.registeredCount > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="mt-4 font-display text-[32px] font-extrabold leading-none tabular-nums">
                  {presence.onlineCount}
                </p>
                <p className="mt-1.5 text-[12.5px] font-medium text-[#7A6B73]">
                  Appareils en ligne · {kpis.active24h}/{kpis.active7d}/{kpis.active30d} (24h/7j/30j)
                </p>
              </div>

              <div className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F6] text-[#FF2E7A]">
                    <Flag className="h-4.5 w-4.5" />
                  </span>
                  <span className="rounded-full bg-[#FFF0E2] px-2.5 py-0.5 text-[11px] font-bold text-[#C85A00]">
                    {kpis.newMessages} msg contact
                  </span>
                </div>
                <p className="mt-4 font-display text-[32px] font-extrabold leading-none tabular-nums">
                  {kpis.pendingReports}
                </p>
                <p className="mt-1.5 text-[12.5px] font-medium text-[#7A6B73]">
                  Signalements en attente · {kpis.hiddenStories} cachées
                </p>
              </div>
            </div>

            {/* Live Online Devices Panel (presence/{deviceId}, <60s) */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                    Appareils en ligne en direct ({presence.onlineCount})
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8FAF2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0C7A4D]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                    {presence.anonCount} anonyme{presence.anonCount > 1 ? 's' : ''} · {presence.registeredCount} inscrit{presence.registeredCount > 1 ? 's' : ''}
                  </span>
                </div>
                <span className="text-[11.5px] text-[#7A6B73]">
                  Actifs &lt; 60 s · mis à jour automatiquement
                </span>
              </div>
              {presence.onlineUsers.length === 0 ? (
                <p className="py-4 text-center text-[13.5px] text-[#7A6B73]">
                  0 appareil en ligne pour le moment.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#F3E4EC] text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">
                        <th className="pb-2 pr-3">Utilisateur</th>
                        <th className="pb-2 pr-3">Appareil</th>
                        <th className="pb-2 pr-3">Lieu</th>
                        <th className="pb-2 pr-3">Type</th>
                        <th className="pb-2 pr-3">Langue</th>
                        <th className="pb-2 pr-3">Page actuelle</th>
                        <th className="pb-2 text-right">Dernière activité</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F6ECF1]">
                      {presence.onlineUsers.map((u) => {
                        const rowKey = u.sessionId || u.uid;
                        const isThisDevice = rowKey === currentDeviceId;
                        return (
                          <tr key={rowKey}>
                            <td className="py-2.5 pr-3">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-[#0A0A0A]">{u.displayName || 'Anonyme'}</p>
                                {isThisDevice && (
                                  <span className="rounded-full bg-[#F2ECF0] px-1.5 py-0.5 text-[9.5px] font-bold text-[#5C5157]">
                                    Cet appareil
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-[10.5px] text-[#8A7B83]">{rowKey.slice(0, 14)}…</p>
                            </td>
                            <td className="py-2.5 pr-3 text-[12.5px] font-medium text-[#4E4449]">
                              <span className="inline-flex items-center gap-1.5">
                                <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#8A7B83]" />
                                <span>{u.deviceLabel || 'Appareil web'}</span>
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-[12.5px] text-[#4E4449]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF2E7A]" />
                                <span>{u.locationLabel || 'Non détecté'}</span>
                              </span>
                            </td>
                            <td className="py-2.5 pr-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                  u.isAnonymous
                                    ? 'bg-[#FAF2F6] text-[#5C5157]'
                                    : 'bg-[#FFEAF2] text-[#D8155E]'
                                }`}
                              >
                                {u.isAnonymous ? 'Anonyme' : 'Inscrit'}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 font-semibold text-[#4E4449]">{u.language}</td>
                            <td className="py-2.5 pr-3">
                              <span className="rounded-full bg-[#FFF8FB] px-2.5 py-0.5 text-[11px] font-semibold text-[#0A0A0A]">
                                {u.currentPage}
                              </span>
                            </td>
                            <td className="py-2.5 text-right text-[12px] text-[#6B5F66]">
                              {u.lastSeenLabel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Chart + Breakdowns Row */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
              {/* Smooth Pink Area Chart */}
              <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                      Trafic interne ({metricLabels[chartMetric]})
                    </h2>
                    <p className="text-[12.5px] text-[#7A6B73]">
                      Total sur {chartRange} jours : <strong className="text-[#0A0A0A]">{chartTotals[chartMetric].toLocaleString('fr-FR')}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-full bg-[#FAF2F6] p-1">
                      {([7, 30, 90] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setChartRange(r)}
                          className={`rounded-full px-3 py-1 text-[11.5px] font-bold ${
                            chartRange === r ? 'bg-[#0A0A0A] text-white' : 'text-[#5C5157]'
                          }`}
                        >
                          {r}j
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1 rounded-full border border-[#EFE0E8] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {/* Metric switcher pills */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(Object.keys(metricLabels) as Array<keyof typeof metricLabels>).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setChartMetric(m)}
                      className={`rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors ${
                        chartMetric === m
                          ? 'bg-[#FFEAF2] text-[#D8155E]'
                          : 'bg-[#FAF3F6] text-[#6B5F66] hover:text-[#0A0A0A]'
                      }`}
                    >
                      {metricLabels[m]} ({chartTotals[m]})
                    </button>
                  ))}
                </div>

                <div className="relative mt-4 w-full overflow-x-auto">
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-[220px] w-full min-w-[420px]">
                    <defs>
                      <linearGradient id="pinkAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF2E7A" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#FF2E7A" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                      const y = padT + plotH * (1 - t);
                      return (
                        <g key={t}>
                          <line x1={padL} x2={svgW - padR} y1={y} y2={y} stroke="#F3E4EC" strokeDasharray="3 4" />
                          <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#9A8991">
                            {Math.round(maxVal * t)}
                          </text>
                        </g>
                      );
                    })}
                    {areaPath && <path d={areaPath} fill="url(#pinkAreaGrad)" />}
                    {linePath && <path d={linePath} fill="none" stroke="#FF2E7A" strokeWidth="2.8" strokeLinecap="round" />}
                    {pts.map((p, idx) => (
                      <g
                        key={p.date}
                        onMouseEnter={() => setHoveredPoint(idx)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      >
                        <rect
                          x={p.x - plotW / Math.max(2, pts.length * 2)}
                          y={padT}
                          width={plotW / Math.max(1, pts.length)}
                          height={plotH}
                          fill="transparent"
                        />
                        {(hoveredPoint === idx || (pts.length <= 14)) && (
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={hoveredPoint === idx ? 5 : 3}
                            fill="#FF2E7A"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                        )}
                      </g>
                    ))}
                    {pts
                      .filter((_, i) => i === 0 || i === Math.floor(pts.length / 2) || i === pts.length - 1)
                      .map((p) => (
                        <text key={p.date} x={p.x} y={svgH - 8} textAnchor="middle" fontSize="10" fill="#9A8991">
                          {formatShortDate(p.date)}
                        </text>
                      ))}
                  </svg>

                  {hoveredPoint !== null && pts[hoveredPoint] && (
                    <div
                      style={{
                        left: `${Math.min(82, Math.max(12, (pts[hoveredPoint].x / svgW) * 100))}%`,
                      }}
                      className="pointer-events-none absolute top-2 -translate-x-1/2 rounded-[12px] bg-[#0A0A0A] px-3 py-1.5 text-[11px] font-bold text-white shadow-lg"
                    >
                      {formatShortDate(pts[hoveredPoint].date)} · {pts[hoveredPoint].val}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Category Donut + Emotions + Language Bars */}
              <div className="space-y-4">
                <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                  <h2 className="font-display text-[16px] font-extrabold text-[#0A0A0A]">
                    Répartition par catégories
                  </h2>
                  <div className="mt-4 flex items-center gap-4">
                    <div className="relative h-[132px] w-[132px] shrink-0">
                      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                        <circle cx="70" cy="70" r={radius} fill="none" stroke="#FAF2F6" strokeWidth="18" />
                        {donutTop.map((seg, i) => {
                          const dash = (seg.count / Math.max(1, stories.length)) * circumference;
                          const el = (
                            <circle
                              key={seg.label}
                              cx="70"
                              cy="70"
                              r={radius}
                              fill="none"
                              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                              strokeWidth="18"
                              strokeDasharray={`${dash} ${circumference}`}
                              strokeDashoffset={-donutOffset}
                            />
                          );
                          donutOffset += dash;
                          return el;
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-display text-[20px] font-extrabold leading-none">
                          {stories.length}
                        </span>
                        <span className="mt-0.5 text-[10.5px] font-semibold text-[#8A7B83]">
                          histoires
                        </span>
                      </div>
                    </div>

                    <ul className="min-w-0 flex-1 space-y-1.5 text-[12px]">
                      {donutTop.length === 0 ? (
                        <li className="text-[#7A6B73]">Aucune donnée pour le moment</li>
                      ) : (
                        donutTop.map((seg, i) => (
                          <li key={seg.label} className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2 truncate">
                              <span
                                style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }}
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                              />
                              <span className="truncate font-semibold text-[#3E363B]">{seg.label}</span>
                            </span>
                            <span className="shrink-0 font-bold tabular-nums text-[#0A0A0A]">{seg.pct}%</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  {/* Emotions chips */}
                  <div className="mt-4 border-t border-[#F4E6ED] pt-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">
                      Émotions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {emotionBreakdown.length === 0 ? (
                        <span className="text-[12px] text-[#7A6B73]">Aucune donnée pour le moment</span>
                      ) : (
                        emotionBreakdown.map((emo) => (
                          <span
                            key={emo.label}
                            className="rounded-full bg-[#FFF2F7] px-2.5 py-1 text-[11px] font-bold capitalize text-[#C81255]"
                          >
                            {emo.label} · {emo.count} ({emo.pct}%)
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Language Bars FR EN */}
                <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
                  <h2 className="font-display text-[15px] font-extrabold text-[#0A0A0A]">
                    Langues (FR, EN)
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {langBreakdown.map((l, idx) => (
                      <div key={l.code} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-[#0A0A0A]">
                            {l.code} <span className="font-medium text-[#7A6B73]">{l.name}</span>
                          </span>
                          <span className="font-bold tabular-nums text-[#4E4449]">
                            {l.count} ({l.pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F6ECF1]">
                          <div
                            style={{ width: `${Math.max(l.count > 0 ? 4 : 0, l.pct)}%` }}
                            className={`h-full rounded-full ${idx % 2 === 0 ? 'bg-[#0A0A0A]' : 'bg-[#FF2E7A]'}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Moderation Quick Table */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                    Modération rapide
                  </h2>
                  <span className="rounded-full bg-[#FFEAF2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#D8155E]">
                    {kpis.pendingReports} en attente
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="text-[12.5px] font-bold text-[#FF2E7A] hover:underline"
                >
                  Tout voir →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#F3E4EC] text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">
                      <th className="pb-2.5 pr-3">Histoire</th>
                      <th className="pb-2.5 pr-3">Catégorie</th>
                      <th className="pb-2.5 pr-3">Langue</th>
                      <th className="pb-2.5 pr-3">Signalements</th>
                      <th className="pb-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6ECF1]">
                    {stories.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[13px] text-[#7A6B73]">
                          Aucune donnée pour le moment
                        </td>
                      </tr>
                    ) : (
                    (reportedStories.length > 0 ? reportedStories : stories).slice(0, 5).map((story) => {
                      const cat = CATEGORY_MAP[story.category];
                      return (
                        <tr key={story.id}>
                          <td className="py-3 pr-3">
                            <p className="max-w-[290px] truncate font-bold text-[#0A0A0A]">{story.title}</p>
                            <p className="text-[11.5px] text-[#7A6B73]">
                              {story.author} · {story.createdAtLabel}
                            </p>
                          </td>
                          <td className="py-3 pr-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${cat.badgeClasses}`}>
                              {cat.badgeText}
                            </span>
                          </td>
                          <td className="py-3 pr-3 font-bold text-[#4E4449]">{story.lang}</td>
                          <td className="py-3 pr-3">
                            {(story.reportsCount || 0) > 0 ? (
                              <span className="font-bold text-[#D8155E]">
                                {story.reportsCount} signalement{(story.reportsCount || 0) > 1 ? 's' : ''}
                              </span>
                            ) : (
                              <span className="text-[#8A7B83]">0</span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleToggleHidden(story)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0A] px-3 py-1.5 text-[11.5px] font-bold text-white"
                              >
                                {story.isHidden ? <Check className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                <span>{story.isHidden ? 'Réafficher' : 'Cacher'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteStory(story)}
                                className="inline-flex items-center gap-1 rounded-full border border-[#F2CAD9] bg-[#FFF5F9] px-3 py-1.5 text-[11.5px] font-bold text-[#C81255]"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Supprimer</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: STORIES ═══════════════ */}
        {activeTab === 'stories' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', `Toutes (${stories.length})`],
                  ['reported', `Signalées (${stories.filter((s) => (s.reportsCount || 0) > 0).length})`],
                  ['hidden', `Cachées (${kpis.hiddenStories})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStoryFilter(id)}
                  className={`rounded-full px-4 py-2 text-[12.5px] font-bold ${
                    storyFilter === id ? 'bg-[#0A0A0A] text-white' : 'bg-white text-[#5C5157] border border-[#EFE0E8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredStories.length === 0 && (
                <div className="rounded-[22px] border border-dashed border-[#E6CFD9] bg-white p-10 text-center text-[14px] text-[#7A6B73]">
                  Aucune donnée pour le moment
                </div>
              )}
              {filteredStories.map((story) => {
                const isPinned = config.heroMode === 'pinned' && config.heroStoryId === story.id;
                return (
                  <div
                    key={story.id}
                    className={`rounded-[20px] border p-4 shadow-pink-soft sm:p-5 ${
                      story.isHidden ? 'border-[#FF2E7A]/40 bg-[#FFF2F7]' : 'border-[#F3E4EC] bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                          <select
                            aria-label="Changer la catégorie"
                            value={story.category}
                            onChange={(e) => void handleChangeCategory(story, e.target.value as StoryCategory)}
                            className="rounded-full border border-[#EFE0E8] bg-[#FFF8FB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none"
                          >
                            {CATEGORIES.filter((c) => c.id !== 'tout').map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          <span className="font-semibold text-[#7A6B73]">
                            {story.lang} · {story.author} · {story.createdAtLabel}
                          </span>
                          {story.isHidden && (
                            <span className="rounded-full bg-[#0A0A0A] px-2 py-0.5 text-[10px] font-bold text-white">
                              CACHÉE
                            </span>
                          )}
                          {isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF2E7A] px-2 py-0.5 text-[10px] font-bold text-white">
                              <Pin className="h-3 w-3" /> HERO
                            </span>
                          )}
                          {(story.reportsCount || 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => void handleLoadReports(story.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FFF0E2] px-2 py-0.5 font-bold text-[#C85A00] hover:underline"
                            >
                              <Flag className="h-3 w-3" />
                              {story.reportsCount} signalement{(story.reportsCount || 0) > 1 ? 's' : ''} (voir)
                            </button>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-[16px] font-bold text-[#0A0A0A]">
                          {story.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[13.5px] text-[#4E4449]">{story.text}</p>
                        <p className="mt-1.5 text-[11.5px] tabular-nums text-[#8A7B83]">
                          ID: {story.id} · {formatCompact(story.views)} vues · {story.meTooCount} Moi aussi · {story.commentsCount ?? 0} commentaires
                        </p>
                        {(story.deviceLabel || story.locationLabel) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-[#5C5157]">
                            <span className="inline-flex items-center gap-1">
                              <Smartphone className="h-3.5 w-3.5 text-[#8A7B83]" />
                              <span>{story.deviceLabel || 'Appareil inconnu'}</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                              <span>{story.locationLabel || 'Lieu non détecté'}</span>
                            </span>
                          </div>
                        )}

                        {expandedReports[story.id] && (
                          <div className="mt-3 space-y-1.5 rounded-[14px] bg-[#FFF8FB] p-3 text-[12px]">
                            <p className="font-bold text-[#0A0A0A]">Motifs de signalement :</p>
                            {expandedReports[story.id].length === 0 ? (
                              <p className="text-[#7A6B73]">Aucun détail enregistré.</p>
                            ) : (
                              expandedReports[story.id].map((r) => (
                                <p key={r.id} className="text-[#4E4449]">
                                  • <strong>{r.reason}</strong> — {r.createdAtLabel} (uid: {r.userId.slice(0, 8)}…)
                                  {r.deviceLabel ? ` · ${r.deviceLabel}` : ''}
                                  {r.locationLabel ? ` · ${r.locationLabel}` : ''}
                                </p>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handlePinHero(story)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#EFE0E8] bg-white px-3 py-2 text-[12px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A]"
                        >
                          <Pin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                          <span>{isPinned ? 'Épinglée' : 'Épingler Hero'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleHidden(story)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#EFE0E8] bg-white px-3 py-2 text-[12px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A]"
                        >
                          {story.isHidden ? <Eye className="h-3.5 w-3.5 text-emerald-600" /> : <EyeOff className="h-3.5 w-3.5 text-[#FF2E7A]" />}
                          <span>{story.isHidden ? 'Réafficher' : 'Cacher'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteStory(story)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFE6F0] px-3 py-2 text-[12px] font-bold text-[#C81255] hover:bg-[#FF2E7A] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: COMMENTS ═══════════════ */}
        {activeTab === 'comments' && (
          <div className="space-y-4">
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <h2 className="mb-4 font-display text-[17px] font-extrabold text-[#0A0A0A]">
                Derniers commentaires ({comments.length})
              </h2>
              {comments.length === 0 ? (
                <p className="py-8 text-center text-[13.5px] text-[#7A6B73]">
                  Aucun commentaire trouvé.
                </p>
              ) : (
                <div className="divide-y divide-[#F5E9EF]">
                  {comments.map((c) => (
                    <div key={`${c.storyId}-${c.id}`} className="flex items-start justify-between gap-3 py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <strong className="text-[#0A0A0A]">{c.author}</strong>
                          <span className="text-[#8A7B83]">{c.createdAtLabel}</span>
                          <span className="rounded-full bg-[#FAF2F6] px-2 py-0.5 text-[10.5px] font-semibold text-[#6B5F66]">
                            Histoire: {c.storyId}
                          </span>
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#3E363B]">{c.text}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-[#6B5F66]">
                          <span className="inline-flex items-center gap-1">
                            <Smartphone className="h-3.5 w-3.5 text-[#8A7B83]" />
                            <span>{c.deviceLabel || 'Appareil inconnu'}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                            <span>{c.locationLabel || 'Lieu non détecté'}</span>
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteComment(c)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFE6F0] px-3 py-1.5 text-[11.5px] font-bold text-[#C81255] hover:bg-[#FF2E7A] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <h2 className="mb-3 font-display text-[17px] font-extrabold text-[#0A0A0A]">
                Dernières réactions ({reactions.length})
              </h2>
              {reactions.length === 0 ? (
                <p className="py-4 text-center text-[13.5px] text-[#7A6B73]">
                  Aucune réaction enregistrée.
                </p>
              ) : (
                <div className="divide-y divide-[#F5E9EF]">
                  {reactions.slice(0, 50).map((rx) => (
                    <div key={`${rx.storyId}-${rx.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12.5px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#FFEAF2] px-2.5 py-0.5 text-[10.5px] font-bold text-[#D8155E]">
                          {rx.type === 'moiAussi'
                            ? 'Moi aussi'
                            : rx.type === 'love'
                              ? 'J’aime'
                              : rx.type === 'laugh'
                                ? 'Drôle'
                                : rx.type === 'sad'
                                  ? 'Triste'
                                  : rx.type === 'hug'
                                    ? 'Soutien'
                                    : rx.type}
                        </span>
                        <span className="font-mono text-[11px] text-[#8A7B83]">
                          Histoire: {rx.storyId}
                        </span>
                        <span className="font-mono text-[11px] text-[#8A7B83]">
                          · UID: {rx.userId.slice(0, 8)}…
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#6B5F66]">
                        <span className="inline-flex items-center gap-1">
                          <Smartphone className="h-3.5 w-3.5 text-[#8A7B83]" />
                          <span>{rx.deviceLabel || 'Appareil inconnu'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                          <span>{rx.locationLabel || 'Lieu non détecté'}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: REPORTS ═══════════════ */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <h2 className="mb-3 font-display text-[17px] font-extrabold text-[#0A0A0A]">
                File de signalements en direct ({reports.length})
              </h2>
              {reports.length === 0 ? (
                <p className="py-4 text-center text-[13.5px] text-[#7A6B73]">
                  Aucune donnée pour le moment
                </p>
              ) : (
                <div className="divide-y divide-[#F6ECF1]">
                  {reports.map((r) => (
                    <div key={`${r.storyId}-${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13px]">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase ${
                              r.status === 'traite'
                                ? 'bg-[#E8FAF2] text-[#0C7A4D]'
                                : r.status === 'rejete'
                                  ? 'bg-[#F5F2F4] text-[#6B5F66]'
                                  : 'bg-[#FFF0E2] text-[#C85A00]'
                            }`}
                          >
                            {r.status === 'en_attente' ? 'En attente' : r.status === 'traite' ? 'Traité' : 'Rejeté'}
                          </span>
                          <strong className="text-[#0A0A0A]">{r.reason}</strong>
                        </div>
                        <p className="mt-1 text-[11.5px] text-[#7A6B73]">
                          Histoire: {r.storyId} · Signalé {r.createdAtLabel} · UID: {r.userId.slice(0, 10)}
                          {r.moderatedBy ? ` · Modéré par ${r.moderatedBy}` : ''}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-[#6B5F66]">
                          <span className="inline-flex items-center gap-1">
                            <Smartphone className="h-3.5 w-3.5 text-[#8A7B83]" />
                            <span>{r.deviceLabel || 'Appareil inconnu'}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                            <span>{r.locationLabel || 'Lieu non détecté'}</span>
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleReportStatus(r, 'traite')}
                          className="rounded-full bg-[#E8FAF2] px-3 py-1.5 text-[11.5px] font-bold text-[#0C7A4D] hover:opacity-85"
                        >
                          Traiter
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReportStatus(r, 'rejete')}
                          className="rounded-full bg-[#FAF2F6] px-3 py-1.5 text-[11.5px] font-bold text-[#5C5157] hover:opacity-85"
                        >
                          Rejeter
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {reportedStories.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-[#E6CFD9] bg-white p-10 text-center text-[14px] text-[#7A6B73]">
                Aucun signalement en cours.
              </div>
            ) : (
              reportedStories.map((story) => (
                <div
                  key={story.id}
                  className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                        <span className="rounded-full bg-[#FFF0E2] px-2.5 py-0.5 font-extrabold text-[#C85A00]">
                          {story.reportsCount || 0} signalement{(story.reportsCount || 0) > 1 ? 's' : ''}
                        </span>
                        {story.isHidden && (
                          <span className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            CACHÉE
                          </span>
                        )}
                        <span className="text-[#7A6B73]">
                          {story.lang} · {story.author}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-[16px] font-bold text-[#0A0A0A]">
                        {story.title}
                      </h3>
                      <p className="mt-1 text-[13.5px] text-[#4E4449]">{story.text}</p>
                      <button
                        type="button"
                        onClick={() => void handleLoadReports(story.id)}
                        className="mt-2 text-[12px] font-bold text-[#FF2E7A] hover:underline"
                      >
                        {expandedReports[story.id] ? 'Masquer les motifs' : 'Voir les motifs de signalement'}
                      </button>
                      {expandedReports[story.id] && (
                        <div className="mt-2 space-y-1 rounded-[12px] bg-[#FFF8FB] p-3 text-[12px]">
                          {expandedReports[story.id].length === 0 ? (
                            <p className="text-[#7A6B73]">Aucun motif détaillé.</p>
                          ) : (
                            expandedReports[story.id].map((r) => (
                              <p key={r.id}>
                                • <strong>{r.reason}</strong> — {r.createdAtLabel}
                                {r.deviceLabel ? ` · ${r.deviceLabel}` : ''}
                                {r.locationLabel ? ` · ${r.locationLabel}` : ''}
                              </p>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleHidden(story)}
                        className="rounded-full bg-[#0A0A0A] px-4 py-2 text-[12px] font-bold text-white"
                      >
                        {story.isHidden ? 'Réafficher' : 'Cacher'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteStory(story)}
                        className="rounded-full bg-[#FFE6F0] px-4 py-2 text-[12px] font-bold text-[#C81255]"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ═══════════════ TAB: CONTACT MESSAGES ═══════════════ */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', `Tous (${messages.length})`],
                  ['nouveau', `Nouveaux (${messages.filter((m) => m.status === 'nouveau').length})`],
                  ['traite', `Traités (${messages.filter((m) => m.status === 'traite').length})`],
                  ['archive', `Archivés (${messages.filter((m) => m.status === 'archive').length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMsgFilter(id)}
                  className={`rounded-full px-4 py-2 text-[12.5px] font-bold ${
                    msgFilter === id ? 'bg-[#0A0A0A] text-white' : 'border border-[#EFE0E8] bg-white text-[#5C5157]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredMessages.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-[#E6CFD9] bg-white p-10 text-center text-[14px] text-[#7A6B73]">
                Aucun message de contact dans cette vue.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-[20px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase ${
                              msg.status === 'nouveau'
                                ? 'bg-[#FFEAF2] text-[#D8155E]'
                                : msg.status === 'traite'
                                  ? 'bg-[#E8FAF2] text-[#0C7A4D]'
                                  : 'bg-[#F4ECF0] text-[#7A6B73]'
                            }`}
                          >
                            {msg.status}
                          </span>
                          <strong className="text-[#0A0A0A]">{msg.email}</strong>
                          <span className="text-[#8A7B83]">{msg.createdAtLabel}</span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-[#3E363B]">
                          {msg.message}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] text-[#6B5F66]">
                          <span className="inline-flex items-center gap-1">
                            <Smartphone className="h-3.5 w-3.5 text-[#8A7B83]" />
                            <span>{msg.deviceLabel || 'Appareil inconnu'}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#FF2E7A]" />
                            <span>{msg.locationLabel || 'Lieu non détecté'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {msg.status !== 'traite' && (
                          <button
                            type="button"
                            onClick={() => void handleContactStatus(msg, 'traite')}
                            className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0A] px-3 py-1.5 text-[11.5px] font-bold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Traité</span>
                          </button>
                        )}
                        {msg.status !== 'archive' && (
                          <button
                            type="button"
                            onClick={() => void handleContactStatus(msg, 'archive')}
                            className="rounded-full border border-[#EFE0E8] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#4E4449]"
                          >
                            Archiver
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteContact(msg)}
                          className="rounded-full bg-[#FFE6F0] px-3 py-1.5 text-[11.5px] font-bold text-[#C81255]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════ TAB: USERS & BANS ═══════════════ */}
        {activeTab === 'users' && (
          <div className="space-y-5">
            {/* Manual Ban Form */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <h2 className="font-display text-[16px] font-extrabold text-[#0A0A0A]">
                Bannir un UID manuellement
              </h2>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <input
                  type="text"
                  value={banUidDraft}
                  onChange={(e) => setBanUidDraft(e.target.value)}
                  placeholder="UID utilisateur"
                  className="min-w-[200px] flex-1 rounded-full border border-[#EFE0E8] bg-[#FFF9FB] px-4 py-2 text-[13px] focus:border-[#FF2E7A] focus:outline-none"
                />
                <input
                  type="text"
                  value={banReasonDraft}
                  onChange={(e) => setBanReasonDraft(e.target.value)}
                  placeholder="Motif du ban"
                  className="min-w-[200px] flex-1 rounded-full border border-[#EFE0E8] bg-[#FFF9FB] px-4 py-2 text-[13px] focus:border-[#FF2E7A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleBanToggle(banUidDraft.trim(), false, banReasonDraft)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-5 py-2 text-[12.5px] font-bold text-white"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>Bannir</span>
                </button>
              </div>
            </div>

            {/* Active Users Table */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
              <h2 className="mb-3 font-display text-[16px] font-extrabold text-[#0A0A0A]">
                Pseudos & utilisateurs actifs ({filteredUsers.length}) · {bannedUsers.length} banni{bannedUsers.length > 1 ? 's' : ''}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#F3E4EC] text-[11px] font-bold uppercase tracking-wider text-[#8A7B83]">
                      <th className="pb-2.5 pr-3">Pseudo / UID</th>
                      <th className="pb-2.5 pr-3">Langue</th>
                      <th className="pb-2.5 pr-3">Onboarding</th>
                      <th className="pb-2.5 pr-3">Dernière activité</th>
                      <th className="pb-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6ECF1]">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[13px] text-[#7A6B73]">
                          Aucune donnée pour le moment
                        </td>
                      </tr>
                    ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 pr-3">
                          <p className="font-bold text-[#0A0A0A]">
                            {u.pseudo || 'Anonyme'}{' '}
                            {u.isBanned && (
                              <span className="ml-1.5 rounded-full bg-[#FFE6F0] px-2 py-0.5 text-[10px] font-extrabold text-[#C81255]">
                                BANNI
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-[10.5px] text-[#8A7B83]">{u.uid}</p>
                        </td>
                        <td className="py-3 pr-3 font-semibold">{u.langue}</td>
                        <td className="py-3 pr-3">
                          {u.onboardingCompleted ? (
                            <span className="font-bold text-[#0C7A4D]">Terminé</span>
                          ) : (
                            <span className="text-[#8A7B83]">En attente</span>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-[#6B5F66]">{u.lastActiveLabel}</td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void handleBanToggle(u.uid, u.isBanned, 'Modération admin')}
                            className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-bold ${
                              u.isBanned
                                ? 'bg-[#E8FAF2] text-[#0C7A4D]'
                                : 'bg-[#FFE6F0] text-[#C81255]'
                            }`}
                          >
                            {u.isBanned ? 'Débannir' : 'Bannir'}
                          </button>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: ADSENSE & TRAFFIC ═══════════════ */}
        {activeTab === 'adsense' && (
          <div className="space-y-5">
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[18px] font-extrabold text-[#0A0A0A]">
                    Configuration AdSense (sans API OAuth)
                  </h2>
                  <p className="text-[12.5px] text-[#7A6B73]">
                    Le script AdSense s&apos;injecte uniquement si activé et si le ca-pub est renseigné.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FAF2F6] px-4 py-2 text-[13px] font-bold">
                  <input
                    type="checkbox"
                    checked={config.adsEnabled}
                    onChange={(e) => setConfig((c) => ({ ...c, adsEnabled: e.target.checked }))}
                    className="h-4 w-4 accent-[#FF2E7A]"
                  />
                  <span>{config.adsEnabled ? 'Pubs activées' : 'Pubs désactivées'}</span>
                </label>
              </div>

              {!config.adsEnabled ? (
                <div className="mt-4 rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-900">
                  <strong>Les publicités sont actuellement désactivées.</strong> Coche <em>Pubs activées</em> puis clique sur <strong>Enregistrer la config AdSense</strong> ci-dessous pour activer les blocs manuels dans le site.
                </div>
              ) : (
                <div className="mt-4 rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12.5px] text-emerald-900">
                  <strong>AdSense actif ({config.adsensePubId || 'ca-pub manquant'}).</strong>{' '}
                  {config.adsenseSlotFeed.trim() || config.adsenseSlotSidebar.trim()
                    ? 'Les blocs manuels configurés (adSlot) et les annonces automatiques peuvent s’afficher.'
                    : 'Aucun adSlot manuel renseigné : Google diffusera automatiquement ses Annonces automatiques (Auto Ads). Pour ajouter des bannières fixes dans le feed ou la sidebar, crée un bloc dans AdSense et colle son adSlot ici.'}
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-[12.5px] font-bold">
                  ID éditeur (ca-pub)
                  <input
                    type="text"
                    value={config.adsensePubId}
                    onChange={(e) => setConfig((c) => ({ ...c, adsensePubId: e.target.value }))}
                    placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal focus:border-[#FF2E7A] focus:outline-none"
                  />
                </label>
                <label className="block text-[12.5px] font-bold">
                  Fréquence dans le feed (1 pub toutes les N cartes)
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={config.adFeedFrequency}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, adFeedFrequency: Number(e.target.value) || 5 }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal focus:border-[#FF2E7A] focus:outline-none"
                  />
                </label>
                <label className="block text-[12.5px] font-bold">
                  adSlot — Bloc Feed
                  <input
                    type="text"
                    value={config.adsenseSlotFeed}
                    onChange={(e) => setConfig((c) => ({ ...c, adsenseSlotFeed: e.target.value }))}
                    placeholder="Ex. 1234567890"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal focus:border-[#FF2E7A] focus:outline-none"
                  />
                </label>
                <label className="block text-[12.5px] font-bold">
                  adSlot — Bloc Sidebar (300×250)
                  <input
                    type="text"
                    value={config.adsenseSlotSidebar}
                    onChange={(e) => setConfig((c) => ({ ...c, adsenseSlotSidebar: e.target.value }))}
                    placeholder="Ex. 9876543210"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal focus:border-[#FF2E7A] focus:outline-none"
                  />
                </label>
                <label className="block text-[12.5px] font-bold sm:col-span-2">
                  Google Analytics 4 — Measurement ID (désactivé si vide)
                  <input
                    type="text"
                    value={config.ga4MeasurementId}
                    onChange={(e) => setConfig((c) => ({ ...c, ga4MeasurementId: e.target.value }))}
                    placeholder="G-XXXXXXXXXX"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal focus:border-[#FF2E7A] focus:outline-none"
                  />
                  <span className="mt-1 block text-[11px] font-normal text-[#7A6B73]">
                    Chargé uniquement après acceptation des cookies. Aucun texte de confession envoyé.
                  </span>
                </label>
              </div>

              <label className="mt-4 block text-[12.5px] font-bold">
                Contenu dynamique /ads.txt{' '}
                <a
                  href="/ads.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 font-semibold text-[#FF2E7A] hover:underline"
                >
                  Vérifier /ads.txt ↗
                </a>
                <textarea
                  rows={4}
                  value={config.adsTxt}
                  onChange={(e) => setConfig((c) => ({ ...c, adsTxt: e.target.value }))}
                  placeholder="google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0"
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-mono text-[12px] font-normal focus:border-[#FF2E7A] focus:outline-none"
                />
              </label>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void handleSaveConfig('AdSense & ads.txt')}
                  className="bg-pink-gradient shadow-pink-btn rounded-full px-6 py-2.5 text-[13.5px] font-bold text-white disabled:opacity-60"
                >
                  {savingConfig ? 'Enregistrement...' : 'Enregistrer la config AdSense'}
                </button>
              </div>
            </div>

            {/* Internal analyticsDaily Table */}
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                  Suivi interne quotidien (analyticsDaily)
                </h2>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE0E8] px-3 py-1.5 text-[12px] font-bold"
                >
                  <Download className="h-3.5 w-3.5" /> Exporter CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#F3E4EC] text-[11px] font-bold uppercase text-[#8A7B83]">
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Pages vues</th>
                      <th className="pb-2">Lectures</th>
                      <th className="pb-2">Partages</th>
                      <th className="pb-2">Publications</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6ECF1] tabular-nums">
                    {[...analytics].reverse().slice(0, 14).map((d) => (
                      <tr key={d.date}>
                        <td className="py-2.5 font-bold">{d.date}</td>
                        <td className="py-2.5">{d.pageViews}</td>
                        <td className="py-2.5">{d.storyReads}</td>
                        <td className="py-2.5">{d.shares}</td>
                        <td className="py-2.5">{d.publishes}</td>
                      </tr>
                    ))}
                    {analytics.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#7A6B73]">
                          Aucune donnée quotidienne enregistrée pour le moment.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: SETTINGS (siteConfig/global) ═══════════════ */}
        {activeTab === 'settings' && (
          <div className="space-y-5">
            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft">
              <h2 className="flex items-center gap-2 font-display text-[17px] font-extrabold text-[#0A0A0A]">
                <Sparkles className="h-4.5 w-4.5 text-[#FF2E7A]" />
                Hero & Bannière d’annonce
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-[12.5px] font-bold">
                  Mode Hero
                  <select
                    value={config.heroMode}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, heroMode: e.target.value as 'auto' | 'pinned' }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  >
                    <option value="auto">Automatique (top tendance)</option>
                    <option value="pinned">Histoire épinglée</option>
                  </select>
                </label>

                <label className="block text-[12.5px] font-bold">
                  Histoire épinglée (si mode épinglé)
                  <select
                    value={config.heroStoryId}
                    onChange={(e) => setConfig((c) => ({ ...c, heroStoryId: e.target.value }))}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  >
                    <option value="">— Choisir une histoire —</option>
                    {stories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.lang})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2.5 text-[13px] font-bold sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={config.announcementEnabled}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, announcementEnabled: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#FF2E7A]"
                  />
                  <span>Afficher la bannière d’annonce en haut du site</span>
                </label>

                <label className="block text-[12.5px] font-bold">
                  Texte de la bannière
                  <input
                    type="text"
                    value={config.announcementText}
                    onChange={(e) => setConfig((c) => ({ ...c, announcementText: e.target.value }))}
                    placeholder="Ex. Bienvenue sur confess. — Partage ta première histoire !"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  />
                </label>

                <label className="block text-[12.5px] font-bold">
                  Lien optionnel (bannière)
                  <input
                    type="text"
                    value={config.announcementLink}
                    onChange={(e) => setConfig((c) => ({ ...c, announcementLink: e.target.value }))}
                    placeholder="/actus"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft">
              <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                Modération & Limites
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block text-[12.5px] font-bold">
                  Seuil auto-masquage (signalements)
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={config.autoHideThreshold}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, autoHideThreshold: Number(e.target.value) || 5 }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  />
                </label>
                <label className="block text-[12.5px] font-bold">
                  Longueur texte max (caractères)
                  <input
                    type="number"
                    min={200}
                    max={10000}
                    value={config.maxTextLength}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, maxTextLength: Number(e.target.value) || 5000 }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  />
                </label>
                <label className="block text-[12.5px] font-bold">
                  Délai anti-spam publication (s)
                  <input
                    type="number"
                    min={0}
                    max={3600}
                    value={config.publishCooldownSec}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        publishCooldownSec: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-normal"
                  />
                </label>
              </div>

              <label className="mt-4 flex items-center gap-2.5 text-[13px] font-bold">
                <input
                  type="checkbox"
                  checked={config.maintenancePublish}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, maintenancePublish: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#FF2E7A]"
                />
                <span>Mode maintenance des publications (pause des nouvelles histoires)</span>
              </label>

              {config.maintenancePublish && (
                <input
                  type="text"
                  value={config.maintenanceMessage}
                  onChange={(e) => setConfig((c) => ({ ...c, maintenanceMessage: e.target.value }))}
                  className="mt-2 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 text-[13px]"
                />
              )}

              <label className="mt-4 block text-[12.5px] font-bold">
                Mots interdits (séparés par des virgules ou retours à la ligne)
                <textarea
                  rows={4}
                  value={forbiddenDraft}
                  onChange={(e) => setForbiddenDraft(e.target.value)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 font-mono text-[12px] font-normal"
                />
              </label>
            </div>

            <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-6 shadow-pink-soft">
              <h2 className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                Algorithme Accueil (70 / 20 / 10) & Mode lancement
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block text-[12px] font-bold">
                  Personnalisé (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={config.algoPersonalizedPct}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, algoPersonalizedPct: Number(e.target.value) || 0 }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 font-normal"
                  />
                </label>
                <label className="block text-[12px] font-bold">
                  Découverte (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={config.algoDiscoveryPct}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, algoDiscoveryPct: Number(e.target.value) || 0 }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 font-normal"
                  />
                </label>
                <label className="block text-[12px] font-bold">
                  Tendances (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={config.algoTrendingPct}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, algoTrendingPct: Number(e.target.value) || 0 }))
                    }
                    className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 font-normal"
                  />
                </label>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void handleSaveConfig('Paramètres globaux')}
                  className="bg-pink-gradient shadow-pink-btn rounded-full px-7 py-3 text-[14px] font-bold text-white disabled:opacity-60"
                >
                  {savingConfig ? 'Enregistrement...' : 'Enregistrer tous les paramètres'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: ACTUS & RSS ═══════════════ */}
        {activeTab === 'actus' && (
          <AdminActusTab actus={actus} stories={stories} onNotify={onNotify} />
        )}

        {/* ═══════════════ TAB: PUSH NOTIFICATIONS ═══════════════ */}
        {activeTab === 'notifications' && (
          <AdminPushTab
            pushDevices={pushDevices}
            subscriptions={followSubs}
            storyAlerts={storyAlerts}
            campaigns={pushCampaigns}
            onNotify={onNotify}
          />
        )}

        {/* ═══════════════ TAB: AUDIT LOGS ═══════════════ */}
        {activeTab === 'logs' && (
          <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
            <h2 className="mb-4 font-display text-[17px] font-extrabold text-[#0A0A0A]">
              Journal admin ({logs.length})
            </h2>
            {logs.length === 0 ? (
              <p className="py-8 text-center text-[13.5px] text-[#7A6B73]">
                Aucune action enregistrée pour le moment.
              </p>
            ) : (
              <div className="divide-y divide-[#F6ECF1] text-[13px]">
                {logs.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <span className="rounded-full bg-[#FFEAF2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#D8155E]">
                        {log.action}
                      </span>{' '}
                      <strong className="ml-1.5 text-[#0A0A0A]">{log.target}</strong>
                      {log.details && <span className="ml-1.5 text-[#6B5F66]">— {log.details}</span>}
                    </div>
                    <span className="text-[11.5px] text-[#8A7B83]">
                      {log.adminEmail} · {log.createdAtLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
