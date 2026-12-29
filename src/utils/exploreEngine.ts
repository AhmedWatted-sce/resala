import { QuoteCategory, QuoteItem } from '../types';
import { visibleArabicLength } from './cardLayout';

export type ExploreCategoryId =
  | 'all'
  | 'تفاؤل'
  | 'طمأنينة'
  | 'نجاح'
  | 'صبر'
  | 'حياة'
  | 'حب'
  | 'حكمة'
  | 'أدعية'
  | 'آيات قرآنية'
  | 'أحاديث نبوية'
  | 'امتنان'
  | 'تطوير الذات'
  | 'صداقة'
  | 'عائلة'
  | 'صباحيات'
  | 'مسائيات'
  | 'دراسة'
  | 'تحفيز'
  | 'مناسبات'
  | 'اقتباسات أدبية';

export type DiscoverySectionId =
  | 'daily'
  | 'recommended'
  | 'recent'
  | 'short'
  | 'deep'
  | 'unread'
  | 'random';

export type SearchFieldScope = 'all' | 'text' | 'author' | 'category' | 'source' | 'tags';

export type MessageLengthFilter = 'all' | 'short' | 'medium' | 'deep';

export type MessageFormatFilter = 'all' | 'text' | 'print';

export interface ExploreCategoryDef {
  id: ExploreCategoryId;
  label: string;
  description: string;
  group: 'core' | 'thematic';
  directCategory?: QuoteCategory;
  /** Real Arabic keywords checked against normalized text/title/source/tags (zero fabrication) */
  matchTerms?: string[];
  matchSourceTerms?: string[];
  matchTags?: string[];
  /** Accent tint token (CSS variable friendly — adapts harmoniously across all 7 themes) */
  iconName: string;
}

export const EXPLORE_RECENT_SEARCHES_KEY = 'risala_explore_recent_searches_v1';

/**
 * Enhanced Arabic spelling normalization & diacritic stripping for search ONLY.
 * Original vocalized quote text is ALWAYS preserved for display and copying.
 */
