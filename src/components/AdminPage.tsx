import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Flag,
  LogIn,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../firebase';
import {
  adminDeleteStory,
  adminFetchAllStories,
  adminSetStoryHidden,
} from '../services/storiesService';
import { CATEGORY_MAP, Story } from '../types';
import { formatCompact } from '../utils/audio';

interface AdminPageProps {
  authUser: User | null;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
  onNotify: (msg: string, sub?: string, tone?: 'pink' | 'dark' | 'success') => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  authUser,
  onGoogleSignIn,
  onSignOut,
  onBack,
  onNotify,
}) => {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'reported' | 'hidden'>('all');
  const [error, setError] = useState<string | null>(null);

  const isVerifiedAdmin = Boolean(
    authUser &&
      !authUser.isAnonymous &&
      authUser.email === ADMIN_EMAIL &&
      authUser.emailVerified
  );

  const loadStories = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const list = await adminFetchAllStories(120);
      setStories(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement des histoires');
    } finally {
      setLoading(false);
    }
  }, [isVerifiedAdmin]);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  const handleToggleHidden = async (story: Story) => {
    try {
      const nextHidden = !story.isHidden;
      await adminSetStoryHidden(story.id, nextHidden);
      setStories((prev) =>
        prev.map((s) =>
          s.id === story.id
            ? { ...s, isHidden: nextHidden, reportsCount: nextHidden ? s.reportsCount : 0 }
            : s
        )
      );
      onNotify(
        nextHidden ? 'Histoire cachée' : 'Histoire republiée',
        story.title,
        nextHidden ? 'dark' : 'success'
      );
    } catch {
      onNotify('Erreur lors de la mise à jour', undefined, 'dark');
    }
  };

  const handleDelete = async (story: Story) => {
    try {
      await adminDeleteStory(story.id, story.audioUrl);
      setStories((prev) => prev.filter((s) => s.id !== story.id));
      onNotify('Histoire supprimée définitivement', story.title, 'dark');
    } catch {
      onNotify('Impossible de supprimer', undefined, 'dark');
    }
  };

  const filtered = stories.filter((s) => {
    if (filter === 'reported') return (s.reportsCount || 0) > 0;
    if (filter === 'hidden') return Boolean(s.isHidden);
    return true;
  });

  const reportedCount = stories.filter((s) => (s.reportsCount || 0) > 0).length;
  const hiddenCount = stories.filter((s) => Boolean(s.isHidden)).length;

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-6 md:px-6 md:py-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#5C5157] hover:text-[#FF2E7A] dark:text-zinc-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour au site</span>
      </button>

      {!isVerifiedAdmin ? (
        <div className="mx-auto max-w-[500px] rounded-[24px] border border-[#F3E4EC] bg-white p-8 text-center shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFE6F0] text-[#FF2E7A] dark:bg-[#3A1427]">
            <Shield className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-[24px] font-extrabold text-[#0A0A0A] dark:text-white">
            Modération <span className="text-pink-gradient">Admin</span>
          </h1>
          <p className="mt-2 text-[14px] text-[#6B5F66] dark:text-zinc-400">
            Accès réservé au compte Google administrateur autorisé.
          </p>

          {authUser && !authUser.isAnonymous && authUser.email !== ADMIN_EMAIL && (
            <p className="mt-4 rounded-[12px] bg-[#FFE6F0] px-4 py-2.5 text-[12.5px] font-semibold text-[#C81255] dark:bg-[#3F1629] dark:text-[#FF8BB4]">
              Connecté en tant que {authUser.email} — accès non autorisé.
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => void onGoogleSignIn()}
              className="bg-pink-gradient shadow-pink-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white"
            >
              <LogIn className="h-4 w-4" />
              <span>Se connecter avec Google</span>
            </button>
            {authUser && !authUser.isAnonymous && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E6D6DE] bg-white px-5 py-3 text-[13.5px] font-bold text-[#0A0A0A] dark:border-white/15 dark:bg-white/10 dark:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Déconnexion</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[#FF2E7A]">
                <Shield className="h-4 w-4" />
                <span className="text-[12px] font-extrabold uppercase tracking-wider">
                  Panneau Admin
                </span>
              </div>
              <h1 className="mt-1 font-display text-[30px] font-extrabold text-[#0A0A0A] dark:text-white">
                Modération des confessions
              </h1>
              <p className="text-[13px] text-[#6B5F66] dark:text-zinc-400">
                Connecté : <strong>{authUser?.email}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadStories()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6D6DE] bg-white px-4 py-2 text-[12.5px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A] disabled:opacity-50 dark:border-white/15 dark:bg-[#17121C] dark:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Actualiser</span>
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-2 text-[12.5px] font-bold text-white dark:bg-white dark:text-[#0A0A0A]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-[18px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
              <p className="text-[11.5px] font-semibold text-[#7A6B73] dark:text-zinc-400">Total histoires</p>
              <p className="mt-1 font-display text-[26px] font-extrabold tabular-nums text-[#0A0A0A] dark:text-white">
                {stories.length}
              </p>
            </div>
            <div className="rounded-[18px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
              <p className="text-[11.5px] font-semibold text-[#7A6B73] dark:text-zinc-400">Signalées</p>
              <p className="mt-1 font-display text-[26px] font-extrabold tabular-nums text-[#D95C00]">
                {reportedCount}
              </p>
            </div>
            <div className="rounded-[18px] border border-[#F3E4EC] bg-white p-4 shadow-pink-soft dark:border-white/10 dark:bg-[#141018]">
              <p className="text-[11.5px] font-semibold text-[#7A6B73] dark:text-zinc-400">Cachées</p>
              <p className="mt-1 font-display text-[26px] font-extrabold tabular-nums text-[#FF2E7A]">
                {hiddenCount}
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `Toutes (${stories.length})`],
                ['reported', `Signalées (${reportedCount})`],
                ['hidden', `Cachées (${hiddenCount})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-full px-4 py-2 text-[12.5px] font-bold transition-colors ${
                  filter === id
                    ? 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
                    : 'bg-white text-[#5C5157] dark:bg-white/10 dark:text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <p className="rounded-[14px] bg-[#FFE6F0] px-4 py-3 text-[13px] font-semibold text-[#C81255]">
              {error}
            </p>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#E6CFD9] bg-white p-10 text-center text-[14px] text-[#6B5F66] dark:border-white/15 dark:bg-[#141018] dark:text-zinc-400">
              {loading ? 'Chargement des histoires...' : 'Aucune histoire dans cette catégorie.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((story) => {
                const cat = CATEGORY_MAP[story.category];
                return (
                  <div
                    key={story.id}
                    className={`rounded-[20px] border p-4 shadow-pink-soft sm:p-5 ${
                      story.isHidden
                        ? 'border-[#FF2E7A]/40 bg-[#FFF2F7] dark:bg-[#2A1120]'
                        : 'border-[#F3E4EC] bg-white dark:border-white/10 dark:bg-[#141018]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                          <span className={`rounded-full px-2.5 py-0.5 font-extrabold ${cat.badgeClasses} ${cat.darkBadgeClasses}`}>
                            {cat.badgeText}
                          </span>
                          <span className="font-semibold text-[#7A6B73] dark:text-zinc-400">
                            {story.lang} • {story.author} • {story.createdAtLabel}
                          </span>
                          {story.isHidden && (
                            <span className="rounded-full bg-[#0A0A0A] px-2 py-0.5 text-[10px] font-bold text-white">
                              CACHÉE
                            </span>
                          )}
                          {(story.reportsCount || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0E2] px-2 py-0.5 font-bold text-[#D95C00]">
                              <Flag className="h-3 w-3" />
                              {story.reportsCount} signalement{(story.reportsCount || 0) > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-[16px] font-bold text-[#0A0A0A] dark:text-white">
                          {story.title}
                        </h3>
                        <p className="mt-1 line-clamp-3 text-[13.5px] text-[#433A3F] dark:text-zinc-300">
                          {story.text}
                        </p>
                        <p className="mt-2 text-[11.5px] tabular-nums text-[#8A7B83] dark:text-zinc-500">
                          {formatCompact(story.views)} vues · {story.meTooCount} Moi aussi
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleHidden(story)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6D6DE] bg-white px-3.5 py-2 text-[12px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A] dark:border-white/15 dark:bg-white/10 dark:text-white"
                        >
                          {story.isHidden ? (
                            <>
                              <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Réafficher</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5 text-[#FF2E7A]" />
                              <span>Cacher</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(story)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE6F0] px-3.5 py-2 text-[12px] font-bold text-[#C81255] hover:bg-[#FF2E7A] hover:text-white dark:bg-[#3F1629] dark:text-[#FF8BB4]"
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
          )}
        </div>
      )}
    </div>
  );
};
