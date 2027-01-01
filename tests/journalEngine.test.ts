import assert from 'node:assert/strict';
import test from 'node:test';
import { QUOTES_DATA } from '../src/data/quotes';
import { JournalEntry } from '../src/types';
import {
  buildJournalMarkdown,
  buildJournalPlainText,
  buildYearlyActivityHeatmap,
  computeBestStreak,
  computeJournalStatistics,
  computeOnThisDayMemories,
  filterJournalEntries,
  htmlToPlainText,
  parseJournalDraft,
  sanitizeJournalHtml,
  subtractMonthsClamped,
} from '../src/utils/journalEngine';

function makeEntry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  const dateKey = overrides.entryDateKey || '2027-01-01';
  return {
    id: overrides.id || `entry-${Math.random()}`,
    title: overrides.title ?? 'خاطرة',
    body: overrides.body ?? 'نص الخاطرة',
    mediaDataUrls: overrides.mediaDataUrls ?? [],
    entryDateKey: dateKey,
    createdAt: `${dateKey}T10:00:00.000Z`,
    updatedAt: `${dateKey}T10:00:00.000Z`,
    ...overrides,
  };
}

test('sanitizeJournalHtml removes scripts and dangerous attributes while preserving formatting tags', () => {
  const dirty =
    '<p onclick="alert(1)">مرحباً <b>بكم</b></p><script>evil()</script><blockquote>اقتباس</blockquote><mark class="x">مهم</mark>';
  const clean = sanitizeJournalHtml(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('<b>بكم</b>'), true);
  assert.equal(clean.includes('<blockquote>اقتباس</blockquote>'), true);
  assert.equal(clean.includes('<mark>مهم</mark>'), true);
  assert.equal(htmlToPlainText(clean), 'مرحباً بكم\nاقتباس\nمهم');
});

test('computeOnThisDayMemories resurfaces 1m, 3m, 6m, 1y, and previous years accurately and respects hidden IDs', () => {
  const todayKey = '2027-03-31';
  assert.equal(subtractMonthsClamped(todayKey, 1), '2027-02-28');

  const entries: JournalEntry[] = [
    makeEntry({ id: 'm1', entryDateKey: '2027-02-28', title: 'قبل شهر' }),
    makeEntry({ id: 'm3', entryDateKey: '2026-12-31', title: 'قبل ٣ أشهر' }),
    makeEntry({ id: 'm6', entryDateKey: '2026-09-30', title: 'قبل ٦ أشهر' }),
    makeEntry({ id: 'y1', entryDateKey: '2026-03-31', title: 'قبل عام' }),
    makeEntry({ id: 'y2', entryDateKey: '2025-03-31', title: 'قبل سنتين' }),
    makeEntry({ id: 'other', entryDateKey: '2027-03-10', title: 'يوم عادي' }),
  ];

  const memories = computeOnThisDayMemories(entries, [], todayKey);
  assert.deepEqual(
    memories.map((m) => [m.entry.id, m.periodKind]),
    [
      ['m1', '1-month'],
      ['m3', '3-months'],
      ['m6', '6-months'],
      ['y1', '1-year'],
      ['y2', 'previous-years'],
    ]
  );

  const afterHide = computeOnThisDayMemories(entries, ['m3', 'y1'], todayKey);
  assert.deepEqual(
    afterHide.map((m) => m.entry.id),
    ['m1', 'm6', 'y2']
  );
});

test('filterJournalEntries filters by Arabic text, tags, date range, favorites, and linked quote', () => {
  const q1 = QUOTES_DATA[0];
  const entries: JournalEntry[] = [
    makeEntry({
      id: 'e1',
      title: 'طمأنينة الفجر',
      body: 'كتبت في السكينة',
      tags: ['امتنان', 'صباح'],
      isFavorite: true,
      linkedQuoteId: q1.id,
      entryDateKey: '2027-01-01',
    }),
    makeEntry({
      id: 'e2',
      title: 'مراجعة أسبوعية',
      body: 'تأمل في العمل والصبر',
      tags: ['عمل'],
      isFavorite: false,
      entryDateKey: '2026-12-15',
    }),
  ];

  assert.equal(
    filterJournalEntries(entries, { searchQuery: 'طمانينه' }, QUOTES_DATA).map((e) => e.id).join(','),
    'e1'
  );
  assert.equal(
    filterJournalEntries(entries, { tag: 'عمل' }, QUOTES_DATA).map((e) => e.id).join(','),
    'e2'
  );
  assert.equal(
    filterJournalEntries(entries, { dateFrom: '2027-01-01' }, QUOTES_DATA).map((e) => e.id).join(','),
    'e1'
  );
  assert.equal(
    filterJournalEntries(entries, { favoritesOnly: true, linkedOnly: true }, QUOTES_DATA)
      .map((e) => e.id)
      .join(','),
    'e1'
  );
});

