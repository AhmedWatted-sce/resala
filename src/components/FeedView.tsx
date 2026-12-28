import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  EyeOff,
  FolderPlus,
  Heart,
  LayoutGrid,
  Maximize2,
  NotebookPen,
  PenLine,
  RotateCcw,
  Search,
  Share2,
  Square,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  formatArabicDates,
  getDailyQuoteIndex,
  getTodayKey,
  QUOTES_DATA,
} from '../data/quotes';
import {
  FeedViewMode,
  QuoteCategory,
  QuoteItem,
  ReflectionNote,
  StudioRemixPayload,
} from '../types';
import { copyShareLink, formatQuoteShareText } from '../utils/media';
import { buildFeedQuotes } from '../utils/quoteEngine';
import { QuotePrintCard } from './QuotePrintCard';

interface FeedViewProps {
  likedIds: string[];
  onToggleLike: (quoteId: string) => void;
  onEnsureLiked: (quoteId: string) => void;
  onOpenFolderAssign: (itemId: string) => void;
  onShare: (quote: QuoteItem) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (payload: StudioRemixPayload) => void;
  onOpenFocus: (quote: QuoteItem) => void;
  reflections: Record<string, ReflectionNote>;
  onSaveReflection: (quoteId: string, text: string) => void;
  seenQuoteIds: string[];
  hiddenQuoteIds: string[];
  onMarkSeen: (quoteId: string) => void;
  onHideQuote: (quoteId: string) => void;
  onUnhideQuote: (quoteId: string) => void;
  onResetSeenCycle: () => void;
  visitedDays: string[];
  initialViewMode?: FeedViewMode;
  onToast: (
    msg: string,
    options?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
  ) => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  likedIds,
  onToggleLike,
  onEnsureLiked,
  onOpenFolderAssign,
  onShare,
  onDownload,
  onRemixInStudio,
  onOpenFocus,
  reflections,
  onSaveReflection,
  seenQuoteIds,
  hiddenQuoteIds,
  onMarkSeen,
  onHideQuote,
  onUnhideQuote,
  onResetSeenCycle,
  visitedDays,
  initialViewMode = 'cinematic',
  onToast,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | QuoteCategory>('الكل');
  const [viewMode, setViewMode] = useState<FeedViewMode>(initialViewMode);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [transitionDir, setTransitionDir] = useState<'next' | 'prev'>('next');
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [mobileNoteQuote, setMobileNoteQuote] = useState<QuoteItem | null>(null);

  const lastTapRef = useRef<number>(0);
  const wheelLockedRef = useRef<boolean>(false);
  const wheelIdleTimerRef = useRef<number | null>(null);
  const lastWheelStepRef = useRef<number>(0);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeTriggeredRef = useRef(false);
  const stageSectionRef = useRef<HTMLElement | null>(null);

  const dailyIndex = useMemo(() => getDailyQuoteIndex(), []);
  const dailyQuote = QUOTES_DATA[dailyIndex] || QUOTES_DATA[0];
  const dateInfo = useMemo(() => formatArabicDates(), []);

  const orderedQuotes = useMemo(() => {
    return buildFeedQuotes({
      allQuotes: QUOTES_DATA,
      dailyQuoteId: dailyQuote.id,
      selectedCategory,
      searchQuery,
      seenQuoteIds,
      hiddenQuoteIds,
    });
  }, [dailyQuote.id, selectedCategory, searchQuery, seenQuoteIds, hiddenQuoteIds]);

  const currentQuote = orderedQuotes[activeIndex] || orderedQuotes[0] || null;
  const isLiked = currentQuote ? likedIds.includes(currentQuote.id) : false;
  const hasNote = currentQuote ? Boolean(reflections[currentQuote.id]?.text) : false;

  // Lock page scrolling completely in cinematic mode so no browser scrollbar/arrows appear
  useEffect(() => {
    if (viewMode !== 'cinematic') return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflowY;
    const prevBodyOverflow = body.style.overflowY;
    html.style.overflowY = 'hidden';
    body.style.overflowY = 'hidden';
    window.scrollTo(0, 0);
    return () => {
      html.style.overflowY = prevHtmlOverflow;
      body.style.overflowY = prevBodyOverflow;
    };
  }, [viewMode]);

