import React from 'react';
import { Home, Newspaper, PenLine, TrendingUp, UserRound } from 'lucide-react';
import { AppRoute, LanguageCode } from '../types';

interface MobileNavProps {
  route: AppRoute;
  lang?: LanguageCode;
  unreadStoriesBadge?: number;
  onNavigate: (path: string) => void;
  onOpenConfess: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  route,
  lang = 'FR',
  unreadStoriesBadge = 0,
  onNavigate,
  onOpenConfess,
}) => {
  const leftItems: Array<{ label: string; path: string; active: boolean; icon: React.ReactNode }> = [
    {
      label: lang === 'EN' ? 'Home' : 'Accueil',
      path: '/',
      active: route.page === 'home',
      icon: <Home className="h-[19px] w-[19px]" />,
    },
    {
      label: lang === 'EN' ? 'Trending' : 'Tendances',
      path: '/tendances',
      active: route.page === 'tendances',
      icon: <TrendingUp className="h-[19px] w-[19px]" />,
    },
  ];

  const rightItems: Array<{
    label: string;
    path: string;
    active: boolean;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      label: lang === 'EN' ? 'News' : 'Actus',
      path: '/actus',
      active: route.page === 'actus' || route.page === 'actu',
      icon: <Newspaper className="h-[19px] w-[19px]" />,
    },
    {
      label: lang === 'EN' ? 'My stories' : 'Mes récits',
      path: '/profil',
      active: route.page === 'profil',
      icon: <UserRound className="h-[19px] w-[19px]" />,
      badge: unreadStoriesBadge,
    },
  ];

  return (
    <nav
      aria-label="Navigation mobile"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-[#F0DFE8]/90 bg-white/95 backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0E0A12]/95"
    >
      <div className="grid h-[58px] grid-cols-[1fr_1fr_auto_1fr_1fr] items-center gap-0.5 px-1.5">
        {leftItems.map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all active:scale-95 ${
              item.active ? 'text-[#FF2E7A]' : 'text-[#6C6067] dark:text-zinc-400'
            }`}
          >
            {item.active && (
              <span className="absolute top-0.5 h-[2.5px] w-4 rounded-full bg-[#FF2E7A]" />
            )}
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        ))}

        {/* Always-visible center CTA button: "Raconte ton secret" */}
        <button
          type="button"
          onClick={onOpenConfess}
          className="bg-pink-gradient shadow-pink-btn mx-1 inline-flex h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[11.5px] font-extrabold text-white transition-transform active:scale-95"
        >
          <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{lang === 'EN' ? 'Share secret' : 'Raconte ton secret'}</span>
        </button>

        {rightItems.map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-all active:scale-95 ${
              item.active ? 'text-[#FF2E7A]' : 'text-[#6C6067] dark:text-zinc-400'
            }`}
          >
            {item.active && (
              <span className="absolute top-0.5 h-[2.5px] w-4 rounded-full bg-[#FF2E7A]" />
            )}
            <span className="relative">
              {item.icon}
              {item.badge && item.badge > 0 ? (
                <span className="absolute -right-2 -top-1.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#FF2E7A] px-1 text-[9px] font-extrabold tabular-nums text-white">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              ) : null}
            </span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};
