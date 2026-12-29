import assert from 'node:assert/strict';
import test from 'node:test';
import { QUOTES_DATA } from '../src/data/quotes';
import {
  buildDiscoverySections,
  buildSearchSuggestions,
  computeCategoryCounts,
  EXPLORE_CATEGORIES,
  filterExploreQuotes,
  matchesAdvancedSearch,
  normalizeArabicSearch,
  pickRandomQuote,
  pushRecentSearch,
} from '../src/utils/exploreEngine';

test('defines all 20 requested Arabic discovery categories backed by real quotes', () => {
  assert.equal(EXPLORE_CATEGORIES.length, 20);
  const labels = EXPLORE_CATEGORIES.map((c) => c.label);
  const expected = [
    'تفاؤل',
    'طمأنينة',
    'نجاح',
    'صبر',
    'حياة',
    'حب',
    'حكمة',
    'أدعية',
    'آيات قرآنية',
    'أحاديث نبوية',
    'امتنان',
    'تطوير الذات',
    'صداقة',
    'عائلة',
    'صباحيات',
    'مسائيات',
    'دراسة',
    'تحفيز',
    'مناسبات',
    'اقتباسات أدبية',
  ];
  assert.deepEqual(labels, expected);

  const counts = computeCategoryCounts(QUOTES_DATA, []);
  assert.equal(counts.all, QUOTES_DATA.length);
  assert.ok(counts['آيات قرآنية'] >= 5, 'should match real Quranic verses');
  assert.ok(counts['أحاديث نبوية'] >= 1, 'should match real prophetic references');
  assert.ok(counts['اقتباسات أدبية'] >= 5, 'should match real Arabic aphorisms');
});

test('normalizeArabicSearch handles diacritics, hamza variants, ta marbuta, and alif maqsura', () => {
  assert.equal(normalizeArabicSearch('فَإِنَّ مَعَ الْعُسْرِ يُسْرًا'), 'فان مع العسر يسرا');
  assert.equal(normalizeArabicSearch('طمأنينةٌ'), 'طمانينه');
  assert.equal(normalizeArabicSearch('إلى'), 'الي');
  assert.equal(normalizeArabicSearch('مَسَاؤُكَ'), 'مساوك');
});

test('matchesAdvancedSearch preserves original text while matching normalized queries across fields', () => {
  const quranQuote = QUOTES_DATA.find((q) => q.id === 'text-1');
  assert.ok(quranQuote);
  const originalText = quranQuote.text;

  // Search without diacritics or hamza
  assert.equal(matchesAdvancedSearch(quranQuote, 'فان مع العسر', 'text'), true);
  // Original text remains untouched with full tashkeel
  assert.equal(quranQuote.text, originalText);
  assert.equal(matchesAdvancedSearch(quranQuote, 'سوره الشرح', 'source'), true);
  assert.equal(matchesAdvancedSearch(quranQuote, 'قران', 'tags'), true);
  assert.equal(matchesAdvancedSearch(quranQuote, 'تفاول', 'category'), true);
  // Author field returns false when quote has no author (no fabricated author!)
  assert.equal(matchesAdvancedSearch(quranQuote, 'مصطفي', 'author'), false);
});

test('filterExploreQuotes filters by category, format, length, and hidden items', () => {
  const textShort = filterExploreQuotes({
    quotes: QUOTES_DATA,
    hiddenQuoteIds: [],
    categoryId: 'all',
    query: '',
    scope: 'all',
    lengthFilter: 'short',
    formatFilter: 'text',
  });
  assert.ok(textShort.length > 0);
  assert.ok(textShort.every((q) => !q.src));

  const hiddenOne = textShort[0].id;
  const afterHide = filterExploreQuotes({
    quotes: QUOTES_DATA,
    hiddenQuoteIds: [hiddenOne],
    categoryId: 'all',
    query: '',
    scope: 'all',
    lengthFilter: 'short',
    formatFilter: 'text',
  });
  assert.equal(afterHide.some((q) => q.id === hiddenOne), false);
});

test('buildDiscoverySections derives daily, recommended, recent, short, deep, and unread strictly from real data', () => {
  const dailyId = QUOTES_DATA[0].id;
  const sections = buildDiscoverySections({
    quotes: QUOTES_DATA,
    dailyQuoteId: dailyId,
    likedIds: ['text-1'],
    seenQuoteIds: ['text-1', 'text-2'],
    hiddenQuoteIds: [],
  });
  assert.equal(sections.dailyPicks.length, 4);
  assert.equal(sections.dailyPicks[0].id, dailyId);
  assert.equal(sections.hasPersonalizationSignal, true);
  assert.ok(sections.recentlyAdded.length === 4);
  assert.ok(sections.shortQuotes.length > 0);
  assert.ok(sections.deepQuotes.length > 0);
  assert.equal(sections.unreadQuotes.some((q) => q.id === 'text-1'), false);
});

test('pushRecentSearch deduplicates normalized terms and pickRandomQuote avoids repeating current item', () => {
  const list = pushRecentSearch(['طمأنينة', 'صبر'], 'طمانينه', 6);
  assert.deepEqual(list, ['طمانينه', 'صبر']);

  const sample = QUOTES_DATA.slice(0, 3);
  const picked = pickRandomQuote(sample, sample[0].id, () => 0);
  assert.ok(picked);
  assert.notEqual(picked.id, sample[0].id);

  const suggestions = buildSearchSuggestions(QUOTES_DATA, 'ام');
  assert.ok(suggestions.length > 0);
});
