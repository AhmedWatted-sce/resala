import {
  PreferredMessageLength,
  QuoteCategory,
  QuoteItem,
  RecommendationSettings,
  RecommendationSignals,
} from '../types';
import { visibleArabicLength } from './cardLayout';

export const RECOMMENDATION_SETTINGS_KEY = 'risala_recommendation_settings_v1';
export const RECOMMENDATION_SIGNALS_KEY = 'risala_recommendation_signals_v1';

const VALID_CATEGORIES: QuoteCategory[] = [
  'تفاؤل',
  'طمأنينة',
  'نجاح',
  'صبر',
  'حياة',
  'حب',
  'حكمة',
  'أدعية',
];

const VALID_LENGTHS: PreferredMessageLength[] = ['any', 'short', 'medium', 'deep'];

export const DEFAULT_RECOMMENDATION_SETTINGS: RecommendationSettings = {
  enabled: true,
  selectedInterests: [],
  preferredLength: 'any',
  randomDiscoveryMode: false,
};

export const EMPTY_RECOMMENDATION_SIGNALS: RecommendationSignals = {
  categoryVisits: {},
  sharedQuoteIds: [],
  openedQuoteIds: [],
  recentShownIds: [],
};

/** Classify quote length using diacritic-stripped Arabic character count */
export function getRecommendationLengthBucket(
  quote: QuoteItem
): Exclude<PreferredMessageLength, 'any'> {
  const len = visibleArabicLength(quote.text);
  if (len <= 55) return 'short';
  if (len <= 85) return 'medium';
  return 'deep';
}

/** Safely parse persisted recommendation settings */
export function parseRecommendationSettings(raw: unknown): RecommendationSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_RECOMMENDATION_SETTINGS };
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : true;
  const randomDiscoveryMode =
    typeof obj.randomDiscoveryMode === 'boolean' ? obj.randomDiscoveryMode : false;
  const preferredLength = VALID_LENGTHS.includes(obj.preferredLength as PreferredMessageLength)
    ? (obj.preferredLength as PreferredMessageLength)
    : 'any';
  const selectedInterests = Array.isArray(obj.selectedInterests)
    ? Array.from(
        new Set(
          obj.selectedInterests.filter((c): c is QuoteCategory =>
            VALID_CATEGORIES.includes(c as QuoteCategory)
          )
        )
      )
    : [];

  return {
    enabled,
    selectedInterests,
    preferredLength,
    randomDiscoveryMode,
  };
}

