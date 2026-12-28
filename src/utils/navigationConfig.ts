import { ActiveTab } from '../types';

export const SIDEBAR_EXPANDED_WIDTH = 264;
export const SIDEBAR_COLLAPSED_WIDTH = 76;
export const SIDEBAR_STORAGE_KEY = 'risala_sidebar_collapsed_v1';

export interface MainNavDefinition {
  id: ActiveTab;
  label: string;
  mobileLabel: string;
  showInMobileBar: boolean;
}

export const MAIN_NAV_DEFINITIONS: readonly MainNavDefinition[] = [
  { id: 'today', label: 'اليوم', mobileLabel: 'اليوم', showInMobileBar: true },
  { id: 'explore', label: 'استكشف', mobileLabel: 'استكشف', showInMobileBar: true },
  { id: 'studio', label: 'استوديو التصميم', mobileLabel: 'تصميم', showInMobileBar: true },
  { id: 'favorites', label: 'مفضلاتي', mobileLabel: 'مفضلاتي', showInMobileBar: true },
  { id: 'journal', label: 'تأملاتي', mobileLabel: 'تأملاتي', showInMobileBar: true },
  { id: 'capsules', label: 'رسائلي للمستقبل', mobileLabel: 'المستقبل', showInMobileBar: false },
] as const;

export const MOBILE_BAR_ITEMS = MAIN_NAV_DEFINITIONS.filter((item) => item.showInMobileBar);

export const MOBILE_OVERFLOW_MAIN_ITEMS = MAIN_NAV_DEFINITIONS.filter(
  (item) => !item.showInMobileBar
);

export function formatArabicStreak(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe === 0) return 'ابدأ اليوم';
  if (safe === 1) return 'يوم واحد';
  if (safe === 2) return 'يومان';
  if (safe >= 3 && safe <= 10) return `${safe} أيام`;
  return `${safe} يوماً`;
}

export function formatArabicStreakShort(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe}`;
}

export function shouldShowInstallAction(
  isInstalled: boolean,
  isInstallable: boolean,
  isIOS: boolean
): boolean {
  return !isInstalled && (isInstallable || isIOS);
}

export function resolveInitialSidebarCollapsed(
  savedValue: string | null,
  viewportWidth: number
): boolean {
  if (savedValue === 'true') return true;
  if (savedValue === 'false') return false;
  // On tablet portrait widths (768–1023px), default to collapsed for generous canvas space
  return viewportWidth >= 768 && viewportWidth < 1024;
}

export function getSignatureInitial(signature: string): string {
  const trimmed = signature.trim();
  if (!trimmed) return 'ر';
  return Array.from(trimmed)[0] || 'ر';
}
