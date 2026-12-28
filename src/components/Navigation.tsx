import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Compass,
  Download,
  Feather,
  Flame,
  HelpCircle,
  Mail,
  Menu,
  Moon,
  PenLine,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AppTheme } from '../hooks/useTheme';
import { ActiveTab } from '../types';
import { resolveAssetPath } from '../utils/media';
import {
  formatArabicStreak,
  formatArabicStreakShort,
  getSignatureInitial,
  MAIN_NAV_DEFINITIONS,
  MOBILE_BAR_ITEMS,
  MOBILE_OVERFLOW_MAIN_ITEMS,
  shouldShowInstallAction,
} from '../utils/navigationConfig';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  streakCount: number;
  signature: string;
  reminderEnabled: boolean;
  reminderTime: string;
  onOpenProfile: () => void;
  onOpenReminder: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
  isInstallable: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
}

const TAB_ICONS: Record<
  ActiveTab,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  today: Feather,
  explore: Compass,
  studio: PenLine,
  favorites: Bookmark,
  journal: BookOpen,
  capsules: Mail,
};

/** Accessible Arabic floating tooltip shown strictly when the sidebar is collapsed */
const CollapsedTooltip: React.FC<{ label: string; enabled: boolean }> = ({
  label,
  enabled,
}) => {
  if (!enabled) return null;
  return (
    <span
      role="tooltip"
      className="pointer-events-none select-none absolute right-full top-1/2 -translate-y-1/2 mr-3 px-2.5 py-1.5 rounded-lg bg-cta-bg text-cta-fg font-ui text-xs font-medium whitespace-nowrap shadow-[var(--shadow-sm)] opacity-0 translate-x-1 group-hover/tip:opacity-100 group-hover/tip:translate-x-0 group-focus-visible/tip:opacity-100 group-focus-visible/tip:translate-x-0 transition-all duration-150 z-[60]"
    >
      {label}
    </span>
  );
};

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  isCollapsed,
  onToggleCollapse,
  streakCount,
  signature,
  reminderEnabled,
  reminderTime,
  onOpenProfile,
  onOpenReminder,
  onOpenSettings,
  onOpenHelp,
  theme,
  onToggleTheme,
  isInstallable,
  isIOS,
  isInstalled,
  onInstallClick,
}) => {
  const [secondaryOpen, setSecondaryOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const secondaryRef = useRef<HTMLDivElement | null>(null);

  const showInstall = shouldShowInstallAction(isInstalled, isInstallable, isIOS);
  const logoSrc = resolveAssetPath('images/icon.png');
  const isDark = theme === 'dark';
  const streakLabel = formatArabicStreak(streakCount);
  const userInitial = getSignatureInitial(signature);
  const userDisplayName = signature.trim() || 'مساحتك الخاصة';

  // Close desktop secondary popover on outside click or Escape
  useEffect(() => {
    if (!secondaryOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (secondaryRef.current && !secondaryRef.current.contains(e.target as Node)) {
        setSecondaryOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSecondaryOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [secondaryOpen]);

  // Close mobile secondary sheet on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const runDesktopSecondary = (action: () => void) => {
    setSecondaryOpen(false);
    action();
  };

  const runMobileSecondary = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  const isMobileOverflowActive = MOBILE_OVERFLOW_MAIN_ITEMS.some((i) => i.id === activeTab);

  return (
    <>
      {/* Desktop & Tablet Collapsible Right Editorial Sidebar (RTL) */}
      <aside
        aria-label="الشريط الجانبي"
        data-collapsed={isCollapsed ? 'true' : 'false'}
        className={`hidden md:flex fixed top-0 right-0 h-[100dvh] bg-rail border-l border-line flex-col justify-between py-4 z-40 transition-[width,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isCollapsed ? 'w-[76px] px-2.5' : 'w-[264px] px-3.5'
        }`}
      >
        {/* Elegant Seam Collapse / Expand Button */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
          className="group/tip absolute -left-3.5 top-[22px] w-7 h-7 rounded-full bg-ivory border border-line hover:border-brass text-ink-2 hover:text-ink shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] flex items-center justify-center transition-all duration-200 cursor-pointer z-50"
        >
          {isCollapsed ? (
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.2} />
          )}
          <CollapsedTooltip
            label={isCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
            enabled={true}
          />
        </button>

        {/* Top Zone: Brand + Primary Navigation */}
        <div className="flex flex-col gap-5 min-h-0">
          {/* Refined Brand Emblem */}
          <button
            type="button"
            onClick={() => onTabChange('today')}
            aria-label="رسالة — الرئيسية"
            className={`group/tip relative flex items-center cursor-pointer rounded-xl transition-all duration-200 ${
              isCollapsed ? 'justify-center py-0.5' : 'gap-3 px-1.5 py-0.5 text-right'
            }`}
          >
            <div className="relative w-10 h-10 rounded-xl p-[2px] border border-brass/40 bg-ivory shadow-[var(--shadow-xs)] shrink-0 transition-transform duration-200 group-hover/tip:scale-[1.03]">
              <div className="w-full h-full rounded-[9px] overflow-hidden bg-logo-frame">
                <img
                  src={logoSrc}
                  alt="شعار رسالة"
                  className="w-full h-full object-cover scale-[1.15]"
                />
              </div>
            </div>

            {!isCollapsed && (
              <div className="min-w-0 overflow-hidden transition-opacity duration-200">
                <span className="font-display text-[24px] font-bold text-ink block leading-[1.18] whitespace-nowrap">
                  رسالة
                </span>
                <span className="font-ui text-[11px] text-ink-muted block mt-0.5 leading-snug whitespace-nowrap truncate">
                  دفتر الكلمة الطيبة
                </span>
              </div>
            )}

            <CollapsedTooltip label="رسالة — اليوم" enabled={isCollapsed} />
          </button>

          <div className="h-[1px] bg-line/90 mx-1" aria-hidden="true" />

          {/* Main Navigation — 6 Working Destinations */}
          <nav className="flex flex-col gap-1" aria-label="التنقل الرئيسي">
            {MAIN_NAV_DEFINITIONS.map((item) => {
              const Icon = TAB_ICONS[item.id];
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  className={`group/tip relative flex items-center rounded-lg h-[40px] text-[13.5px] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isCollapsed
                      ? 'w-11 mx-auto justify-center px-0'
                      : 'w-full gap-3 px-3 text-right'
                  } ${
                    active
                      ? 'bg-ivory text-ink font-semibold border border-line shadow-[var(--shadow-xs)]'
                      : 'text-ink-2 hover:text-ink hover:bg-ivory/65 font-medium border border-transparent'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 top-2 bottom-2 w-[3px] rounded-full bg-brass"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      active
                        ? 'text-brass-text'
                        : 'text-ink-muted group-hover/tip:text-ink-2'
                    }`}
                    strokeWidth={active ? 2 : 1.7}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                  <CollapsedTooltip label={item.label} enabled={isCollapsed} />
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Zone: Compact Streak + Organized Secondary Menu + Subtle Install */}
        <div className="flex flex-col gap-2 pt-3 border-t border-line shrink-0">
          {/* Compact Elegant Reading Streak */}
          <div
            aria-label={`سلسلة القراءة: ${streakLabel}`}
            className={`group/tip relative flex items-center rounded-lg bg-canvas border border-line text-xs font-ui ${
              isCollapsed
                ? 'w-11 h-9 mx-auto justify-center gap-1 px-0'
                : 'h-[34px] px-3 justify-between gap-2'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0 text-ink-2">
              <Flame
                className="w-3.5 h-3.5 shrink-0 text-brass-text"
                strokeWidth={1.9}
              />
              {!isCollapsed && (
                <span className="truncate text-[11.5px] font-medium">سلسلة القراءة</span>
              )}
            </span>
            <span className="font-semibold text-ink tabular-nums text-[11.5px] whitespace-nowrap">
              {isCollapsed ? formatArabicStreakShort(streakCount) : streakLabel}
            </span>
            <CollapsedTooltip
              label={`سلسلة القراءة: ${streakLabel}`}
              enabled={isCollapsed}
            />
          </div>

          {/* Organized Secondary Menu Trigger & Floating Popover */}
          <div ref={secondaryRef} className="relative">
            <button
              type="button"
              onClick={() => setSecondaryOpen((prev) => !prev)}
              aria-expanded={secondaryOpen}
              aria-haspopup="menu"
              aria-label="الحساب والإعدادات"
              className={`group/tip relative flex items-center rounded-lg transition-all duration-150 cursor-pointer border ${
                secondaryOpen
                  ? 'bg-ivory border-brass/60 shadow-[var(--shadow-xs)]'
                  : 'bg-ivory/75 hover:bg-ivory border-line hover:border-line-strong'
              } ${
                isCollapsed
                  ? 'w-11 h-11 mx-auto justify-center p-0'
                  : 'w-full h-[46px] px-2.5 gap-2.5 text-right justify-between'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-canvas border border-brass/40 text-brass-text font-display text-base font-bold flex items-center justify-center shrink-0 leading-none">
                  {userInitial}
                </span>
                {!isCollapsed && (
                  <span className="min-w-0 flex flex-col">
                    <span className="font-ui text-xs font-semibold text-ink truncate leading-tight">
                      {userDisplayName}
                    </span>
                    <span className="font-ui text-[10.5px] text-ink-muted truncate leading-tight mt-0.5">
                      المظهر · الإعدادات · المساعدة
                    </span>
                  </span>
                )}
              </span>

              {!isCollapsed && (
                <ChevronsUpDown
                  className="w-3.5 h-3.5 text-ink-muted shrink-0"
                  strokeWidth={1.9}
                />
              )}
              <CollapsedTooltip
                label="الحساب والإعدادات"
                enabled={isCollapsed && !secondaryOpen}
              />
            </button>

            {/* Floating Organized Secondary Menu */}
            {secondaryOpen && (
              <div
                role="menu"
                aria-label="قائمة الحساب والإعدادات"
                className={`absolute z-50 w-[236px] bg-ivory border border-line rounded-xl shadow-[var(--shadow-dialog)] p-1.5 flex flex-col gap-0.5 animate-view-in ${
                  isCollapsed
                    ? 'bottom-0 right-full mr-3'
                    : 'bottom-full mb-2 right-0'
                }`}
              >
                <div className="px-2.5 pt-1.5 pb-1 font-ui text-[10.5px] font-semibold text-ink-muted">
                  الحساب والمظهر
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runDesktopSecondary(onOpenProfile)}
                  className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
                >
                  <User className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
                  <span className="truncate">الحساب الشخصي</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runDesktopSecondary(onToggleTheme)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {isDark ? (
                      <Sun className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
                    ) : (
                      <Moon className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
                    )}
                    <span>المظهر</span>
                  </span>
                  <span className="text-[11px] font-semibold text-brass-text">
                    {isDark ? 'داكن' : 'فاتح'}
                  </span>
                </button>

                <div className="my-1 h-[1px] bg-line mx-1.5" aria-hidden="true" />

                <div className="px-2.5 pt-1 pb-1 font-ui text-[10.5px] font-semibold text-ink-muted">
                  التنظيم والخصوصية
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runDesktopSecondary(onOpenReminder)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
                    <span>التذكيرات</span>
                  </span>
                  <span className="text-[10.5px] font-semibold text-brass-text tabular-nums">
                    {reminderEnabled ? reminderTime : 'ضبط'}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runDesktopSecondary(onOpenSettings)}
                  className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
                  <span className="truncate">الإعدادات والخصوصية</span>
                </button>

                <div className="my-1 h-[1px] bg-line mx-1.5" aria-hidden="true" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runDesktopSecondary(onOpenHelp)}
                  className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink-2 hover:text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
                  <span className="truncate">المساعدة</span>
                </button>

                {showInstall && (
                  <>
                    <div className="my-1 h-[1px] bg-line mx-1.5" aria-hidden="true" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => runDesktopSecondary(onInstallClick)}
                      className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink-2 hover:text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.8} />
                      <span className="truncate">تثبيت التطبيق</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Subtle, non-dominant install action ONLY when browser/iOS allows installation */}
          {showInstall && (
            <button
              type="button"
              onClick={onInstallClick}
              aria-label="تثبيت التطبيق"
              className={`group/tip relative flex items-center rounded-lg border border-line/90 hover:border-brass/55 bg-transparent hover:bg-ivory/60 text-ink-2 hover:text-ink font-ui text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isCollapsed
                  ? 'w-11 h-9 mx-auto justify-center px-0'
                  : 'w-full h-[34px] justify-center gap-1.5 px-3'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-brass-text" strokeWidth={1.8} />
              {!isCollapsed && <span>تثبيت التطبيق</span>}
              <CollapsedTooltip label="تثبيت التطبيق" enabled={isCollapsed} />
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
            <div className="w-8 h-8 rounded-lg p-[1.5px] border border-brass/40 bg-ivory shadow-[var(--shadow-xs)] shrink-0">
              <div className="w-full h-full rounded-[6px] overflow-hidden bg-logo-frame">
                <img
                  src={logoSrc}
                  alt="شعار رسالة"
                  className="w-full h-full object-cover scale-[1.15]"
                />
              </div>
            </div>
            <span className="font-display text-[22px] font-bold text-ink leading-[1.2] whitespace-nowrap">
              رسالة
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              aria-label={`سلسلة القراءة: ${streakLabel}`}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-ivory border border-line font-ui text-[11px] font-semibold text-ink tabular-nums"
            >
              <Flame className="w-3 h-3 text-brass-text shrink-0" strokeWidth={1.9} />
              <span className="hidden min-[360px]:inline">{streakLabel}</span>
              <span className="min-[360px]:hidden">
                {formatArabicStreakShort(streakCount)}
              </span>
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الأسود'}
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
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              aria-haspopup="dialog"
              aria-label="المزيد والقائمة الثانوية"
              className={`relative w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isMobileOverflowActive || reminderEnabled
                  ? 'text-ink bg-ivory border border-line'
                  : 'text-ink-2 hover:text-ink hover:bg-linen'
              }`}
            >
              <Menu className="w-[18px] h-[18px]" strokeWidth={1.85} />
              {isMobileOverflowActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-brass"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Secondary Menu Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الثانوية"
            className="w-full max-w-md bg-ivory border-t border-line rounded-t-2xl p-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] shadow-[var(--shadow-dialog)] flex flex-col gap-3 animate-view-in"
          >
            <div className="w-10 h-1 bg-line-strong rounded-full mx-auto" aria-hidden="true" />

            <div className="flex items-center justify-between px-1 pb-2 border-b border-line">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-canvas border border-brass/40 text-brass-text font-display text-lg font-bold flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
                <div className="min-w-0">
                  <div className="font-ui text-sm font-semibold text-ink truncate">
                    {userDisplayName}
                  </div>
                  <div className="font-ui text-[11px] text-ink-muted flex items-center gap-1 tabular-nums">
                    <Flame className="w-3 h-3 text-brass-text" />
                    <span>سلسلة القراءة: {streakLabel}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Remaining Primary Destination (Future Letters) */}
            <div className="flex flex-col gap-1">
              <div className="px-2 font-ui text-[10.5px] font-semibold text-ink-muted">
                الأقسام الإضافية
              </div>
              {MOBILE_OVERFLOW_MAIN_ITEMS.map((item) => {
                const Icon = TAB_ICONS[item.id];
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => runMobileSecondary(() => onTabChange(item.id))}
                    className={`w-full flex items-center justify-between gap-3 px-3 h-[44px] rounded-xl border text-right transition-colors cursor-pointer ${
                      active
                        ? 'bg-canvas border-brass/50 text-ink font-semibold'
                        : 'bg-canvas/55 border-line text-ink font-medium hover:bg-canvas'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-[18px] h-[18px] text-brass-text shrink-0" strokeWidth={1.85} />
                      <span className="font-ui text-sm">{item.label}</span>
                    </span>
                    <ChevronLeft className="w-4 h-4 text-ink-muted shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Organized Secondary Controls */}
            <div className="flex flex-col gap-0.5 pt-2 border-t border-line">
              <div className="px-2 pb-1 font-ui text-[10.5px] font-semibold text-ink-muted">
                الحساب والإعدادات
              </div>
              <button
                type="button"
                onClick={() => runMobileSecondary(onOpenProfile)}
                className="w-full flex items-center justify-between gap-3 px-3 h-[42px] rounded-lg hover:bg-canvas text-right font-ui text-sm text-ink cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <User className="w-[18px] h-[18px] text-brass-text" strokeWidth={1.8} />
                  <span>الحساب الشخصي</span>
                </span>
                <ChevronLeft className="w-4 h-4 text-ink-muted" />
              </button>

              <button
                type="button"
                onClick={() => runMobileSecondary(onToggleTheme)}
                className="w-full flex items-center justify-between gap-3 px-3 h-[42px] rounded-lg hover:bg-canvas text-right font-ui text-sm text-ink cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {isDark ? (
                    <Sun className="w-[18px] h-[18px] text-brass-text" strokeWidth={1.8} />
                  ) : (
                    <Moon className="w-[18px] h-[18px] text-brass-text" strokeWidth={1.8} />
                  )}
                  <span>المظهر</span>
                </span>
                <span className="text-xs font-semibold text-brass-text">
                  {isDark ? 'داكن' : 'فاتح'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => runMobileSecondary(onOpenReminder)}
                className="w-full flex items-center justify-between gap-3 px-3 h-[42px] rounded-lg hover:bg-canvas text-right font-ui text-sm text-ink cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="w-[18px] h-[18px] text-brass-text" strokeWidth={1.8} />
                  <span>التذكيرات</span>
                </span>
                <span className="text-xs font-semibold text-brass-text tabular-nums">
                  {reminderEnabled ? reminderTime : 'ضبط'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => runMobileSecondary(onOpenSettings)}
                className="w-full flex items-center justify-between gap-3 px-3 h-[42px] rounded-lg hover:bg-canvas text-right font-ui text-sm text-ink cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="w-[18px] h-[18px] text-brass-text" strokeWidth={1.8} />
                  <span>الإعدادات والخصوصية</span>
                </span>
                <ChevronLeft className="w-4 h-4 text-ink-muted" />
              </button>

              <button
                type="button"
                onClick={() => runMobileSecondary(onOpenHelp)}
                className="w-full flex items-center justify-between gap-3 px-3 h-[42px] rounded-lg hover:bg-canvas text-right font-ui text-sm text-ink-2 hover:text-ink cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <HelpCircle className="w-[18px] h-[18px] text-brass-text" strokeWidth={1.8} />
                  <span>المساعدة</span>
                </span>
                <ChevronLeft className="w-4 h-4 text-ink-muted" />
              </button>

              {showInstall && (
                <button
                  type="button"
                  onClick={() => runMobileSecondary(onInstallClick)}
                  className="mt-1 w-full flex items-center justify-center gap-2 px-3 h-[40px] rounded-lg border border-line hover:border-brass/50 font-ui text-xs font-medium text-ink-2 hover:text-ink cursor-pointer"
                >
                  <Download className="w-4 h-4 text-brass-text" strokeWidth={1.8} />
                  <span>تثبيت التطبيق</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Solid Navigation Bar — Exact 5 Destinations */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 bg-bar border-t border-line z-40 pb-safe transition-colors duration-200"
      >
        <div className="grid grid-cols-5 h-[60px] items-center">
          {MOBILE_BAR_ITEMS.map((item) => {
            const Icon = TAB_ICONS[item.id];
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 h-full min-h-[44px] px-0.5 transition-colors duration-150 cursor-pointer ${
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink-2'
                }`}
              >
                {active && (
                  <span className="absolute top-0 w-7 h-[2px] bg-brass rounded-full" />
                )}
                <Icon
                  className={`w-[19px] h-[19px] shrink-0 ${active ? 'text-brass-text' : ''}`}
                  strokeWidth={active ? 2.1 : 1.65}
                />
                <span
                  className={`font-ui text-[10.5px] leading-snug whitespace-nowrap ${
                    active ? 'font-semibold' : 'font-normal'
                  }`}
                >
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
