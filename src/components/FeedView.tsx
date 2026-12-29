import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  EyeOff,
  FolderPlus,
  Heart,
  History,
  LayoutGrid,
  Maximize2,
  MoreHorizontal,
  NotebookPen,
  PenLine,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Square,
  Timer,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  formatArabicDates,
  getDailyQuoteIndex,
  QUOTES_DATA,
} from '../data/quotes';
import {
  FeedViewMode,
  QuoteCategory,
  QuoteItem,
  ReflectionNote,
  StudioRemixPayload,
} from '../types';
import {
  buildWeekDaysStrip,
  pushRecentQuoteId,
  readDraftMap,
  readStringArray,
  RECENT_QUOTES_KEY,
  REFLECTION_DRAFTS_KEY,
} from '../utils/cardLayout';
import { copyShareLink, formatQuoteShareText } from '../utils/media';
import { buildFeedQuotes } from '../utils/quoteEngine';
import { ContemplationModal } from './Modals';
import { QuotePrintCard } from './QuotePrintCard';

interface FeedViewProps {
  likedIds: string[];
  onToggleLike: (quoteId: string) => void;
  onEnsureLiked: (quoteId: string) => void;
  onOpenFolderAssign: (itemId: string) => void;
  onShare: (quote: QuoteItem) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (payload: StudioRemixPayload) => void;
  onOpenFocus?: (quote: QuoteItem) => void;
  reflections: Record<string, ReflectionNote>;
  onSaveReflection: (quoteId: string, text: string) => void;
  seenQuoteIds: string[];
  hiddenQuoteIds: string[];
  onMarkSeen: (quoteId: string) => void;
  onHideQuote: (quoteId: string) => void;
  onUnhideQuote: (quoteId: string) => void;
  onResetSeenCycle: () => void;
  onCategoryVisit?: (category: QuoteCategory) => void;
  visitedDays: string[];
  initialViewMode?: FeedViewMode;
  onToast: (
    msg: string,
    options?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
  ) => void;
}

/** Instant crisp Arabic tooltip anchored above toolbar buttons */
const ActionTooltip: React.FC<{ label: string; align?: 'center' | 'start' | 'end' }> = ({
  label,
  align = 'center',
}) => {
  const pos =
    align === 'start'
      ? 'right-0'
      : align === 'end'
      ? 'left-0'
      : 'left-1/2 -translate-x-1/2';
  return (
    <span
      role="tooltip"
      className={`pointer-events-none select-none absolute bottom-full mb-2 ${pos} px-2 py-1 rounded-md bg-cta-bg text-cta-fg font-ui text-[11px] font-medium whitespace-nowrap shadow-[var(--shadow-sm)] opacity-0 translate-y-1 group-hover/tip:opacity-100 group-hover/tip:translate-y-0 group-focus-visible/tip:opacity-100 group-focus-visible/tip:translate-y-0 transition-all duration-150 z-50`}
    >
      {label}
    </span>
  );
};

const DISPLAY_MODES: {
  id: FeedViewMode;
  shortLabel: string;
  fullLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'focus', shortLabel: 'تركيز', fullLabel: 'وضع التركيز', icon: Square },
  { id: 'reflect', shortLabel: 'تأمل', fullLabel: 'وضع التأمل', icon: NotebookPen },
  { id: 'grid', shortLabel: 'معرض', fullLabel: 'وضع المعرض', icon: LayoutGrid },
];

