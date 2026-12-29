import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  Compass,
  Copy,
  Feather,
  Flame,
  Flower2,
  GraduationCap,
  Heart,
  Home,
  Hourglass,
  Maximize2,
  Moon,
  NotebookPen,
  PenLine,
  Quote,
  RotateCcw,
  ScrollText,
  Search,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { getDailyQuoteIndex, QUOTES_DATA } from '../data/quotes';
import {
  QuoteCategory,
  QuoteItem,
  RecommendationSettings,
  RecommendationSignals,
  ReflectionNote,
  StudioRemixPayload,
} from '../types';
import { readStringArray } from '../utils/cardLayout';
import {
  getRecommendedQuotes,
} from '../utils/recommendationEngine';
import {
  buildDiscoverySections,
  buildSearchSuggestions,
  computeCategoryCounts,
  CORE_EXPLORE_CATEGORIES,
  EXPLORE_CATEGORIES,
  EXPLORE_RECENT_SEARCHES_KEY,
  ExploreCategoryDef,
  ExploreCategoryId,
  filterExploreQuotes,
  getExploreLengthBucket,
  getExploreLengthLabel,
  MessageFormatFilter,
  MessageLengthFilter,
  pickRandomQuote,
  pushRecentSearch,
  SearchFieldScope,
  THEMATIC_EXPLORE_CATEGORIES,
} from '../utils/exploreEngine';
import { copyShareLink, formatQuoteShareText } from '../utils/media';
import { ContemplationModal } from './Modals';
import { QuotePrintCard } from './QuotePrintCard';

interface ExploreViewProps {
  likedIds: string[];
  onToggleLike: (quoteId: string) => void;
  onShare: (quote: QuoteItem) => void;
  onRemixInStudio: (payload: StudioRemixPayload) => void;
  reflections: Record<string, ReflectionNote>;
  onSaveReflection: (quoteId: string, text: string) => void;
  seenQuoteIds: string[];
  hiddenQuoteIds: string[];
  onMarkSeen: (quoteId: string) => void;
  recommendationSettings: RecommendationSettings;
  recommendationSignals: RecommendationSignals;
  onUpdateRecommendationSettings: (patch: Partial<RecommendationSettings>) => void;
  onCategoryVisit: (category: QuoteCategory) => void;
  onQuoteOpened: (quoteId: string) => void;
  onQuotesShown: (quoteIds: string[]) => void;
  onOpenRecommendationSettings: () => void;
  onToast: (msg: string) => void;
}

const CATEGORY_ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  sunrise: Sunrise,
  feather: Feather,
  target: Target,
  hourglass: Hourglass,
  compass: Compass,
  heart: Heart,
  'book-open': BookOpen,
  sparkles: Sparkles,
  'book-marked': BookMarked,
  'scroll-text': ScrollText,
  flower: Flower2,
  'trending-up': TrendingUp,
  users: Users,
  home: Home,
  sun: Sun,
  moon: Moon,
  'graduation-cap': GraduationCap,
  flame: Flame,
  calendar: Calendar,
  quote: Quote,
};

const SEARCH_SCOPES: { id: SearchFieldScope; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'text', label: 'النص' },
  { id: 'author', label: 'الكاتب' },
  { id: 'source', label: 'المصدر' },
  { id: 'category', label: 'التصنيف' },
  { id: 'tags', label: 'الوسوم' },
];

const LENGTH_FILTERS: { id: MessageLengthFilter; label: string }[] = [
  { id: 'all', label: 'كل الأطوال' },
  { id: 'short', label: 'قصيرة' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'deep', label: 'عميقة' },
];

const FORMAT_FILTERS: { id: MessageFormatFilter; label: string }[] = [
  { id: 'all', label: 'كل البطاقات' },
  { id: 'text', label: 'نصوص' },
  { id: 'print', label: 'مصوّرة' },
];

type ActiveCollectionMode =
  | null
  | 'daily'
  | 'recommended'
  | 'recent'
  | 'short'
  | 'deep'
  | 'unread';

const COLLECTION_TITLES: Record<Exclude<ActiveCollectionMode, null>, string> = {
  daily: 'اختيارات اليوم',
  recommended: 'مقترحة لك',
  recent: 'أضيفت حديثًا',
  short: 'رسائل قصيرة',
  deep: 'رسائل عميقة',
  unread: 'رسائل لم تقرأها بعد',
};

const GallerySkeleton: React.FC = () => (
  <div
    aria-label="جاري تحميل الرسائل"
    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
  >
    {Array.from({ length: 8 }).map((_, i) => (
      <div
        key={i}
        className="rounded-2xl border border-line bg-ivory p-2.5 flex flex-col gap-3 animate-pulse"
      >
        <div className="aspect-[3/4] w-full rounded-xl bg-chip-muted" />
        <div className="h-3.5 w-2/3 rounded bg-chip-muted" />
        <div className="h-3 w-1/2 rounded bg-chip-muted" />
        <div className="flex gap-1.5 pt-1">
          <div className="h-8 flex-1 rounded-lg bg-chip-muted" />
          <div className="h-8 w-8 rounded-lg bg-chip-muted" />
          <div className="h-8 w-8 rounded-lg bg-chip-muted" />
        </div>
      </div>
    ))}
  </div>
);

interface ExploreCardProps {
  quote: QuoteItem;
  isLiked: boolean;
  isCopied: boolean;
  hasNote: boolean;
  isUnread: boolean;
  onOpen: (quote: QuoteItem) => void;
  onToggleLike: (quoteId: string) => void;
  onCopy: (quote: QuoteItem) => void;
  onShare: (quote: QuoteItem) => void;
  onRemix: (quote: QuoteItem) => void;
  onAddNote: (quote: QuoteItem) => void;
}

