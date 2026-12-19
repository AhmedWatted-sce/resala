import React from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Download,
  Feather,
  PenLine,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { resolveAssetPath } from '../utils/media';

function formatArabicDays(count: number): string {
  if (count === 1) return 'يوم واحد';
  if (count === 2) return 'يومان';
  if (count >= 3 && count <= 10) return `${count} أيام`;
  return `${count} يوماً`;
}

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

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'today', label: 'الرسائل', mobileLabel: 'اليوم', icon: Feather },
  { id: 'studio', label: 'استوديو التصميم', mobileLabel: 'تصميم', icon: PenLine },
  { id: 'favorites', label: 'المحفوظات', mobileLabel: 'مفضلتي', icon: Bookmark },
  { id: 'journal', label: 'الخواطر', mobileLabel: 'تأملاتي', icon: BookOpen },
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
  const logoSrc = resolveAssetPath('images/icon.png');

  return (
    <>
      {/* Desktop Luxury Linen Right Rail (RTL) */}
      <aside className="hidden md:flex fixed top-0 right-0 h-screen w-[244px] bg-[#E8E2D6] border-l border-[#1B1917]/[0.08] flex-col justify-between px-5 py-7 z-40">
        <div className="flex flex-col gap-9">
          {/* Brand Emblem from the Actual App Logo */}
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="flex items-center gap-3 text-right cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-[#9A7B4F]/35 shadow-sm bg-[#D8CFC0]">
              <img
                src={logoSrc}
                alt="شعار رسالة"
                className="w-full h-full object-cover scale-[1.14]"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-[26px] font-bold text-[#1B1917] block leading-none">
                رسالة
              </span>
              <span className="text-[11px] text-[#7C7469] tracking-wide block mt-1">
                دفتر الكلمة الطيبة
              </span>
            </div>
          </button>

          {/* Primary Nav Links */}
          <nav className="flex flex-col gap-1" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[14px] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[44px] text-right cursor-pointer ${
                    active
                      ? 'bg-[#F9F7F2] text-[#1B1917] font-semibold shadow-[0_1px_2px_rgba(27,25,23,0.06)] border border-[#9A7B4F]/25'
                      : 'text-[#665E53] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.04] font-medium border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#9A7B4F]' : ''}`}
                    strokeWidth={active ? 2 : 1.7}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Zone */}
        <div className="flex flex-col gap-2.5 pt-5 border-t border-[#1B1917]/[0.09]">
          <div className="flex items-center justify-between text-xs text-[#665E53] px-1 mb-1">
            <span>سلسلة القراءة</span>
            <span className="text-[#1B1917] font-semibold tabular-nums">
              {formatArabicDays(streakCount)}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenReminder}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium border transition-colors duration-150 min-h-[42px] cursor-pointer whitespace-nowrap ${
              reminderEnabled
                ? 'bg-[#F9F7F2] border-[#9A7B4F]/45 text-[#1B1917]'
                : 'bg-[#F9F7F2]/60 border-[#1B1917]/[0.1] text-[#5C554B] hover:text-[#1B1917] hover:border-[#9A7B4F]/45'
            }`}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 shrink-0 text-[#9A7B4F]" strokeWidth={1.8} />
              <span>{reminderEnabled ? `تذكير ${reminderTime}` : 'تنبيه يومي'}</span>
            </span>
            <span className="text-[11px] text-[#9A7B4F] font-semibold">
              {reminderEnabled ? 'مفعّل' : 'ضبط'}
            </span>
          </button>

          {showInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#1B1917] text-[#F9F7F2] text-xs font-semibold hover:bg-[#2E2A26] transition-colors duration-150 min-h-[42px] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-[#C9AE86]" strokeWidth={2} />
              <span>تثبيت التطبيق</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Ivory Header — Safe-Area Aware */}
      <header className="md:hidden fixed top-0 inset-x-0 bg-[#EFEBE2]/95 backdrop-blur-sm border-b border-[#1B1917]/[0.08] z-40 pt-safe">
        <div className="h-[52px] px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-[#9A7B4F]/35 bg-[#D8CFC0]">
              <img
                src={logoSrc}
                alt="شعار رسالة"
                className="w-full h-full object-cover scale-[1.15]"
              />
            </div>
            <span className="font-display text-[24px] font-bold text-[#1B1917] leading-none whitespace-nowrap">
              رسالة
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs text-[#665E53] font-medium tabular-nums whitespace-nowrap">
              {formatArabicDays(streakCount)}
            </span>

            <button
              type="button"
              onClick={onOpenReminder}
              aria-label="ضبط التنبيه اليومي"
              className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                reminderEnabled
                  ? 'text-[#9A7B4F] bg-[#9A7B4F]/12'
                  : 'text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05]'
              }`}
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>

            {showInstall && (
              <button
                type="button"
                onClick={onInstallClick}
                aria-label="تثبيت التطبيق"
                className="w-10 h-10 flex items-center justify-center rounded-lg text-[#1B1917] hover:bg-[#1B1917]/[0.05] cursor-pointer"
              >
                <Download className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Ivory Navigation Bar — Safe-Area Aware */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 bg-[#F4F0E8]/95 backdrop-blur-sm border-t border-[#1B1917]/[0.09] z-40 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 h-full min-h-[44px] transition-colors duration-150 cursor-pointer ${
                  active ? 'text-[#1B1917]' : 'text-[#7C7469]'
                }`}
              >
                {active && (
                  <span className="absolute bottom-1 w-6 h-[2px] bg-[#9A7B4F] rounded-full" />
                )}
                <Icon
                  className={`w-[20px] h-[20px] shrink-0 ${active ? 'text-[#9A7B4F]' : ''}`}
                  strokeWidth={active ? 2.1 : 1.6}
                />
                <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-semibold' : 'font-normal'}`}>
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
