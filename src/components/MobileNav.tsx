import React from 'react';
import { Home, Newspaper, Plus, TrendingUp, UserRound } from 'lucide-react';
import { AppRoute } from '../types';

interface MobileNavProps {
  route: AppRoute;
  onNavigate: (path: string) => void;
  onOpenConfess: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ route, onNavigate, onOpenConfess }) => {
  const items: Array<{ label: string; path: string; active: boolean; icon: React.ReactNode }> = [
    {
      label: 'Accueil',
      path: '/',
      active: route.page === 'home',
      icon: <Home className="h-5 w-5" />,
    },
    {
      label: 'Tendances',
      path: '/tendances',
      active: route.page === 'tendances',
      icon: <TrendingUp className="h-5 w-5" />,
    },
  ];

  const rightItems: Array<{ label: string; path: string; active: boolean; icon: React.ReactNode }> = [
    {
      label: 'Actus',
      path: '/actus',
      active: route.page === 'actus' || route.page === 'actu',
      icon: <Newspaper className="h-5 w-5" />,
    },
    {
      label: 'Profil',
      path: '/profil',
      active: route.page === 'profil',
      icon: <UserRound className="h-5 w-5" />,
    },
  ];

  return (
    <nav
      aria-label="Navigation mobile"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-[#F0DFE8]/90 bg-white/92 backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0E0A12]/92"
    >
      <div className="grid h-[60px] grid-cols-5 items-center px-1">
        {items.map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-bold transition-all active:scale-90 ${
              item.active ? 'text-[#FF2E7A]' : 'text-[#6C6067] dark:text-zinc-400'
            }`}
          >
            {item.active && (
              <span className="absolute top-1 h-[3px] w-5 rounded-full bg-[#FF2E7A]" />
            )}
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}

        {/* Central Elevated Pink "+" Confesser Button */}
        <div className="flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={onOpenConfess}
            aria-label="Confesser anonymement"
            className="bg-pink-gradient shadow-pink-btn -mt-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-[#FFF9FB] text-white transition-transform active:scale-95 dark:border-[#100C14]"
          >
            <Plus className="h-6 w-6 stroke-[2.6]" />
          </button>
          <span className="mt-0.5 text-[10px] font-bold text-[#0A0A0A] dark:text-zinc-200">
            Confesser
          </span>
        </div>

        {rightItems.map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-bold transition-all active:scale-95 ${
              item.active ? 'text-[#FF2E7A]' : 'text-[#6C6067] dark:text-zinc-400'
            }`}
          >
            {item.active && (
              <span className="absolute top-1 h-[3px] w-5 rounded-full bg-[#FF2E7A]" />
            )}
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};