/** Safely parse persisted recommendation interaction signals */
export function parseRecommendationSignals(raw: unknown): RecommendationSignals {
  if (!raw || typeof raw !== 'object') {
    return {
      categoryVisits: {},
      sharedQuoteIds: [],
      openedQuoteIds: [],
      recentShownIds: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  const categoryVisits: Partial<Record<QuoteCategory, number>> = {};
  if (obj.categoryVisits && typeof obj.categoryVisits === 'object') {
    for (const [k, v] of Object.entries(obj.categoryVisits as Record<string, unknown>)) {
      if (
        VALID_CATEGORIES.includes(k as QuoteCategory) &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v > 0
      ) {
        categoryVisits[k as QuoteCategory] = Math.floor(v);
      }
    }
  }
  const cleanIdList = (val: unknown, max: number): string[] =>
    Array.isArray(val)
      ? Array.from(new Set(val.filter((id): id is string => typeof id === 'string' && id.length > 0))).slice(0, max)
      : [];

  return {
    categoryVisits,
    sharedQuoteIds: cleanIdList(obj.sharedQuoteIds, 120),
    openedQuoteIds: cleanIdList(obj.openedQuoteIds, 160),
    recentShownIds: cleanIdList(obj.recentShownIds, 40),
  };
}

/** Stable deterministic hash in [0, 1) used for reproducible tie-breaking & shuffles */
function seededUnitHash(id: string, seed: number): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export interface RecommendationScoreBreakdown {
  quoteId: string;
  total: number;
  interestBoost: number;
  savedAffinity: number;
  sharedAffinity: number;
  visitAffinity: number;
  openedAffinity: number;
  readingBoost: number;
  lengthMatch: number;
  hiddenCategoryPenalty: number;
  recentPenalty: number;
}

export interface RecommendationResult {
  items: QuoteItem[];
  scores: Record<string, RecommendationScoreBreakdown>;
  mode: 'personalized' | 'random' | 'disabled' | 'starter';
  hasActiveSignals: boolean;
  topCategories: QuoteCategory[];
}

/**
 * Pure local rule-based recommendation engine.
 * - Never reads private journal entries or reflections.
 * - Never infers mood or psychological conditions.
 * - Never calls external APIs or AI services.
 */
export function getRecommendedQuotes(params: {
  quotes: QuoteItem[];
  settings: RecommendationSettings;
  signals: RecommendationSignals;
  likedIds: string[];
  seenQuoteIds: string[];
  hiddenQuoteIds: string[];
  excludeIds?: string[];
  limit?: number;
  refreshSeed?: number;
  textOnly?: boolean;
}): RecommendationResult {
  const {
    quotes,
    settings,
    signals,
    likedIds,
    seenQuoteIds,
    hiddenQuoteIds,
    excludeIds = [],
    limit = 4,
    refreshSeed = 0,
    textOnly = true,
  } = params;

  const hiddenSet = new Set(hiddenQuoteIds);
  const excludeSet = new Set(excludeIds);
  const seenSet = new Set(seenQuoteIds);
  const likedSet = new Set(likedIds);
  const sharedSet = new Set(signals.sharedQuoteIds);
  const openedSet = new Set(signals.openedQuoteIds);
  const recentSet = new Set(signals.recentShownIds);
  const interestSet = new Set(settings.selectedInterests);

  // Hard exclusion: hidden messages are ALWAYS removed across every mode
  const baseCandidates = quotes.filter((q) => {
    if (hiddenSet.has(q.id)) return false;
    if (excludeSet.has(q.id)) return false;
    if (textOnly && q.src) return false;
    return true;
  });

  if (baseCandidates.length === 0) {
    return {
      items: [],
      scores: {},
      mode: !settings.enabled ? 'disabled' : settings.randomDiscoveryMode ? 'random' : 'starter',
      hasActiveSignals: false,
      topCategories: [],
    };
  }

  // Filter out recently shown items ONLY when enough unseen/fresh alternatives exist
  const nonRecentPool = baseCandidates.filter((q) => !recentSet.has(q.id));
  const useNonRecentOnly = nonRecentPool.length >= Math.min(limit, baseCandidates.length);
  const candidatePool = useNonRecentOnly ? nonRecentPool : baseCandidates;

  // Determine whether the user has any real interaction signals at all
  const visitEntries = Object.entries(signals.categoryVisits).filter(([, c]) => (c || 0) > 0);
  const hasActiveSignals =
    settings.selectedInterests.length > 0 ||
    settings.preferredLength !== 'any' ||
    likedIds.length > 0 ||
    signals.sharedQuoteIds.length > 0 ||
    signals.openedQuoteIds.length > 0 ||
    visitEntries.length > 0 ||
    seenQuoteIds.length > 0 ||
    hiddenQuoteIds.length > 0;

  // Mode 1: Optional Random Discovery Mode (diverse random shuffle, hides excluded)
  if (settings.randomDiscoveryMode) {
    const shuffled = [...candidatePool].sort(
      (a, b) => seededUnitHash(b.id, refreshSeed + 17) - seededUnitHash(a.id, refreshSeed + 17)
    );
    const items = applyCategoryDiversity(
      shuffled.map((q) => ({ quote: q, score: seededUnitHash(q.id, refreshSeed + 31) })),
      limit,
      0.75
    );
    return {
      items,
      scores: {},
      mode: 'random',
      hasActiveSignals,
      topCategories: [],
    };
  }

  // Mode 2: Personalization completely disabled (balanced, diverse, neutral picks)
  if (!settings.enabled) {
    const neutralScored = candidatePool.map((q) => {
      const tie = seededUnitHash(q.id, refreshSeed + 7) * 0.4;
      const unreadTinyBoost = seenSet.has(q.id) ? 0 : 0.35;
      return { quote: q, score: unreadTinyBoost + tie };
    });
    const items = applyCategoryDiversity(neutralScored, limit, 2.0);
    return {
      items,
      scores: {},
      mode: 'disabled',
      hasActiveSignals,
      topCategories: [],
    };
  }

  // Mode 3: Starter mode for brand-new users with zero interaction history
  if (!hasActiveSignals) {
    const starterScored = candidatePool.map((q) => ({
      quote: q,
      score: 1 + seededUnitHash(q.id, refreshSeed + 3),
    }));
    const items = applyCategoryDiversity(starterScored, limit, 3.0);
    return {
      items,
      scores: {},
      mode: 'starter',
      hasActiveSignals: false,
      topCategories: [],
    };
  }

  // Build rule-based category & tag affinity tables from optional local signals
  const quoteById = new Map(quotes.map((q) => [q.id, q]));
  const likedCatCount = new Map<QuoteCategory, number>();
  const likedTagCount = new Map<string, number>();
  const sharedCatCount = new Map<QuoteCategory, number>();
  const openedCatCount = new Map<QuoteCategory, number>();
  const seenCatCount = new Map<QuoteCategory, number>();
  const hiddenCatCount = new Map<QuoteCategory, number>();

  for (const id of likedIds) {
    const q = quoteById.get(id);
    if (!q) continue;
    likedCatCount.set(q.category, (likedCatCount.get(q.category) || 0) + 1);
    for (const tag of q.tags) {
      if (tag !== 'بطاقة مصورة' && tag !== 'مجموعة التأسيس') {
        likedTagCount.set(tag, (likedTagCount.get(tag) || 0) + 1);
      }
    }
  }
  for (const id of signals.sharedQuoteIds) {
    const q = quoteById.get(id);
    if (q) sharedCatCount.set(q.category, (sharedCatCount.get(q.category) || 0) + 1);
  }
  for (const id of signals.openedQuoteIds) {
    const q = quoteById.get(id);
    if (q) openedCatCount.set(q.category, (openedCatCount.get(q.category) || 0) + 1);
  }
  for (const id of seenQuoteIds) {
    const q = quoteById.get(id);
    if (q) seenCatCount.set(q.category, (seenCatCount.get(q.category) || 0) + 1);
  }
  for (const id of hiddenQuoteIds) {
    const q = quoteById.get(id);
    if (q) hiddenCatCount.set(q.category, (hiddenCatCount.get(q.category) || 0) + 1);
  }

  // Score every candidate transparently
  const scores: Record<string, RecommendationScoreBreakdown> = {};
  const categoryStrength = new Map<QuoteCategory, number>();

  const scored = candidatePool.map((q) => {
    const interestBoost = interestSet.has(q.category) ? 3.5 : 0;

    const likedCat = likedCatCount.get(q.category) || 0;
    let tagOverlap = 0;
    for (const t of q.tags) {
      if (likedTagCount.has(t)) tagOverlap += Math.min(2, likedTagCount.get(t) || 0);
    }
    const savedAffinity = Math.min(6.6, likedCat * 2.2) + Math.min(2.4, tagOverlap * 0.8);

    const sharedCat = sharedCatCount.get(q.category) || 0;
    const sharedAffinity = Math.min(5.6, sharedCat * 2.8) + (sharedSet.has(q.id) ? -2.0 : 0);

    const visits = signals.categoryVisits[q.category] || 0;
    const visitAffinity = visits > 0 ? Math.min(4.0, Math.log1p(visits) * 1.4) : 0;

    const openedCat = openedCatCount.get(q.category) || 0;
    const openedAffinity = Math.min(2.7, openedCat * 0.9) + (openedSet.has(q.id) ? -1.8 : 0);

    const seenCat = seenCatCount.get(q.category) || 0;
    const unreadBonus = seenSet.has(q.id) ? -0.4 : 2.6;
    const likedSelfPenalty = likedSet.has(q.id) ? -3.0 : 0;
    const readingBoost = Math.min(1.4, seenCat * 0.35) + unreadBonus + likedSelfPenalty;

    let lengthMatch = 0;
    if (settings.preferredLength !== 'any' && !q.src) {
      const bucket = getRecommendationLengthBucket(q);
      lengthMatch = bucket === settings.preferredLength ? 2.4 : -0.8;
    }

    const hiddenCount = hiddenCatCount.get(q.category) || 0;
    const hiddenCategoryPenalty = hiddenCount >= 2 ? -Math.min(3.6, hiddenCount * 1.2) : 0;

    const recentPenalty = recentSet.has(q.id) ? -5.0 : 0;
    const tie = seededUnitHash(q.id, refreshSeed) * 0.5;

    const total =
      interestBoost +
      savedAffinity +
      sharedAffinity +
      visitAffinity +
      openedAffinity +
      readingBoost +
      lengthMatch +
      hiddenCategoryPenalty +
      recentPenalty +
      tie;

    scores[q.id] = {
      quoteId: q.id,
      total,
      interestBoost,
      savedAffinity,
      sharedAffinity,
      visitAffinity,
      openedAffinity,
      readingBoost,
      lengthMatch,
      hiddenCategoryPenalty,
      recentPenalty,
    };

    const catScore = interestBoost + Math.min(6.6, likedCat * 2.2) + Math.min(5.6, sharedCat * 2.8) + visitAffinity;
    if (catScore > (categoryStrength.get(q.category) || 0)) {
      categoryStrength.set(q.category, catScore);
    }

    return { quote: q, score: total };
  });

  // Diversity-aware greedy selection to prevent excessive category repetition
  const items = applyCategoryDiversity(scored, limit, 2.5);

  const topCategories = Array.from(categoryStrength.entries())
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat]) => cat);

  return {
    items,
    scores,
    mode: 'personalized',
    hasActiveSignals: true,
    topCategories,
  };
}

