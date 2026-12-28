import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWeekDaysStrip,
  getAdaptiveQuoteTypography,
  getQuoteLengthTier,
  pushRecentQuoteId,
  readDraftMap,
  visibleArabicLength,
} from '../src/utils/cardLayout';

test('visibleArabicLength ignores Arabic diacritics and tatweel', () => {
  const vocalized = 'رَبِّ اشْرَحْ لِي صَدْرِي';
  const plain = 'رب اشرح لي صدري';
  assert.equal(visibleArabicLength(vocalized), visibleArabicLength(plain));
});

test('getQuoteLengthTier scales accurately across all length tiers', () => {
  assert.equal(getQuoteLengthTier('الطمأنينة رزق عظيم.'), 'xs');
  assert.equal(getQuoteLengthTier('أ'.repeat(55)), 'sm');
  assert.equal(getQuoteLengthTier('أ'.repeat(100)), 'md');
  assert.equal(getQuoteLengthTier('أ'.repeat(170)), 'lg');
  assert.equal(getQuoteLengthTier('أ'.repeat(260)), 'xl');
});

test('getAdaptiveQuoteTypography returns smaller scale for longer messages', () => {
  const shortClass = getAdaptiveQuoteTypography('كلمة طيبة.', 'hero');
  const longClass = getAdaptiveQuoteTypography('أ'.repeat(250), 'hero');
  assert.notEqual(shortClass, longClass);
  assert.ok(shortClass.includes('35px'));
  assert.ok(longClass.includes('16.5px'));
});

test('buildWeekDaysStrip produces 7 ordered entries with Arabic tooltips', () => {
  const ref = new Date(2026, 11, 28); // 2026-12-28
  const strip = buildWeekDaysStrip(['2026-12-28', '2026-12-26'], ref);
  assert.equal(strip.length, 7);
  assert.equal(strip[6].isToday, true);
  assert.equal(strip[6].visited, true);
  assert.ok(strip[6].tooltip.includes('تمّت القراءة'));
  assert.ok(strip[6].tooltip.includes('(اليوم)'));
  assert.equal(strip[5].visited, false);
  assert.ok(strip[5].tooltip.includes('لم تُقرأ بعد'));
});

test('pushRecentQuoteId moves item to front, deduplicates, and caps length', () => {
  assert.deepEqual(pushRecentQuoteId(['a', 'b', 'c'], 'b', 4), ['b', 'a', 'c']);
  assert.deepEqual(pushRecentQuoteId(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
});

test('readDraftMap handles malformed JSON safely', () => {
  assert.deepEqual(readDraftMap(null), {});
  assert.deepEqual(readDraftMap('{invalid'), {});
  assert.deepEqual(readDraftMap('{"q1":"ملاحظة"}'), { q1: 'ملاحظة' });
});