export const FeedView: React.FC<FeedViewProps> = ({
  likedIds,
  onToggleLike,
  onEnsureLiked,
  onOpenFolderAssign,
  onShare,
  onDownload,
  onRemixInStudio,
  reflections,
  onSaveReflection,
  seenQuoteIds,
  hiddenQuoteIds,
  onMarkSeen,
  onHideQuote,
  onUnhideQuote,
  onResetSeenCycle,
  onCategoryVisit,
  visitedDays,
  initialViewMode = 'reflect',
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

  // Reflection draft & feedback state
  const [draftMap, setDraftMap] = useState<Record<string, string>>(() => {
    try {
      return readDraftMap(localStorage.getItem(REFLECTION_DRAFTS_KEY));
    } catch {
      return {};
    }
  });
  const [noteDraft, setNoteDraft] = useState('');
  const [draftStatus, setDraftStatus] = useState<'idle' | 'draft-saved' | 'committed'>('idle');
  const [justSavedNote, setJustSavedNote] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const [mobileNoteQuote, setMobileNoteQuote] = useState<QuoteItem | null>(null);

  // Recently viewed quote IDs
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      return readStringArray(localStorage.getItem(RECENT_QUOTES_KEY));
    } catch {
      return [];
    }
  });

  // Menus & fullscreen reading
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [fullscreenState, setFullscreenState] = useState<{
    open: boolean;
    startWithTimer: boolean;
  }>({ open: false, startWithTimer: false });

  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileMoreMenuRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<number>(0);
  const wheelLockedRef = useRef<boolean>(false);
  const wheelIdleTimerRef = useRef<number | null>(null);
  const lastWheelStepRef = useRef<number>(0);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeTriggeredRef = useRef(false);
  const stageSectionRef = useRef<HTMLElement | null>(null);
  const draftTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const saveFeedbackTimerRef = useRef<number | null>(null);
  const pendingRestoreIdRef = useRef<string | null>(null);

  const dailyIndex = useMemo(() => getDailyQuoteIndex(), []);
  const dailyQuote = QUOTES_DATA[dailyIndex] || QUOTES_DATA[0];
  const dateInfo = useMemo(() => formatArabicDates(), []);
  const isStageMode = viewMode === 'focus' || viewMode === 'reflect';

  // Freeze seen-order snapshot for the current reading session so marking a quote
  // seen after 900ms never re-sorts the deck and yanks the card out from under the reader.
  const [sessionSeenSnapshot, setSessionSeenSnapshot] = useState<string[]>(seenQuoteIds);

  useEffect(() => {
    setSessionSeenSnapshot(seenQuoteIds);
    // Intentionally refresh only when changing category; cycle resets update snapshot directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  const orderedQuotes = useMemo(() => {
    return buildFeedQuotes({
      allQuotes: QUOTES_DATA,
      dailyQuoteId: dailyQuote.id,
      selectedCategory,
      searchQuery,
      seenQuoteIds: sessionSeenSnapshot,
      hiddenQuoteIds,
    });
  }, [dailyQuote.id, selectedCategory, searchQuery, sessionSeenSnapshot, hiddenQuoteIds]);

  const currentQuote = orderedQuotes[activeIndex] || orderedQuotes[0] || null;
  const isLiked = currentQuote ? likedIds.includes(currentQuote.id) : false;
  const hasCommittedNote = currentQuote
    ? Boolean(reflections[currentQuote.id]?.text?.trim())
    : false;
  const isOnDailyQuote = currentQuote?.id === dailyQuote.id;

  // Lock page scrolling completely in Focus and Reflect modes (no browser scrollbar/arrows)
  useEffect(() => {
    if (!isStageMode) return;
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
  }, [isStageMode]);

  useEffect(() => {
    setActiveIndex(0);
    setDragOffsetY(0);
    setMoreMenuOpen(false);
  }, [selectedCategory, searchQuery]);

  // Restore exact quote ID after Undo from hide (independent of seen/unseen sorting)
  useEffect(() => {
    const restoreId = pendingRestoreIdRef.current;
    if (!restoreId) return;
    const restoredIdx = orderedQuotes.findIndex((q) => q.id === restoreId);
    if (restoredIdx >= 0) {
      setActiveIndex(restoredIdx);
      pendingRestoreIdRef.current = null;
    }
  }, [orderedQuotes]);

  // Keep current active quote index valid if list shrinks
  useEffect(() => {
    if (activeIndex >= orderedQuotes.length && orderedQuotes.length > 0) {
      setActiveIndex(orderedQuotes.length - 1);
    }
  }, [orderedQuotes.length, activeIndex]);

  // Close three-dot menu on outside click or Escape
  useEffect(() => {
    if (!moreMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = moreMenuRef.current?.contains(target);
      const inMobile = mobileMoreMenuRef.current?.contains(target);
      if (!inDesktop && !inMobile) setMoreMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [moreMenuOpen]);

  // Track seen messages & recently viewed list
  useEffect(() => {
    if (!isStageMode || !currentQuote) return;
    const qId = currentQuote.id;
    setRecentIds((prev) => {
      const next = pushRecentQuoteId(prev, qId, 8);
      try {
        localStorage.setItem(RECENT_QUOTES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
    const t = window.setTimeout(() => onMarkSeen(qId), 900);
    return () => window.clearTimeout(t);
  }, [isStageMode, currentQuote?.id, onMarkSeen]);

  // Preload adjacent photographic cards
  useEffect(() => {
    if (!isStageMode || orderedQuotes.length === 0) return;
    [activeIndex - 1, activeIndex + 1, activeIndex + 2].forEach((idx) => {
      const candidate = orderedQuotes[idx];
      if (candidate?.src) {
        const img = new Image();
        img.src = candidate.src;
      }
    });
  }, [activeIndex, orderedQuotes, isStageMode]);

  // Sync note editor with saved draft (priority) or committed reflection
  useEffect(() => {
    if (!currentQuote) return;
    const qId = currentQuote.id;
    const committed = reflections[qId]?.text || '';
    const savedDraft = draftMap[qId];
    if (savedDraft !== undefined && savedDraft !== committed) {
      setNoteDraft(savedDraft);
      setDraftStatus(savedDraft.trim() ? 'draft-saved' : 'idle');
    } else {
      setNoteDraft(committed);
      setDraftStatus(committed.trim() ? 'committed' : 'idle');
    }
  }, [currentQuote?.id, reflections]);

  // Clear transient copy/save feedback only when switching quotes
  useEffect(() => {
    setJustSavedNote(false);
    setJustCopied(false);
  }, [currentQuote?.id]);

  // Auto-save unsaved reflection draft after 350ms pause
  const handleNoteChange = useCallback(
    (value: string) => {
      setNoteDraft(value);
      setJustSavedNote(false);
      if (!currentQuote) return;
      const qId = currentQuote.id;
      const committed = reflections[qId]?.text || '';
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
      }
      draftTimerRef.current = window.setTimeout(() => {
        setDraftMap((prev) => {
          const next = { ...prev };
          if (value === committed || !value.trim()) {
            delete next[qId];
          } else {
            next[qId] = value;
          }
          try {
            localStorage.setItem(REFLECTION_DRAFTS_KEY, JSON.stringify(next));
          } catch {
            // ignore quota errors
          }
          return next;
        });
        setDraftStatus(
          value === committed
            ? committed.trim()
              ? 'committed'
              : 'idle'
            : value.trim()
            ? 'draft-saved'
            : 'idle'
        );
      }, 350);
    },
    [currentQuote, reflections]
  );

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
      }
    };
  }, []);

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

  // True single-gesture wheel lock: prevents inertia/trackpad momentum from skipping multiple cards
  useEffect(() => {
    if (!isStageMode || fullscreenState.open) return;
    const node = stageSectionRef.current;
    if (!node) return;
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('textarea, input, [role="tablist"], [role="menu"]')) return;
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();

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
  }, [isStageMode, fullscreenState.open, stepQuote]);

  // Keyboard navigation (arrows + 'f' for fullscreen)
  useEffect(() => {
    if (!isStageMode || mobileNoteQuote || fullscreenState.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepQuote(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepQuote(-1);
      } else if ((e.key === 'f' || e.key === 'F') && currentQuote) {
        e.preventDefault();
        setFullscreenState({ open: true, startWithTimer: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isStageMode, stepQuote, mobileNoteQuote, fullscreenState.open, currentQuote]);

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
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    onSaveReflection(quoteId, text);
    setDraftMap((prev) => {
      const next = { ...prev };
      delete next[quoteId];
      try {
        localStorage.setItem(REFLECTION_DRAFTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setDraftStatus(text.trim() ? 'committed' : 'idle');
    if (text.trim()) {
      setJustSavedNote(true);
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
      }
      saveFeedbackTimerRef.current = window.setTimeout(() => setJustSavedNote(false), 1600);
    }
    onToast(text.trim() ? 'تم حفظ الخاطرة في تأملاتي' : 'تم مسح الخاطرة');
  };

  const handleCopyQuote = async (quote: QuoteItem) => {
    const text = formatQuoteShareText(quote.text, quote.sourceRef, quote.author);
    const ok = await copyShareLink(text);
    if (ok) {
      setJustCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setJustCopied(false), 1600);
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

  const handleHide = (quote: QuoteItem) => {
    const hiddenId = quote.id;
    onHideQuote(hiddenId);
    setActiveIndex((prev) => Math.max(0, prev >= orderedQuotes.length - 1 ? prev - 1 : prev));
    onToast('تم إخفاء الرسالة', {
      actionLabel: 'تراجع',
      durationMs: 5000,
      onAction: () => {
        pendingRestoreIdRef.current = hiddenId;
        onUnhideQuote(hiddenId);
      },
    });
  };

  const jumpToDaily = () => {
    if (selectedCategory !== 'الكل' || searchQuery) {
      setSelectedCategory('الكل');
      setSearchQuery('');
      setSearchOpen(false);
    }
    setTransitionDir('prev');
    setActiveIndex(0);
    if (viewMode === 'grid') setViewMode('reflect');
  };

  const jumpToQuoteId = (quoteId: string) => {
    const idx = orderedQuotes.findIndex((q) => q.id === quoteId);
    if (idx >= 0) {
      setTransitionDir(idx > activeIndex ? 'next' : 'prev');
      setActiveIndex(idx);
      if (viewMode === 'grid') setViewMode('reflect');
      return;
    }
    // If filtered out, reset filter to All and jump
    setSelectedCategory('الكل');
    setSearchQuery('');
    const allOrdered = buildFeedQuotes({
      allQuotes: QUOTES_DATA,
      dailyQuoteId: dailyQuote.id,
      selectedCategory: 'الكل',
      searchQuery: '',
      seenQuoteIds: sessionSeenSnapshot,
      hiddenQuoteIds,
    });
    const fallbackIdx = allOrdered.findIndex((q) => q.id === quoteId);
    if (fallbackIdx >= 0) {
      setActiveIndex(fallbackIdx);
      if (viewMode === 'grid') setViewMode('reflect');
    }
  };

  const weekDaysStrip = useMemo(() => buildWeekDaysStrip(visitedDays), [visitedDays]);

  const recentQuotes = useMemo(() => {
    const hiddenSet = new Set(hiddenQuoteIds);
    const currentId = currentQuote?.id;
    return recentIds
      .filter((id) => id !== currentId && !hiddenSet.has(id))
      .map((id) => QUOTES_DATA.find((q) => q.id === id))
      .filter((q): q is QuoteItem => Boolean(q))
      .slice(0, 4);
  }, [recentIds, hiddenQuoteIds, currentQuote?.id]);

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

  const renderMoreMenu = (quote: QuoteItem, alignClass: string = 'left-0') => (
    <div
      role="menu"
      aria-label="إجراءات إضافية"
      className={`absolute bottom-full mb-2.5 ${alignClass} w-[212px] bg-ivory border border-line rounded-xl shadow-[var(--shadow-dialog)] p-1.5 flex flex-col gap-0.5 z-50 animate-view-in`}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMoreMenuOpen(false);
          onEnsureLiked(quote.id);
          onOpenFolderAssign(quote.id);
        }}
        className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
      >
        <FolderPlus className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
        <span>حفظ في مجلد</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMoreMenuOpen(false);
          handleRemix(quote);
        }}
        className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
      >
        <PenLine className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
        <span>تعديل في الاستوديو</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMoreMenuOpen(false);
          setFullscreenState({ open: true, startWithTimer: true });
        }}
        className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
      >
        <Timer className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
        <span>تأمل هادئ (دقيقة)</span>
      </button>

      {quote.src && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMoreMenuOpen(false);
            onDownload(quote.src!);
          }}
          className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink hover:bg-canvas transition-colors text-right cursor-pointer"
        >
          <Download className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
          <span>تنزيل البطاقة</span>
        </button>
      )}

      {!isOnDailyQuote && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMoreMenuOpen(false);
            jumpToDaily();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-brass-text hover:bg-canvas transition-colors text-right cursor-pointer"
        >
          <Sparkles className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span>العودة لرسالة اليوم</span>
        </button>
      )}

      {unseenInCategoryCount === 0 && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMoreMenuOpen(false);
            onResetSeenCycle();
            setSessionSeenSnapshot([]);
            onToast('أُعيد ضبط دورة القراءة');
          }}
          className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-brass-text hover:bg-canvas transition-colors text-right cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span>إعادة ضبط الدورة</span>
        </button>
      )}

      <div className="my-1 h-[1px] bg-line mx-1.5" aria-hidden="true" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMoreMenuOpen(false);
          handleHide(quote);
        }}
        className="w-full flex items-center gap-2.5 px-2.5 h-[36px] rounded-lg font-ui text-xs font-medium text-ink-2 hover:text-crimson hover:bg-crimson/10 transition-colors text-right cursor-pointer"
      >
        <EyeOff className="w-4 h-4 shrink-0" strokeWidth={1.8} />
        <span>إخفاء هذه الرسالة</span>
      </button>
    </div>
  );

  return (
    <section
      ref={stageSectionRef}
      className={
        isStageMode
          ? 'relative w-full h-[100dvh] flex flex-col overflow-hidden overscroll-none mobile-top-offset mobile-bottom-offset md:pt-0 md:pb-0'
          : 'relative w-full min-h-[100dvh] flex flex-col mobile-top-offset mobile-bottom-offset md:pt-0 md:pb-0'
      }
    >
      {/* Top Bar — Categories + Search + 3 Display Modes */}
      <div className="shrink-0 w-full max-w-[1140px] mx-auto px-4 md:px-7 md:pt-3 pb-0">
        <div className="flex items-center justify-between gap-2 border-b border-line">
          <div
            role="tablist"
            aria-label="تصنيفات الرسائل"
            className="flex items-center gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar min-w-0 flex-1"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCategory(cat);
                    if (cat !== 'الكل') onCategoryVisit?.(cat);
                  }}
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

          <div className="flex items-center gap-1.5 shrink-0 py-1">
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
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                searchOpen || searchQuery
                  ? 'text-brass-text bg-brass/12'
                  : 'text-ink-2 hover:text-ink hover:bg-ivory'
              }`}
            >
              <Search className="w-4 h-4" strokeWidth={1.8} />
            </button>

            {/* 3 Display Modes Segmented Switcher */}
            <div
              role="group"
              aria-label="أوضاع العرض"
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-linen border border-line"
            >
              {DISPLAY_MODES.map((mode) => {
                const Icon = mode.icon;
                const active = viewMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={mode.fullLabel}
                    title={mode.fullLabel}
                    onClick={() => setViewMode(mode.id)}
                    className={`flex items-center gap-1.5 h-7 px-2 sm:px-2.5 rounded-md font-ui text-[11.5px] transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-ivory text-ink font-semibold shadow-[var(--shadow-xs)]'
                        : 'text-ink-muted hover:text-ink font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-brass-text' : ''}`}
                      strokeWidth={active ? 2 : 1.75}
                    />
                    <span className={active ? 'inline' : 'hidden sm:inline'}>
                      {mode.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {(searchOpen || viewMode === 'grid') && (
          <div className="flex items-center gap-2 mt-2.5 mb-0.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في نص الرسالة أو المصدر أو الوسم..."
                className="ds-input w-full py-2 pr-10 pl-9 text-sm"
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
              <span className="font-ui text-xs text-ink-soft tabular-nums shrink-0">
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
            className="ds-btn-primary px-4 py-2 text-xs min-h-[40px] cursor-pointer"
          >
            عرض كل الرسائل
          </button>
        </div>
      ) : isStageMode && currentQuote ? (
        <>
          {/* MOBILE & TABLET PORTRAIT: Maximized Card + Organized Action Bar */}
          <div
            className="lg:hidden flex-1 min-h-0 flex flex-col justify-between px-3.5 md:px-8 pt-2 pb-2 md:pb-4"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="shrink-0 flex items-center justify-between text-[12px] font-ui text-ink-muted mb-1.5 px-1">
              <div className="truncate min-w-0 flex items-center gap-1.5">
                <span className="text-brass-text font-semibold">{currentQuote.category}</span>
                {isOnDailyQuote ? (
                  <>
                    <span className="opacity-50" aria-hidden="true">·</span>
                    <span className="text-ink-2">رسالة اليوم</span>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={jumpToDaily}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brass-text hover:underline cursor-pointer mr-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>رسالة اليوم</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleHide(currentQuote)}
                aria-label="إخفاء هذه الرسالة"
                className="flex items-center gap-1 text-[11px] text-ink-faint hover:text-ink transition-colors cursor-pointer shrink-0"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء</span>
              </button>
            </div>

            {/* Maximized Hero Artwork */}
            <div className="flex-1 min-h-0 w-full flex items-center justify-center relative">
              <div
                key={currentQuote.id}
                onClick={() => handleCardDoubleTap(currentQuote)}
                style={{
                  transform: isDragging ? `translate3d(0, ${dragOffsetY}px, 0)` : undefined,
                  transition: isDragging
                    ? 'none'
                    : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`relative h-full w-full flex items-center justify-center select-none ${
                  !isDragging
                    ? transitionDir === 'next'
                      ? 'animate-card-next'
                      : 'animate-card-prev'
                    : ''
                }`}
              >
                <div className="h-full max-h-full max-w-full p-1.5 bg-ivory rounded-2xl border border-line print-elevation flex items-center justify-center">
                  <QuotePrintCard quote={currentQuote} variant="hero" />
                </div>

                {heartBurstId === currentQuote.id && (
                  <Heart className="w-20 h-20 text-crimson fill-crimson absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-md" />
                )}
              </div>
            </div>

            {/* Hairline Brass Reading Progress (RTL, no numerical counter) */}
            <div className="shrink-0 w-full max-w-[410px] md:max-w-[480px] mx-auto mt-2.5 mb-1">
              <div className="w-full h-[2px] bg-ink/[0.08] overflow-hidden rounded-full flex justify-start">
                <div
                  className="h-full bg-brass rounded-full transition-[width] duration-200"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>

            {/* Organized Mobile Action Toolbar */}
            <div className="shrink-0 w-full max-w-[410px] md:max-w-[480px] mx-auto flex items-center justify-between gap-1 px-1.5 py-1 rounded-xl bg-ivory border border-line shadow-[var(--shadow-xs)]">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onToggleLike(currentQuote.id)}
                  aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    isLiked
                      ? 'text-crimson bg-crimson/[0.1]'
                      : 'text-ink-2 hover:text-ink hover:bg-canvas'
                  }`}
                >
                  <Heart
                    className={`w-[18px] h-[18px] ${isLiked ? 'fill-crimson' : ''}`}
                    strokeWidth={1.85}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyQuote(currentQuote)}
                  aria-label="نسخ النص"
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    justCopied
                      ? 'text-sage bg-sage/12'
                      : 'text-ink-2 hover:text-ink hover:bg-canvas'
                  }`}
                >
                  {justCopied ? (
                    <Check className="w-[18px] h-[18px]" strokeWidth={2.2} />
                  ) : (
                    <Copy className="w-[17px] h-[17px]" strokeWidth={1.8} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileNoteQuote(currentQuote);
                  }}
                  aria-label="كتابة خاطرة"
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    hasCommittedNote || draftStatus === 'draft-saved'
                      ? 'text-brass-text bg-brass/12'
                      : 'text-ink-2 hover:text-ink hover:bg-canvas'
                  }`}
                >
                  <NotebookPen className="w-[17px] h-[17px]" strokeWidth={1.8} />
                </button>

                <button
                  type="button"
                  onClick={() => onShare(currentQuote)}
                  aria-label="مشاركة"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-ink-2 hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  <Share2 className="w-[17px] h-[17px]" strokeWidth={1.8} />
                </button>

                <button
                  type="button"
                  onClick={() => setFullscreenState({ open: true, startWithTimer: false })}
                  aria-label="قراءة بملء الشاشة"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-ink-2 hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-[17px] h-[17px]" strokeWidth={1.8} />
                </button>

                <div ref={mobileMoreMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((v) => !v)}
                    aria-expanded={moreMenuOpen}
                    aria-haspopup="menu"
                    aria-label="إجراءات إضافية"
                    className={`w-9 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      moreMenuOpen
                        ? 'bg-canvas text-ink'
                        : 'text-ink-2 hover:text-ink hover:bg-canvas'
                    }`}
                  >
                    <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  </button>
                  {moreMenuOpen && renderMoreMenu(currentQuote, 'left-0')}
                </div>
              </div>

              <div className="flex items-center gap-0.5 pr-1 border-r border-line">
                <button
                  type="button"
                  disabled={activeIndex <= 0}
                  onClick={() => stepQuote(-1)}
                  aria-label="الرسالة السابقة"
                  className="w-9 h-10 rounded-lg flex items-center justify-center text-ink disabled:opacity-25 cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= orderedQuotes.length - 1}
                  onClick={() => stepQuote(1)}
                  aria-label="الرسالة التالية"
                  className="w-9 h-10 rounded-lg flex items-center justify-center text-ink disabled:opacity-25 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP: Enlarged Composition (Focus = Centered Max | Reflect = Tight Balanced Pair) */}
          <div
            className={`hidden lg:grid flex-1 min-h-0 w-full mx-auto px-7 xl:px-9 py-3 items-center overflow-hidden ${
              viewMode === 'focus'
                ? 'max-w-[780px] grid-cols-1'
                : 'max-w-[1060px] grid-cols-[minmax(0,1.25fr)_minmax(290px,360px)] gap-7 xl:gap-9'
            }`}
          >
            {/* Enlarged Hero Card Column */}
            <div className="h-full min-h-0 min-w-0 flex flex-col items-center justify-center gap-3">
              {viewMode === 'focus' && (
                <div className="shrink-0 flex items-center gap-2 text-xs font-ui text-ink-muted">
                  <span className="text-brass-text font-semibold">{currentQuote.category}</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="text-ink font-medium">{currentQuote.title}</span>
                  {!isOnDailyQuote && (
                    <button
                      type="button"
                      onClick={jumpToDaily}
                      className="inline-flex items-center gap-1 text-brass-text font-semibold hover:underline cursor-pointer mr-2"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>رسالة اليوم</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex-1 min-h-0 min-w-0 w-full flex items-center justify-center overflow-hidden pb-1.5 pt-0.5">
                <div
                  key={currentQuote.id}
                  onClick={() => handleCardDoubleTap(currentQuote)}
                  className={`relative h-full max-h-full max-w-full flex items-center justify-center select-none cursor-pointer ${
                    transitionDir === 'next' ? 'animate-card-next' : 'animate-card-prev'
                  }`}
                >
                  <div
                    className={`h-full max-h-full max-w-full p-2 bg-ivory rounded-2xl border border-line print-elevation flex items-center justify-center transition-all duration-300 ${
                      currentQuote.src ? '' : 'aspect-[3/4] w-auto'
                    }`}
                  >
                    <QuotePrintCard
                      quote={currentQuote}
                      variant="hero"
                      className={
                        currentQuote.src
                          ? 'h-full max-h-full max-w-[540px] w-auto'
                          : 'w-full h-full'
                      }
                    />
                  </div>

                  {heartBurstId === currentQuote.id && (
                    <Heart className="w-24 h-24 text-crimson fill-crimson absolute top-1/2 left-1/2 pointer-events-none animate-heart-burst drop-shadow-md" />
                  )}
                </div>
              </div>

              {/* Refined Organized Action Toolbar with Arabic Tooltips & Three-Dot Menu */}
              <div className="shrink-0 flex items-center justify-between gap-2 px-2 py-1 rounded-xl bg-ivory border border-line shadow-[var(--shadow-xs)]">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onToggleLike(currentQuote.id)}
                    aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                    className={`group/tip relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      isLiked
                        ? 'text-crimson bg-crimson/[0.1]'
                        : 'text-ink-2 hover:text-ink hover:bg-canvas'
                    }`}
                  >
                    <Heart
                      className={`w-[17px] h-[17px] ${isLiked ? 'fill-crimson' : ''}`}
                      strokeWidth={1.85}
                    />
                    <ActionTooltip
                      label={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                      align="start"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyQuote(currentQuote)}
                    aria-label={justCopied ? 'تم نسخ النص' : 'نسخ النص'}
                    className={`group/tip relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      justCopied
                        ? 'text-sage bg-sage/12'
                        : 'text-ink-2 hover:text-ink hover:bg-canvas'
                    }`}
                  >
                    {justCopied ? (
                      <Check className="w-[17px] h-[17px]" strokeWidth={2.2} />
                    ) : (
                      <Copy className="w-[16px] h-[16px]" strokeWidth={1.8} />
                    )}
                    <ActionTooltip label={justCopied ? 'تم النسخ!' : 'نسخ النص'} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onShare(currentQuote)}
                    aria-label="مشاركة الرسالة"
                    className="group/tip relative w-9 h-9 rounded-lg text-ink-2 hover:text-ink hover:bg-canvas flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Share2 className="w-[16px] h-[16px]" strokeWidth={1.8} />
                    <ActionTooltip label="مشاركة" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setFullscreenState({ open: true, startWithTimer: false })}
                    aria-label="قراءة بملء الشاشة"
                    className="group/tip relative w-9 h-9 rounded-lg text-ink-2 hover:text-ink hover:bg-canvas flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-[16px] h-[16px]" strokeWidth={1.8} />
                    <ActionTooltip label="قراءة بملء الشاشة" />
                  </button>

                  <div ref={moreMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen((v) => !v)}
                      aria-expanded={moreMenuOpen}
                      aria-haspopup="menu"
                      aria-label="المزيد من الإجراءات"
                      className={`group/tip relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                        moreMenuOpen
                          ? 'bg-canvas text-ink'
                          : 'text-ink-2 hover:text-ink hover:bg-canvas'
                      }`}
                    >
                      <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={1.9} />
                      {!moreMenuOpen && <ActionTooltip label="المزيد" />}
                    </button>
                    {moreMenuOpen && renderMoreMenu(currentQuote, 'left-0')}
                  </div>
                </div>

                <div className="w-[1px] h-5 bg-line mx-0.5" aria-hidden="true" />

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => stepQuote(-1)}
                    aria-label="الرسالة السابقة"
                    className="group/tip relative w-9 h-9 rounded-lg hover:bg-canvas text-ink disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" strokeWidth={2} />
                    <ActionTooltip label="السابقة" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= orderedQuotes.length - 1}
                    onClick={() => stepQuote(1)}
                    aria-label="الرسالة التالية"
                    className="group/tip relative w-9 h-9 rounded-lg hover:bg-canvas text-ink disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" strokeWidth={2} />
                    <ActionTooltip label="التالية" align="end" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quiet Editorial Companion Column (Reflect Mode only) */}
            {viewMode === 'reflect' && (
              <div className="flex flex-col justify-center gap-3.5 max-w-[360px] min-h-0 max-h-full py-1">
                {/* Title, Category, Source & Date */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-ui text-ink-muted">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-brass-text font-semibold">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-brass"
                        />
                        {currentQuote.category}
                      </span>
                      {isOnDailyQuote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-ink-2">رسالة اليوم</span>
                        </>
                      )}
                    </div>

                    {!isOnDailyQuote && (
                      <button
                        type="button"
                        onClick={jumpToDaily}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brass-text hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>رسالة اليوم</span>
                      </button>
                    )}
                  </div>

                  <h1 className="font-display text-[clamp(24px,3.8vh,32px)] font-bold text-ink leading-[1.35]">
                    {currentQuote.title}
                  </h1>

                  {(currentQuote.sourceRef || currentQuote.author) && (
                    <p className="font-ui text-xs font-medium text-brass-text border-r-2 border-brass/50 pr-2.5 leading-snug">
                      {currentQuote.sourceRef || currentQuote.author}
                    </p>
                  )}

                  <p className="font-ui text-[11.5px] text-ink-soft leading-relaxed">
                    {dateInfo.greeting} — {dateInfo.gregorian}
                    {dateInfo.hijri ? ` · ${dateInfo.hijri}` : ''}
                  </p>
                </div>

                <div className="h-[1px] bg-line shrink-0" />

                {/* Personal Reflection Note + Automatic Draft Saving */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="desktop-reflection-input"
                      className="font-ui text-xs font-semibold text-ink-2"
                    >
                      خاطرتك حول هذه الرسالة
                    </label>
                    {draftStatus === 'draft-saved' && (
                      <span className="font-ui text-[10.5px] text-brass-text font-medium">
                        حُفظت مسودة تلقائياً
                      </span>
                    )}
                    {draftStatus === 'committed' && !justSavedNote && (
                      <span className="font-ui text-[10.5px] text-ink-muted">
                        محفوظة في تأملاتي
                      </span>
                    )}
                  </div>

                  <textarea
                    id="desktop-reflection-input"
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => handleNoteChange(e.target.value)}
                    placeholder="سجّل فكرة أو ملاحظة استوقفتك في هذه الرسالة..."
                    className="ds-input w-full min-h-[76px] max-h-[120px] p-3 text-sm leading-relaxed resize-none"
                  />

                  <div className="flex items-center justify-between gap-2.5 pt-0.5">
                    {/* Weekly Reading Indicator with Custom Arabic Tooltips */}
                    <div
                      className="flex items-center gap-1"
                      aria-label="انتظام القراءة خلال آخر 7 أيام"
                    >
                      {weekDaysStrip.map((d) => (
                        <span
                          key={d.key}
                          tabIndex={0}
                          aria-label={d.tooltip}
                          className={`group/tip relative w-[26px] h-[26px] rounded-md font-ui text-[10px] font-semibold flex items-center justify-center transition-colors cursor-default ${
                            d.visited
                              ? d.isToday
                                ? 'bg-cta-bg text-cta-fg ring-1 ring-brass/60 ring-offset-1 ring-offset-canvas'
                                : 'bg-cta-bg/85 text-cta-fg'
                              : 'bg-chip-muted text-ink-muted'
                          }`}
                        >
                          {d.label}
                          <ActionTooltip label={d.tooltip} />
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSaveNote(currentQuote.id, noteDraft)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold min-h-[36px] cursor-pointer whitespace-nowrap transition-all duration-150 ${
                        justSavedNote
                          ? 'bg-sage text-cta-fg shadow-[var(--shadow-xs)]'
                          : 'ds-btn-primary'
                      }`}
                    >
                      {justSavedNote && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                      <span>{justSavedNote ? 'تم الحفظ' : 'حفظ الخاطرة'}</span>
                    </button>
                  </div>
                </div>

                {/* Recently Viewed Quick Shelf (only shown once reader has explored ≥2 cards) */}
                {recentQuotes.length > 0 && (
                  <div className="pt-2.5 border-t border-line flex flex-col gap-1.5 shrink-0">
                    <div className="flex items-center gap-1.5 font-ui text-[10.5px] font-semibold text-ink-muted">
                      <History className="w-3 h-3 text-brass-text" strokeWidth={1.9} />
                      <span>شاهدتها مؤخراً</span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {recentQuotes.map((rq) => (
                        <button
                          key={rq.id}
                          type="button"
                          onClick={() => jumpToQuoteId(rq.id)}
                          className="shrink-0 max-w-[140px] truncate px-2.5 py-1 rounded-md bg-ivory border border-line hover:border-brass font-ui text-[11px] text-ink-2 hover:text-ink transition-colors cursor-pointer"
                          title={`${rq.title} · ${rq.category}`}
                        >
                          {rq.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-line flex items-center justify-between gap-2 font-ui text-[11px] leading-snug text-ink-muted shrink-0">
                  <span>مرّر أو استخدم الأسهم للتنقل بين الرسائل</span>
                  {unseenInCategoryCount === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetSeenCycle();
                        setSessionSeenSnapshot([]);
                        onToast('أُعيد ضبط دورة القراءة');
                      }}
                      className="text-brass-text font-semibold hover:underline cursor-pointer whitespace-nowrap"
                    >
                      ضبط الدورة
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        /* GALLERY VIEW (وضع المعرض) */
        <div className="max-w-[1140px] w-full mx-auto px-4 md:px-7 py-5">
          {recentQuotes.length > 0 && (
            <div className="mb-5 pb-4 border-b border-line flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="inline-flex items-center gap-1.5 font-ui text-[11px] font-semibold text-ink-muted shrink-0 ml-1">
                <History className="w-3.5 h-3.5 text-brass-text" />
                <span>شاهدتها مؤخراً</span>
              </span>
              {recentQuotes.map((rq) => (
                <button
                  key={rq.id}
                  type="button"
                  onClick={() => jumpToQuoteId(rq.id)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-ivory border border-line hover:border-brass font-ui text-xs text-ink-2 hover:text-ink transition-colors cursor-pointer"
                >
                  <span className="font-medium text-ink">{rq.title}</span>
                  <span className="text-brass-text text-[10.5px] mr-1.5">{rq.category}</span>
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {orderedQuotes.map((quote, idx) => {
              const liked = likedIds.includes(quote.id);
              return (
                <article key={quote.id} className="group flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setViewMode('reflect');
                    }}
                    className="relative aspect-[3/4] w-full p-1.5 bg-ivory rounded-xl border border-line group-hover:border-brass shadow-[var(--shadow-xs)] group-hover:shadow-[var(--shadow-sm)] group-hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden"
                  >
                    <QuotePrintCard quote={quote} variant="thumbnail" />
                  </button>

                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <h3 className="font-ui text-[13px] font-semibold text-ink truncate">
                        {quote.title}
                      </h3>
                      <div className="font-ui text-[11px] text-ink-muted">
                        <span className="text-brass-text">{quote.category}</span>
                        {quote.id === dailyQuote.id ? ' · اليوم' : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(quote.id)}
                      aria-label={liked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
                      className={`w-8 h-8 -mt-0.5 -ml-1 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        liked ? 'text-crimson' : 'text-ink-faint hover:text-ink'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${liked ? 'fill-crimson' : ''}`}
                        strokeWidth={1.8}
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Reflection Bottom Sheet with Auto Draft Status */}
      {mobileNoteQuote &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[1px] flex items-end justify-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileNoteQuote(null);
            }}
          >
            <div className="ds-dialog rounded-t-2xl p-5 w-full max-w-md pb-safe">
            <div className="w-10 h-1 bg-line-strong rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <h3 className="font-display text-2xl font-bold text-ink leading-[1.2]">
                  خاطرتك حول الرسالة
                </h3>
                {draftStatus === 'draft-saved' && (
                  <span className="font-ui text-[10.5px] text-brass-text font-medium">
                    حُفظت مسودة تلقائياً
                  </span>
                )}
              </div>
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
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder="اكتب فكرة أو ملاحظة استوقفتك في هذه البطاقة..."
              className="ds-input ds-input-surface w-full p-3 text-sm leading-relaxed resize-none mb-3"
            />
            <button
              type="button"
              onClick={() => {
                handleSaveNote(mobileNoteQuote.id, noteDraft);
                setMobileNoteQuote(null);
              }}
              className="ds-btn-primary w-full min-h-[44px] py-2.5 text-sm cursor-pointer mb-2"
            >
              حفظ في دفتر تأملاتي
            </button>
            </div>
          </div>,
          document.body
        )}

      {/* Fullscreen Reading Sanctuary (synced live with active quote & prev/next) */}
      <ContemplationModal
        quote={fullscreenState.open ? currentQuote : null}
        startWithTimer={fullscreenState.startWithTimer}
        onClose={() => setFullscreenState({ open: false, startWithTimer: false })}
        isLiked={isLiked}
        onToggleLike={currentQuote ? () => onToggleLike(currentQuote.id) : undefined}
        hasPrev={activeIndex > 0}
        hasNext={activeIndex < orderedQuotes.length - 1}
        onPrev={() => stepQuote(-1)}
        onNext={() => stepQuote(1)}
      />
    </section>
  );
};