/**
 * Greedy diversity re-ranker: penalizes selecting multiple messages from the same
 * category in a row, while still allowing repeats only if the pool lacks variety.
 */
function applyCategoryDiversity(
  scored: { quote: QuoteItem; score: number }[],
  limit: number,
  repeatPenalty: number
): QuoteItem[] {
  const remaining = [...scored];
  const chosen: QuoteItem[] = [];
  const chosenCounts = new Map<QuoteCategory, number>();
  const target = Math.min(limit, remaining.length);

  for (let step = 0; step < target; step++) {
    let bestIdx = 0;
    let bestEffective = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      const alreadyCount = chosenCounts.get(candidate.quote.category) || 0;
      const noveltyBonus = alreadyCount === 0 ? 0.6 : 0;
      const effective = candidate.score + noveltyBonus - alreadyCount * repeatPenalty;
      if (effective > bestEffective) {
        bestEffective = effective;
        bestIdx = i;
      }
    }

    const picked = remaining.splice(bestIdx, 1)[0];
    chosen.push(picked.quote);
    chosenCounts.set(picked.quote.category, (chosenCounts.get(picked.quote.category) || 0) + 1);
  }

  return chosen;
}

/** Helper to push a unique ID to the front of a capped history list */
export function prependUniqueId(existing: string[], id: string, max: number): string[] {
  if (!id) return existing;
  return [id, ...existing.filter((item) => item !== id)].slice(0, max);
}

/** Helper to increment a category visit counter */
export function incrementCategoryVisit(
  existing: Partial<Record<QuoteCategory, number>>,
  category: QuoteCategory
): Partial<Record<QuoteCategory, number>> {
  return {
    ...existing,
    [category]: (existing[category] || 0) + 1,
  };
}