  useEffect(() => {
    setActiveIndex(0);
    setDragOffsetY(0);
  }, [selectedCategory, viewMode, searchQuery]);

  // Track seen messages for smart anti-repetition
  useEffect(() => {
    if (viewMode === 'cinematic' && currentQuote) {
      const t = window.setTimeout(() => onMarkSeen(currentQuote.id), 900);
      return () => window.clearTimeout(t);
    }
  }, [viewMode, currentQuote?.id, onMarkSeen]);

  // Preload adjacent photographic cards
  useEffect(() => {
    if (viewMode !== 'cinematic' || orderedQuotes.length === 0) return;
    [activeIndex - 1, activeIndex + 1, activeIndex + 2].forEach((idx) => {
      const candidate = orderedQuotes[idx];
      if (candidate?.src) {
        const img = new Image();
        img.src = candidate.src;
      }
    });
  }, [activeIndex, orderedQuotes, viewMode]);

  useEffect(() => {
    if (currentQuote) {
      setNoteDraft(reflections[currentQuote.id]?.text || '');
    }
  }, [currentQuote?.id, reflections]);

  const stepQuote = useCallback(
    (delta: number) => {
      setActiveIndex((prev) => {
        const nextIdx = Math.max(0, Math.min(orderedQuotes.length - 1, prev + delta));
        if (nextIdx !== prev) {
          setTransitionDir(delta > 0 ? 'next' : 'prev');
        }
        return nextIdx;
      });
    },
    [orderedQuotes.length]
  );