export function normalizeArabicSearch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD]/g, '') // diacritics, tatweel, ayah mark
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[.,،؛:!?؟«»"'()[\]{}–—·۝]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const EXPLORE_CATEGORIES: ExploreCategoryDef[] = [
  // 8 Core Categories
  {
    id: 'تفاؤل',
    label: 'تفاؤل',
    description: 'رسائل أمل وبشائر تفتح الأفق',
    group: 'core',
    directCategory: 'تفاؤل',
    iconName: 'sunrise',
  },
  {
    id: 'طمأنينة',
    label: 'طمأنينة',
    description: 'كلمات للسكينة وهدوء القلب',
    group: 'core',
    directCategory: 'طمأنينة',
    iconName: 'feather',
  },
  {
    id: 'نجاح',
    label: 'نجاح',
    description: 'ثبات وإتقان وخطوات واثقة',
    group: 'core',
    directCategory: 'نجاح',
    iconName: 'target',
  },
  {
    id: 'صبر',
    label: 'صبر',
    description: 'تمهّل ويقين وحسن انتظار',
    group: 'core',
    directCategory: 'صبر',
    iconName: 'hourglass',
  },
  {
    id: 'حياة',
    label: 'حياة',
    description: 'بساطة وحضور وتأملات يومية',
    group: 'core',
    directCategory: 'حياة',
    iconName: 'compass',
  },
  {
    id: 'حب',
    label: 'حب',
    description: 'مودة صادقة ووفاء ولطف',
    group: 'core',
    directCategory: 'حب',
    iconName: 'heart',
  },
  {
    id: 'حكمة',
    label: 'حكمة',
    description: 'بصيرة وتجارب وموجز القول',
    group: 'core',
    directCategory: 'حكمة',
    iconName: 'book-open',
  },
  {
    id: 'أدعية',
    label: 'أدعية',
    description: 'مناجاة وأدعية مأثورة مباركة',
    group: 'core',
    directCategory: 'أدعية',
    iconName: 'sparkles',
  },

  // 12 Requested Thematic Discovery Categories (strictly matched against REAL existing library data)
  {
    id: 'آيات قرآنية',
    label: 'آيات قرآنية',
    description: 'الآيات الكريمة الموجودة بالمكتبة',
    group: 'thematic',
    matchSourceTerms: ['سوره', 'الآي', 'الايه', 'الآيتان'],
    matchTags: ['قران'],
    iconName: 'book-marked',
  },
  {
    id: 'أحاديث نبوية',
    label: 'أحاديث نبوية',
    description: 'المعاني والأدعية النبوية المأثورة',
    group: 'thematic',
    matchSourceTerms: ['حديث', 'نبوي'],
    iconName: 'scroll-text',
  },
  {
    id: 'امتنان',
    label: 'امتنان',
    description: 'رضا وشكر وقيمة النعم البسيطة',
    group: 'thematic',
    matchTags: ['امتنان', 'رضا', 'بركه', 'عافيه', 'قناعه'],
    matchTerms: ['امتنان', 'الرضا', 'نعم', 'بركه', 'قناعه', 'ابسطها'],
    iconName: 'flower',
  },
  {
    id: 'تطوير الذات',
    label: 'تطوير الذات',
    description: 'انضباط ووعي وبناء العادات',
    group: 'thematic',
    matchTags: ['تطور', 'انضباط', 'استمراريه', 'وعي', 'تركيز', 'مبادره', 'تعلم', 'هدف', 'اهداف'],
    matchTerms: ['تطور', 'تعلم', 'الانضباط', 'استمراريه', 'انجاز', 'قارن نفسك'],
    iconName: 'trending-up',
  },
  {
    id: 'صداقة',
    label: 'صداقة',
    description: 'الرفقة الطيبة والسند والوفاء',
    group: 'thematic',
    matchTags: ['رفقه', 'سند', 'وفاء', 'علاقات'],
    matchTerms: ['رفيق', 'رفقه', 'صحبه', 'رافقك', 'سند'],
    iconName: 'users',
  },
  {
    id: 'عائلة',
    label: 'عائلة',
    description: 'المودة والدعاء في الغياب واللطف',
    group: 'thematic',
    matchTags: ['موده', 'احترام', 'لطف', 'دعاء', 'محبه', 'وقار'],
    matchTerms: ['احببته', 'القلوب', 'موده', 'كرامه', 'دعائك'],
    iconName: 'home',
  },
  {
    id: 'صباحيات',
    label: 'صباحيات',
    description: 'رسائل الفجر وبدايات النهار',
    group: 'thematic',
    matchTags: ['صباح', 'فجر', 'بدايه', 'بدايات'],
    matchSourceTerms: ['صباحيه'],
    matchTerms: ['صباح', 'الفجر', 'بدايه اليوم', 'بدايه'],
    iconName: 'sun',
  },
  {
    id: 'مسائيات',
    label: 'مسائيات',
    description: 'هدوء الليل واستراحة المساء',
    group: 'thematic',
    matchTags: ['مساء', 'هدوء', 'سكينه', 'سلام'],
    matchTerms: ['مساء', 'الليل', 'الهدوء', 'سكون'],
    iconName: 'moon',
  },
  {
    id: 'دراسة',
    label: 'دراسة',
    description: 'صفاء الذهن والوقت والإتقان',
    group: 'thematic',
    matchTags: ['تعلم', 'تركيز', 'اتقان', 'فكر', 'وقت', 'اهداف'],
    matchTerms: ['تعلم', 'اتقان', 'صفاء ذهنك', 'فكرتك', 'الوقت'],
    iconName: 'graduation-cap',
  },
  {
    id: 'تحفيز',
    label: 'تحفيز',
    description: 'همة عالية ومبادرة وإصرار',
    group: 'thematic',
    matchTags: ['همه', 'مبادره', 'انجاز', 'قوه', 'ثبات', 'اصرار', 'استمراريه'],
    matchTerms: ['الهمه', 'اصرار', 'تستاخر', 'الخطوه الاولي', 'انجاز', 'بالممارسه'],
    iconName: 'flame',
  },
  {
    id: 'مناسبات',
    label: 'مناسبات',
    description: 'أدعية الجمعة وأيام الخير المباركة',
    group: 'thematic',
    matchTags: ['جمعه'],
    matchSourceTerms: ['الجمعه'],
    matchTerms: ['الجمعه', 'اليوم المبارك', 'بدايه اليوم'],
    iconName: 'calendar',
  },
  {
    id: 'اقتباسات أدبية',
    label: 'اقتباسات أدبية',
    description: 'الأقوال المأثورة والحكم العربية',
    group: 'thematic',
    matchSourceTerms: ['قول ماثور', 'حكمه عربيه', 'حكمه ماثوره', 'حكمه هادئه', 'حكمه عمليه'],
    iconName: 'quote',
  },
];

