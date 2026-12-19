import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  LayoutGrid,
  Maximize2,
  NotebookPen,
  PenLine,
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
import { FeedViewMode, QuoteCategory, QuoteItem, ReflectionNote } from '../types';

interface FeedViewProps {
  likedIds: string[];
  onToggleLike: (quoteId: string) => void;
  onEnsureLiked: (quoteId: string) => void;
  onShare: (src: string, title: string) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (src: string) => void;
  onOpenFocus: (quote: QuoteItem) => void;
  reflections: Record<string, ReflectionNote>;
  onSaveReflection: (quoteId: string, text: string) => void;
  visitedDays: string[];
  onToast: (msg: string) => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  likedIds,
  onToggleLike,
  onEnsureLiked,
  onShare,
  onDownload,
  onRemixInStudio,
  onOpenFocus,
  reflections,
  onSaveReflection,
  visitedDays,
  onToast,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | QuoteCategory>('الكل');
  const [viewMode, setViewMode] = useState<FeedViewMode>('cinematic');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [transitionDir, setTransitionDir] = useState<'next' | 'prev'>('next');
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [mobileNoteQuote, setMobileNoteQuote] = useState<QuoteItem | null>(null);

  const lastTapRef = useRef<number>(0);
  const lastWheelRef = useRef<number>(0);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeTriggeredRef = useRef(false);

  const dailyIndex = useMemo(() => getDailyQuoteIndex(), []);
  const dailyQuote = QUOTES_DATA[dailyIndex];
  const dateInfo = useMemo(() => formatArabicDates(), []);

  const orderedQuotes = useMemo(() => {
    const rest = QUOTES_DATA.filter((_, idx) => idx !== dailyIndex);
    const allOrdered = [dailyQuote, ...rest];
    const query = searchQuery.trim();
    return allOrdered.filter((q) => {
      const catMatch = selectedCategory === 'الكل' || q.category === selectedCategory;
      const searchMatch = !query || q.title.includes(query) || q.category.includes(query);
      return catMatch && searchMatch;
    });
  }, [dailyIndex, dailyQuote, selectedCategory, searchQuery]);

  const currentQuote = orderedQuotes[activeIndex] || orderedQuotes[0] || null;
  const isLiked = currentQuote ? likedIds.includes(currentQuote.id) : false;
  const hasNote = currentQuote ? Boolean(reflections[currentQuote.id]?.text) : false;

  useEffect(() => {
    setActiveIndex(0);
    setDragOffsetY(0);
  }, [selectedCategory, viewMode]);

  useEffect(() => {
    if (viewMode !== 'cinematic' || orderedQuotes.length === 0) return;
    [activeIndex - 1, activeIndex + 1, activeIndex + 2].forEach((idx) => {
      if (idx >= 0 && idx < orderedQuotes.length) {
        const img = new Image();
        img.src = orderedQuotes[idx].src;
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

  const handleDesktopWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 16) return;
    const now = Date.now();
    if (now - lastWheelRef.current < 260) return;
    lastWheelRef.current = now;
    stepQuote(e.deltaY > 0 ? 1 : -1);
  };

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
        onToast('تم الحفظ في المفضلة');
      }
    }
    lastTapRef.current = now;
  };