  // True single-gesture wheel lock: prevents trackpad/smooth-scroll momentum from auto-advancing cards
  useEffect(() => {
    if (viewMode !== 'cinematic') return;
    const node = stageSectionRef.current;
    if (!node) return;
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('textarea, input, [role="tablist"]')) return;
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();

      // Keep gesture locked until wheel events stay silent for 240ms (absorbs all inertia tails)
      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
      wheelIdleTimerRef.current = window.setTimeout(() => {
        wheelLockedRef.current = false;
        wheelIdleTimerRef.current = null;
      }, 240);

      if (Math.abs(e.deltaY) < 18) return;
      if (wheelLockedRef.current) return;
      const now = Date.now();
      if (now - lastWheelStepRef.current < 380) return;

      wheelLockedRef.current = true;
      lastWheelStepRef.current = now;
      stepQuote(e.deltaY > 0 ? 1 : -1);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', onWheel);
      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current);
        wheelIdleTimerRef.current = null;
      }
      wheelLockedRef.current = false;
    };
  }, [viewMode, stepQuote]);

  useEffect(() => {
    if (viewMode !== 'cinematic' || mobileNoteQuote) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepQuote(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepQuote(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, stepQuote, mobileNoteQuote]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    swipeTriggeredRef.current = false;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!dragStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartRef.current.x;
    const dy = e.touches[0].clientY - dragStartRef.current.y;
    if (Math.abs(dy) > Math.abs(dx) * 1.1) {
      const atTop = activeIndex === 0 && dy > 0;
      const atBottom = activeIndex >= orderedQuotes.length - 1 && dy < 0;
      const damped = atTop || atBottom ? dy * 0.25 : dy * 0.55;
      setDragOffsetY(Math.max(-90, Math.min(90, damped)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setIsDragging(false);

    if (start && e.changedTouches.length > 0) {
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx)) {
        swipeTriggeredRef.current = true;
        stepQuote(dy < 0 ? 1 : -1);
      }
    }
    setDragOffsetY(0);
  };

  const handleCardDoubleTap = (quote: QuoteItem) => {
    if (swipeTriggeredRef.current) {
      swipeTriggeredRef.current = false;
      return;
    }
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      setHeartBurstId(quote.id);
      setTimeout(() => setHeartBurstId(null), 500);
      if (!likedIds.includes(quote.id)) {
        onEnsureLiked(quote.id);
        onToast('تم الحفظ في مفضلاتي');
      }
    }
    lastTapRef.current = now;
  };

  const handleSaveNote = (quoteId: string, text: string) => {
    onSaveReflection(quoteId, text);
    onToast(text.trim() ? 'تم حفظ الخاطرة في تأملاتي' : 'تم مسح الخاطرة');
  };

  const handleCopyQuote = async (quote: QuoteItem) => {
    const text = formatQuoteShareText(quote.text, quote.sourceRef, quote.author);
    const ok = await copyShareLink(text);
    onToast(ok ? 'تم نسخ نص الرسالة' : 'تعذر النسخ');
  };

  const handleRemix = (quote: QuoteItem) => {
    onRemixInStudio({
      backgroundSrc: quote.src,
      quoteText: quote.src ? undefined : quote.text,
      sourceLabel: quote.author || quote.sourceRef,
    });
  };

  const handleHide = (quote: QuoteItem) => {
    const hiddenId = quote.id;
    const previousIndex = activeIndex;
    onHideQuote(hiddenId);
    setActiveIndex((prev) => Math.max(0, prev >= orderedQuotes.length - 1 ? prev - 1 : prev));
    onToast('تم إخفاء الرسالة', {
      actionLabel: 'تراجع',
      durationMs: 5000,
      onAction: () => {
        onUnhideQuote(hiddenId);
        setActiveIndex(previousIndex);
      },
    });
  };

  const weekDaysStrip = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = getTodayKey(d);
      const shortDay = d.toLocaleDateString('ar-EG', { weekday: 'narrow' });
      return {
        key,
        label: shortDay,
        visited: visitedDays.includes(key),
      };
    });
  }, [visitedDays]);

  const progressPct =
    orderedQuotes.length > 1 ? ((activeIndex + 1) / orderedQuotes.length) * 100 : 100;

  const unseenInCategoryCount = useMemo(() => {
    const hiddenSet = new Set(hiddenQuoteIds);
    const seenSet = new Set(seenQuoteIds);
    return QUOTES_DATA.filter(
      (q) =>
        !hiddenSet.has(q.id) &&
        (selectedCategory === 'الكل' || q.category === selectedCategory) &&
        !seenSet.has(q.id)
    ).length;
  }, [selectedCategory, seenQuoteIds, hiddenQuoteIds]);

  return (
    <section
      ref={stageSectionRef}
      className={
        viewMode === 'cinematic'
          ? 'relative w-full h-[100dvh] flex flex-col overflow-hidden overscroll-none mobile-top-offset mobile-bottom-offset md:pt-0 md:pb-0'
          : 'relative w-full min-h-[100dvh] flex flex-col mobile-top-offset mobile-bottom-offset md:pt-0 md:pb-0'
      }
    >
      {/* Top Filter Bar — 8 Brass Underline Tabs + Search + View Switch */}
      <div className="shrink-0 w-full max-w-6xl mx-auto px-4 md:px-10 md:pt-3.5 pb-0">
        <div className="flex items-center justify-between gap-2 border-b border-line">
          <div
            role="tablist"
            aria-label="تصنيفات الرسائل"
            className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar min-w-0 flex-1"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`relative py-2.5 text-[13px] whitespace-nowrap shrink-0 min-h-[42px] transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'text-ink font-semibold'
                      : 'text-ink-muted hover:text-ink font-normal'
                  }`}
                >
                  <span>{cat}</span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => {
                  if (v) setSearchQuery('');
                  return !v;
                });
              }}
              aria-label="بحث في الرسائل"
              title="بحث في الرسائل"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                searchOpen || searchQuery
                  ? 'text-brass-text bg-brass/12'
                  : 'text-ink-2 hover:text-ink hover:bg-ink/[0.05]'
              }`}
            >
              <Search className="w-4 h-4" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'cinematic' ? 'grid' : 'cinematic'))}
              aria-label={viewMode === 'cinematic' ? 'عرض المعرض' : 'عرض البطاقات'}
              title={viewMode === 'cinematic' ? 'عرض المعرض' : 'عرض البطاقات'}
              className="flex items-center gap-1.5 px-2 h-9 rounded-lg text-xs font-medium text-ink-2 hover:text-ink hover:bg-ink/[0.05] shrink-0 transition-colors cursor-pointer"
            >
              {viewMode === 'cinematic' ? (
                <>
                  <LayoutGrid className="w-4 h-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">المعرض</span>
                </>
              ) : (
                <>
                  <Square className="w-4 h-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">بطاقة</span>
                </>
              )}
            </button>
          </div>
        </div>

        {(searchOpen || viewMode === 'grid') && (
          <div className="flex items-center gap-2 mt-2 mb-0.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في نص الرسالة أو المصدر أو الوسم..."
                className="w-full bg-ivory border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg py-2 pr-10 pl-9 text-sm text-ink placeholder:text-ink-faint outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {searchQuery && (
              <span className="text-xs text-ink-soft tabular-nums shrink-0">
                {orderedQuotes.length} نتيجة
              </span>
            )}
          </div>
        )}
      </div>

      {/* MAIN CONTENT */}
      {orderedQuotes.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-ink-soft">
          <p className="text-sm font-semibold text-ink mb-1">
            لا توجد رسائل مطابقة حالياً
          </p>
          <p className="text-xs mb-4">جرّب كلمة بحث مختلفة أو أعد ضبط التصنيف.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('الكل');
              setSearchQuery('');
              setSearchOpen(false);
            }}
            className="px-4 py-2 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold min-h-[40px] cursor-pointer"
          >
            عرض كل الرسائل
          </button>
        </div>
      ) : viewMode === 'cinematic' && currentQuote ? (
        <>
          {/* MOBILE & TABLET PORTRAIT: Full-Focus Print Stage + Clean Action Bar Below */}
          <div
            className="lg:hidden flex-1 min-h-0 flex flex-col justify-between px-3.5 md:px-8 pt-2 pb-1.5 md:pb-4"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="shrink-0 flex items-center justify-between text-[12px] text-ink-muted mb-1.5 px-1">
              <div className="truncate min-w-0">
                <span className="text-brass-text font-semibold">{currentQuote.category}</span>
                {currentQuote.id === dailyQuote.id && (
                  <>
                    <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                    <span className="text-ink-2">رسالة اليوم</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleHide(currentQuote)}
                  title="إخفاء هذه الرسالة"
                  aria-label="إخفاء هذه الرسالة"
                  className="flex items-center gap-1 text-[11px] text-ink-faint hover:text-ink transition-colors cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>إخفاء</span>
                </button>
                {unseenInCategoryCount === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetSeenCycle();
                      onToast('أُعيد ضبط دورة الرسائل');
                    }}
                    title="إعادة ضبط الدورة"
                    className="text-brass-text flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Maximized Print Artwork — Zero overlays, crisp thin frame */}
            <div className="flex-1 min-h-0 w-full flex items-center justify-center relative">
              <div
                key={currentQuote.id}
                onClick={() => handleCardDoubleTap(currentQuote)}
                style={{
                  transform: isDragging ? `translate3d(0, ${dragOffsetY}px, 0)` : undefined,
                  transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                }}
                className={`relative h-full w-full flex items-center justify-center select-none ${
                  !isDragging
                    ? transitionDir === 'next'
                      ? 'animate-card-next'
                      : 'animate-card-prev'
                    : ''
                }`}
              >
                <div className="h-full max-h-full max-w-full p-1 bg-ivory rounded-2xl border border-line print-elevation flex items-center justify-center">
                  <QuotePrintCard quote={currentQuote} variant="hero" />
                </div>

                {heartBurstId === currentQuote.id && (
                  <Heart className="w-20 h-20 text-crimson fill-crimson absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-md" />
                )}
              </div>
            </div>

            {/* Refined Champagne Brass Progress Hairline (RTL) */}
            <div className="shrink-0 w-full max-w-[390px] md:max-w-[460px] mx-auto mt-2.5 mb-0.5">
              <div className="w-full h-[2px] bg-ink/[0.09] overflow-hidden rounded-full flex justify-start">
                <div
                  className="h-full bg-brass rounded-full transition-[width] duration-200"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>

            {/* Clean Thumb-Zone Action Strip Below Card */}
            <div className="shrink-0 w-full max-w-[390px] md:max-w-[460px] mx-auto flex items-center justify-between gap-0.5 pt-1">
              <button
                type="button"
                onClick={() => onToggleLike(currentQuote.id)}
                aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                className={`w-10 h-11 rounded-lg flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  isLiked
                    ? 'text-crimson bg-crimson/[0.1]'
                    : 'text-ink-2 hover:text-ink hover:bg-ink/[0.05]'
                }`}
              >
                <Heart className={`w-[19px] h-[19px] ${isLiked ? 'fill-crimson' : ''}`} strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => {
                  onEnsureLiked(currentQuote.id);
                  onOpenFolderAssign(currentQuote.id);
                }}
                aria-label="حفظ في مجلد"
                className="w-10 h-11 rounded-lg flex items-center justify-center text-ink-2 hover:text-ink hover:bg-ink/[0.05] transition-colors cursor-pointer"
              >
                <FolderPlus className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setNoteDraft(reflections[currentQuote.id]?.text || '');
                  setMobileNoteQuote(currentQuote);
                }}
                aria-label="كتابة خاطرة"
                className={`w-10 h-11 rounded-lg flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  hasNote
                    ? 'text-brass-text bg-brass/12'
                    : 'text-ink-2 hover:text-ink hover:bg-ink/[0.05]'
                }`}
              >
                <NotebookPen className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => handleRemix(currentQuote)}
                aria-label="تعديل في الاستوديو"
                className="w-10 h-11 rounded-lg flex items-center justify-center text-ink-2 hover:text-ink hover:bg-ink/[0.05] transition-colors cursor-pointer"
              >
                <PenLine className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => onOpenFocus(currentQuote)}
                aria-label="وضع التأمل"
                className="w-10 h-11 rounded-lg flex items-center justify-center text-ink-2 hover:text-ink hover:bg-ink/[0.05] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => onShare(currentQuote)}
                aria-label="مشاركة"
                className="w-10 h-11 rounded-lg flex items-center justify-center text-ink-2 hover:text-ink hover:bg-ink/[0.05] transition-colors cursor-pointer"
              >
                <Share2 className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>

              <div className="w-[1px] h-5 bg-ink/[0.12] mx-0.5" aria-hidden="true" />

              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => stepQuote(-1)}
                aria-label="السابقة"
                className="w-9 h-11 rounded-lg flex items-center justify-center text-ink disabled:opacity-25 cursor-pointer"
              >
                <ChevronUp className="w-5 h-5" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                disabled={activeIndex >= orderedQuotes.length - 1}
                onClick={() => stepQuote(1)}
                aria-label="التالية"
                className="w-9 h-11 rounded-lg flex items-center justify-center text-ink disabled:opacity-25 cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {/* DESKTOP: Fixed Full-Viewport Stage — Larger Centerpiece Card + Refined Companion */}
          <div className="hidden lg:grid flex-1 min-h-0 max-w-6xl w-full mx-auto px-8 lg:px-10 py-4 grid-cols-[minmax(0,1fr)_minmax(290px,360px)] gap-8 lg:gap-12 items-center overflow-hidden">
            {/* Hero Framed Letter Print — Dominates viewport height */}
            <div className="h-full min-h-0 min-w-0 flex flex-col items-center justify-center gap-3">
              <div className="flex-1 min-h-0 min-w-0 w-full flex items-center justify-center overflow-hidden">
                <div
                  key={currentQuote.id}
                  onClick={() => handleCardDoubleTap(currentQuote)}
                  className={`relative h-full max-h-full max-w-full flex items-center justify-center select-none cursor-pointer ${
                    transitionDir === 'next' ? 'animate-card-next' : 'animate-card-prev'
                  }`}
                >
                  <div
                    className={`h-full max-h-full max-w-full p-1.5 bg-ivory rounded-2xl border border-line print-elevation flex items-center justify-center ${
                      currentQuote.src ? '' : 'aspect-[9/16] w-auto'
                    }`}
                  >
                    <QuotePrintCard
                      quote={currentQuote}
                      variant="hero"
                      className={currentQuote.src ? 'h-full max-h-full max-w-[460px] w-auto' : 'w-full h-full'}
                    />
                  </div>

                  {heartBurstId === currentQuote.id && (
                    <Heart className="w-24 h-24 text-crimson fill-crimson absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-md" />
                  )}
                </div>
              </div>

              {/* Message-Attached Controls (Directly Under Card) */}
              <div className="shrink-0 w-full max-w-[420px] flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleLike(currentQuote.id)}
                    aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                    title={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      isLiked
                        ? 'text-crimson bg-crimson/[0.1]'
                        : 'text-ink-2 hover:text-ink hover:bg-ink/[0.05]'
                    }`}
                  >
                    <Heart className={`w-[18px] h-[18px] ${isLiked ? 'fill-crimson' : ''}`} strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onEnsureLiked(currentQuote.id);
                      onOpenFolderAssign(currentQuote.id);
                    }}
                    aria-label="حفظ في مجلد"
                    title="إضافة لمجلد"
                    className="w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <FolderPlus className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyQuote(currentQuote)}
                    aria-label="نسخ النص"
                    title="نسخ النص"
                    className="w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Copy className="w-[16px] h-[16px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemix(currentQuote)}
                    aria-label="أعد التصميم في الاستوديو"
                    title="أعد التصميم"
                    className="w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <PenLine className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenFocus(currentQuote)}
                    aria-label="وضع التأمل"
                    title="تأمل دقيقة"
                    className="w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-[16px] h-[16px]" strokeWidth={1.8} />
                  </button>

                  {currentQuote.src && (
                    <button
                      type="button"
                      onClick={() => onDownload(currentQuote.src!)}
                      aria-label="تنزيل البطاقة"
                      title="تنزيل"
                      className="w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Download className="w-[16px] h-[16px]" strokeWidth={1.8} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onShare(currentQuote)}
                    aria-label="مشاركة"
                    title="مشاركة"
                    className="w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-ink/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Share2 className="w-[16px] h-[16px]" strokeWidth={1.8} />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => stepQuote(-1)}
                    aria-label="الرسالة السابقة"
                    title="الرسالة السابقة"
                    className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass text-ink disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= orderedQuotes.length - 1}
                    onClick={() => stepQuote(1)}
                    aria-label="الرسالة التالية"
                    title="الرسالة التالية"
                    className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass text-ink disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quiet Editorial Companion Column */}
            <div className="flex flex-col justify-center gap-3.5 lg:gap-4 max-w-[360px] min-h-0 max-h-full py-1">
              <div className="flex flex-col gap-1.5 lg:gap-2">
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <div className="flex items-center gap-2">
                    <span className="text-brass-text font-semibold">{currentQuote.category}</span>
                    {currentQuote.id === dailyQuote.id && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>رسالة اليوم</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleHide(currentQuote)}
                    title="إخفاء هذه الرسالة"
                    className="flex items-center gap-1 text-[11px] text-ink-faint hover:text-ink transition-colors cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>إخفاء</span>
                  </button>
                </div>

                <h1 className="font-display text-[clamp(24px,4.2vh,32px)] font-bold text-ink leading-[1.35]">
                  {currentQuote.title}
                </h1>

                {currentQuote.sourceRef && (
                  <p className="text-xs font-medium text-brass-text">
                    {currentQuote.sourceRef}
                  </p>
                )}

                <p className="text-xs text-ink-soft leading-relaxed">
                  {dateInfo.greeting} — {dateInfo.gregorian}
                  {dateInfo.hijri ? ` · ${dateInfo.hijri}` : ''}
                </p>
              </div>

              <div className="h-[1px] bg-brass/25 shrink-0" />

              {/* Personal Reflection Note */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="desktop-reflection-input"
                  className="text-xs font-semibold text-ink-2"
                >
                  خاطرتك حول هذه الرسالة
                </label>

                <textarea
                  id="desktop-reflection-input"
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="سجّل فكرة أو ملاحظة استوقفتك في هذه الرسالة..."
                  className="w-full min-h-[68px] max-h-[108px] bg-ivory border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl p-3 text-sm text-ink placeholder:text-ink-faint outline-none resize-none transition-colors"
                />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1" aria-label="انتظام آخر 7 أيام">
                    {weekDaysStrip.map((d) => (
                      <span
                        key={d.key}
                        title={d.key}
                        className={`w-6 h-6 rounded-md text-[10px] font-semibold flex items-center justify-center transition-colors ${
                          d.visited
                            ? 'bg-cta-bg text-cta-fg'
                            : 'bg-chip-muted text-ink-muted'
                        }`}
                      >
                        {d.label}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveNote(currentQuote.id, noteDraft)}
                    className="px-4 py-2 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 text-xs font-semibold min-h-[38px] cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    حفظ الخاطرة
                  </button>
                </div>
              </div>

              <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2 text-[11px] leading-snug text-ink-muted shrink-0">
                <span>مرّر أو استخدم الأسهم للتنقل بين الرسائل</span>
                {currentQuote.id !== dailyQuote.id && selectedCategory === 'الكل' && !searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTransitionDir('prev');
                      setActiveIndex(0);
                    }}
                    className="text-brass-text font-semibold hover:underline cursor-pointer whitespace-nowrap"
                  >
                    رسالة اليوم
                  </button>
                ) : unseenInCategoryCount === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onResetSeenCycle();
                      onToast('أُعيد ضبط دورة القراءة');
                    }}
                    className="text-brass-text font-semibold hover:underline cursor-pointer whitespace-nowrap"
                  >
                    ضبط الدورة
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* GALLERY ARCHIVE GRID */
        <div className="max-w-6xl w-full mx-auto px-4 md:px-10 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {orderedQuotes.map((quote, idx) => {
              const liked = likedIds.includes(quote.id);
              return (
                <article key={quote.id} className="group flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setViewMode('cinematic');
                    }}
                    className="relative aspect-[9/16] w-full p-1.5 bg-ivory rounded-xl border border-line group-hover:border-brass shadow-[var(--shadow-xs)] group-hover:shadow-[var(--shadow-sm)] group-hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden"
                  >
                    <QuotePrintCard quote={quote} variant="thumbnail" />
                  </button>

                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <h3 className="text-[13px] font-semibold text-ink truncate">
                        {quote.title}
                      </h3>
                      <div className="text-[11px] text-ink-muted">
                        <span className="text-brass-text">{quote.category}</span>
                        {quote.id === dailyQuote.id ? ' · اليوم' : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(quote.id)}
                      aria-label={liked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                      className={`w-9 h-9 -mt-1 -ml-1 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        liked
                          ? 'text-crimson'
                          : 'text-ink-faint hover:text-ink'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-crimson' : ''}`} strokeWidth={1.8} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Reflection Bottom Sheet */}
      {mobileNoteQuote && (
        <div
          className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNoteQuote(null);
          }}
        >
          <div className="bg-ivory border-t border-line rounded-t-2xl p-5 w-full max-w-md pb-safe shadow-[var(--shadow-dialog)]">
            <div className="w-10 h-1 bg-ink/15 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-2xl font-bold text-ink">
                خاطرتك حول الرسالة
              </h3>
              <button
                type="button"
                onClick={() => setMobileNoteQuote(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-lg text-ink-soft hover:text-ink flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="اكتب فكرة أو ملاحظة استوقفتك في هذه البطاقة..."
              className="w-full bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl p-3 text-sm text-ink placeholder:text-ink-faint outline-none resize-none mb-3"
            />
            <button
              type="button"
              onClick={() => {
                handleSaveNote(mobileNoteQuote.id, noteDraft);
                setMobileNoteQuote(null);
              }}
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 font-semibold text-sm cursor-pointer mb-2"
            >
              حفظ في دفتر تأملاتي
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
