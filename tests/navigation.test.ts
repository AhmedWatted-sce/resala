import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAIN_NAV_DEFINITIONS,
  MOBILE_BAR_ITEMS,
  MOBILE_OVERFLOW_MAIN_ITEMS,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_EXPANDED_WIDTH,
  formatArabicStreak,
  getSignatureInitial,
  resolveInitialSidebarCollapsed,
  shouldShowInstallAction,
} from '../src/utils/navigationConfig';

test('sidebar widths stay within requested ranges', () => {
  assert.ok(SIDEBAR_EXPANDED_WIDTH >= 250 && SIDEBAR_EXPANDED_WIDTH <= 280);
  assert.ok(SIDEBAR_COLLAPSED_WIDTH >= 72 && SIDEBAR_COLLAPSED_WIDTH <= 80);
});

test('main desktop navigation contains all 6 real destinations', () => {
  assert.deepEqual(
    MAIN_NAV_DEFINITIONS.map((i) => i.label),
    ['اليوم', 'استكشف', 'استوديو التصميم', 'مفضلاتي', 'تأملاتي', 'رسائلي للمستقبل']
  );
});

test('mobile bottom bar contains the exact 5 destinations and routes capsules to secondary menu', () => {
  assert.deepEqual(
    MOBILE_BAR_ITEMS.map((i) => i.mobileLabel),
    ['اليوم', 'استكشف', 'تصميم', 'مفضلاتي', 'تأملاتي']
  );
  assert.deepEqual(
    MOBILE_OVERFLOW_MAIN_ITEMS.map((i) => i.id),
    ['capsules']
  );
});

test('formatArabicStreak produces natural Arabic grammar', () => {
  assert.equal(formatArabicStreak(0), 'ابدأ اليوم');
  assert.equal(formatArabicStreak(1), 'يوم واحد');
  assert.equal(formatArabicStreak(2), 'يومان');
  assert.equal(formatArabicStreak(5), '5 أيام');
  assert.equal(formatArabicStreak(14), '14 يوماً');
});

test('shouldShowInstallAction hides install action when already installed or unsupported', () => {
  assert.equal(shouldShowInstallAction(true, true, true), false);
  assert.equal(shouldShowInstallAction(false, false, false), false);
  assert.equal(shouldShowInstallAction(false, true, false), true);
  assert.equal(shouldShowInstallAction(false, false, true), true);
});

test('resolveInitialSidebarCollapsed respects saved preference and defaults cleanly by viewport', () => {
  assert.equal(resolveInitialSidebarCollapsed('true', 1440), true);
  assert.equal(resolveInitialSidebarCollapsed('false', 768), false);
  assert.equal(resolveInitialSidebarCollapsed(null, 1440), false);
  assert.equal(resolveInitialSidebarCollapsed(null, 768), true);
});

test('getSignatureInitial falls back to ر and handles unicode properly', () => {
  assert.equal(getSignatureInitial(''), 'ر');
  assert.equal(getSignatureInitial('   '), 'ر');
  assert.equal(getSignatureInitial('أحمد'), 'أ');
});