const ExploreCard: React.FC<ExploreCardProps> = ({
  quote,
  isLiked,
  isCopied,
  hasNote,
  isUnread,
  onOpen,
  onToggleLike,
  onCopy,
  onShare,
  onRemix,
  onAddNote,
}) => {
  const lengthLabel = !quote.src ? getExploreLengthLabel(getExploreLengthBucket(quote)) : 'مصوّرة';
  const metaParts = [quote.category, quote.author || quote.sourceRef, lengthLabel].filter(Boolean);

  return (
    <article className="group ds-card p-2.5 flex flex-col gap-2.5">
      {/* Clickable visual thumbnail */}
      <button
        type="button"
        onClick={() => onOpen(quote)}
        aria-label={`فتح رسالة: ${quote.title}`}
        className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-img-frame border border-line-subtle cursor-pointer text-right transition-transform duration-200 group-hover:scale-[1.008]"
      >
        <QuotePrintCard quote={quote} variant="thumbnail" />
        {isUnread && (
          <span
            aria-label="لم تُقرأ بعد"
            title="لم تُقرأ بعد"
            className="absolute top-2.5 left-2.5 w-2 h-2 rounded-full bg-brass ring-2 ring-ivory"
          />
        )}
      </button>

      {/* Clean unboxed editorial metadata */}
      <div className="px-0.5 flex flex-col gap-1 min-w-0">
        <h3 className="font-display text-[17px] font-bold text-ink truncate leading-snug">
          {quote.title}
        </h3>
        <div className="font-ui text-[11px] text-ink-muted truncate flex items-center gap-1.5">
          {metaParts.map((part, i) => (
            <React.Fragment key={`${quote.id}-m-${i}`}>
              {i > 0 && (
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
              )}
              <span className={i === 0 ? 'text-brass-text font-medium' : ''}>{part}</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Organized Functional Action Row */}
      <div className="flex items-center justify-between gap-0.5 pt-2 mt-auto border-t border-line-subtle">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleLike(quote.id)}
            aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            title={isLiked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isLiked
                ? 'text-crimson bg-crimson/10'
                : 'text-ink-muted hover:text-ink hover:bg-canvas'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-crimson' : ''}`} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => onCopy(quote)}
            aria-label={isCopied ? 'تم النسخ' : 'نسخ النص'}
            title={isCopied ? 'تم النسخ' : 'نسخ النص'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isCopied
                ? 'text-sage bg-sage/12'
                : 'text-ink-muted hover:text-ink hover:bg-canvas'
            }`}
          >
            {isCopied ? (
              <Check className="w-4 h-4" strokeWidth={2.2} />
            ) : (
              <Copy className="w-[15px] h-[15px]" strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onShare(quote)}
            aria-label="مشاركة"
            title="مشاركة"
            className="w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas flex items-center justify-center transition-colors cursor-pointer"
          >
            <Share2 className="w-[15px] h-[15px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => onRemix(quote)}
            aria-label="فتح في استوديو التصميم"
            title="استوديو التصميم"
            className="w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas flex items-center justify-center transition-colors cursor-pointer"
          >
            <PenLine className="w-[15px] h-[15px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => onAddNote(quote)}
            aria-label="إضافة خاطرة"
            title={hasNote ? 'تعديل الخاطرة' : 'إضافة خاطرة'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              hasNote
                ? 'text-brass-text bg-brass/12'
                : 'text-ink-muted hover:text-ink hover:bg-canvas'
            }`}
          >
            <NotebookPen className="w-[15px] h-[15px]" strokeWidth={1.8} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpen(quote)}
          aria-label="فتح الرسالة"
          title="فتح الرسالة"
          className="w-8 h-8 rounded-lg text-ink-2 hover:text-ink hover:bg-canvas flex items-center justify-center transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.9} />
        </button>
      </div>
    </article>
  );
};

const CategoryCard: React.FC<{
  def: ExploreCategoryDef;
  count: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ def, count, selected, onSelect }) => {
  const Icon = CATEGORY_ICON_MAP[def.iconName] || Compass;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      data-explore-category={def.id}
      className={`group flex flex-col items-start text-right rounded-xl p-3 border transition-all duration-150 cursor-pointer min-h-[74px] ${
        selected
          ? 'bg-canvas border-brass ring-1 ring-brass/40 shadow-[var(--shadow-sm)]'
          : 'bg-ivory border-line hover:border-brass/65 hover:bg-canvas/70 shadow-[var(--shadow-xs)]'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${
            selected
              ? 'bg-cta-bg text-cta-fg border-transparent'
              : 'bg-canvas text-brass-text border-line group-hover:border-brass/40'
          }`}
        >
          <Icon className="w-3.5 h-3.5" strokeWidth={1.85} />
        </span>
        <span className="font-ui text-[11px] font-medium text-ink-muted tabular-nums">
          {count}
        </span>
      </div>
      <span className="font-ui text-[13px] font-semibold text-ink leading-snug">
        {def.label}
      </span>
      <span className="font-ui text-[11px] text-ink-soft leading-snug mt-0.5 line-clamp-1">
        {def.description}
      </span>
    </button>
  );
};

