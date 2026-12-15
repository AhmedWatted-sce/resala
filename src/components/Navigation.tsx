import React from 'react';
import {
  Bell,
  Bookmark,
  BookOpenText,
  Compass,
  Download,
  Flame,
  PenTool,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { resolveAssetPath } from '../utils/media';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  streakCount: number;
  reminderEnabled: boolean;
  reminderTime: string;
  onOpenReminder: () => void;
  isInstallable: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'رسالة اليوم', mobileLabel: 'اليوم', icon: Compass },
  { id: 'studio', label: 'استوديو التصميم', mobileLabel: 'تصميم', icon: PenTool },
  { id: 'favorites', label: 'مفضلتي', mobileLabel: 'مفضلتي', icon: Bookmark },
  { id: 'journal', label: 'دفتر التأملات', mobileLabel: 'تأملاتي', icon: BookOpenText },
];

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  streakCount,
  reminderEnabled,
  reminderTime,
  onOpenReminder,
  isInstallable,
  isIOS,
  isInstalled,
  onInstallClick,
}) => {
  const showInstall = !isInstalled && (isInstallable || isIOS);

  return (
    <>
      {/* Desktop Fixed Right Rail (RTL) */}
      <aside className="hidden md:flex fixed top-0 right-0 h-screen w-[264px] bg-[#0B0B0E] border-l border-[#D6C5AE]/12 flex-col justify-between p-6 z-40">
        <div className="flex flex-col gap-6">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-3 pb-5 border-b border-[#D6C5AE]/10">
            <img
              src={resolveAssetPath('images/icon.png')}
              alt="شعار رسالة اليوم"
              className="w-10 h-10 rounded-xl object-cover border border-[#D6C5AE]/30 bg-[#141418]"
            />
            <div className="min-w-0">
              <div className="font-display text-xl font-extrabold text-[#F5F2EC] whitespace-nowrap">
                <span className="text-[#D6C5AE]">رسالة</span> اليوم
              </div>
              <div className="text-xs text-[#9C978E] whitespace-nowrap">
                إلهامٌ يتجدد كل يوم
              </div>
            </div>
          </div>

          {/* Primary Nav Links */}
          <nav className="flex flex-col gap-1.5" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] text-right cursor-pointer ${
                    active
                      ? 'bg-[#D6C5AE]/14 text-[#D6C5AE] border border-[#D6C5AE]/30'
                      : 'text-[#A8A39B] hover:text-[#F5F2EC] hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Zone: Unboxed Streak + Reminder + Install */}
        <div className="flex flex-col gap-3 pt-4 border-t border-[#D6C5AE]/10">
          <div className="flex items-center justify-between text-xs text-[#A8A39B] px-1">
            <span className="flex items-center gap-1.5 text-[#D6C5AE] font-semibold tabular-nums">
              <Flame className="w-4 h-4 shrink-0" />
              <span>{streakCount} أيام متتالية</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenReminder}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors min-h-[44px] cursor-pointer whitespace-nowrap ${
              reminderEnabled
                ? 'bg-[#D6C5AE]/12 border-[#D6C5AE]/35 text-[#D6C5AE]'
                : 'bg-[#131317] border-white/10 text-[#A8A39B] hover:text-[#F5F2EC] hover:border-[#D6C5AE]/30'
            }`}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4 shrink-0" />
              <span>{reminderEnabled ? `تذكير ${reminderTime}` : 'إشعار صباحي'}</span>
            </span>
            <span className="text-[11px] opacity-75">
              {reminderEnabled ? 'مفعّل' : 'ضبط'}
            </span>
          </button>

          {showInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6C5AE] text-[#08080A] text-xs font-bold hover:bg-[#E5D4BC] transition-colors min-h-[44px] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>تثبيت التطبيق</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Top Bar (48px, well under 15% sticky cap) */}
      <header className="md:hidden fixed top-0 inset-x-0 h-12 bg-[#08080A]/90 backdrop-blur-md border-b border-[#D6C5AE]/12 px-4 flex items-center justify-between z-40">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={resolveAssetPath('images/icon.png')}
            alt="رسالة اليوم"
            className="w-7 h-7 rounded-lg object-cover border border-[#D6C5AE]/30 shrink-0"
          />
          <span className="font-display text-base font-extrabold text-[#F5F2EC] whitespace-nowrap truncate">
            <span className="text-[#D6C5AE]">رسالة</span> اليوم
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="flex items-center gap-1 text-xs font-semibold text-[#D6C5AE] tabular-nums whitespace-nowrap">
            <Flame className="w-3.5 h-3.5" />
            <span>{streakCount}</span>
          </span>

          <button
            type="button"
            onClick={onOpenReminder}
            aria-label="ضبط الإشعار الصباحي"
            className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
              reminderEnabled
                ? 'bg-[#D6C5AE]/15 border-[#D6C5AE]/40 text-[#D6C5AE]'
                : 'bg-[#131317] border-white/10 text-[#A8A39B]'
            }`}
          >
            <Bell className="w-4 h-4" />
          </button>

          {showInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              aria-label="تثبيت التطبيق"
              className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#D6C5AE] text-[#08080A] cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (58px) */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 bg-[#0B0B0E]/95 backdrop-blur-md border-t border-[#D6C5AE]/12 z-40 pb-safe"
      >
        <div className="grid grid-cols-4 h-[58px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-1 h-full min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#D6C5AE]' : 'text-[#8C877E]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-semibold whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
