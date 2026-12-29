import assert from 'node:assert/strict';
import test from 'node:test';
import { QUOTES_DATA } from '../src/data/quotes';
import {
  DEFAULT_RECOMMENDATION_SETTINGS,
  EMPTY_RECOMMENDATION_SIGNALS,
  getRecommendedQuotes,
  incrementCategoryVisit,
  parseRecommendationSettings,
  parseRecommendationSignals,
  prependUniqueId,
} from '../src/utils/recommendationEngine';

test('new user with no interaction history receives diverse starter recommendations', () => {
  const result = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: { ...DEFAULT_RECOMMENDATION_SETTINGS },
    signals: { ...EMPTY_RECOMMENDATION_SIGNALS },
    likedIds: [],
    seenQuoteIds: [],
    hiddenQuoteIds: [],
    limit: 4,
    textOnly: true,
  });

  assert.equal(result.mode, 'starter');
  assert.equal(result.hasActiveSignals, false);
  assert.equal(result.items.length, 4);

  const uniqueCategories = new Set(result.items.map((q) => q.category));
  assert.equal(uniqueCategories.size, 4, 'Starter picks should span 4 distinct categories');
});

test('rule-based scoring boosts selected interests, saved, shared, visited, and opened signals', () => {
  const textQuotes = QUOTES_DATA.filter((q) => !q.src);
  const patienceSample = textQuotes.filter((q) => q.category === 'صبر');
  const wisdomSample = textQuotes.filter((q) => q.category === 'حكمة');
  assert.ok(patienceSample.length >= 2 && wisdomSample.length >= 2);

  const result = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: {
      ...DEFAULT_RECOMMENDATION_SETTINGS,
      selectedInterests: ['صبر'],
    },
    signals: {
      categoryVisits: { صبر: 6, حكمة: 4 },
      sharedQuoteIds: [patienceSample[0].id],
      openedQuoteIds: [wisdomSample[0].id],
      recentShownIds: [],
    },
    likedIds: [patienceSample[0].id],
    seenQuoteIds: [patienceSample[0].id],
    hiddenQuoteIds: [],
    limit: 6,
    textOnly: true,
  });

  assert.equal(result.mode, 'personalized');
  assert.equal(result.hasActiveSignals, true);
  assert.ok(result.topCategories.includes('صبر'));
  const unseenPatience = patienceSample[1];
  const score = result.scores[unseenPatience.id];
  assert.ok(score.interestBoost > 0);
  assert.ok(score.savedAffinity > 0);
  assert.ok(score.sharedAffinity > 0);
  assert.ok(score.visitAffinity > 0);
});

test('hidden messages are always excluded across all modes and repeated hides lower category rank', () => {
  const textQuotes = QUOTES_DATA.filter((q) => !q.src);
  const targetCatQuotes = textQuotes.filter((q) => q.category === 'نجاح');
  const hiddenIds = targetCatQuotes.slice(0, 2).map((q) => q.id);

  for (const modePatch of [
    { enabled: true, randomDiscoveryMode: false },
    { enabled: true, randomDiscoveryMode: true },
    { enabled: false, randomDiscoveryMode: false },
  ]) {
    const res = getRecommendedQuotes({
      quotes: QUOTES_DATA,
      settings: { ...DEFAULT_RECOMMENDATION_SETTINGS, ...modePatch },
      signals: { ...EMPTY_RECOMMENDATION_SIGNALS, categoryVisits: { نجاح: 1 } },
      likedIds: [],
      seenQuoteIds: [],
      hiddenQuoteIds: hiddenIds,
      limit: 40,
      textOnly: true,
    });
    for (const id of hiddenIds) {
      assert.equal(
        res.items.some((q) => q.id === id),
        false,
        `Hidden quote ${id} must never appear`
      );
    }
    if (modePatch.enabled && !modePatch.randomDiscoveryMode) {
      const remainingSuccess = targetCatQuotes[2];
      if (remainingSuccess) {
        assert.ok(
          res.scores[remainingSuccess.id].hiddenCategoryPenalty < 0,
          'Category with >=2 hidden quotes should receive a gentle negative penalty'
        );
      }
    }
  }
});

test('avoids recently shown messages when alternatives exist and falls back gracefully otherwise', () => {
  const textQuotes = QUOTES_DATA.filter((q) => !q.src);
  const recentlyShown = textQuotes.slice(0, 8).map((q) => q.id);

  const res = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: { ...DEFAULT_RECOMMENDATION_SETTINGS },
    signals: { ...EMPTY_RECOMMENDATION_SIGNALS, recentShownIds: recentlyShown },
    likedIds: [],
    seenQuoteIds: [],
    hiddenQuoteIds: [],
    limit: 4,
    textOnly: true,
  });

  for (const item of res.items) {
    assert.equal(recentlyShown.includes(item.id), false, 'Should avoid recently shown items');
  }

  // Fallback when pool <= limit
  const tinyPool = textQuotes.slice(0, 3);
  const fallbackRes = getRecommendedQuotes({
    quotes: tinyPool,
    settings: { ...DEFAULT_RECOMMENDATION_SETTINGS },
    signals: { ...EMPTY_RECOMMENDATION_SIGNALS, recentShownIds: tinyPool.map((q) => q.id) },
    likedIds: [],
    seenQuoteIds: [],
    hiddenQuoteIds: [],
    limit: 3,
    textOnly: true,
  });
  assert.equal(fallbackRes.items.length, 3);
});