export const ExploreView: React.FC<ExploreViewProps> = ({
  likedIds,
  onToggleLike,
  onShare,
  onRemixInStudio,
  reflections,
  onSaveReflection,
  seenQuoteIds,
  hiddenQuoteIds,
  onMarkSeen,
  recommendationSettings,
  recommendationSignals,
  onUpdateRecommendationSettings,
  onCategoryVisit,
  onQuoteOpened,
  onQuotesShown,
  onOpenRecommendationSettings,
  onToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<SearchFieldScope>('all');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ExploreCategoryId>('all');
  const [lengthFilter, setLengthFilter] = useState<MessageLengthFilter>('all');
  const [formatFilter, setFormatFilter] = useState<MessageFormatFilter>('all');
  const [activeCollection, setActiveCollection] = useState<ActiveCollectionMode>(null);
  const [showAllThematic, setShowAllThematic] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [recRefreshSeed, setRecRefreshSeed] = useState(0);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return readStringArray(localStorage.getItem(EXPLORE_RECENT_SEARCHES_KEY));
    } catch {
      return [];
    }
  });

  const [openQuoteList, setOpenQuoteList] = useState<QuoteItem[]>([]);
  const [openQuoteIndex, setOpenQuoteIndex] = useState<number>(-1);
  const [noteQuote, setNoteQuote] = useState<QuoteItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);
  const loadingTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const dailyIndex = useMemo(() => getDailyQuoteIndex(), []);
  const dailyQuote = QUOTES_DATA[dailyIndex] || QUOTES_DATA[0];
  const seenSet = useMemo(() => new Set(seenQuoteIds), [seenQuoteIds]);
  const likedSet = useMemo(() => new Set(likedIds), [likedIds]);

  const visibleTextQuotes = useMemo(() => {
    const hiddenSet = new Set(hiddenQuoteIds);
    return QUOTES_DATA.filter((q) => !hiddenSet.has(q.id) && !q.src);
  }, [hiddenQuoteIds]);

  const [randomQuote, setRandomQuote] = useState<QuoteItem | null>(() =>
    pickRandomQuote(visibleTextQuotes, dailyQuote.id)
  );

  // Ensure random quote stays valid if hidden list updates
  useEffect(() => {
    if (!randomQuote || hiddenQuoteIds.includes(randomQuote.id)) {
      setRandomQuote(pickRandomQuote(visibleTextQuotes, randomQuote?.id));
    }
  }, [hiddenQuoteIds, visibleTextQuotes, randomQuote]);

  // Trigger brief smooth loading skeleton when switching filters or categories
  const triggerFilterPulse = useCallback(() => {
    setIsLoading(true);
    if (loadingTimerRef.current !== null) window.clearTimeout(loadingTimerRef.current);
    loadingTimerRef.current = window.setTimeout(() => setIsLoading(false), 160);
  }, []);

  useEffect(() => {
    return () => {
      if (loadingTimerRef.current !== null) window.clearTimeout(loadingTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Close search suggestions on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const categoryCounts = useMemo(
    () => computeCategoryCounts(QUOTES_DATA, hiddenQuoteIds),
    [hiddenQuoteIds]
  );

  const discovery = useMemo(
    () =>
      buildDiscoverySections({
        quotes: QUOTES_DATA,
        dailyQuoteId: dailyQuote.id,
        likedIds,
        seenQuoteIds,
        hiddenQuoteIds,
      }),
    [dailyQuote.id, likedIds, seenQuoteIds, hiddenQuoteIds]
  );

  const dailyPickIds = useMemo(
    () => discovery.dailyPicks.map((q) => q.id),
    [discovery.dailyPicks]
  );

  const recommendedResult = useMemo(
    () =>
      getRecommendedQuotes({
        quotes: QUOTES_DATA,
        settings: recommendationSettings,
        signals: recommendationSignals,
        likedIds,
        seenQuoteIds,
        hiddenQuoteIds,
        excludeIds: dailyPickIds,
        limit: 4,
        refreshSeed: recRefreshSeed,
        textOnly: true,
      }),
    [
      recommendationSettings,
      recommendationSignals,
      likedIds,
      seenQuoteIds,
      hiddenQuoteIds,
      dailyPickIds,
      recRefreshSeed,
    ]
  );

  const allRecommendedResult = useMemo(
    () =>
      getRecommendedQuotes({
        quotes: QUOTES_DATA,
        settings: recommendationSettings,
        signals: recommendationSignals,
        likedIds,
        seenQuoteIds,
        hiddenQuoteIds,
        limit: 40,
        refreshSeed: recRefreshSeed,
        textOnly: true,
      }),
    [
      recommendationSettings,
      recommendationSignals,
      likedIds,
      seenQuoteIds,
      hiddenQuoteIds,
      recRefreshSeed,
    ]
  );

  const recommendedSubtitle = useMemo(() => {
    if (recommendedResult.mode === 'random') {
      return 'وضع الاكتشاف العشوائي مفعّل — رسائل متنوعة من خارج التكرار الأخير.';
    }
    if (recommendedResult.mode === 'disabled') {
      return 'التوصيات المخصصة متوقفة حالياً — نعرض لك اختيارات متنوعة.';
    }
    if (recommendedResult.mode === 'starter') {
      return 'مختارات متنوعة من تصنيفات مختلفة لتبدأ رحلتك.';
    }
    if (recommendedResult.topCategories.length > 0) {
      return `مقترحة محلياً لك مع التركيز على: ${recommendedResult.topCategories.join('، ')}.`;
    }
    return 'مرتّبة محلياً حسب تفاعلك وطول الرسائل المفضل مع تنويع التصنيفات.';
  }, [recommendedResult.mode, recommendedResult.topCategories]);

  const suggestions = useMemo(
    () => buildSearchSuggestions(QUOTES_DATA, searchQuery, 6),
    [searchQuery]
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'all' ||
    lengthFilter !== 'all' ||
    formatFilter !== 'all' ||
    activeCollection !== null;

  const filteredResults = useMemo(() => {
    if (activeCollection !== null) {
      let base: QuoteItem[] = [];
      const hiddenSet = new Set(hiddenQuoteIds);
      const visibleText = QUOTES_DATA.filter((q) => !hiddenSet.has(q.id) && !q.src);
      switch (activeCollection) {
        case 'daily':
          base = discovery.dailyPicks;
          break;
        case 'recommended':
          base = allRecommendedResult.items;
          break;
        case 'recent':
          base = [...visibleText].reverse();
          break;
        case 'short':
          base = visibleText.filter((q) => getExploreLengthBucket(q) === 'short');
          break;
        case 'deep':
          base = visibleText.filter((q) => getExploreLengthBucket(q) === 'deep');
          break;
        case 'unread':
          base = visibleText.filter((q) => !seenSet.has(q.id));
          break;
      }
      return filterExploreQuotes({
        quotes: base,
        hiddenQuoteIds,
        categoryId: selectedCategory,
        query: searchQuery,
        scope: searchScope,
        lengthFilter,
        formatFilter,
      });
    }

    return filterExploreQuotes({
      quotes: QUOTES_DATA,
      hiddenQuoteIds,
      categoryId: selectedCategory,
      query: searchQuery,
      scope: searchScope,
      lengthFilter,
      formatFilter,
    });
  }, [
    activeCollection,
    discovery.dailyPicks,
    allRecommendedResult.items,
    hiddenQuoteIds,
    seenSet,
    selectedCategory,
    searchQuery,
    searchScope,
    lengthFilter,
    formatFilter,
  ]);

  const persistRecentSearch = useCallback((term: string) => {
    setRecentSearches((prev) => {
      const next = pushRecentSearch(prev, term, 6);
      try {
        localStorage.setItem(EXPLORE_RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const removeRecentSearch = (term: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      try {
        localStorage.setItem(EXPLORE_RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(EXPLORE_RECENT_SEARCHES_KEY);
    } catch {
      // ignore
    }
  };

  const applySearchTerm = (term: string) => {
    setSearchQuery(term);
    setActiveCollection(null);
    persistRecentSearch(term);
    setSearchFocused(false);
    triggerFilterPulse();
    window.setTimeout(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleSelectCategory = (id: ExploreCategoryId) => {
    const next = selectedCategory === id ? 'all' : id;
    setSelectedCategory(next);
    setActiveCollection(null);
    triggerFilterPulse();
    if (next !== 'all') {
      const def = EXPLORE_CATEGORIES.find((c) => c.id === next);
      if (def?.directCategory) {
        onCategoryVisit(def.directCategory);
      }
      window.setTimeout(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  };

  const handleOpenCollection = (mode: Exclude<ActiveCollectionMode, null>) => {
    setActiveCollection(mode);
    setSelectedCategory('all');
    triggerFilterPulse();
    window.setTimeout(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSearchScope('all');
    setSelectedCategory('all');
    setLengthFilter('all');
    setFormatFilter('all');
    setActiveCollection(null);
    triggerFilterPulse();
  };

  const handleCopy = async (quote: QuoteItem) => {
    const formatted = formatQuoteShareText(quote.text, quote.sourceRef, quote.author);
    const ok = await copyShareLink(formatted);
    if (ok) {
      setCopiedId(quote.id);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1600);
      onToast('تم نسخ نص الرسالة');
    } else {
      onToast('تعذر النسخ');
    }
  };

  const handleRemix = (quote: QuoteItem) => {
    onRemixInStudio({
      backgroundSrc: quote.src,
      quoteText: quote.src ? undefined : quote.text,
      sourceLabel: quote.author || quote.sourceRef,
    });
  };

  const handleOpenQuote = (quote: QuoteItem, list: QuoteItem[]) => {
    const idx = list.findIndex((q) => q.id === quote.id);
    setOpenQuoteList(list);
    setOpenQuoteIndex(idx >= 0 ? idx : 0);
    onMarkSeen(quote.id);
    onQuoteOpened(quote.id);
  };

  const handleRefreshRecommendations = () => {
    const shownIds = recommendedResult.items.map((q) => q.id);
    if (shownIds.length > 0) onQuotesShown(shownIds);
    setRecRefreshSeed((s) => s + 1);
    onToast(
      recommendationSettings.randomDiscoveryMode
        ? 'تم تحديث الاكتشاف العشوائي'
        : 'تم تحديث قائمة مقترحة لك'
    );
  };

  const handleToggleRandomDiscovery = () => {
    const next = !recommendationSettings.randomDiscoveryMode;
    onUpdateRecommendationSettings({ randomDiscoveryMode: next });
    setRecRefreshSeed((s) => s + 1);
    onToast(next ? 'تم تفعيل وضع الاكتشاف العشوائي' : 'تم العودة للتوصيات المخصصة');
  };

  const handleOpenNote = (quote: QuoteItem) => {
    setNoteQuote(quote);
    setNoteDraft(reflections[quote.id]?.text || '');
  };

  const handleShuffleRandom = () => {
    const next = pickRandomQuote(visibleTextQuotes, randomQuote?.id);
    setRandomQuote(next);
  };

  const activeCategoryDef =
    selectedCategory !== 'all'
      ? EXPLORE_CATEGORIES.find((c) => c.id === selectedCategory) || null
      : null;

  const modalQuote =
    openQuoteIndex >= 0 && openQuoteIndex < openQuoteList.length
      ? openQuoteList[openQuoteIndex]
      : null;

  return (
    <section className="w-full max-w-[1180px] mx-auto px-4 md:px-8 py-6 md:py-9 mobile-page-padding md:pt-8 md:pb-12 flex flex-col gap-8">
      {/* Header + Advanced Arabic Search */}
      <header className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[32px] md:text-[38px] font-bold text-ink leading-[1.2]">
              استكشف
            </h1>
            <p className="font-ui text-sm text-ink-soft mt-1">
              اكتشف الرسائل والاقتباسات والأدعية من مكتبة «رسالة» ببحث عربي دقيق وتصنيفات منظّمة.
            </p>
          </div>
          <div className="font-ui text-xs text-ink-muted tabular-nums shrink-0">
            {categoryCounts.all} رسالة متاحة
          </div>
        </div>

        {/* Search Input with Suggestions & Recent History */}
        <div ref={searchWrapRef} className="relative flex flex-col gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchQuery.trim()) {
                persistRecentSearch(searchQuery);
                setSearchFocused(false);
                triggerFilterPulse();
              }
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.9}
              />
              <input
                type="text"
                inputMode="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchFocused(false);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeCollection) setActiveCollection(null);
                }}
                placeholder="ابحث بالنص أو المصدر أو الوسم..."
                aria-label="بحث متقدم في الرسائل"
                className="ds-input w-full h-[46px] pr-10 pl-10 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    triggerFilterPulse();
                  }}
                  aria-label="مسح البحث"
                  className="w-8 h-8 rounded-lg absolute left-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="ds-btn-primary h-[46px] px-5 text-xs sm:text-sm cursor-pointer shrink-0 whitespace-nowrap"
            >
              بحث
            </button>
          </form>

          {/* Suggestions & Recent Searches Dropdown */}
          {searchFocused && (suggestions.length > 0 || recentSearches.length > 0) && (
            <div
              role="listbox"
              aria-label="اقتراحات البحث"
              className="absolute top-[54px] inset-x-0 z-40 bg-ivory border border-brass/35 rounded-xl shadow-[0_18px_40px_rgba(0,0,0,0.16)] p-3.5 flex flex-col gap-3 animate-view-in"
            >
              <div className="flex items-center justify-between text-[11px] font-ui text-ink-muted -mb-1">
                <span>
                  {searchQuery.trim()
                    ? 'يدعم البحث دون تشكيل وتوحيد الهمزات'
                    : 'اختصارات البحث'}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchFocused(false)}
                  aria-label="إغلاق الاقتراحات"
                  className="text-ink-muted hover:text-ink cursor-pointer inline-flex items-center gap-1"
                >
                  <span>إغلاق</span>
                  <X className="w-3 h-3" />
                </button>
              </div>
              {recentSearches.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-ui text-ink-muted">
                    <span className="font-semibold">عمليات البحث الأخيرة</span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-brass-text hover:underline cursor-pointer"
                    >
                      مسح الكل
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <span
                        key={term}
                        className="inline-flex items-center gap-1 bg-canvas border border-line rounded-lg px-2.5 py-1 text-xs font-ui text-ink"
                      >
                        <button
                          type="button"
                          onClick={() => applySearchTerm(term)}
                          className="cursor-pointer hover:text-brass-text"
                        >
                          {term}
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف ${term}`}
                          onClick={() => removeRecentSearch(term)}
                          className="text-ink-faint hover:text-ink cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-ui text-[11px] font-semibold text-ink-muted">
                    {searchQuery.trim() ? 'اقتراحات مطابقة' : 'اقتراحات شائعة في مكتبتك'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => applySearchTerm(sug)}
                        className="px-2.5 py-1 rounded-lg bg-canvas/70 hover:bg-canvas border border-line hover:border-brass font-ui text-xs text-ink-2 hover:text-ink transition-colors cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Filter Strip: Search Scope + Length + Format */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <SlidersHorizontal
                className="w-3.5 h-3.5 text-brass-text shrink-0 ml-0.5"
                strokeWidth={1.9}
              />
              {SEARCH_SCOPES.map((s) => {
                const active = searchScope === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSearchScope(s.id);
                      if (searchQuery.trim()) triggerFilterPulse();
                    }}
                    className={`px-2.5 h-[30px] rounded-lg font-ui text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      active
                        ? 'bg-cta-bg text-cta-fg border-cta-bg font-semibold'
                        : 'bg-ivory text-ink-2 border-line hover:border-brass/60 hover:text-ink'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="تصفية حسب طول الرسالة"
                value={lengthFilter}
                onChange={(e) => {
                  setLengthFilter(e.target.value as MessageLengthFilter);
                  triggerFilterPulse();
                }}
                className="ds-input h-[34px] pr-3 text-xs font-medium cursor-pointer"
              >
                {LENGTH_FILTERS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="تصفية حسب نوع البطاقة"
                value={formatFilter}
                onChange={(e) => {
                  setFormatFilter(e.target.value as MessageFormatFilter);
                  triggerFilterPulse();
                }}
                className="ds-input h-[34px] pr-3 text-xs font-medium cursor-pointer"
              >
                {FORMAT_FILTERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Inline Recent Searches Row (visible even when input isn't focused) */}
          {!searchFocused && recentSearches.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar text-[11px] font-ui text-ink-muted">
              <span className="shrink-0 font-semibold">أحدث عمليات البحث:</span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => applySearchTerm(term)}
                  className="shrink-0 px-2 py-0.5 rounded-md bg-ivory border border-line hover:border-brass text-ink-2 hover:text-ink cursor-pointer"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={clearRecentSearches}
                className="shrink-0 text-brass-text hover:underline cursor-pointer mr-1"
              >
                مسح
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ACTIVE FILTERED / SEARCH RESULTS GALLERY */}
      <div ref={resultsAnchorRef} className="scroll-mt-16 flex flex-col gap-5">
        {hasActiveFilters && (
          <section className="flex flex-col gap-4 pb-6 border-b border-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  {activeCollection
                    ? COLLECTION_TITLES[activeCollection]
                    : activeCategoryDef
                    ? activeCategoryDef.label
                    : searchQuery.trim()
                    ? `نتائج البحث عن «${searchQuery.trim()}»`
                    : 'النتائج المصفّاة'}
                </h2>
                <p className="font-ui text-xs text-ink-muted tabular-nums mt-0.5">
                  {filteredResults.length}{' '}
                  {filteredResults.length === 1 ? 'رسالة مطابقة' : 'رسائل مطابقة'}
                  {searchScope !== 'all' && searchQuery.trim()
                    ? ` · البحث في: ${SEARCH_SCOPES.find((s) => s.id === searchScope)?.label}`
                    : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={resetAllFilters}
                className="ds-btn-secondary inline-flex items-center gap-1.5 px-3.5 h-[36px] text-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-brass-text" />
                <span>إعادة ضبط الفلاتر</span>
              </button>
            </div>

            {isLoading ? (
              <GallerySkeleton />
            ) : filteredResults.length === 0 ? (
              <div className="rounded-2xl border border-line bg-ivory p-10 text-center flex flex-col items-center gap-2.5">
                <Search className="w-7 h-7 text-brass-text opacity-70" strokeWidth={1.6} />
                <h3 className="font-display text-xl font-bold text-ink">
                  لا توجد رسائل مطابقة حالياً
                </h3>
                <p className="font-ui text-xs text-ink-soft max-w-sm leading-relaxed">
                  جرّب البحث بكلمة أخرى أو توسيع نطاق البحث إلى «الكل» أو إزالة فلتر الطول.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ds-btn-primary mt-2 px-5 h-[40px] text-xs cursor-pointer"
                >
                  عرض جميع الرسائل
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredResults.map((quote) => (
                  <ExploreCard
                    key={quote.id}
                    quote={quote}
                    isLiked={likedSet.has(quote.id)}
                    isCopied={copiedId === quote.id}
                    hasNote={Boolean(reflections[quote.id]?.text?.trim())}
                    isUnread={!seenSet.has(quote.id)}
                    onOpen={(q) => handleOpenQuote(q, filteredResults)}
                    onToggleLike={onToggleLike}
                    onCopy={handleCopy}
                    onShare={onShare}
                    onRemix={handleRemix}
                    onAddNote={handleOpenNote}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* 20 CATEGORY SECTIONS (8 Core + 12 Thematic) */}
      <section className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl md:text-[28px] font-bold text-ink">
              تصفّح حسب التصنيف
            </h2>
            <p className="font-ui text-xs text-ink-soft mt-0.5">
              20 تصنيفاً منظماً مرتبطة مباشرة بمحتوى المكتبة الفعلي.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAllThematic((v) => !v)}
            className="font-ui text-xs font-semibold text-brass-text hover:underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            {showAllThematic ? 'عرض الأساسية فقط' : 'عرض جميع التصنيفات (20)'}
          </button>
        </div>

        {/* 8 Core Categories */}
        <div className="flex flex-col gap-2">
          <span className="font-ui text-[11px] font-semibold text-ink-muted">
            التصنيفات الأساسية ({CORE_EXPLORE_CATEGORIES.length})
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CORE_EXPLORE_CATEGORIES.map((def) => (
              <CategoryCard
                key={def.id}
                def={def}
                count={categoryCounts[def.id] || 0}
                selected={selectedCategory === def.id}
                onSelect={() => handleSelectCategory(def.id)}
              />
            ))}
          </div>
        </div>

        {/* 12 Thematic Categories */}
        {showAllThematic && (
          <div className="flex flex-col gap-2 pt-0.5">
            <span className="font-ui text-[11px] font-semibold text-ink-muted">
              موضوعات اكتشاف إضافية ({THEMATIC_EXPLORE_CATEGORIES.length})
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {THEMATIC_EXPLORE_CATEGORIES.map((def) => (
                <CategoryCard
                  key={def.id}
                  def={def}
                  count={categoryCounts[def.id] || 0}
                  selected={selectedCategory === def.id}
                  onSelect={() => handleSelectCategory(def.id)}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 7 ORGANIZED DISCOVERY SECTIONS (shown cleanly in Discovery Overview) */}
      {!hasActiveFilters && (
        <div className="flex flex-col gap-10">
          {/* 1. اكتشف رسالة عشوائية (Interactive Spotlight) */}
          {randomQuote && (
            <section className="rounded-2xl border border-line bg-ivory p-5 md:p-7 shadow-[var(--shadow-xs)] grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-6 items-center">
              <button
                type="button"
                onClick={() => handleOpenQuote(randomQuote, visibleTextQuotes)}
                className="aspect-[3/4] w-[160px] md:w-full mx-auto rounded-xl overflow-hidden border border-line shadow-[var(--shadow-sm)] cursor-pointer transition-transform duration-200 hover:scale-[1.02]"
              >
                <QuotePrintCard quote={randomQuote} variant="thumbnail" />
              </button>

              <div className="flex flex-col gap-3 min-w-0">
                <div className="flex items-center gap-2 font-ui text-xs text-brass-text font-semibold">
                  <Shuffle className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>اكتشف رسالة عشوائية</span>
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-bold text-ink leading-[1.3]">
                  {randomQuote.title}
                </h2>
                <p className="font-quote text-[20px] md:text-[22px] text-ink leading-[1.85] text-balance">
                  {randomQuote.text}
                </p>
                <div className="font-ui text-xs text-ink-muted flex flex-wrap items-center gap-1.5">
                  <span className="text-brass-text font-medium">{randomQuote.category}</span>
                  {(randomQuote.author || randomQuote.sourceRef) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{randomQuote.author || randomQuote.sourceRef}</span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleShuffleRandom}
                    className="ds-btn-primary inline-flex items-center gap-1.5 px-4 h-[40px] text-xs cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>رسالة عشوائية أخرى</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenQuote(randomQuote, visibleTextQuotes)}
                    className="ds-btn-secondary inline-flex items-center gap-1.5 px-3.5 h-[40px] text-xs cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.85} />
                    <span>فتح الرسالة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLike(randomQuote.id)}
                    aria-label="حفظ في المفضلة"
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      likedSet.has(randomQuote.id)
                        ? 'border-crimson/35 bg-crimson/10 text-crimson'
                        : 'border-line bg-canvas text-ink-2 hover:text-ink'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${likedSet.has(randomQuote.id) ? 'fill-crimson' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(randomQuote)}
                    aria-label="نسخ النص"
                    className="w-10 h-10 rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                  >
                    {copiedId === randomQuote.id ? (
                      <Check className="w-4 h-4 text-sage" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onShare(randomQuote)}
                    aria-label="مشاركة"
                    className="w-10 h-10 rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemix(randomQuote)}
                    aria-label="فتح في استوديو التصميم"
                    className="w-10 h-10 rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                  >
                    <PenLine className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenNote(randomQuote)}
                    aria-label="إضافة خاطرة"
                    className="w-10 h-10 rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                  >
                    <NotebookPen className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 2. اختيارات اليوم */}
          <DiscoveryRow
            title="اختيارات اليوم"
            subtitle="أربع رسائل منتقاة لليوم من المكتبة الحالية."
            items={discovery.dailyPicks}
            likedSet={likedSet}
            copiedId={copiedId}
            reflections={reflections}
            seenSet={seenSet}
            onViewAll={() => handleOpenCollection('daily')}
            onOpen={(q) => handleOpenQuote(q, discovery.dailyPicks)}
            onToggleLike={onToggleLike}
            onCopy={handleCopy}
            onShare={onShare}
            onRemix={handleRemix}
            onAddNote={handleOpenNote}
          />

          {/* 3. مقترحة لك (Powered by local rule-based recommendation engine) */}
          <section className="flex flex-col gap-3.5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div className="min-w-0">
                <h2 className="font-display text-2xl md:text-[26px] font-bold text-ink leading-tight">
                  مقترحة لك
                </h2>
                <p className="font-ui text-xs text-ink-soft mt-0.5 leading-relaxed">
                  {recommendedSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-pressed={recommendationSettings.randomDiscoveryMode}
                  onClick={handleToggleRandomDiscovery}
                  className={`inline-flex items-center gap-1.5 h-[32px] px-2.5 rounded-lg border font-ui text-[11px] font-medium transition-colors cursor-pointer ${
                    recommendationSettings.randomDiscoveryMode
                      ? 'bg-cta-bg text-cta-fg border-cta-bg font-semibold'
                      : 'bg-ivory text-ink-2 border-line hover:border-brass/65 hover:text-ink'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" strokeWidth={1.9} />
                  <span>اكتشاف عشوائي</span>
                </button>
                <button
                  type="button"
                  onClick={handleRefreshRecommendations}
                  aria-label="تحديث التوصيات"
                  className="inline-flex items-center gap-1.5 h-[32px] px-2.5 rounded-lg border border-line bg-ivory text-ink-2 hover:border-brass/65 hover:text-ink font-ui text-[11px] font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-brass-text" strokeWidth={1.9} />
                  <span>تحديث</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenRecommendationSettings}
                  className="inline-flex items-center gap-1.5 h-[32px] px-2.5 rounded-lg border border-line bg-ivory text-ink-2 hover:border-brass/65 hover:text-ink font-ui text-[11px] font-medium cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-brass-text" strokeWidth={1.9} />
                  <span>إدارة التوصيات</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCollection('recommended')}
                  className="inline-flex items-center gap-0.5 text-xs font-ui font-semibold text-brass-text hover:underline cursor-pointer mr-1"
                >
                  <span>عرض الكل</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {recommendedResult.items.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recommendedResult.items.map((quote) => (
                  <ExploreCard
                    key={quote.id}
                    quote={quote}
                    isLiked={likedSet.has(quote.id)}
                    isCopied={copiedId === quote.id}
                    hasNote={Boolean(reflections[quote.id]?.text?.trim())}
                    isUnread={!seenSet.has(quote.id)}
                    onOpen={(q) => handleOpenQuote(q, recommendedResult.items)}
                    onToggleLike={onToggleLike}
                    onCopy={handleCopy}
                    onShare={onShare}
                    onRemix={handleRemix}
                    onAddNote={handleOpenNote}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-line bg-ivory p-6 text-center text-xs text-ink-soft font-ui">
                لا توجد رسائل متاحة حالياً ضمن هذه الإعدادات.
              </div>
            )}
          </section>

          {/* 4. أضيفت حديثًا */}
          <DiscoveryRow
            title="أضيفت حديثًا"
            subtitle="أحدث الرسائل النصية القابلة للنسخ والتصميم في المكتبة."
            items={discovery.recentlyAdded}
            likedSet={likedSet}
            copiedId={copiedId}
            reflections={reflections}
            seenSet={seenSet}
            onViewAll={() => handleOpenCollection('recent')}
            onOpen={(q) => handleOpenQuote(q, discovery.recentlyAdded)}
            onToggleLike={onToggleLike}
            onCopy={handleCopy}
            onShare={onShare}
            onRemix={handleRemix}
            onAddNote={handleOpenNote}
          />

          {/* 5. رسائل قصيرة */}
          <DiscoveryRow
            title="رسائل قصيرة"
            subtitle="آيات وعبارات موجزة سريعة القراءة والتأمل."
            items={discovery.shortQuotes.slice(0, 4)}
            likedSet={likedSet}
            copiedId={copiedId}
            reflections={reflections}
            seenSet={seenSet}
            onViewAll={() => handleOpenCollection('short')}
            onOpen={(q) => handleOpenQuote(q, discovery.shortQuotes)}
            onToggleLike={onToggleLike}
            onCopy={handleCopy}
            onShare={onShare}
            onRemix={handleRemix}
            onAddNote={handleOpenNote}
          />

          {/* 6. رسائل عميقة */}
          <DiscoveryRow
            title="رسائل عميقة"
            subtitle="نصوص أطول تدعو إلى التمهّل وإعادة القراءة."
            items={discovery.deepQuotes.slice(0, 4)}
            likedSet={likedSet}
            copiedId={copiedId}
            reflections={reflections}
            seenSet={seenSet}
            onViewAll={() => handleOpenCollection('deep')}
            onOpen={(q) => handleOpenQuote(q, discovery.deepQuotes)}
            onToggleLike={onToggleLike}
            onCopy={handleCopy}
            onShare={onShare}
            onRemix={handleRemix}
            onAddNote={handleOpenNote}
          />

          {/* 7. رسائل لم تقرأها بعد */}
          {discovery.unreadQuotes.length > 0 && (
            <DiscoveryRow
              title="رسائل لم تقرأها بعد"
              subtitle="مساحتك المفتوحة لاستكشاف ما لم يمر بك بعد."
              items={discovery.unreadQuotes.slice(0, 4)}
              likedSet={likedSet}
              copiedId={copiedId}
              reflections={reflections}
              seenSet={seenSet}
              onViewAll={() => handleOpenCollection('unread')}
              onOpen={(q) => handleOpenQuote(q, discovery.unreadQuotes)}
              onToggleLike={onToggleLike}
              onCopy={handleCopy}
              onShare={onShare}
              onRemix={handleRemix}
              onAddNote={handleOpenNote}
            />
          )}
        </div>
      )}

      {/* Fullscreen Reader Modal */}
      <ContemplationModal
        quote={modalQuote}
        onClose={() => {
          setOpenQuoteList([]);
          setOpenQuoteIndex(-1);
        }}
        isLiked={modalQuote ? likedSet.has(modalQuote.id) : false}
        onToggleLike={modalQuote ? () => onToggleLike(modalQuote.id) : undefined}
        hasPrev={openQuoteIndex > 0}
        hasNext={openQuoteIndex >= 0 && openQuoteIndex < openQuoteList.length - 1}
        onPrev={() => {
          const nextIdx = Math.max(0, openQuoteIndex - 1);
          setOpenQuoteIndex(nextIdx);
          if (openQuoteList[nextIdx]) onMarkSeen(openQuoteList[nextIdx].id);
        }}
        onNext={() => {
          const nextIdx = Math.min(openQuoteList.length - 1, openQuoteIndex + 1);
          setOpenQuoteIndex(nextIdx);
          if (openQuoteList[nextIdx]) onMarkSeen(openQuoteList[nextIdx].id);
        }}
      />

      {/* Portaled Reflection Note Dialog */}
      {noteQuote &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setNoteQuote(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="إضافة خاطرة"
              className="ds-dialog rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-md pb-[calc(env(safe-area-inset-bottom,0px)+20px)] sm:pb-6 flex flex-col gap-3.5 animate-view-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-2xl font-bold text-ink leading-[1.2]">
                    خاطرتك حول الرسالة
                  </h3>
                  <p className="font-ui text-xs text-brass-text mt-1 truncate">
                    {noteQuote.title} · {noteQuote.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNoteQuote(null)}
                  aria-label="إغلاق"
                  className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <textarea
                rows={4}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="سجّل فكرة أو ملاحظة استوقفتك في هذه الرسالة..."
                className="ds-input ds-input-surface w-full p-3 text-sm leading-relaxed resize-none"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoteQuote(null)}
                  className="ds-btn-secondary px-4 h-[40px] text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveReflection(noteQuote.id, noteDraft);
                    onToast(noteDraft.trim() ? 'تم حفظ الخاطرة في تأملاتي' : 'تم مسح الخاطرة');
                    setNoteQuote(null);
                  }}
                  className="ds-btn-primary px-5 h-[40px] text-xs cursor-pointer"
                >
                  حفظ الخاطرة
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

interface DiscoveryRowProps {
  title: string;
  subtitle: string;
  items: QuoteItem[];
  likedSet: Set<string>;
  copiedId: string | null;
  reflections: Record<string, ReflectionNote>;
  seenSet: Set<string>;
  onViewAll: () => void;
  onOpen: (quote: QuoteItem) => void;
  onToggleLike: (quoteId: string) => void;
  onCopy: (quote: QuoteItem) => void;
  onShare: (quote: QuoteItem) => void;
  onRemix: (quote: QuoteItem) => void;
  onAddNote: (quote: QuoteItem) => void;
}

const DiscoveryRow: React.FC<DiscoveryRowProps> = ({
  title,
  subtitle,
  items,
  likedSet,
  copiedId,
  reflections,
  seenSet,
  onViewAll,
  onOpen,
  onToggleLike,
  onCopy,
  onShare,
  onRemix,
  onAddNote,
}) => {
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink leading-[1.25]">
            {title}
          </h2>
          <p className="font-ui text-xs text-ink-soft mt-0.5">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 font-ui text-xs font-semibold text-brass-text hover:underline cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>عرض الكل</span>
          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((quote) => (
          <ExploreCard
            key={quote.id}
            quote={quote}
            isLiked={likedSet.has(quote.id)}
            isCopied={copiedId === quote.id}
            hasNote={Boolean(reflections[quote.id]?.text?.trim())}
            isUnread={!seenSet.has(quote.id)}
            onOpen={onOpen}
            onToggleLike={onToggleLike}
            onCopy={onCopy}
            onShare={onShare}
            onRemix={onRemix}
            onAddNote={onAddNote}
          />
        ))}
      </div>
    </section>
  );
};