test('computeJournalStatistics, streaks, and yearly heatmap calculate real user metrics accurately', () => {
  const entries: JournalEntry[] = [
    makeEntry({ id: 'a1', entryDateKey: '2027-01-01', body: 'كلمة أولى ثانية', isFavorite: true }),
    makeEntry({ id: 'a2', entryDateKey: '2027-01-01', body: 'خاطرة أخرى' }),
    makeEntry({ id: 'a3', entryDateKey: '2026-12-31', body: 'أمس' }),
  ];

  assert.equal(computeBestStreak(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']), 4);

  const stats = computeJournalStatistics({
    visitedDays: ['2026-12-30', '2026-12-31', '2027-01-01'],
    journalEntries: entries,
    likedIds: [QUOTES_DATA[0].id],
    seenQuoteIds: [QUOTES_DATA[0].id, QUOTES_DATA[1].id],
    creationsCount: 2,
    streakCount: 3,
    allQuotes: QUOTES_DATA,
    recommendationSignals: {
      categoryVisits: { حكمة: 9, طمأنينة: 3 },
      sharedQuoteIds: [],
      openedQuoteIds: [],
      recentShownIds: [],
    },
    referenceDateKey: '2027-01-01',
  });

  assert.equal(stats.readingDaysTotal, 3);
  assert.equal(stats.readingDaysThisMonth, 1);
  assert.equal(stats.writingDaysTotal, 2);
  assert.equal(stats.totalReflections, 3);
  assert.equal(stats.favoriteReflectionsCount, 1);
  assert.equal(stats.savedMessagesCount, 1);
  assert.equal(stats.mostVisitedCategory, 'حكمة');
  assert.equal(stats.bestReadingStreak, 3);
  assert.equal(stats.bestWritingStreak, 2);

  const heatmap = buildYearlyActivityHeatmap({
    year: 2027,
    visitedDays: ['2027-01-01'],
    journalEntries: entries,
  });
  const jan1 = heatmap.flat().find((c) => c && c.dateKey === '2027-01-01');
  assert.ok(jan1);
  assert.equal(jan1.read, true);
  assert.equal(jan1.entriesCount, 2);
  assert.equal(jan1.level, 4);
});

test('portable markdown/text exports and draft parser produce valid structured output', () => {
  const entries = [
    makeEntry({
      id: 'exp-1',
      title: 'بداية جديدة',
      body: 'نص التصدير',
      tags: ['أمل'],
      isFavorite: true,
      linkedQuoteId: QUOTES_DATA[0].id,
      entryDateKey: '2027-01-01',
    }),
  ];

  const md = buildJournalMarkdown(entries, QUOTES_DATA);
  assert.equal(md.includes('## بداية جديدة'), true);
  assert.equal(md.includes('#أمل'), true);
  assert.equal(md.includes(QUOTES_DATA[0].text), true);

  const txt = buildJournalPlainText(entries, QUOTES_DATA);
  assert.equal(txt.includes('بداية جديدة (2027-01-01)'), true);
  assert.equal(txt.includes('نص التصدير'), true);

  assert.equal(parseJournalDraft({ title: '', body: '', mediaDataUrls: [] }), null);
  const validDraft = parseJournalDraft({
    mode: 'new',
    title: 'مسودة',
    body: 'محتوى',
    tags: ['تأمل'],
  });
  assert.ok(validDraft);
  assert.equal(validDraft.title, 'مسودة');
});