  const handleSaveNote = (quoteId: string, text: string) => {
    onSaveReflection(quoteId, text);
    onToast(text.trim() ? 'تم حفظ الخاطرة' : 'تم مسح الخاطرة');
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

  return (
    <section
      className={
        viewMode === 'cinematic'
          ? 'relative w-full h-[100dvh] md:h-auto md:min-h-[100dvh] flex flex-col overflow-hidden md:overflow-visible mobile-top-offset mobile-bottom-offset md:pt-0 md:pb-0'
          : 'relative w-full min-h-[100dvh] flex flex-col mobile-top-offset mobile-bottom-offset md:pt-0 md:pb-0'
      }
    >
      {/* Top Filter Bar — Clean Brass Underline Tabs + View Switch */}
      <div className="shrink-0 w-full max-w-6xl mx-auto px-4 md:px-10 md:pt-7 pb-0">
        <div className="flex items-center justify-between gap-3 border-b border-[#1B1917]/[0.09]">
          <div
            role="tablist"
            aria-label="تصنيفات الرسائل"
            className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar min-w-0 flex-1"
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
                  className={`relative py-3 text-[13px] whitespace-nowrap shrink-0 min-h-[44px] transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'text-[#1B1917] font-semibold'
                      : 'text-[#7C7469] hover:text-[#1B1917] font-normal'
                  }`}
                >
                  <span>{cat}</span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9A7B4F] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'cinematic' ? 'grid' : 'cinematic'))}
            aria-label={viewMode === 'cinematic' ? 'عرض المعرض' : 'عرض البطاقات'}
            title={viewMode === 'cinematic' ? 'عرض المعرض' : 'عرض البطاقات'}
            className="flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-xs font-medium text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] shrink-0 transition-colors cursor-pointer"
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

        {viewMode === 'grid' && (
          <div className="relative max-w-sm mt-4">
            <Search className="w-4 h-4 text-[#7C7469] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالتصنيف أو العنوان..."
              className="w-full bg-[#F9F7F2] border border-[#1B1917]/[0.12] focus:border-[#9A7B4F] rounded-lg py-2.5 pr-10 pl-4 text-sm text-[#1B1917] placeholder:text-[#8C8478] outline-none shadow-[0_1px_2px_rgba(27,25,23,0.04)]"
            />
          </div>
        )}
      </div>

      {/* MAIN CONTENT */}
      {orderedQuotes.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#665E53]">
          <p className="text-sm mb-4">لا توجد رسائل مطابقة حالياً.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('الكل');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-[#1B1917] text-[#F9F7F2] text-xs font-semibold min-h-[40px] cursor-pointer"
          >
            عرض كل الرسائل
          </button>
        </div>
      ) : viewMode === 'cinematic' && currentQuote ? (
        <>
          {/* MOBILE: Museum-Framed Print Stage + Clean Action Bar Below */}
          <div
            className="md:hidden flex-1 min-h-0 flex flex-col justify-between px-4 pt-3 pb-2"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="shrink-0 flex items-center justify-between text-[12px] text-[#7C7469] mb-2 px-1">
              <div className="truncate min-w-0">
                <span className="text-[#9A7B4F] font-semibold">{currentQuote.category}</span>
                {currentQuote.id === dailyQuote.id && (
                  <>
                    <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                    <span className="text-[#5C554B]">رسالة اليوم</span>
                  </>
                )}
              </div>
              <span className="tabular-nums shrink-0 text-[#5C554B] font-medium">
                {String(activeIndex + 1).padStart(2, '0')} / {String(orderedQuotes.length).padStart(2, '0')}
              </span>
            </div>

            {/* Framed Print Artwork — 100% visible, zero overlays */}
            <div className="flex-1 min-h-0 w-full flex items-center justify-center relative">
              <div
                key={currentQuote.id}
                onClick={() => handleCardDoubleTap(currentQuote)}
                style={{
                  transform: isDragging ? `translate3d(0, ${dragOffsetY}px, 0)` : undefined,
                  transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                }}
                className={`relative h-full max-w-[390px] flex items-center justify-center select-none ${
                  !isDragging
                    ? transitionDir === 'next'
                      ? 'animate-card-next'
                      : 'animate-card-prev'
                    : ''
                }`}
              >
                <div className="max-h-full max-w-full p-1.5 bg-[#F9F7F2] rounded-2xl border border-[#1B1917]/[0.08] print-elevation flex items-center justify-center h-full">
                  <img
                    src={currentQuote.src}
                    alt={currentQuote.title}
                    draggable={false}
                    className="max-h-full max-w-full w-auto h-auto object-contain rounded-xl"
                  />
                </div>

                {heartBurstId === currentQuote.id && (
                  <Heart className="w-20 h-20 text-[#9F332E] fill-[#9F332E] absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-md" />
                )}
              </div>
            </div>

            {/* Refined Champagne Brass Progress Hairline (RTL) */}
            <div className="shrink-0 w-full max-w-[390px] mx-auto mt-3 mb-1">
              <div className="w-full h-[2px] bg-[#1B1917]/[0.09] overflow-hidden rounded-full flex justify-start">
                <div
                  className="h-full bg-[#9A7B4F] rounded-full transition-[width] duration-200"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>

            {/* Clean Thumb-Zone Action Strip Below Card */}
            <div className="shrink-0 w-full max-w-[390px] mx-auto flex items-center justify-between gap-1 pt-1">
              <button
                type="button"
                onClick={() => onToggleLike(currentQuote.id)}
                aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  isLiked
                    ? 'text-[#9F332E] bg-[#9F332E]/[0.08]'
                    : 'text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05]'
                }`}
              >
                <Heart className={`w-[20px] h-[20px] ${isLiked ? 'fill-[#9F332E]' : ''}`} strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setNoteDraft(reflections[currentQuote.id]?.text || '');
                  setMobileNoteQuote(currentQuote);
                }}
                aria-label="كتابة خاطرة"
                className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  hasNote
                    ? 'text-[#9A7B4F] bg-[#9A7B4F]/12'
                    : 'text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05]'
                }`}
              >
                <NotebookPen className="w-[19px] h-[19px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => onRemixInStudio(currentQuote.src)}
                aria-label="تعديل في الاستوديو"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] transition-colors cursor-pointer"
              >
                <PenLine className="w-[19px] h-[19px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => onOpenFocus(currentQuote)}
                aria-label="وضع التأمل"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => onShare(currentQuote.src, currentQuote.title)}
                aria-label="مشاركة"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] transition-colors cursor-pointer"
              >
                <Share2 className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>

              <div className="w-[1px] h-5 bg-[#1B1917]/[0.12] mx-0.5" aria-hidden="true" />

              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => stepQuote(-1)}
                aria-label="السابقة"
                className="w-10 h-11 rounded-lg flex items-center justify-center text-[#1B1917] disabled:opacity-25 cursor-pointer"
              >
                <ChevronUp className="w-5 h-5" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                disabled={activeIndex >= orderedQuotes.length - 1}
                onClick={() => stepQuote(1)}
                aria-label="التالية"
                className="w-10 h-11 rounded-lg flex items-center justify-center text-[#1B1917] disabled:opacity-25 cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {/* DESKTOP: Heirloom Framed Letter Print + Luxury Companion Rail */}
          <div
            onWheel={handleDesktopWheel}
            className="hidden md:grid flex-1 max-w-6xl w-full mx-auto px-10 py-10 grid-cols-[minmax(0,440px)_1fr] gap-16 items-center"
          >
            {/* Ivory-Matted Framed Quote Print */}
            <div className="flex flex-col items-center gap-5">
              <div
                key={currentQuote.id}
                onClick={() => handleCardDoubleTap(currentQuote)}
                className={`relative flex items-center justify-center select-none cursor-pointer ${
                  transitionDir === 'next' ? 'animate-card-next' : 'animate-card-prev'
                }`}
              >
                <div className="p-2.5 bg-[#F9F7F2] rounded-2xl border border-[#1B1917]/[0.08] print-elevation">
                  <img
                    src={currentQuote.src}
                    alt={currentQuote.title}
                    draggable={false}
                    className="max-h-[68vh] max-w-[360px] w-auto h-auto object-contain rounded-xl"
                  />
                </div>

                {heartBurstId === currentQuote.id && (
                  <Heart className="w-24 h-24 text-[#9F332E] fill-[#9F332E] absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-md" />
                )}
              </div>

              {/* Quiet Brass & Obsidian Controls */}
              <div className="w-full max-w-[380px] flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleLike(currentQuote.id)}
                    aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      isLiked
                        ? 'text-[#9F332E] bg-[#9F332E]/[0.08]'
                        : 'text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05]'
                    }`}
                  >
                    <Heart className={`w-[18px] h-[18px] ${isLiked ? 'fill-[#9F332E]' : ''}`} strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenFocus(currentQuote)}
                    aria-label="وضع التأمل"
                    title="وضع التأمل"
                    className="w-10 h-10 rounded-lg text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemixInStudio(currentQuote.src)}
                    aria-label="تعديل في الاستوديو"
                    title="تعديل في الاستوديو"
                    className="w-10 h-10 rounded-lg text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <PenLine className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownload(currentQuote.src)}
                    aria-label="تنزيل البطاقة"
                    title="تنزيل البطاقة"
                    className="w-10 h-10 rounded-lg text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Download className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onShare(currentQuote.src, currentQuote.title)}
                    aria-label="مشاركة"
                    title="مشاركة"
                    className="w-10 h-10 rounded-lg text-[#5C554B] hover:text-[#1B1917] hover:bg-[#1B1917]/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Share2 className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => stepQuote(-1)}
                    aria-label="الرسالة السابقة"
                    className="w-10 h-10 rounded-lg bg-[#F9F7F2] border border-[#1B1917]/[0.1] hover:border-[#9A7B4F] text-[#1B1917] disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= orderedQuotes.length - 1}
                    onClick={() => stepQuote(1)}
                    aria-label="الرسالة التالية"
                    className="w-10 h-10 rounded-lg bg-[#F9F7F2] border border-[#1B1917]/[0.1] hover:border-[#9A7B4F] text-[#1B1917] disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Editorial Companion Column */}
            <div className="flex flex-col gap-8 max-w-lg">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs text-[#7C7469] tabular-nums">
                  <span className="font-medium text-[#5C554B]">
                    {String(activeIndex + 1).padStart(2, '0')} / {String(orderedQuotes.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9A7B4F] font-semibold">{currentQuote.category}</span>
                  {currentQuote.id === dailyQuote.id && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>رسالة اليوم</span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-[40px] font-bold text-[#1B1917] leading-tight">
                  {currentQuote.title}
                </h1>

                <p className="text-sm text-[#665E53]">
                  {dateInfo.greeting} — {dateInfo.gregorian}
                  {dateInfo.hijri ? ` · ${dateInfo.hijri}` : ''}
                </p>
              </div>

              <div className="h-[1px] bg-[#9A7B4F]/25" />

              {/* Personal Reflection Note */}
              <div className="flex flex-col gap-3">
                <label
                  htmlFor="desktop-reflection-input"
                  className="text-xs font-semibold text-[#5C554B]"
                >
                  خاطرتك حول هذه الرسالة
                </label>

                <textarea
                  id="desktop-reflection-input"
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="سجّل شعوراً أو فكرة ألهمتك بها هذه البطاقة..."
                  className="w-full bg-[#F9F7F2] border border-[#1B1917]/[0.12] focus:border-[#9A7B4F] rounded-xl p-4 text-sm text-[#1B1917] placeholder:text-[#968D80] outline-none resize-none transition-colors shadow-[0_2px_8px_rgba(27,25,23,0.03)]"
                />

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5" aria-label="انتظام آخر 7 أيام">
                    {weekDaysStrip.map((d) => (
                      <span
                        key={d.key}
                        title={d.key}
                        className={`w-7 h-7 rounded-md text-[11px] font-semibold flex items-center justify-center transition-colors ${
                          d.visited
                            ? 'bg-[#1B1917] text-[#F9F7F2]'
                            : 'bg-[#E5DEC9]/60 text-[#7C7469]'
                        }`}
                      >
                        {d.label}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveNote(currentQuote.id, noteDraft)}
                    className="px-5 py-2.5 rounded-lg bg-[#1B1917] hover:bg-[#2E2A26] text-[#F9F7F2] text-xs font-semibold transition-colors min-h-[40px] cursor-pointer shadow-sm"
                  >
                    حفظ الخاطرة
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#1B1917]/[0.08] flex items-center justify-between text-xs text-[#7C7469]">
                <span>مرّر بعجلة الفأرة أو استخدم الأسهم للتنقل</span>
                {currentQuote.id !== dailyQuote.id && selectedCategory === 'الكل' && (
                  <button
                    type="button"
                    onClick={() => {
                      setTransitionDir('prev');
                      setActiveIndex(0);
                    }}
                    className="text-[#9A7B4F] font-semibold hover:underline cursor-pointer"
                  >
                    العودة لرسالة اليوم
                  </button>
                )}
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
                    className="relative aspect-[9/16] w-full p-1.5 bg-[#F9F7F2] rounded-xl border border-[#1B1917]/[0.08] group-hover:border-[#9A7B4F]/55 shadow-[0_8px_24px_-16px_rgba(27,25,23,0.2)] transition-all cursor-pointer overflow-hidden"
                  >
                    <img
                      src={quote.src}
                      alt={quote.title}
                      loading="lazy"
                      className="w-full h-full object-contain rounded-lg bg-[#CECCC1]"
                    />
                  </button>

                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <h3 className="text-[13px] font-semibold text-[#1B1917] truncate">
                        {quote.title}
                      </h3>
                      <div className="text-[11px] text-[#7C7469]">
                        <span className="text-[#9A7B4F]">{quote.category}</span>
                        {quote.id === dailyQuote.id ? ' · اليوم' : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(quote.id)}
                      aria-label={liked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                      className={`w-9 h-9 -mt-1 -ml-1 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        liked
                          ? 'text-[#9F332E]'
                          : 'text-[#8C8478] hover:text-[#1B1917]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#9F332E]' : ''}`} strokeWidth={1.8} />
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
          className="fixed inset-0 z-50 bg-[#1B1917]/45 backdrop-blur-[2px] flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNoteQuote(null);
          }}
        >
          <div className="bg-[#F9F7F2] border-t border-[#9A7B4F]/30 rounded-t-2xl p-5 w-full max-w-md pb-safe shadow-2xl">
            <div className="w-10 h-1 bg-[#1B1917]/15 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-2xl font-bold text-[#1B1917]">
                خاطرتك حول الرسالة
              </h3>
              <button
                type="button"
                onClick={() => setMobileNoteQuote(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-lg text-[#665E53] hover:text-[#1B1917] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="اكتب شعوراً أو فكرة ألهمتك بها هذه البطاقة..."
              className="w-full bg-[#EFEBE2] border border-[#1B1917]/[0.12] focus:border-[#9A7B4F] rounded-xl p-3 text-sm text-[#1B1917] placeholder:text-[#8C8478] outline-none resize-none mb-3"
            />
            <button
              type="button"
              onClick={() => {
                handleSaveNote(mobileNoteQuote.id, noteDraft);
                setMobileNoteQuote(null);
              }}
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#1B1917] text-[#F9F7F2] font-semibold text-sm cursor-pointer mb-2"
            >
              حفظ في دفتر التأملات
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
