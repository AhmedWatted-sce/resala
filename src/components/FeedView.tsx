import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Grid,
  Heart,
  Layers,
  PenTool,
  Search,
  Send,
  Sparkles,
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
import { resolveAssetPath } from '../utils/media';
import { StoryViewer } from './StoryViewer';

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
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [mobileNoteQuote, setMobileNoteQuote] = useState<QuoteItem | null>(null);
  const [activeStory, setActiveStory] = useState<{
    title: string;
    quotes: QuoteItem[];
  } | null>(null);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<number>(0);
  const lastWheelRef = useRef<number>(0);
  const pointerStartYRef = useRef<number | null>(null);

  const dailyIndex = useMemo(() => getDailyQuoteIndex(), []);
  const dailyQuote = QUOTES_DATA[dailyIndex];
  const dateInfo = useMemo(() => formatArabicDates(), []);

  // Build Instagram-style Story Rings (Daily Highlight + 5 Mood Categories)
  const storyRings = useMemo(() => {
    const dailyCollection: QuoteItem[] = [
      dailyQuote,
      ...QUOTES_DATA.filter((q) => q.id !== dailyQuote.id).slice(0, 6),
    ];

    const categoryRings = (['تفاؤل', 'طمأنينة', 'نجاح', 'أدعية', 'حكم'] as QuoteCategory[]).map(
      (cat) => {
        const items = QUOTES_DATA.filter((q) => q.category === cat);
        return {
          id: `story-${cat}`,
          label: cat,
          coverSrc: items[0]?.src || resolveAssetPath('images/1.jpg'),
          quotes: items,
          isDaily: false,
        };
      }
    );

    return [
      {
        id: 'story-daily',
        label: 'قصص اليوم',
        coverSrc: dailyQuote.src,
        quotes: dailyCollection,
        isDaily: true,
      },
      ...categoryRings,
    ];
  }, [dailyQuote]);

  // Order quotes so today's featured quote is first when viewing "الكل"
  const orderedQuotes = useMemo(() => {
    const rest = QUOTES_DATA.filter((_, idx) => idx !== dailyIndex);
    const allOrdered = [dailyQuote, ...rest];
    return allOrdered.filter((q) => {
      const catMatch = selectedCategory === 'الكل' || q.category === selectedCategory;
      const query = searchQuery.trim();
      const searchMatch =
        !query || q.title.includes(query) || q.category.includes(query);
      return catMatch && searchMatch;
    });
  }, [dailyIndex, dailyQuote, selectedCategory, searchQuery]);

  const currentQuote = orderedQuotes[activeIndex] || orderedQuotes[0] || null;
  const prevQuote = activeIndex > 0 ? orderedQuotes[activeIndex - 1] : null;
  const nextQuote =
    activeIndex < orderedQuotes.length - 1 ? orderedQuotes[activeIndex + 1] : null;

  useEffect(() => {
    setActiveIndex(0);
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTo({ top: 0 });
    }
  }, [selectedCategory, viewMode]);

  useEffect(() => {
    if (currentQuote) {
      setNoteDraft(reflections[currentQuote.id]?.text || '');
    }
  }, [currentQuote?.id, reflections]);

  const stepQuote = (delta: number) => {
    if (orderedQuotes.length === 0) return;
    const nextIdx = Math.max(0, Math.min(orderedQuotes.length - 1, activeIndex + delta));
    if (nextIdx === activeIndex) return;
    setTransitionDir(delta > 0 ? 'next' : 'prev');
    setActiveIndex(nextIdx);
    const container = feedContainerRef.current;
    if (container) {
      container.scrollTo({ top: nextIdx * container.clientHeight, behavior: 'smooth' });
    }
  };

  // Keyboard navigation on desktop cinematic view
  useEffect(() => {
    if (viewMode !== 'cinematic' || activeStory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        stepQuote(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        stepQuote(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, activeIndex, orderedQuotes.length, activeStory]);

  const handleDesktopWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 18) return;
    const now = Date.now();
    if (now - lastWheelRef.current < 380) return;
    lastWheelRef.current = now;
    if (e.deltaY > 0) stepQuote(1);
    else stepQuote(-1);
  };

  const handleDesktopPointerDown = (e: React.PointerEvent) => {
    pointerStartYRef.current = e.clientY;
  };

  const handleDesktopPointerUp = (e: React.PointerEvent) => {
    if (pointerStartYRef.current === null) return;
    const diff = pointerStartYRef.current - e.clientY;
    pointerStartYRef.current = null;
    if (Math.abs(diff) > 48) {
      stepQuote(diff > 0 ? 1 : -1);
    }
  };

  const handleMobileScroll = () => {
    const container = feedContainerRef.current;
    if (!container || container.clientHeight === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < orderedQuotes.length) {
      setTransitionDir(idx > activeIndex ? 'next' : 'prev');
      setActiveIndex(idx);
    }
  };

  const handleCardDoubleTap = (quote: QuoteItem) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      setHeartBurstId(quote.id);
      setTimeout(() => setHeartBurstId(null), 650);
      if (!likedIds.includes(quote.id)) {
        onEnsureLiked(quote.id);
        onToast('تم الحفظ في المفضلة');
      }
    }
    lastTapRef.current = now;
  };

  const handleSaveNote = (quoteId: string, text: string) => {
    onSaveReflection(quoteId, text);
    onToast(text.trim() ? 'تم حفظ تأملك في الدفتر' : 'تم مسح الملاحظة');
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

  return (
    <section
      className={`relative w-full flex flex-col ${
        viewMode === 'cinematic'
          ? 'h-[calc(100dvh-58px)] md:h-auto md:min-h-[100dvh] overflow-hidden md:overflow-visible'
          : 'min-h-[100dvh]'
      }`}
    >
      {/* Subtle Ambient Color Glow synced to active image */}
      {currentQuote && viewMode === 'cinematic' && (
        <div
          className="hidden md:block fixed inset-0 md:right-[264px] bg-cover bg-center opacity-[0.16] blur-[90px] pointer-events-none transition-all duration-700"
          style={{ backgroundImage: `url('${currentQuote.src}')` }}
        />
      )}

      {/* Top Strip: Instagram Mood Stories + Category Controls */}
      <div className="relative z-20 pt-13 md:pt-5 px-4 md:px-10 max-w-6xl w-full mx-auto flex flex-col gap-3">
        {/* Instagram-Style Stories Ring Rail */}
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar py-0.5">
            {storyRings.map((ring) => (
              <button
                key={ring.id}
                type="button"
                onClick={() => setActiveStory({ title: ring.label, quotes: ring.quotes })}
                className="group flex flex-col items-center gap-1.5 shrink-0 cursor-pointer min-w-[58px]"
              >
                <span
                  className={`p-[2px] rounded-full transition-transform duration-200 group-hover:scale-105 ${
                    ring.isDaily
                      ? 'bg-gradient-to-tr from-[#B6986E] via-[#F2E3CA] to-[#D6C5AE]'
                      : 'bg-gradient-to-tr from-[#D6C5AE]/45 to-[#D6C5AE]/85'
                  }`}
                >
                  <span className="block p-[2px] rounded-full bg-[#070708]">
                    <img
                      src={ring.coverSrc}
                      alt={ring.label}
                      className="w-11 h-11 md:w-12 md:h-12 rounded-full object-cover"
                    />
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-[#C8C2B8] group-hover:text-[#D6C5AE] whitespace-nowrap">
                  {ring.label}
                </span>
              </button>
            ))}
          </div>

          {/* Desktop View Switcher */}
          <div className="hidden sm:flex items-center gap-1 p-1 bg-[#111114]/90 border border-white/[0.08] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('cinematic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                viewMode === 'cinematic'
                  ? 'bg-[#D6C5AE] text-[#070708]'
                  : 'text-[#9C978E] hover:text-[#F5F2EC]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>ريلز</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#D6C5AE] text-[#070708]'
                  : 'text-[#9C978E] hover:text-[#F5F2EC]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>المعرض</span>
            </button>
          </div>
        </div>

        {/* Clean Category Tabs + Mobile View Switcher */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer ${
                    active
                      ? 'bg-[#D6C5AE]/18 text-[#D6C5AE] border border-[#D6C5AE]/40'
                      : 'text-[#8C877E] hover:text-[#F5F2EC] border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              setViewMode((m) => (m === 'cinematic' ? 'grid' : 'cinematic'))
            }
            aria-label="تبديل طريقة العرض"
            className="sm:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-[11px] font-bold text-[#D6C5AE] shrink-0 min-h-[36px]"
          >
            {viewMode === 'cinematic' ? (
              <>
                <Grid className="w-3.5 h-3.5" />
                <span>الشبكة</span>
              </>
            ) : (
              <>
                <Layers className="w-3.5 h-3.5" />
                <span>ريلز</span>
              </>
            )}
          </button>
        </div>

        {viewMode === 'grid' && (
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#8C877E] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث حسب التصنيف أو الموضوع..."
              className="w-full bg-[#111114] border border-white/10 focus:border-[#D6C5AE]/50 rounded-xl py-2.5 pr-10 pl-4 text-sm text-[#F5F2EC] placeholder:text-[#78746C] outline-none"
            />
          </div>
        )}
      </div>

      {/* MAIN STAGE */}
      {orderedQuotes.length === 0 ? (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 text-center text-[#9C978E]">
          <p className="text-sm mb-3">لا توجد رسائل مطابقة لبحثك حالياً.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('الكل');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-[#D6C5AE] text-[#070708] text-xs font-bold min-h-[40px] cursor-pointer"
          >
            عرض كل الرسائل
          </button>
        </div>
      ) : viewMode === 'cinematic' ? (
        <>
          {/* DESKTOP: Rare Editorial Gallery + TikTok Kinetic Reels Stage */}
          <div
            onWheel={handleDesktopWheel}
            className="hidden md:grid relative z-10 flex-1 max-w-6xl w-full mx-auto px-10 py-6 grid-cols-[minmax(0,460px)_1fr] gap-12 items-center"
          >
            {/* LEFT: Kinetic Vertical Stack + TikTok Floating Action Rail */}
            <div className="flex items-center justify-center gap-5">
              {/* Vertical Reels Deck with Subtle Adjacent Peek */}
              <div
                onPointerDown={handleDesktopPointerDown}
                onPointerUp={handleDesktopPointerUp}
                className="relative flex items-center justify-center w-full max-w-[365px] h-[68vh] min-h-[460px]"
              >
                {/* Previous card subtle depth peek */}
                {prevQuote && (
                  <div
                    onClick={() => stepQuote(-1)}
                    title="السابقة"
                    className="absolute -top-4 inset-x-6 h-16 rounded-t-2xl overflow-hidden opacity-25 scale-[0.94] border border-[#D6C5AE]/20 cursor-pointer transition-all hover:opacity-45"
                  >
                    <img
                      src={prevQuote.src}
                      alt=""
                      className="w-full h-full object-cover blur-[1px]"
                    />
                  </div>
                )}

                {/* Next card subtle depth peek */}
                {nextQuote && (
                  <div
                    onClick={() => stepQuote(1)}
                    title="التالية"
                    className="absolute -bottom-4 inset-x-6 h-16 rounded-b-2xl overflow-hidden opacity-25 scale-[0.94] border border-[#D6C5AE]/20 cursor-pointer transition-all hover:opacity-45"
                  >
                    <img
                      src={nextQuote.src}
                      alt=""
                      className="w-full h-full object-cover blur-[1px]"
                    />
                  </div>
                )}

                {/* Active Gallery Print Card */}
                {currentQuote && (
                  <div
                    key={currentQuote.id}
                    onClick={() => handleCardDoubleTap(currentQuote)}
                    className={`relative z-10 w-full h-full rounded-2xl overflow-hidden bg-[#0C0C0E] border border-[#D6C5AE]/28 shadow-[0_28px_70px_rgba(0,0,0,0.85)] select-none cursor-pointer ${
                      transitionDir === 'next' ? 'animate-reel-next' : 'animate-reel-prev'
                    }`}
                  >
                    <img
                      src={currentQuote.src}
                      alt={currentQuote.title}
                      draggable={false}
                      className="w-full h-full object-cover"
                    />

                    {/* Subtle Gallery Frame Bottom Scrim */}
                    <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none">
                      <div className="text-[11px] text-[#D6C5AE] font-semibold">
                        {currentQuote.category}
                        {currentQuote.id === dailyQuote.id ? ' · رسالة اليوم' : ''}
                      </div>
                    </div>

                    {heartBurstId === currentQuote.id && (
                      <Heart className="w-24 h-24 text-[#D6C5AE] fill-[#D6C5AE] absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-xl" />
                    )}
                  </div>
                )}
              </div>

              {/* TikTok-Style Floating Vertical Action Rail */}
              {currentQuote && (
                <div className="flex flex-col items-center gap-4 shrink-0">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => stepQuote(-1)}
                    aria-label="الرسالة السابقة"
                    className="w-11 h-11 rounded-full bg-[#131316]/90 border border-white/10 hover:border-[#D6C5AE]/45 text-[#F5F2EC] disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-5 h-5" />
                  </button>

                  <div className="w-[1px] h-4 bg-[#D6C5AE]/20" />

                  <button
                    type="button"
                    onClick={() => onToggleLike(currentQuote.id)}
                    aria-label="حفظ بالمفضلة"
                    className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                      likedIds.includes(currentQuote.id)
                        ? 'bg-[#D6C5AE] text-[#070708] border-[#D6C5AE] scale-105'
                        : 'bg-[#131316]/90 text-[#D6C5AE] border-[#D6C5AE]/30 hover:bg-[#D6C5AE]/15'
                    }`}
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        likedIds.includes(currentQuote.id) ? 'fill-[#070708]' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenFocus(currentQuote)}
                    aria-label="وضع التأمل الصافي"
                    title="وضع التأمل الصافي"
                    className="w-12 h-12 rounded-full bg-[#131316]/90 text-[#D6C5AE] border border-[#D6C5AE]/30 hover:bg-[#D6C5AE]/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Eye className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemixInStudio(currentQuote.src)}
                    aria-label="تعديل في الاستوديو"
                    title="تعديل في الاستوديو"
                    className="w-12 h-12 rounded-full bg-[#131316]/90 text-[#D6C5AE] border border-[#D6C5AE]/30 hover:bg-[#D6C5AE]/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <PenTool className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownload(currentQuote.src)}
                    aria-label="تنزيل البطاقة"
                    title="تنزيل البطاقة"
                    className="w-12 h-12 rounded-full bg-[#131316]/90 text-[#D6C5AE] border border-[#D6C5AE]/30 hover:bg-[#D6C5AE]/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Download className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onShare(currentQuote.src, currentQuote.title)}
                    aria-label="مشاركة"
                    title="مشاركة"
                    className="w-12 h-12 rounded-full bg-[#131316]/90 text-[#D6C5AE] border border-[#D6C5AE]/30 hover:bg-[#D6C5AE]/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Send className="w-5 h-5" />
                  </button>

                  <div className="w-[1px] h-4 bg-[#D6C5AE]/20" />

                  <button
                    type="button"
                    disabled={activeIndex >= orderedQuotes.length - 1}
                    onClick={() => stepQuote(1)}
                    aria-label="الرسالة التالية"
                    className="w-11 h-11 rounded-full bg-[#131316]/90 border border-white/10 hover:border-[#D6C5AE]/45 text-[#F5F2EC] disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* RIGHT: Rare Unboxed Editorial Companion Column */}
            {currentQuote && (
              <div className="flex flex-col gap-7">
                {/* Editorial Index & Date Header */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#D6C5AE] font-semibold tabular-nums">
                    <span>
                      {String(activeIndex + 1).padStart(2, '0')} /{' '}
                      {String(orderedQuotes.length).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuote.category}</span>
                    {currentQuote.id === dailyQuote.id && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>اختيار اليوم</span>
                      </>
                    )}
                  </div>

                  <h1 className="font-display text-3xl font-extrabold text-[#F5F2EC] leading-snug">
                    {currentQuote.title}
                  </h1>

                  <p className="text-sm text-[#9C978E]">
                    {dateInfo.greeting} — {dateInfo.gregorian}
                    {dateInfo.hijri ? ` · ${dateInfo.hijri}` : ''}
                  </p>
                </div>

                {/* Hairline Divider */}
                <div className="h-[1px] bg-[#D6C5AE]/12" />

                {/* Personal Reflection Inline Input */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="desktop-reflection-input"
                      className="text-xs font-bold text-[#F5F2EC]"
                    >
                      خاطرتك حول هذه الرسالة
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveStory({
                          title: 'قصص اليوم',
                          quotes: storyRings[0].quotes,
                        })
                      }
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#D6C5AE] hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>عرض كقصص سريعة</span>
                    </button>
                  </div>

                  <textarea
                    id="desktop-reflection-input"
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="سجّل شعوراً أو دعاءً أو فكرة ألهمتك بها هذه البطاقة..."
                    className="w-full bg-[#101013] border border-white/10 focus:border-[#D6C5AE]/45 rounded-xl p-3.5 text-sm text-[#F5F2EC] placeholder:text-[#6E6A63] outline-none resize-none transition-colors"
                  />

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5" aria-label="انتظام آخر 7 أيام">
                      {weekDaysStrip.map((d) => (
                        <span
                          key={d.key}
                          title={d.key}
                          className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center ${
                            d.visited
                              ? 'bg-[#D6C5AE]/20 text-[#D6C5AE] border border-[#D6C5AE]/35'
                              : 'bg-white/[0.03] text-[#6E6A63]'
                          }`}
                        >
                          {d.label}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSaveNote(currentQuote.id, noteDraft)}
                      className="px-5 py-2.5 rounded-xl bg-[#D6C5AE] hover:bg-[#E5D4BC] text-[#070708] text-xs font-extrabold transition-colors min-h-[40px] cursor-pointer"
                    >
                      حفظ في الدفتر
                    </button>
                  </div>
                </div>

                {/* Keyboard / Wheel Tip */}
                <div className="pt-4 border-t border-[#D6C5AE]/10 flex items-center justify-between text-xs text-[#78746C]">
                  <span>مرّر بعجلة الفأرة أو استخدم الأسهم للتنقل</span>
                  {currentQuote.id !== dailyQuote.id && selectedCategory === 'الكل' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTransitionDir('prev');
                        setActiveIndex(0);
                      }}
                      className="text-[#D6C5AE] font-semibold hover:underline cursor-pointer"
                    >
                      العودة لاختيار اليوم
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* MOBILE: Full-Height TikTok Reels Vertical Snap + Overlaid Floating Action Stack */}
          <div
            ref={feedContainerRef}
            onScroll={handleMobileScroll}
            className="md:hidden relative z-10 flex-1 min-h-0 overflow-y-scroll snap-y snap-mandatory no-scrollbar mt-1"
          >
            {orderedQuotes.map((quote) => {
              const liked = likedIds.includes(quote.id);
              const hasNote = Boolean(reflections[quote.id]?.text);
              return (
                <div
                  key={quote.id}
                  className="h-full w-full snap-start snap-always flex items-center justify-center px-3 pb-2 pt-1"
                >
                  <div
                    onClick={() => handleCardDoubleTap(quote)}
                    className="relative w-full max-w-[400px] h-full rounded-2xl overflow-hidden bg-[#0B0B0D] border border-[#D6C5AE]/22 shadow-2xl"
                  >
                    <img
                      src={quote.src}
                      alt={quote.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />

                    {/* Bottom Scrim Metadata */}
                    <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />
                    <div className="absolute bottom-4 right-4 left-16 z-10 pointer-events-none">
                      <div className="text-[11px] text-[#D6C5AE] font-semibold">
                        {quote.category}
                        {quote.id === dailyQuote.id ? ' · رسالة اليوم' : ''}
                      </div>
                      <h2 className="font-display text-base font-bold text-[#F5F2EC] truncate mt-0.5">
                        {quote.title}
                      </h2>
                    </div>

                    {/* TikTok-Style Floating Vertical Action Stack (Left edge for RTL) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-4 left-3 z-20 flex flex-col items-center gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleLike(quote.id)}
                        aria-label="إعجاب"
                        className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
                          liked
                            ? 'bg-[#D6C5AE] text-[#070708] border-[#D6C5AE]'
                            : 'bg-black/55 text-[#F5F2EC] border-white/20'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${liked ? 'fill-[#070708]' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft(reflections[quote.id]?.text || '');
                          setMobileNoteQuote(quote);
                        }}
                        aria-label="كتابة خاطرة"
                        className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md border cursor-pointer ${
                          hasNote
                            ? 'bg-[#D6C5AE]/25 text-[#D6C5AE] border-[#D6C5AE]/60'
                            : 'bg-black/55 text-[#F5F2EC] border-white/20'
                        }`}
                      >
                        <BookOpenText className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenFocus(quote)}
                        aria-label="وضع التأمل"
                        className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
                      >
                        <Eye className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemixInStudio(quote.src)}
                        aria-label="تعديل في الاستوديو"
                        className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
                      >
                        <PenTool className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onShare(quote.src, quote.title)}
                        aria-label="مشاركة"
                        className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>

                    {heartBurstId === quote.id && (
                      <Heart className="w-24 h-24 text-[#D6C5AE] fill-[#D6C5AE] absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* GALLERY GRID MODE */
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 md:px-10 py-5 pb-24 md:pb-12">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {orderedQuotes.map((quote, idx) => {
              const liked = likedIds.includes(quote.id);
              return (
                <article
                  key={quote.id}
                  className="group bg-[#101013] border border-white/[0.08] hover:border-[#D6C5AE]/40 rounded-2xl overflow-hidden flex flex-col transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setViewMode('cinematic');
                    }}
                    className="relative aspect-[9/14] w-full overflow-hidden bg-[#0B0B0D] cursor-pointer"
                  >
                    <img
                      src={quote.src}
                      alt={quote.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>

                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#D6C5AE] font-semibold">
                        {quote.category}
                        {quote.id === dailyQuote.id ? ' · اليوم' : ''}
                      </div>
                      <h3 className="text-xs font-bold text-[#F5F2EC] truncate">
                        {quote.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(quote.id)}
                      aria-label="حفظ بالمفضلة"
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        liked
                          ? 'bg-[#D6C5AE] text-[#070708]'
                          : 'bg-white/5 text-[#A8A39B] hover:text-[#D6C5AE]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#070708]' : ''}`} />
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
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNoteQuote(null);
          }}
        >
          <div className="bg-[#111114] border-t border-[#D6C5AE]/25 rounded-t-3xl p-5 w-full max-w-md pb-8">
            <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-bold text-[#F5F2EC]">
                خاطرتك حول الرسالة
              </h3>
              <button
                type="button"
                onClick={() => setMobileNoteQuote(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full bg-white/5 text-[#D6C5AE] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="اكتب شعوراً أو دعاءً أو فكرة ألهمتك بها هذه البطاقة..."
              className="w-full bg-[#18181D] border border-white/10 focus:border-[#D6C5AE] rounded-xl p-3 text-sm text-[#F5F2EC] outline-none resize-none mb-3"
            />
            <button
              type="button"
              onClick={() => {
                handleSaveNote(mobileNoteQuote.id, noteDraft);
                setMobileNoteQuote(null);
              }}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#D6C5AE] text-[#070708] font-bold text-sm"
            >
              حفظ في دفتر التأملات
            </button>
          </div>
        </div>
      )}

      {/* Instagram Stories Interactive Viewer */}
      {activeStory && (
        <StoryViewer
          title={activeStory.title}
          quotes={activeStory.quotes}
          likedIds={likedIds}
          onClose={() => setActiveStory(null)}
          onToggleLike={onToggleLike}
          onShare={onShare}
          onDownload={onDownload}
          onRemixInStudio={onRemixInStudio}
        />
      )}
    </section>
  );
};
