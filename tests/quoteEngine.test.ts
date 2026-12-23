import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFeedQuotes,
  computeMonthlySummary,
  daysUntilUnlock,
  isCapsuleUnlocked,
  matchesQuoteQuery,
  normalizeArabic,
} from '../src/utils/quoteEngine.ts';
import type { JournalEntry, QuoteItem, TimeCapsule } from '../src/types.ts';

const SAMPLE_QUOTES: QuoteItem[] = [
  {
    id: 'q1',
    index: 0,
    category: 'تفاؤل',
    title: 'مع العسر يسر',
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    sourceRef: 'سورة الشرح',
    tags: ['أمل', 'يسر'],
  },
  {
    id: 'q2',
    index: 1,
    category: 'صبر',
    title: 'ثبات',
    text: 'الصبر قوة هادئة تمضي بك في الدرب',
    sourceRef: 'رسالة اليوم',
    tags: ['ثبات'],
  },
  {
    id: 'q3',
    index: 2,
    category: 'طمأنينة',
    title: 'سكينة',
    text: 'ألا بذكر الله تطمئن القلوب',
    sourceRef: 'سورة الرعد',
    tags: ['ذكر'],
  },
];

test('normalizeArabic strips diacritics and normalizes alef/taa marbuta/ya', () => {
  assert.equal(normalizeArabic('فَإِنَّ مَعَ الْعُسْرِ يُسْرًا'), 'فان مع العسر يسرا');
  assert.equal(normalizeArabic('رسالة هادئة'), 'رساله هادئه');
  assert.equal(normalizeArabic('إلى'), 'الي');
});

test('matchesQuoteQuery finds text across diacritics and source references', () => {
  assert.equal(matchesQuoteQuery(SAMPLE_QUOTES[0], 'العسر'), true);
  assert.equal(matchesQuoteQuery(SAMPLE_QUOTES[0], 'الشرح'), true);
  assert.equal(matchesQuoteQuery(SAMPLE_QUOTES[1], 'تطمئن'), false);
});

test('buildFeedQuotes excludes hidden quotes and prioritizes unseen ones', () => {
  const ordered = buildFeedQuotes({
    allQuotes: SAMPLE_QUOTES,
    dailyQuoteId: 'q1',
    selectedCategory: 'الكل',
    searchQuery: '',
    seenQuoteIds: ['q2'],
    hiddenQuoteIds: [],
  });
  assert.deepEqual(ordered.map((q) => q.id), ['q1', 'q3', 'q2']);

  const withHidden = buildFeedQuotes({
    allQuotes: SAMPLE_QUOTES,
    dailyQuoteId: 'q1',
    selectedCategory: 'الكل',
    searchQuery: '',
    seenQuoteIds: [],
    hiddenQuoteIds: ['q2'],
  });
  assert.deepEqual(withHidden.map((q) => q.id), ['q1', 'q3']);
});

test('time capsule unlock status and remaining days calculate accurately', () => {
  const cap: TimeCapsule = {
    id: 'c1',
    title: 'إلى نفسي',
    body: 'تذكر',
    unlockAt: '2026-12-25',
    createdAt: '2026-12-19T00:00:00Z',
  };
  assert.equal(isCapsuleUnlocked(cap, '2026-12-19'), false);
  assert.equal(daysUntilUnlock(cap.unlockAt, '2026-12-19'), 6);
  assert.equal(isCapsuleUnlocked(cap, '2026-12-25'), true);
  assert.equal(isCapsuleUnlocked(cap, '2026-12-30'), true);
});

test('computeMonthlySummary counts month metrics accurately with zero mood fields', () => {
  const entries: JournalEntry[] = [
    {
      id: 'e1',
      title: 'خاطرة',
      body: 'نص',
      mediaDataUrls: [],
      entryDateKey: '2026-12-10',
      createdAt: '2026-12-10T10:00:00Z',
      updatedAt: '2026-12-10T10:00:00Z',
    },
    {
      id: 'e2',
      title: 'خاطرة سابقة',
      body: 'نص قديم',
      mediaDataUrls: [],
      entryDateKey: '2026-11-10',
      createdAt: '2026-11-10T10:00:00Z',
      updatedAt: '2026-11-10T10:00:00Z',
    },
  ];
  const summary = computeMonthlySummary({
    monthKey: '2026-12',
    visitedDays: ['2026-12-01', '2026-12-19', '2026-11-30'],
    journalEntries: entries,
    creationsCount: 3,
    likedIds: ['q1', 'q2'],
    seenQuoteIds: ['q1'],
    allQuotes: SAMPLE_QUOTES,
  });
  assert.equal(summary.activeDaysCount, 2);
  assert.equal(summary.journalCount, 1);
  assert.equal(summary.creationsCount, 3);
  assert.equal(summary.savedCount, 2);
  assert.equal(summary.topCategory, 'تفاؤل');
});
