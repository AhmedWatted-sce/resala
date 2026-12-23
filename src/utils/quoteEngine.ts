import {
  JournalEntry,
  QuoteCategory,
  QuoteItem,
  TimeCapsule,
} from '../types';

/** Normalize Arabic text for forgiving search (ignore tashkeel & unify alef/ya/taa marbuta) */
export function normalizeArabic(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // strip diacritics
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesQuoteQuery(quote: QuoteItem, query: string): boolean {
  const norm = normalizeArabic(query);
  if (!norm) return true;
  const haystack = normalizeArabic(
    [
      quote.text,
      quote.title,
      quote.author || '',
      quote.sourceRef || '',
      quote.category,
      ...quote.tags,
    ].join(' ')
  );
  return haystack.includes(norm);
}

/**
 * Filter & order quotes with smart anti-repetition:
 * - Excludes hidden quotes
 * - Always keeps daily quote first when browsing 'الكل' without active search
 * - Prioritizes unseen quotes over already-seen ones until full cycle completes
 */
export function buildFeedQuotes(params: {
  allQuotes: QuoteItem[];
  dailyQuoteId: string;
  selectedCategory: 'الكل' | QuoteCategory;
  searchQuery: string;
  seenQuoteIds: string[];
  hiddenQuoteIds: string[];
}): QuoteItem[] {
  const {
    allQuotes,
    dailyQuoteId,
    selectedCategory,
    searchQuery,
    seenQuoteIds,
    hiddenQuoteIds,
  } = params;

  const hiddenSet = new Set(hiddenQuoteIds);
  const seenSet = new Set(seenQuoteIds);

  const filtered = allQuotes.filter((q) => {
    if (hiddenSet.has(q.id)) return false;
    if (selectedCategory !== 'الكل' && q.category !== selectedCategory) return false;
    return matchesQuoteQuery(q, searchQuery);
  });

  if (searchQuery.trim()) {
    return filtered;
  }

  const daily = filtered.find((q) => q.id === dailyQuoteId);
  const rest = filtered.filter((q) => q.id !== dailyQuoteId);

  const unseen = rest.filter((q) => !seenSet.has(q.id));
  const seen = rest.filter((q) => seenSet.has(q.id));

  // If every item in the current category has been seen, keep natural order cleanly
  const orderedRest = unseen.length > 0 ? [...unseen, ...seen] : rest;
  return daily ? [daily, ...orderedRest] : orderedRest;
}

export function isCapsuleUnlocked(capsule: TimeCapsule, todayKey: string): boolean {
  return capsule.unlockAt <= todayKey;
}

export function daysUntilUnlock(unlockAt: string, todayKey: string): number {
  const a = new Date(`${unlockAt}T00:00:00`).getTime();
  const b = new Date(`${todayKey}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.ceil((a - b) / (1000 * 60 * 60 * 24)));
}

export interface MonthlySummary {
  monthKey: string;
  activeDaysCount: number;
  journalCount: number;
  creationsCount: number;
  savedCount: number;
  seenCount: number;
  topCategory: QuoteCategory | null;
}

/**
 * Calm, factual monthly recap — strictly NO mood or emotional tracking metrics.
 */
export function computeMonthlySummary(params: {
  monthKey: string; // YYYY-MM
  visitedDays: string[];
  journalEntries: JournalEntry[];
  creationsCount: number;
  likedIds: string[];
  seenQuoteIds: string[];
  allQuotes: QuoteItem[];
}): MonthlySummary {
  const {
    monthKey,
    visitedDays,
    journalEntries,
    creationsCount,
    likedIds,
    seenQuoteIds,
    allQuotes,
  } = params;

  const activeDaysCount = visitedDays.filter((d) => d.startsWith(monthKey)).length;
  const journalCount = journalEntries.filter((e) => e.entryDateKey.startsWith(monthKey)).length;

  const quoteMap = new Map(allQuotes.map((q) => [q.id, q]));
  const counts = new Map<QuoteCategory, number>();
  [...likedIds, ...seenQuoteIds].forEach((id) => {
    const q = quoteMap.get(id);
    if (!q) return;
    counts.set(q.category, (counts.get(q.category) || 0) + 1);
  });

  let topCategory: QuoteCategory | null = null;
  let max = 0;
  counts.forEach((val, key) => {
    if (val > max) {
      max = val;
      topCategory = key;
    }
  });

  return {
    monthKey,
    activeDaysCount,
    journalCount,
    creationsCount,
    savedCount: likedIds.length,
    seenCount: seenQuoteIds.length,
    topCategory,
  };
}
