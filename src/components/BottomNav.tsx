import { Headphones, Home, ShieldCheck, User } from 'lucide-react';
import type { AppTab } from '../types';
import { playTapSound } from '../utils/sound';

interface BottomNavProps {
  activeTab: AppTab;
  isAdmin?: boolean;
  onChangeTab: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, isAdmin = false, onChangeTab }: BottomNavProps) {
  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'products', label: 'Products', icon: Headphones },
    { id: 'profile', label: 'Profile', icon: User },
    ...(isAdmin ? [{ id: 'admin' as AppTab, label: 'Admin', icon: ShieldCheck }] : []),
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#111114]/95 backdrop-blur-md"
    >
      <div className={`max-w-xl mx-auto grid ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'} h-16`}>
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                playTapSound();
                onChangeTab(id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF4D00] ${
                isActive ? 'text-[#FF4D00]' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.4 : 1.9} />
              <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