export const CORE_EXPLORE_CATEGORIES = EXPLORE_CATEGORIES.filter((c) => c.group === 'core');
export const THEMATIC_EXPLORE_CATEGORIES = EXPLORE_CATEGORIES.filter((c) => c.group === 'thematic');

/** Classify real message length using diacritic-stripped visible Arabic character count */
export function getExploreLengthBucket(quote: QuoteItem): Exclude<MessageLengthFilter, 'all'> {
  const len = visibleArabicLength(quote.text);
  if (len <= 55) return 'short';
  if (len <= 85) return 'medium';
  return 'deep';
}

export function getExploreLengthLabel(bucket: Exclude<MessageLengthFilter, 'all'>): string {
  if (bucket === 'short') return 'قصيرة';
  if (bucket === 'medium') return 'متوسطة';
  return 'عميقة';
}

/** Check whether a real quote matches an Explore category definition */
export function matchesExploreCategory(
  quote: QuoteItem,
  categoryId: ExploreCategoryId
): boolean {
  if (categoryId === 'all') return true;
  const def = EXPLORE_CATEGORIES.find((c) => c.id === categoryId);
  if (!def) return true;

  if (def.directCategory) {
    return quote.category === def.directCategory;
  }

  const normSource = normalizeArabicSearch(quote.sourceRef || '');
  const normTags = quote.tags.map((t) => normalizeArabicSearch(t));
  const normText = normalizeArabicSearch(`${quote.title} ${quote.text}`);

  if (
    def.matchSourceTerms?.some((term) => normSource.includes(normalizeArabicSearch(term)))
  ) {
    return true;
  }

  if (
    def.matchTags?.some((tag) => {
      const nt = normalizeArabicSearch(tag);
      return normTags.some((qt) => qt === nt || qt.includes(nt));
    })
  ) {
    return true;
  }

  if (
    def.matchTerms?.some((term) => normText.includes(normalizeArabicSearch(term)))
  ) {
    return true;
  }

  return false;
}

/** Match a quote against a normalized search query inside the selected field scope */
export function matchesAdvancedSearch(
  quote: QuoteItem,
  query: string,
  scope: SearchFieldScope = 'all'
): boolean {
  const normQ = normalizeArabicSearch(query);
  if (!normQ) return true;

  const fields: Record<Exclude<SearchFieldScope, 'all'>, string> = {
    text: normalizeArabicSearch(`${quote.title} ${quote.text}`),
    author: normalizeArabicSearch(quote.author || ''),
    category: normalizeArabicSearch(quote.category),
    source: normalizeArabicSearch(quote.sourceRef || ''),
    tags: normalizeArabicSearch(quote.tags.join(' ')),
  };

  if (scope !== 'all') {
    return fields[scope].includes(normQ);
  }

  return (
    fields.text.includes(normQ) ||
    fields.author.includes(normQ) ||
    fields.category.includes(normQ) ||
    fields.source.includes(normQ) ||
    fields.tags.includes(normQ)
  );
}