test('prioritizes unread content and enforces category diversity', () => {
  const textQuotes = QUOTES_DATA.filter((q) => !q.src);
  const calmQuotes = textQuotes.filter((q) => q.category === 'طمأنينة');
  assert.ok(calmQuotes.length >= 2);
  const readId = calmQuotes[0].id;
  const unreadId = calmQuotes[1].id;

  const res = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: { ...DEFAULT_RECOMMENDATION_SETTINGS, selectedInterests: ['طمأنينة'] },
    signals: { ...EMPTY_RECOMMENDATION_SIGNALS },
    likedIds: [],
    seenQuoteIds: [readId],
    hiddenQuoteIds: [],
    limit: 4,
    textOnly: true,
  });

  assert.ok(
    res.scores[unreadId].total > res.scores[readId].total,
    'Unread message in the same category should outscore an already-seen one'
  );

  // Even with strong affinity for a single category, 4 picks should remain diverse
  const maxSameCat = Math.max(
    ...Array.from(
      res.items.reduce((map, q) => map.set(q.category, (map.get(q.category) || 0) + 1), new Map<string, number>()).values()
    )
  );
  assert.ok(maxSameCat <= 2, 'Diversity re-ranker must prevent excessive repetition of one category');
});

test('disabling personalization ignores interaction signals and random discovery mode shuffles', () => {
  const textQuotes = QUOTES_DATA.filter((q) => !q.src);
  const likedId = textQuotes[0].id;

  const disabledRes = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: {
      ...DEFAULT_RECOMMENDATION_SETTINGS,
      enabled: false,
      selectedInterests: ['صبر'],
    },
    signals: {
      categoryVisits: { صبر: 10 },
      sharedQuoteIds: [likedId],
      openedQuoteIds: [],
      recentShownIds: [],
    },
    likedIds: [likedId],
    seenQuoteIds: [],
    hiddenQuoteIds: [],
    limit: 4,
    textOnly: true,
  });
  assert.equal(disabledRes.mode, 'disabled');
  assert.deepEqual(disabledRes.topCategories, []);

  const randomA = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: { ...DEFAULT_RECOMMENDATION_SETTINGS, randomDiscoveryMode: true },
    signals: { ...EMPTY_RECOMMENDATION_SIGNALS },
    likedIds: [],
    seenQuoteIds: [],
    hiddenQuoteIds: [],
    limit: 4,
    refreshSeed: 1,
    textOnly: true,
  });
  const randomB = getRecommendedQuotes({
    quotes: QUOTES_DATA,
    settings: { ...DEFAULT_RECOMMENDATION_SETTINGS, randomDiscoveryMode: true },
    signals: { ...EMPTY_RECOMMENDATION_SIGNALS },
    likedIds: [],
    seenQuoteIds: [],
    hiddenQuoteIds: [],
    limit: 4,
    refreshSeed: 99,
    textOnly: true,
  });
  assert.equal(randomA.mode, 'random');
  assert.notDeepEqual(
    randomA.items.map((q) => q.id),
    randomB.items.map((q) => q.id)
  );
});

test('parsers and signal helpers validate corrupted inputs safely', () => {
  const parsedSettings = parseRecommendationSettings({
    enabled: 'invalid',
    selectedInterests: ['صبر', 'fake', 'صبر'],
    preferredLength: 'huge',
    randomDiscoveryMode: true,
  });
  assert.equal(parsedSettings.enabled, true);
  assert.deepEqual(parsedSettings.selectedInterests, ['صبر']);
  assert.equal(parsedSettings.preferredLength, 'any');
  assert.equal(parsedSettings.randomDiscoveryMode, true);

  const parsedSignals = parseRecommendationSignals({
    categoryVisits: { حكمة: 3.9, invalid: 10, صبر: -2 },
    sharedQuoteIds: ['q1', '', 'q1', 'q2'],
  });
  assert.deepEqual(parsedSignals.categoryVisits, { حكمة: 3 });
  assert.deepEqual(parsedSignals.sharedQuoteIds, ['q1', 'q2']);

  assert.deepEqual(prependUniqueId(['b', 'a', 'c'], 'a', 3), ['a', 'b', 'c']);
  assert.deepEqual(incrementCategoryVisit({ تفاؤل: 1 }, 'تفاؤل'), { تفاؤل: 2 });
});
