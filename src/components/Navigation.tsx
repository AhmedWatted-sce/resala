import React from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Download,
  Feather,
  Moon,
  PenLine,
  Settings,
  Sun,
} from 'lucide-react';
import { AppTheme } from '../hooks/useTheme';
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
  onOpenSettings: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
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
  { id: 'today', label: 'اليوم', mobileLabel: 'اليوم', icon: Feather },
  { id: 'studio', label: 'استوديو التصميم', mobileLabel: 'تصميم', icon: PenLine },
  { id: 'favorites', label: 'مفضلاتي', mobileLabel: 'مفضلاتي', icon: Bookmark },
  { id: 'journal', label: 'تأملاتي', mobileLabel: 'تأملاتي', icon: BookOpen },
];

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  streakCount,
  reminderEnabled,
  reminderTime,
  onOpenReminder,
  onOpenSettings,
  theme,
  onToggleTheme,
  isInstallable,
  isIOS,
  isInstalled,
  onInstallClick,
}) => {
  const showInstall = !isInstalled && (isInstallable || isIOS);
  const logoSrc = resolveAssetPath('images/icon.png');
  const isDark = theme === 'dark';

  return (
    <>
      {/* Desktop Luxury Rail (RTL) */}
      <aside className="hidden md:flex fixed top-0 right-0 h-screen w-[244px] bg-rail border-l border-ink/[0.08] flex-col justify-between px-5 py-7 z-40 transition-colors duration-200">
        <div className="flex flex-col gap-9">
          {/* Brand Emblem from the Actual App Logo */}
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="flex items-center gap-3 text-right cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-brass/35 shadow-sm bg-logo-frame">
              <img
                src={logoSrc}
                alt="شعار رسالة"
                className="w-full h-full object-cover scale-[1.14]"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-[26px] font-bold text-ink block leading-none">
                رسالة
              </span>
              <span className="text-[11px] text-ink-muted tracking-wide block mt-1">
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
                      ? 'bg-ivory text-ink font-semibold shadow-sm border border-brass/30'
                      : 'text-ink-soft hover:text-ink hover:bg-ink/[0.04] font-medium border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-brass' : ''}`}
                    strokeWidth={active ? 2 : 1.7}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Zone */}
        <div className="flex flex-col gap-2 pt-5 border-t border-ink/[0.09]">
          <div className="flex items-center justify-between text-xs text-ink-soft px-1 mb-1">
            <span>سلسلة القراءة</span>
            <span className="text-ink font-semibold tabular-nums">
              {formatArabicDays(streakCount)}
            </span>
          </div>

          {/* Theme Switcher Button */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الأسود'}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium bg-ivory/80 border border-ink/[0.1] hover:border-brass/45 text-ink-2 hover:text-ink transition-colors duration-150 min-h-[42px] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun className="w-3.5 h-3.5 shrink-0 text-brass" strokeWidth={1.9} />
              ) : (
                <Moon className="w-3.5 h-3.5 shrink-0 text-brass" strokeWidth={1.9} />
              )}
              <span>المظهر</span>
            </span>
            <span className="text-[11px] text-brass font-semibold">
              {isDark ? 'داكن' : 'فاتح'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenReminder}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium border transition-colors duration-150 min-h-[42px] cursor-pointer whitespace-nowrap ${
              reminderEnabled
                ? 'bg-ivory border-brass/45 text-ink'
                : 'bg-ivory/60 border-ink/[0.1] text-ink-2 hover:text-ink hover:border-brass/45'
            }`}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 shrink-0 text-brass" strokeWidth={1.8} />
              <span>{reminderEnabled ? `تذكير ${reminderTime}` : 'تنبيه يومي'}</span>
            </span>
            <span className="text-[11px] text-brass font-semibold">
              {reminderEnabled ? 'مفعّل' : 'ضبط'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium text-ink-2 hover:text-ink hover:bg-ink/[0.04] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 shrink-0 text-brass" strokeWidth={1.8} />
            <span>الإعدادات والخصوصية</span>
          </button>

          {showInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold hover:bg-cta-hover transition-colors duration-150 min-h-[42px] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>تثبيت التطبيق</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Header — Safe-Area Aware */}
      <header className="md:hidden fixed top-0 inset-x-0 bg-canvas/95 backdrop-blur-sm border-b border-ink/[0.08] z-40 pt-safe transition-colors duration-200">
        <div className="h-[52px] px-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="flex items-center gap-2 cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-brass/35 bg-logo-frame">
              <img
                src={logoSrc}
                alt="شعار رسالة"
                className="w-full h-full object-cover scale-[1.15]"
              />
            </div>
            <span className="font-display text-[23px] font-bold text-ink leading-none whitespace-nowrap">
              رسالة
            </span>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <span className="text-[11px] text-ink-soft font-medium tabular-nums whitespace-nowrap ml-1.5 hidden min-[370px]:inline">
              {formatArabicDays(streakCount)}
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الأسود'}
              title={isDark ? 'الوضع الفاتح' : 'الوضع الأسود'}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-brass hover:bg-ink/[0.05] transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.85} />
              ) : (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.85} />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenReminder}
              aria-label="ضبط التنبيه اليومي"
              className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                reminderEnabled
                  ? 'text-brass bg-brass/12'
                  : 'text-ink-2 hover:text-ink hover:bg-ink/[0.05]'
              }`}
            >
              <Bell className="w-[17px] h-[17px]" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="الإعدادات والخصوصية"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] cursor-pointer"
            >
              <Settings className="w-[17px] h-[17px]" strokeWidth={1.8} />
            </button>

            {showInstall && (
              <button
                type="button"
                onClick={onInstallClick}
                aria-label="تثبيت التطبيق"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-ink hover:bg-ink/[0.05] cursor-pointer"
              >
                <Download className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar — Safe-Area Aware */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 bg-bar/95 backdrop-blur-sm border-t border-ink/[0.09] z-40 pb-safe transition-colors duration-200"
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
                  active ? 'text-ink' : 'text-ink-muted'
                }`}
              >
                {active && (
                  <span className="absolute bottom-1 w-6 h-[2px] bg-brass rounded-full" />
                )}
                <Icon
                  className={`w-[20px] h-[20px] shrink-0 ${active ? 'text-brass' : ''}`}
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
