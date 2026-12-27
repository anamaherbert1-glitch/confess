import React from 'react';
import { Heart, Moon, Search, Sun, X } from 'lucide-react';
import { AppRoute, LANGUAGE_META, LanguageCode } from '../types';
import { formatNumberFR } from '../utils/audio';
import { NotificationBell, NotificationInboxItem } from './NotificationBell';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (path: string) => void;
  detectedLang: LanguageCode;
  countryLabel?: string;
  onlineCount: number;
  searchOpen: boolean;
  onToggleSearch: (open: boolean) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenConfess: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  notificationItems: NotificationInboxItem[];
  unreadNotifications: number;
  followedCount: number;
  notificationPermission: NotificationPermission | 'unsupported';
  enablingPush: boolean;
  onEnablePush: () => void;
  onMarkAllNotificationsRead: () => void;
  onOpenNotificationItem: (item: NotificationInboxItem) => void;
}

export const BrandLogo: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex shrink-0 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] rounded-xl"
  >
    <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[10px_10px_10px_3px] bg-[#0A0A0A] text-[10px] font-black tracking-[1px] text-[#FFF9FB] shadow-sm md:h-[34px] md:w-[34px] md:rounded-[12px_12px_12px_3px] md:text-[11px] dark:bg-white dark:text-[#0A0A0A]">
      ●●
    </span>
    <span className="flex flex-col leading-none">
      <span className="font-display text-[21px] font-extrabold tracking-[-0.04em] text-[#0A0A0A] md:text-[24px] dark:text-white whitespace-nowrap">
        confess<span className="text-[#FF2E7A]">.</span>
      </span>
      <span className="-mt-0.5 hidden text-[10px] font-medium text-[#6B5F66] sm:block dark:text-zinc-400 whitespace-nowrap">
        histoires anonymes
      </span>
    </span>
  </button>
);

export const Header: React.FC<HeaderProps> = ({
  route,
  onNavigate,
  detectedLang,
  countryLabel,
  onlineCount,
  searchOpen,
  onToggleSearch,
  searchQuery,
  onSearchChange,
  onOpenConfess,
  darkMode,
  onToggleDarkMode,
  notificationItems,
  unreadNotifications,
  followedCount,
  notificationPermission,
  enablingPush,
  onEnablePush,
  onMarkAllNotificationsRead,
  onOpenNotificationItem,
}) => {
  const navItems: Array<{ label: string; path: string; active: boolean }> = [
    { label: 'Accueil', path: '/', active: route.page === 'home' },
    { label: 'Tendances', path: '/tendances', active: route.page === 'tendances' },
    { label: 'Actus', path: '/actus', active: route.page === 'actus' || route.page === 'actu' },
    { label: 'Communauté', path: '/communaute', active: route.page === 'communaute' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#F2E3EB] bg-[#FFF9FB]/90 backdrop-blur-md dark:border-white/10 dark:bg-[#0B090D]/90">
      {/* Subtle floating live online indicator anchored right on desktop when real multi-user count is available */}
      {onlineCount > 1 && (
        <div className="pointer-events-none hidden justify-center md:flex">
          <div className="pointer-events-auto -mb-2.5 mt-1 inline-flex items-center gap-2 rounded-full border border-[#F3DFE8] bg-white px-3 py-0.5 text-[11px] font-semibold text-[#0A0A0A] shadow-sm dark:border-white/10 dark:bg-[#17121C] dark:text-zinc-100">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF2E7A] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF2E7A]" />
            </span>
            <span className="tabular-nums">{formatNumberFR(onlineCount)}</span>
            <span className="font-normal text-[#6B5F66] dark:text-zinc-400">en ligne maintenant</span>
          </div>
        </div>
      )}

      <div className="mx-auto flex h-[54px] max-w-[1260px] items-center justify-between gap-2 px-3 md:h-[68px] md:gap-3 md:px-6">
        <BrandLogo onClick={() => onNavigate('/')} />

        {/* Desktop center nav */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigation principale">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`relative whitespace-nowrap shrink-0 py-1 text-[14px] font-semibold transition-colors ${
                item.active
                  ? 'text-[#0A0A0A] dark:text-white'
                  : 'text-[#665C62] hover:text-[#0A0A0A] dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {item.label}
              {item.active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#FF2E7A]" />
              )}
            </button>
          ))}
        </nav>

        {/* Right utility cluster */}
        <div className="flex shrink-0 items-center gap-2 md:gap-2.5">
          {/* Read-only auto-detected region & language indicator */}
          <div
            title={countryLabel ? `${countryLabel} • ${LANGUAGE_META[detectedLang].name}` : LANGUAGE_META[detectedLang].name}
            className="hidden items-center gap-1.5 rounded-full border border-[#F0DFE8] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#0A0A0A] shadow-sm sm:flex dark:border-white/10 dark:bg-[#17121C] dark:text-zinc-100"
          >
            <span aria-hidden="true">{LANGUAGE_META[detectedLang].flag}</span>
            <span className="whitespace-nowrap">{detectedLang}</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleSearch(!searchOpen)}
            aria-label="Rechercher une histoire"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1A1A1A] transition-colors hover:bg-[#FCECF3] active:scale-95 md:h-9 md:w-9 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <Search className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode nuit'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1A1A1A] transition-colors hover:bg-[#FCECF3] active:scale-95 md:h-9 md:w-9 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            {darkMode ? <Sun className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" /> : <Moon className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" />}
          </button>

          <NotificationBell
            items={notificationItems}
            unreadCount={unreadNotifications}
            followedCount={followedCount}
            permissionState={notificationPermission}
            enablingPush={enablingPush}
            onEnablePush={onEnablePush}
            onMarkAllRead={onMarkAllNotificationsRead}
            onOpenItem={onOpenNotificationItem}
          />

          <button
            type="button"
            onClick={onOpenConfess}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition-transform hover:scale-[1.02] hover:bg-[#1E1A1D] active:scale-[0.98] md:inline-flex dark:bg-white dark:text-[#0A0A0A] dark:hover:bg-zinc-200"
          >
            <span>Écrire anonymement</span>
            <Heart className="h-3.5 w-3.5 fill-[#FF2E7A] text-[#FF2E7A]" />
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#F2E3EB] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#141018]">
          <div className="mx-auto flex max-w-[780px] items-center gap-2 rounded-full border border-[#EED8E3] bg-[#FFF9FB] px-4 py-2 focus-within:border-[#FF2E7A] dark:border-white/15 dark:bg-[#0B090D]">
            <Search className="h-4 w-4 shrink-0 text-[#FF2E7A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              autoFocus
              placeholder="Rechercher une émotion, un mot..."
              className="w-full bg-transparent text-[16px] text-[#0A0A0A] placeholder:text-[#6B5F66] focus:outline-none sm:text-[14px] dark:text-white dark:placeholder:text-zinc-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="text-xs font-semibold text-[#6B5F66] hover:text-[#0A0A0A] dark:text-zinc-400"
              >
                Effacer
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleSearch(false)}
              aria-label="Fermer la recherche"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#6B5F66] hover:bg-[#F3E5EC] dark:text-zinc-400 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