/** Unified Explore filter pipeline */
export function filterExploreQuotes(params: {
  quotes: QuoteItem[];
  hiddenQuoteIds: string[];
  categoryId: ExploreCategoryId;
  query: string;
  scope: SearchFieldScope;
  lengthFilter: MessageLengthFilter;
  formatFilter: MessageFormatFilter;
}): QuoteItem[] {
  const { quotes, hiddenQuoteIds, categoryId, query, scope, lengthFilter, formatFilter } = params;
  const hiddenSet = new Set(hiddenQuoteIds);

  return quotes.filter((q) => {
    if (hiddenSet.has(q.id)) return false;
    if (formatFilter === 'text' && q.src) return false;
    if (formatFilter === 'print' && !q.src) return false;
    if (!matchesExploreCategory(q, categoryId)) return false;
    if (lengthFilter !== 'all') {
      // Curated photo prints only have a short title caption; keep them visible when browsing 'all'
      if (q.src) return false;
      if (getExploreLengthBucket(q) !== lengthFilter) return false;
    }
    return matchesAdvancedSearch(q, query, scope);
  });
}

/** Compute dynamic, factual category counts from real data */
export function computeCategoryCounts(
  quotes: QuoteItem[],
  hiddenQuoteIds: string[]
): Record<ExploreCategoryId, number> {
  const hiddenSet = new Set(hiddenQuoteIds);
  const visible = quotes.filter((q) => !hiddenSet.has(q.id));
  const counts = {} as Record<ExploreCategoryId, number>;
  counts.all = visible.length;
  for (const cat of EXPLORE_CATEGORIES) {
    counts[cat.id] = visible.filter((q) => matchesExploreCategory(q, cat.id)).length;
  }
  return counts;
}

/**
 * Build dynamic real search suggestions derived directly from real quotes
 * (categories, tags, and sources — zero invented entries).
 */
export function buildSearchSuggestions(
  quotes: QuoteItem[],
  query: string,
  limit = 6
): string[] {
  const candidates = new Map<string, number>();
  const bump = (raw: string | undefined, weight: number) => {
    const clean = (raw || '').trim();
    if (!clean || clean.length < 2) return;
    candidates.set(clean, (candidates.get(clean) || 0) + weight);
  };

  for (const q of quotes) {
    bump(q.category, 3);
    if (q.author) bump(q.author, 4);
    if (q.sourceRef && q.sourceRef !== 'مجموعة التأسيس المصوّرة') {
      bump(q.sourceRef, 2);
    }
    for (const tag of q.tags) {
      if (tag !== 'بطاقة مصورة' && tag !== 'مجموعة التأسيس') {
        bump(tag, 1);
      }
    }
  }

  const normQ = normalizeArabicSearch(query);
  const sorted = Array.from(candidates.entries())
    .filter(([label]) => {
      if (!normQ) return true;
      return normalizeArabicSearch(label).includes(normQ);
    })
    .sort((a, b) => b[1] - a[1]);

  return sorted.slice(0, limit).map(([label]) => label);
}

/** Manage recent search history list (deduplicated, newest first, max 6) */
export function pushRecentSearch(existing: string[], term: string, max = 6): string[] {
  const clean = term.trim();
  if (!clean) return existing;
  const norm = normalizeArabicSearch(clean);
  if (!norm) return existing;
  const filtered = existing.filter((item) => normalizeArabicSearch(item) !== norm);
  return [clean, ...filtered].slice(0, max);
}

