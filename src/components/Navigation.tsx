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
      {/* Desktop Solid Editorial Right Rail (RTL, 8px rhythm, no glassmorphism) */}
      <aside className="hidden md:flex fixed top-0 right-0 h-screen w-[244px] bg-rail border-l border-line flex-col justify-between px-4 py-6 z-40 transition-colors duration-200">
        <div className="flex flex-col gap-8">
          {/* Brand Emblem from App Logo */}
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="flex items-center gap-3 px-1 text-right cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-brass/35 shadow-[var(--shadow-xs)] bg-logo-frame transition-transform duration-200 group-hover:scale-[1.03]">
              <img
                src={logoSrc}
                alt="شعار رسالة"
                className="w-full h-full object-cover scale-[1.14]"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-[26px] font-bold text-ink block leading-[1.2]">
                رسالة
              </span>
              <span className="font-ui text-[11px] text-ink-muted block mt-0.5 leading-snug">
                دفتر الكلمة الطيبة
              </span>
            </div>
          </button>

          {/* Primary Navigation */}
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
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[14px] transition-all duration-150 whitespace-nowrap shrink-0 min-h-[44px] text-right cursor-pointer ${
                    active
                      ? 'bg-ivory text-ink font-semibold border border-line shadow-[var(--shadow-xs)]'
                      : 'text-ink-2 hover:text-ink hover:bg-ivory/60 font-medium border border-transparent'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute right-0 top-2.5 bottom-2.5 w-[2.5px] rounded-full bg-brass"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      active ? 'text-brass-text' : 'text-ink-muted'
                    }`}
                    strokeWidth={active ? 2 : 1.7}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Zone */}
        <div className="flex flex-col gap-2 pt-4 border-t border-line">
          <div className="flex items-center justify-between font-ui text-xs text-ink-2 px-1.5 mb-1">
            <span>سلسلة القراءة</span>
            <span className="text-ink font-semibold tabular-nums">
              {formatArabicDays(streakCount)}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الأسود'}
            className="ds-btn-secondary flex items-center justify-between px-3.5 py-2.5 text-xs min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun className="w-3.5 h-3.5 shrink-0 text-brass-text" strokeWidth={1.9} />
              ) : (
                <Moon className="w-3.5 h-3.5 shrink-0 text-brass-text" strokeWidth={1.9} />
              )}
              <span>المظهر</span>
            </span>
            <span className="text-[11px] text-brass-text font-semibold">
              {isDark ? 'داكن' : 'فاتح'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenReminder}
            className={`ds-btn-secondary flex items-center justify-between px-3.5 py-2.5 text-xs min-h-[40px] cursor-pointer whitespace-nowrap ${
              reminderEnabled ? 'border-brass/60' : ''
            }`}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 shrink-0 text-brass-text" strokeWidth={1.85} />
              <span>{reminderEnabled ? `تذكير ${reminderTime}` : 'تنبيه يومي'}</span>
            </span>
            <span className="text-[11px] text-brass-text font-semibold">
              {reminderEnabled ? 'مفعّل' : 'ضبط'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-ink-2 hover:text-ink hover:bg-ivory/70 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 shrink-0 text-brass-text" strokeWidth={1.85} />
            <span>الإعدادات والخصوصية</span>
          </button>

          {showInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              className="ds-btn-primary flex items-center justify-center gap-2 px-3 py-2.5 text-xs min-h-[40px] cursor-pointer whitespace-nowrap mt-1"
            >
              <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>تثبيت التطبيق</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Solid Header — Safe-Area Aware */}
      <header className="md:hidden fixed top-0 inset-x-0 bg-canvas border-b border-line z-40 pt-safe transition-colors duration-200">
        <div className="h-[52px] px-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onTabChange('today')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-brass/35 bg-logo-frame shadow-[var(--shadow-xs)]">
              <img
                src={logoSrc}
                alt="شعار رسالة"
                className="w-full h-full object-cover scale-[1.15]"
              />
            </div>
            <span className="font-display text-[23px] font-bold text-ink leading-[1.2] whitespace-nowrap">
              رسالة
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <span className="font-ui text-[11px] text-ink-2 font-medium tabular-nums whitespace-nowrap ml-1 hidden min-[370px]:inline">
              {formatArabicDays(streakCount)}
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الأسود'}
              title={isDark ? 'الوضع الفاتح' : 'الوضع الأسود'}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-brass-text hover:bg-linen transition-colors cursor-pointer"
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
                  ? 'text-brass-text bg-brass/12'
                  : 'text-ink-2 hover:text-ink hover:bg-linen'
              }`}
            >
              <Bell className="w-[17px] h-[17px]" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="الإعدادات والخصوصية"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-ink-2 hover:text-ink hover:bg-linen transition-colors cursor-pointer"
            >
              <Settings className="w-[17px] h-[17px]" strokeWidth={1.8} />
            </button>

            {showInstall && (
              <button
                type="button"
                onClick={onInstallClick}
                aria-label="تثبيت التطبيق"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-ink hover:bg-linen transition-colors cursor-pointer"
              >
                <Download className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Solid Navigation Bar — Safe-Area Aware */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 bg-bar border-t border-line z-40 pb-safe transition-colors duration-200"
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
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink-2'
                }`}
              >
                {active && (
                  <span className="absolute top-0 w-7 h-[2px] bg-brass rounded-full" />
                )}
                <Icon
                  className={`w-[20px] h-[20px] shrink-0 ${active ? 'text-brass-text' : ''}`}
                  strokeWidth={active ? 2.1 : 1.6}
                />
                <span className={`font-ui text-[11px] leading-snug whitespace-nowrap ${active ? 'font-semibold' : 'font-normal'}`}>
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