/** Build the 7 real discovery sections strictly from existing app data & state */
export function buildDiscoverySections(params: {
  quotes: QuoteItem[];
  dailyQuoteId: string;
  likedIds: string[];
  seenQuoteIds: string[];
  hiddenQuoteIds: string[];
}): {
  dailyPicks: QuoteItem[];
  recommended: QuoteItem[];
  recentlyAdded: QuoteItem[];
  shortQuotes: QuoteItem[];
  deepQuotes: QuoteItem[];
  unreadQuotes: QuoteItem[];
  hasPersonalizationSignal: boolean;
} {
  const { quotes, dailyQuoteId, likedIds, seenQuoteIds, hiddenQuoteIds } = params;
  const hiddenSet = new Set(hiddenQuoteIds);
  const seenSet = new Set(seenQuoteIds);
  const likedSet = new Set(likedIds);

  const visible = quotes.filter((q) => !hiddenSet.has(q.id));
  const textOnly = visible.filter((q) => !q.src);

  // 1. اختيارات اليوم — daily anchor + 3 companion real text messages
  const dailyIdx = textOnly.findIndex((q) => q.id === dailyQuoteId);
  const dailyPicks: QuoteItem[] = [];
  if (dailyIdx >= 0) {
    for (let i = 0; i < Math.min(4, textOnly.length); i++) {
      dailyPicks.push(textOnly[(dailyIdx + i * 7) % textOnly.length]);
    }
  } else {
    dailyPicks.push(...textOnly.slice(0, 4));
  }

  // 2. مقترحة لك — real affinity from user's liked/seen categories (unseen preferred)
  const affinityScores = new Map<QuoteCategory, number>();
  for (const q of visible) {
    if (likedSet.has(q.id)) {
      affinityScores.set(q.category, (affinityScores.get(q.category) || 0) + 3);
    } else if (seenSet.has(q.id)) {
      affinityScores.set(q.category, (affinityScores.get(q.category) || 0) + 1);
    }
  }
  const hasPersonalizationSignal = likedIds.length > 0 || seenQuoteIds.length > 0;
  const dailyPickIds = new Set(dailyPicks.map((q) => q.id));

  const recommended = [...textOnly]
    .filter((q) => !dailyPickIds.has(q.id) && !likedSet.has(q.id))
    .sort((a, b) => {
      const aUnseen = seenSet.has(a.id) ? 0 : 2;
      const bUnseen = seenSet.has(b.id) ? 0 : 2;
      const aAff = affinityScores.get(a.category) || 0;
      const bAff = affinityScores.get(b.category) || 0;
      return bAff + bUnseen - (aAff + aUnseen);
    })
    .slice(0, 4);

  // 3. أضيفت حديثًا — latest text-native entries in the curated collection (no fake dates)
  const recentlyAdded = [...textOnly].reverse().slice(0, 4);

  // 4. رسائل قصيرة — visibleArabicLength <= 55
  const shortQuotes = textOnly
    .filter((q) => getExploreLengthBucket(q) === 'short')
    .slice(0, 6);

  // 5. رسائل عميقة — visibleArabicLength > 85
  const deepQuotes = textOnly
    .filter((q) => getExploreLengthBucket(q) === 'deep')
    .slice(0, 6);

  // 6. رسائل لم تقرأها بعد — strictly live !seenSet.has(id)
  const unreadQuotes = textOnly.filter((q) => !seenSet.has(q.id)).slice(0, 6);

  return {
    dailyPicks,
    recommended,
    recentlyAdded,
    shortQuotes,
    deepQuotes,
    unreadQuotes,
    hasPersonalizationSignal,
  };
}

/** Pick a random message avoiding the current ID when alternatives exist */
export function pickRandomQuote(
  quotes: QuoteItem[],
  excludeId?: string | null,
  rng: () => number = Math.random
): QuoteItem | null {
  if (quotes.length === 0) return null;
  if (quotes.length === 1) return quotes[0];
  const pool = excludeId ? quotes.filter((q) => q.id !== excludeId) : quotes;
  const target = pool.length > 0 ? pool : quotes;
  const idx = Math.floor(rng() * target.length);
  return target[Math.min(target.length - 1, Math.max(0, idx))];
}
