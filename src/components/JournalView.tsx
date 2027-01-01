import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  EyeOff,
  FileText,
  History,
  ImagePlus,
  LayoutList,
  Lock,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { getTodayKey, QUOTES_DATA } from '../data/quotes';
import {
  AppBackupPayload,
  JournalAudioNote,
  JournalEntry,
  JournalExportFormat,
  QuoteItem,
  RecommendationSignals,
  TimeCapsule,
} from '../types';
import {
  buildJournalMarkdown,
  buildJournalPlainText,
  collectJournalTags,
  computeJournalStatistics,
  computeOnThisDayMemories,
  exportJournalToPdf,
  filterJournalEntries,
  formatArabicJournalDate,
  groupEntriesByMonth,
  JOURNAL_DRAFT_KEY,
  OnThisDayMemory,
  plainTextToHtml,
  sanitizeJournalHtml,
  triggerTextFileDownload,
} from '../utils/journalEngine';
import { compressImageFile, downloadJsonFile } from '../utils/media';
import { hasJournalPin, verifyJournalPin } from '../utils/pinLock';
import { daysUntilUnlock, isCapsuleUnlocked } from '../utils/quoteEngine';
import { JournalComposerModal } from './JournalComposerModal';
import { JournalSecurityModal } from './JournalSecurityModal';
import { JournalStatsPanel } from './JournalStatsPanel';
import { QuotePrintCard } from './QuotePrintCard';

interface JournalViewProps {
  streakCount: number;
  likedIds: string[];
  seenQuoteIds: string[];
  creationsCount: number;
  visitedDays: string[];
  recommendationSignals?: RecommendationSignals;
  journalEntries: JournalEntry[];
  trashedJournalEntries: JournalEntry[];
  hiddenMemoryIds: string[];
  timeCapsules: TimeCapsule[];
  pinUnlocked: boolean;
  onUnlockSession: () => void;
  onLockSession: () => void;
  onAddEntry: (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateEntry: (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => void;
  onDeleteEntry: (id: string) => void;
  onRestoreEntry: (id: string) => void;
  onPermanentlyDeleteEntry: (id: string) => void;
  onEmptyTrash: () => void;
  onToggleFavoriteEntry: (id: string) => boolean;
  onHideMemory: (entryId: string) => void;
  onRestoreHiddenMemories: () => void;
  onAddCapsule: (input: Omit<TimeCapsule, 'id' | 'createdAt'>) => void;
  onOpenCapsule: (id: string) => void;
  onDeleteCapsule: (id: string) => void;
  onExportBackup: () => AppBackupPayload;
  initialSubTab?: 'entries' | 'calendar' | 'capsules' | 'stats' | 'trash';
  onToast: (
    msg: string,
    options?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
  ) => void;
}

const WEEKDAY_HEADERS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

function addDaysKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getTodayKey(d);
}

export const JournalView: React.FC<JournalViewProps> = ({
  streakCount,
  likedIds,
  seenQuoteIds,
  creationsCount,
  visitedDays,
  recommendationSignals,
  journalEntries,
  trashedJournalEntries,
  hiddenMemoryIds,
  timeCapsules,
  pinUnlocked,
  onUnlockSession,
  onLockSession,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onRestoreEntry,
  onPermanentlyDeleteEntry,
  onEmptyTrash,
  onToggleFavoriteEntry,
  onHideMemory,
  onRestoreHiddenMemories,
  onAddCapsule,
  onOpenCapsule,
  onDeleteCapsule,
  onExportBackup,
  initialSubTab = 'entries',
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'entries' | 'calendar' | 'stats' | 'capsules' | 'trash'>(
    initialSubTab
  );
  const [entriesDisplayMode, setEntriesDisplayMode] = useState<'timeline' | 'list'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [linkedOnly, setLinkedOnly] = useState(false);

  // PIN lock prompt state & security modal
  const [pinVersion, setPinVersion] = useState(0);
  const pinRequired = useMemo(() => hasJournalPin(), [pinVersion]);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);

  // Composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [composerDateKey, setComposerDateKey] = useState<string | undefined>(undefined);
  const [composerMemoryCtx, setComposerMemoryCtx] = useState<{
    entryId: string;
    title: string;
    dateKey: string;
  } | null>(null);

  // Entry reader modal, linked message reader, & image preview
  const [readingEntry, setReadingEntry] = useState<JournalEntry | null>(null);
  const [previewQuote, setPreviewQuote] = useState<QuoteItem | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Export popover
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Empty trash confirmation
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => getTodayKey());

  // Time capsule state
  const [capsuleComposerOpen, setCapsuleComposerOpen] = useState(false);
  const [capsuleTitle, setCapsuleTitle] = useState('');
  const [capsuleBody, setCapsuleBody] = useState('');
  const [capsuleDate, setCapsuleDate] = useState(() => addDaysKey(30));
  const [capsuleMedia, setCapsuleMedia] = useState<string | undefined>(undefined);
  const [viewingCapsule, setViewingCapsule] = useState<TimeCapsule | null>(null);

  // Keep subTab synced if parent route changes between journal & capsules
  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const todayKey = useMemo(() => getTodayKey(), []);
  const quoteMap = useMemo(() => new Map(QUOTES_DATA.map((q) => [q.id, q])), []);
  const visitedSet = useMemo(() => new Set(visitedDays), [visitedDays]);

  const stats = useMemo(
    () =>
      computeJournalStatistics({
        visitedDays,
        journalEntries,
        likedIds,
        seenQuoteIds,
        creationsCount,
        streakCount,
        allQuotes: QUOTES_DATA,
        recommendationSignals,
        referenceDateKey: todayKey,
      }),
    [
      visitedDays,
      journalEntries,
      likedIds,
      seenQuoteIds,
      creationsCount,
      streakCount,
      recommendationSignals,
      todayKey,
    ]
  );

  const tagCounts = useMemo(() => collectJournalTags(journalEntries), [journalEntries]);
  const existingTagNames = useMemo(() => tagCounts.map((t) => t.tag), [tagCounts]);

  const filteredEntries = useMemo(
    () =>
      filterJournalEntries(
        journalEntries,
        {
          searchQuery,
          tag: selectedTag,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          favoritesOnly,
          linkedOnly,
        },
        QUOTES_DATA
      ),
    [journalEntries, searchQuery, selectedTag, dateFrom, dateTo, favoritesOnly, linkedOnly]
  );

  const timelineGroups = useMemo(() => groupEntriesByMonth(filteredEntries), [filteredEntries]);

  const memoriesOnThisDay = useMemo(
    () => computeOnThisDayMemories(journalEntries, hiddenMemoryIds, todayKey),
    [journalEntries, hiddenMemoryIds, todayKey]
  );

  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ key: string; day: number } | null)[] = Array(firstWeekday).fill(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ key: `${year}-${mStr}-${dStr}`, day: d });
    }
    return cells;
  }, [calMonth]);

  const entriesByDay = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    journalEntries.forEach((e) => {
      const arr = map.get(e.entryDateKey) || [];
      arr.push(e);
      map.set(e.entryDateKey, arr);
    });
    return map;
  }, [journalEntries]);

  const capsulesByDay = useMemo(() => {
    const set = new Set<string>();
    timeCapsules.forEach((c) => set.add(c.unlockAt));
    return set;
  }, [timeCapsules]);

  const hasSavedDraft = useMemo(() => {
    try {
      return Boolean(localStorage.getItem(JOURNAL_DRAFT_KEY));
    } catch {
      return false;
    }
  }, [composerOpen, journalEntries.length]);

  // PIN Lock Gate
  if (pinRequired && !pinUnlocked) {
    const handleUnlock = async (e: React.FormEvent) => {
      e.preventDefault();
      const ok = await verifyJournalPin(pinInput);
      if (ok) {
        setPinError(false);
        setPinInput('');
        onUnlockSession();
      } else {
        setPinError(true);
      }
    };

    return (
      <section className="max-w-md w-full mx-auto min-h-[80dvh] flex flex-col items-center justify-center px-6 mobile-page-padding text-center">
        <div className="w-14 h-14 rounded-2xl bg-ivory border border-brass/35 text-brass-text flex items-center justify-center mb-5 print-elevation">
          <Lock className="w-6 h-6" strokeWidth={1.7} />
        </div>
        <h1 className="font-display text-3xl font-bold text-ink mb-2">دفتر تأملاتي مقفل</h1>
        <p className="text-xs text-ink-soft mb-6 leading-relaxed">
          أدخل رمز الخصوصية لفتح خواطرك ورسائلك الخاصة
        </p>

        <form onSubmit={handleUnlock} className="w-full max-w-xs flex flex-col gap-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value.replace(/\D/g, ''));
              setPinError(false);
            }}
            placeholder="••••"
            className="w-full bg-ivory border border-line-strong focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl py-3.5 text-center text-2xl tracking-[0.4em] font-semibold text-ink outline-none"
          />
          {pinError && (
            <p className="text-xs text-crimson font-medium">الرمز غير صحيح، حاول مجدداً</p>
          )}
          <button
            type="submit"
            disabled={pinInput.length < 4}
            className="w-full min-h-[44px] py-2.5 rounded-lg bg-cta-bg text-cta-fg text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            فتح الدفتر
          </button>
        </form>
      </section>
    );
  }

  const openNewEntry = (
    dateKey?: string,
    memoryCtx?: { entryId: string; title: string; dateKey: string }
  ) => {
    setEditingEntry(null);
    setComposerDateKey(dateKey || todayKey);
    setComposerMemoryCtx(memoryCtx || null);
    setComposerOpen(true);
  };

  const openEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setComposerDateKey(undefined);
    setComposerMemoryCtx(null);
    setComposerOpen(true);
  };

  const handleComposerSave = (payload: {
    id?: string;
    title: string;
    body: string;
    bodyHtml: string;
    entryDateKey: string;
    tags: string[];
    isFavorite: boolean;
    linkedQuoteId?: string;
    memoryRefId?: string;
    mediaDataUrls: string[];
    audioNotes: JournalAudioNote[];
  }) => {
    if (payload.id) {
      onUpdateEntry(payload.id, {
        title: payload.title,
        body: payload.body,
        bodyHtml: payload.bodyHtml,
        entryDateKey: payload.entryDateKey,
        tags: payload.tags,
        isFavorite: payload.isFavorite,
        linkedQuoteId: payload.linkedQuoteId,
        memoryRefId: payload.memoryRefId,
        mediaDataUrls: payload.mediaDataUrls,
        audioNotes: payload.audioNotes,
      });
      onToast('تم تحديث الخاطرة');
    } else {
      onAddEntry({
        title: payload.title,
        body: payload.body,
        bodyHtml: payload.bodyHtml,
        entryDateKey: payload.entryDateKey,
        tags: payload.tags,
        isFavorite: payload.isFavorite,
        linkedQuoteId: payload.linkedQuoteId,
        memoryRefId: payload.memoryRefId,
        mediaDataUrls: payload.mediaDataUrls,
        audioNotes: payload.audioNotes,
      });
      onToast('تم حفظ الخاطرة في دفترك');
    }
    setComposerOpen(false);
  };

  const handleSoftDelete = (entry: JournalEntry) => {
    onDeleteEntry(entry.id);
    if (readingEntry?.id === entry.id) setReadingEntry(null);
    onToast('تم نقل الخاطرة إلى سلة المحذوفات', {
      actionLabel: 'تراجع',
      onAction: () => {
        onRestoreEntry(entry.id);
        onToast('تمت استعادة الخاطرة');
      },
    });
  };

  const handleJumpToEntryDate = (dateKey: string) => {
    const parts = /^(\d{4})-(\d{2})/.exec(dateKey);
    if (parts) {
      setCalMonth(new Date(Number(parts[1]), Number(parts[2]) - 1, 1));
    }
    setSelectedDayKey(dateKey);
    setSubTab('calendar');
  };

  const handleExport = async (
    format: JournalExportFormat,
    customEntries?: JournalEntry[]
  ) => {
    setExportMenuOpen(false);
    const list = customEntries || (filteredEntries.length > 0 ? filteredEntries : journalEntries);

    if (format === 'json') {
      const payload = onExportBackup();
      downloadJsonFile(payload, `risala-portable-data-${todayKey}.json`);
      onToast('تم تصدير جميع بياناتك بصيغة JSON');
      return;
    }

    if (list.length === 0) {
      onToast('لا توجد خواطر للتصدير بعد');
      return;
    }

    if (format === 'markdown') {
      const md = buildJournalMarkdown(list, QUOTES_DATA);
      triggerTextFileDownload(md, `risala-journal-${todayKey}.md`, 'text/markdown');
      onToast('تم تصدير الخواطر بصيغة Markdown');
      return;
    }

    if (format === 'txt') {
      const txt = buildJournalPlainText(list, QUOTES_DATA);
      triggerTextFileDownload(txt, `risala-journal-${todayKey}.txt`, 'text/plain');
      onToast('تم تصدير الخواطر كملف نصي');
      return;
    }

    if (format === 'pdf') {
      setExportingPdf(true);
      try {
        await exportJournalToPdf(list, QUOTES_DATA, `risala-journal-${todayKey}.pdf`);
        onToast('تم إنشاء وتنزيل ملف PDF بنجاح');
      } catch {
        onToast('تعذر إنشاء ملف PDF');
      } finally {
        setExportingPdf(false);
      }
    }
  };

  const handleCapsulePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1080, 0.8);
      setCapsuleMedia(compressed);
    } catch {
      onToast('تعذر إرفاق الصورة');
    }
    e.target.value = '';
  };

  const handleSaveCapsule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsuleBody.trim()) {
      onToast('اكتب رسالتك للمستقبل أولاً');
      return;
    }
    onAddCapsule({
      title: capsuleTitle.trim() || 'رسالة إلى نفسي',
      body: capsuleBody.trim(),
      mediaDataUrl: capsuleMedia,
      unlockAt: capsuleDate,
    });
    setCapsuleTitle('');
    setCapsuleBody('');
    setCapsuleMedia(undefined);
    setCapsuleDate(addDaysKey(30));
    setCapsuleComposerOpen(false);
    onToast('أُغلقت الرسالة وحُفظت حتى موعدها');
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() || selectedTag || dateFrom || dateTo || favoritesOnly || linkedOnly
  );
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedTag(null);
    setDateFrom('');
    setDateTo('');
    setFavoritesOnly(false);
    setLinkedOnly(false);
  };

  const selectedDayEntries = entriesByDay.get(selectedDayKey) || [];
  const monthLabel = calMonth.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });

  const renderEntryArticle = (entry: JournalEntry) => {
    const quote = entry.linkedQuoteId ? quoteMap.get(entry.linkedQuoteId) : undefined;
    const dateLabel = formatArabicJournalDate(entry.entryDateKey);
    const sanitizedHtml = entry.bodyHtml
      ? sanitizeJournalHtml(entry.bodyHtml)
      : plainTextToHtml(entry.body);

    return (
      <article
        key={entry.id}
        className="py-5 flex gap-4 items-start transition-colors"
      >
        {quote && (
          <button
            type="button"
            onClick={() => setPreviewQuote(quote)}
            title="معاينة الرسالة المرتبطة"
            className="w-14 h-[76px] shrink-0 rounded-lg overflow-hidden border border-line hover:border-brass bg-ivory cursor-pointer transition-colors"
          >
            <QuotePrintCard quote={quote} variant="mini" />
          </button>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              {entry.title && (
                <button
                  type="button"
                  onClick={() => setReadingEntry(entry)}
                  className="text-right cursor-pointer group"
                >
                  <h3 className="font-display text-lg font-bold text-ink group-hover:text-brass-text transition-colors truncate">
                    {entry.title}
                  </h3>
                </button>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                <span>{dateLabel}</span>
                {entry.isFavorite && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-brass-text font-medium">مفضلة</span>
                  </>
                )}
                {quote && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setPreviewQuote(quote)}
                      className="text-brass-text hover:underline cursor-pointer"
                    >
                      رسالة: {quote.title || quote.category}
                    </button>
                  </>
                )}
                {(entry.tags || []).map((t) => (
                  <React.Fragment key={t}>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedTag((prev) => (prev === t ? null : t))}
                      className="hover:text-brass-text cursor-pointer"
                    >
                      #{t}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const nextFav = onToggleFavoriteEntry(entry.id);
                  onToast(nextFav ? 'أُضيفت للمفضلة' : 'أُزيلت من المفضلة');
                }}
                aria-label={entry.isFavorite ? 'إزالة من المفضلة' : 'تفضيل الخاطرة'}
                title={entry.isFavorite ? 'إزالة من المفضلة' : 'تفضيل الخاطرة'}
                className={`w-8 h-8 rounded-lg hover:bg-ink/[0.06] flex items-center justify-center cursor-pointer ${
                  entry.isFavorite ? 'text-brass-text' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <Star className={`w-4 h-4 ${entry.isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setReadingEntry(entry)}
                aria-label="قراءة الخاطرة كاملة"
                title="قراءة كاملة"
                className="w-8 h-8 rounded-lg hover:bg-ink/[0.06] text-ink-soft hover:text-ink flex items-center justify-center cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openEditEntry(entry)}
                aria-label="تعديل الخاطرة"
                title="تعديل"
                className="w-8 h-8 rounded-lg hover:bg-ink/[0.06] text-ink-soft hover:text-ink flex items-center justify-center cursor-pointer"
              >
                <Pencil className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => handleSoftDelete(entry)}
                aria-label="نقل إلى سلة المحذوفات"
                title="نقل إلى سلة المحذوفات"
                className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div
            className="journal-rich-body text-sm sm:text-[15px] text-ink-hover leading-[1.9]"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />

          {entry.audioNotes && entry.audioNotes.length > 0 && (
            <div className="flex flex-col gap-2 mt-3">
              {entry.audioNotes.map((aud) => (
                <div
                  key={aud.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-ivory border border-line max-w-md"
                >
                  <Volume2 className="w-3.5 h-3.5 text-brass-text shrink-0" />
                  <audio controls src={aud.dataUrl} className="h-8 flex-1" />
                </div>
              ))}
            </div>
          )}

          {entry.mediaDataUrls && entry.mediaDataUrls.length > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {entry.mediaDataUrls.map((src, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxImage(src)}
                  className="w-16 h-16 rounded-lg overflow-hidden border border-line hover:border-brass cursor-pointer"
                >
                  <img
                    src={src}
                    alt={`مرفق ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <section className="max-w-5xl w-full mx-auto mobile-page-padding md:pt-8 md:pb-16 px-4 md:px-10">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-4 border-b border-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-[1.25] text-balance">
            تأملاتي
          </h1>
          <p className="text-xs text-ink-soft mt-1">
            دفترك الشخصي الخاص — محفوظ بأمان على جهازك
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Journal Security / PIN Protection */}
          <button
            type="button"
            onClick={() => setSecurityModalOpen(true)}
            aria-label="حماية الدفتر"
            title={pinRequired ? 'إعدادات قفل الدفتر (مفعّل)' : 'تفعيل قفل الدفتر'}
            className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              pinRequired
                ? 'bg-canvas border-brass/50 text-brass-text'
                : 'bg-ivory border-line hover:border-brass text-ink-2 hover:text-ink'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{pinRequired ? 'الحماية مفعّلة' : 'قفل الخصوصية'}</span>
          </button>

          {pinRequired && (
            <button
              type="button"
              onClick={onLockSession}
              aria-label="قفل الدفتر الآن"
              title="قفل الآن"
              className="w-10 h-10 rounded-lg bg-ivory border border-line hover:border-brass text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
            >
              <Lock className="w-4 h-4" strokeWidth={1.8} />
            </button>
          )}

          {/* Export Menu */}
          <div className="relative">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-expanded={exportMenuOpen}
              className="h-10 px-3 rounded-lg bg-ivory border border-line hover:border-brass text-ink-2 hover:text-ink text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{exportingPdf ? 'جاري التصدير...' : 'تصدير'}</span>
            </button>

            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setExportMenuOpen(false)}
                />
                <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-ivory border border-line shadow-[var(--shadow-dialog)] p-1.5 z-40 flex flex-col gap-0.5 text-right">
                  <button
                    type="button"
                    onClick={() => void handleExport('pdf')}
                    className="w-full px-3 py-2 rounded-lg hover:bg-canvas text-xs text-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-brass-text" />
                    <span>تصدير الخواطر كملف PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport('markdown')}
                    className="w-full px-3 py-2 rounded-lg hover:bg-canvas text-xs text-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-ink-soft" />
                    <span>تصدير بصيغة Markdown (.md)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport('txt')}
                    className="w-full px-3 py-2 rounded-lg hover:bg-canvas text-xs text-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-ink-soft" />
                    <span>تصدير نصي (.txt)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport('json')}
                    className="w-full px-3 py-2 rounded-lg hover:bg-canvas text-xs text-ink font-medium flex items-center gap-2 cursor-pointer border-t border-line mt-1 pt-2"
                  >
                    <Download className="w-3.5 h-3.5 text-brass-text" />
                    <span>نسخة احتياطية كاملة (JSON)</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={() => openNewEntry()}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 text-xs font-semibold min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{hasSavedDraft ? 'متابعة المسودة / خاطرة' : 'خاطرة جديدة'}</span>
          </button>
        </div>
      </header>

      {/* Calm Real-Data Summary Strip (Unboxed, zero mood questions) */}
      <div className="pb-5 mb-6 border-b border-line">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
            <span className="font-semibold text-ink-2">ملخص نشاطك الحقيقي</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">سلسلة القراءة: {stats.currentReadingStreak} يوم</span>
            {stats.mostVisitedCategory && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-brass-text font-medium">
                  الأكثر زيارةً: {stats.mostVisitedCategory}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSubTab('stats')}
            className="text-[11px] font-semibold text-brass-text hover:underline cursor-pointer"
          >
            عرض الإحصائيات والخريطة الكاملة
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="text-[11px] text-ink-muted">أيام القراءة</div>
            <div className="font-display text-3xl font-bold text-ink tabular-nums leading-[1.2]">
              {stats.readingDaysTotal}
            </div>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="text-[11px] text-ink-muted">أيام التدوين</div>
            <div className="font-display text-3xl font-bold text-brass-text tabular-nums leading-[1.2]">
              {stats.writingDaysTotal}
            </div>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="text-[11px] text-ink-muted">إجمالي الخواطر</div>
            <div className="font-display text-3xl font-bold text-ink tabular-nums leading-[1.2]">
              {stats.totalReflections}
            </div>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="text-[11px] text-ink-muted">الرسائل المحفوظة</div>
            <div className="font-display text-3xl font-bold text-ink tabular-nums leading-[1.2]">
              {stats.savedMessagesCount}
            </div>
          </div>
        </div>
      </div>

      {/* "في مثل هذا اليوم" (On This Day Memories) */}
      {(memoriesOnThisDay.length > 0 || hiddenMemoryIds.length > 0) && subTab !== 'trash' && (
        <section
          aria-label="في مثل هذا اليوم"
          className="pb-6 mb-6 border-b border-line"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brass-text" />
              <h2 className="font-display text-xl font-bold text-ink">في مثل هذا اليوم</h2>
              <span className="text-[11px] text-ink-muted tabular-nums">
                ({memoriesOnThisDay.length})
              </span>
            </div>
            {hiddenMemoryIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onRestoreHiddenMemories();
                  onToast('تم إظهار جميع الذكريات المخفية');
                }}
                className="text-[11px] font-semibold text-brass-text hover:underline cursor-pointer"
              >
                إظهار الذكريات المخفية ({hiddenMemoryIds.length})
              </button>
            )}
          </div>

          {memoriesOnThisDay.length === 0 ? (
            <p className="text-xs text-ink-muted">
              أخفيت ذكريات اليوم مؤقتاً؛ يمكنك إظهارها مجدداً من الأعلى متى شئت.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {memoriesOnThisDay.map((mem: OnThisDayMemory) => (
                <div
                  key={`${mem.entry.id}-${mem.periodKind}`}
                  className="bg-ivory border border-line rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-ink-muted mb-1">
                      <span className="font-semibold text-brass-text">{mem.periodLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatArabicJournalDate(mem.entry.entryDateKey)}
                      </span>
                    </div>
                    {mem.entry.title && (
                      <h3 className="font-display text-base font-bold text-ink mb-1">
                        {mem.entry.title}
                      </h3>
                    )}
                    <p className="text-xs sm:text-[13px] text-ink-2 leading-relaxed line-clamp-3">
                      {mem.entry.body}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-line">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReadingEntry(mem.entry)}
                        className="h-8 px-3 rounded-[8px] bg-canvas border border-line hover:border-brass text-[11px] font-semibold text-ink cursor-pointer"
                      >
                        قراءة
                      </button>
                      <button
                        type="button"
                        onClick={() => handleJumpToEntryDate(mem.entry.entryDateKey)}
                        className="h-8 px-3 rounded-[8px] bg-canvas border border-line hover:border-brass text-[11px] font-medium text-ink-2 cursor-pointer"
                      >
                        زيارة التاريخ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openNewEntry(todayKey, {
                            entryId: mem.entry.id,
                            title: mem.entry.title || mem.periodLabel,
                            dateKey: mem.entry.entryDateKey,
                          })
                        }
                        className="h-8 px-3 rounded-[8px] bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer"
                      >
                        أضف تأملاً
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onHideMemory(mem.entry.id);
                        onToast('تم إخفاء الذكرى من «في مثل هذا اليوم»');
                      }}
                      title="إخفاء من الذكريات"
                      aria-label="إخفاء هذه الذكرى"
                      className="h-8 px-2 rounded-[8px] text-[11px] text-ink-muted hover:text-ink flex items-center gap-1 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>إخفاء</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Inner Navigation Tabs */}
      <div className="flex items-center gap-5 sm:gap-6 border-b border-line mb-6 overflow-x-auto no-scrollbar">
        {[
          {
            id: 'entries' as const,
            label: `الخواطر (${journalEntries.length})`,
            icon: BookOpen,
          },
          { id: 'calendar' as const, label: 'التقويم', icon: CalendarIcon },
          { id: 'stats' as const, label: 'الإحصائيات والخريطة', icon: BarChart3 },
          {
            id: 'capsules' as const,
            label: `رسائلي للمستقبل (${timeCapsules.length})`,
            icon: Mail,
          },
          {
            id: 'trash' as const,
            label: `سلة المحذوفات (${trashedJournalEntries.length})`,
            icon: Trash2,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`relative pb-2.5 text-[13px] min-h-[40px] whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                active ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {active && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB: ENTRIES / TIMELINE VIEW */}
      {subTab === 'entries' && (
        <div>
          {/* Search + Date + Filter Toolbar */}
          {journalEntries.length > 0 && (
            <div className="flex flex-col gap-3 mb-5">
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالنص أو التاريخ أو الوسم..."
                    className="w-full h-10 bg-ivory border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg pr-10 pl-8 text-sm text-ink placeholder:text-ink-faint outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="مسح البحث"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Date range filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <span>من</span>
                    <input
                      type="date"
                      aria-label="من تاريخ"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="h-10 bg-ivory border border-line focus:border-brass rounded-lg px-2.5 text-xs text-ink tabular-nums outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <span>إلى</span>
                    <input
                      type="date"
                      aria-label="إلى تاريخ"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="h-10 bg-ivory border border-line focus:border-brass rounded-lg px-2.5 text-xs text-ink tabular-nums outline-none"
                    />
                  </div>

                  {/* Timeline vs List toggle */}
                  <div
                    role="group"
                    aria-label="طريقة عرض الخواطر"
                    className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-lg h-10"
                  >
                    <button
                      type="button"
                      onClick={() => setEntriesDisplayMode('timeline')}
                      className={`px-2.5 h-8 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        entriesDisplayMode === 'timeline'
                          ? 'bg-ivory text-ink font-semibold shadow-[var(--shadow-xs)]'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>الخط الزمني</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntriesDisplayMode('list')}
                      className={`px-2.5 h-8 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        entriesDisplayMode === 'list'
                          ? 'bg-ivory text-ink font-semibold shadow-[var(--shadow-xs)]'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <LayoutList className="w-3.5 h-3.5" />
                      <span>قائمة</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Filter Chips Row: Favorites, Linked, Tags */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFavoritesOnly((prev) => !prev)}
                  className={`h-8 px-3 rounded-[8px] text-xs font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    favoritesOnly
                      ? 'bg-cta-bg border-cta-bg text-cta-fg'
                      : 'bg-ivory border-line text-ink-2 hover:border-brass'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
                  <span>المفضلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLinkedOnly((prev) => !prev)}
                  className={`h-8 px-3 rounded-[8px] text-xs font-medium border cursor-pointer whitespace-nowrap ${
                    linkedOnly
                      ? 'bg-cta-bg border-cta-bg text-cta-fg'
                      : 'bg-ivory border-line text-ink-2 hover:border-brass'
                  }`}
                >
                  مرتبطة برسالة
                </button>

                {tagCounts.map((t) => {
                  const active = selectedTag === t.tag;
                  return (
                    <button
                      key={t.tag}
                      type="button"
                      onClick={() => setSelectedTag(active ? null : t.tag)}
                      className={`h-8 px-3 rounded-[8px] text-xs font-medium border cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-cta-bg border-cta-bg text-cta-fg'
                          : 'bg-ivory border-line text-ink-2 hover:border-brass'
                      }`}
                    >
                      #{t.tag} ({t.count})
                    </button>
                  );
                })}

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-8 px-2.5 text-xs font-semibold text-brass-text hover:underline cursor-pointer"
                  >
                    مسح الفلاتر
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Empty State or Filtered Empty State */}
          {journalEntries.length === 0 ? (
            <div className="py-16 px-4 text-center bg-ivory border border-line rounded-2xl">
              <BookOpen className="w-9 h-9 mx-auto mb-3.5 text-brass/70" strokeWidth={1.5} />
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
                كل حكاية تبدأ بكلمة.
              </h2>
              <p className="text-sm text-ink-soft mb-6 max-w-md mx-auto">
                اكتب شيئًا تحب أن تتذكره بعد عام.
              </p>
              <button
                type="button"
                onClick={() => openNewEntry()}
                className="px-5 py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-sm font-semibold min-h-[44px] cursor-pointer shadow-[var(--shadow-xs)]"
              >
                اكتب خاطرتك الأولى
              </button>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-12 text-center text-ink-muted bg-ivory border border-line rounded-2xl">
              <p className="text-sm font-semibold text-ink mb-1">لا توجد خواطر مطابقة للبحث</p>
              <p className="text-xs mb-4">جرّب تعديل كلمات البحث أو إزالة الفلاتر النشطة.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink cursor-pointer"
              >
                عرض كل الخواطر
              </button>
            </div>
          ) : entriesDisplayMode === 'timeline' ? (
            <div className="flex flex-col gap-7">
              {timelineGroups.map((group) => (
                <div key={group.monthKey} className="relative">
                  <div className="sticky top-0 z-10 bg-canvas/95 backdrop-blur-xs py-2 border-b border-line flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-ink">
                      {group.monthLabel}
                    </h2>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {group.entries.length} {group.entries.length === 1 ? 'خاطرة' : 'خواطر'}
                    </span>
                  </div>
                  <div className="pr-4 sm:pr-6 border-r border-line divide-y divide-line">
                    {group.entries.map(renderEntryArticle)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-line">
              {filteredEntries.map(renderEntryArticle)}
            </div>
          )}
        </div>
      )}

      {/* TAB: CALENDAR VIEW (Preserved + Reading & Writing Days) */}
      {subTab === 'calendar' && (
        <div className="flex flex-col gap-6">
          <div className="bg-ivory border border-line rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <button
                type="button"
                onClick={() =>
                  setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))
                }
                aria-label="الشهر السابق"
                className="w-9 h-9 rounded-lg bg-canvas hover:bg-linen text-ink flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <h2 className="font-display text-xl font-bold text-ink">{monthLabel}</h2>
              <button
                type="button"
                onClick={() =>
                  setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))
                }
                aria-label="الشهر التالي"
                className="w-9 h-9 rounded-lg bg-canvas hover:bg-linen text-ink flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
              {WEEKDAY_HEADERS.map((w) => (
                <div key={w} className="text-[11px] font-semibold text-ink-muted py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const hasEntries = (entriesByDay.get(cell.key)?.length || 0) > 0;
                const hasCapsule = capsulesByDay.has(cell.key);
                const hasRead = visitedSet.has(cell.key);
                const isSelected = cell.key === selectedDayKey;
                const isToday = cell.key === todayKey;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1 text-xs tabular-nums transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-cta-bg border-cta-bg text-cta-fg font-bold'
                        : isToday
                        ? 'bg-canvas border-brass text-ink font-semibold'
                        : hasRead
                        ? 'bg-canvas/55 border-line/60 hover:bg-canvas text-ink'
                        : 'bg-transparent border-transparent hover:bg-canvas/70 text-ink-2'
                    }`}
                  >
                    <span>{cell.day}</span>
                    {(hasEntries || hasCapsule) && (
                      <span className="flex items-center gap-0.5">
                        {hasEntries && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-cta-fg' : 'bg-brass'
                            }`}
                          />
                        )}
                        {hasCapsule && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-cta-fg' : 'bg-ink'
                            }`}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-ink-muted mt-4 pt-3 border-t border-line">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brass" />
                <span>خاطرة مدونة</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-ink" />
                <span>رسالة للمستقبل</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border border-line/60 bg-canvas/55" />
                <span>يوم قراءة</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-ink-2 tabular-nums">
                خواطر يوم {formatArabicJournalDate(selectedDayKey)} ({selectedDayEntries.length})
              </h3>
              <button
                type="button"
                onClick={() => openNewEntry(selectedDayKey)}
                className="text-xs font-semibold text-brass-text hover:underline cursor-pointer"
              >
                + إضافة خاطرة لهذا اليوم
              </button>
            </div>
            {selectedDayEntries.length === 0 ? (
              <p className="text-xs text-ink-muted py-6 text-center bg-ivory rounded-xl border border-line">
                لا توجد خواطر مدونة في هذا التاريخ
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {selectedDayEntries.map((e) => (
                  <div
                    key={e.id}
                    className="bg-ivory border border-line rounded-xl p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {e.title && (
                          <div className="font-display text-base font-bold text-ink">
                            {e.title}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditEntry(e)}
                          aria-label="تعديل"
                          className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-soft flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSoftDelete(e)}
                          aria-label="حذف"
                          className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div
                      className="journal-rich-body text-sm text-ink-hover leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: e.bodyHtml
                          ? sanitizeJournalHtml(e.bodyHtml)
                          : plainTextToHtml(e.body),
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: STATISTICS & HEATMAP */}
      {subTab === 'stats' && (
        <JournalStatsPanel
          streakCount={streakCount}
          visitedDays={visitedDays}
          journalEntries={journalEntries}
          likedIds={likedIds}
          seenQuoteIds={seenQuoteIds}
          creationsCount={creationsCount}
          recommendationSignals={recommendationSignals}
          onSelectDateInCalendar={handleJumpToEntryDate}
        />
      )}

      {/* TAB: TIME CAPSULES (Preserved) */}
      {subTab === 'capsules' && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between bg-ivory border border-line rounded-2xl p-4 sm:p-5 gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                رسالة إلى نفسي المستقبلية
              </h2>
              <p className="text-xs text-ink-soft mt-0.5">
                اكتب اليوم ما تريد قراءته لاحقاً؛ تبقى الرسالة مختومة حتى يحين موعدها.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCapsuleComposerOpen(true)}
              className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold min-h-[40px] cursor-pointer"
            >
              <Mail className="w-4 h-4 text-brass-light" />
              <span>رسالة جديدة</span>
            </button>
          </div>

          {timeCapsules.length === 0 ? (
            <div className="py-12 text-center text-ink-muted">
              <Mail className="w-8 h-8 mx-auto mb-3 text-brass/60" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-ink mb-1">لا توجد رسائل مختومة بعد</p>
              <p className="text-xs">جرّب كتابة رسالة قصيرة لتقرأها بعد شهر أو سنة</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {timeCapsules.map((cap) => {
                const unlocked = isCapsuleUnlocked(cap, todayKey);
                const remaining = daysUntilUnlock(cap.unlockAt, todayKey);
                return (
                  <div
                    key={cap.id}
                    className={`rounded-2xl p-5 border flex flex-col gap-3 ${
                      unlocked
                        ? 'bg-ivory border-brass/50 print-elevation'
                        : 'bg-linen/75 border-line'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            unlocked
                              ? 'bg-cta-bg text-cta-fg'
                              : 'bg-ivory text-brass-text border border-brass/30'
                          }`}
                        >
                          {unlocked ? <MailOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-ink">{cap.title}</div>
                          <div className="text-[11px] text-ink-soft tabular-nums">
                            موعد الفتح: {cap.unlockAt}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCapsule(cap.id);
                          onToast('تم حذف الرسالة');
                        }}
                        aria-label="حذف الرسالة"
                        className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenCapsule(cap.id);
                          setViewingCapsule(cap);
                        }}
                        className="w-full py-2.5 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold min-h-[40px] cursor-pointer"
                      >
                        افتح الرسالة الآن
                      </button>
                    ) : (
                      <div className="py-2 px-3 rounded-lg bg-ivory/70 text-xs text-ink-soft text-center tabular-nums">
                        مختومة — متبقٍ {remaining} {remaining === 1 ? 'يوم' : 'أيام'} على فتحها
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: RECYCLE BIN (سلة المحذوفات) */}
      {subTab === 'trash' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-ivory border border-line rounded-2xl p-4 sm:p-5">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">سلة المحذوفات</h2>
              <p className="text-xs text-ink-soft mt-0.5">
                يمكنك استعادة أي خاطرة محذوفة إلى دفترك، أو حذفها نهائياً متى أردت.
              </p>
            </div>
            {trashedJournalEntries.length > 0 && (
              <div className="flex items-center gap-2">
                {confirmEmptyTrash ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onEmptyTrash();
                        setConfirmEmptyTrash(false);
                        onToast('تم إفراغ سلة المحذوفات');
                      }}
                      className="h-9 px-3 rounded-lg bg-crimson text-white text-xs font-semibold cursor-pointer"
                    >
                      تأكيد الإفراغ النهائي
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmEmptyTrash(false)}
                      className="h-9 px-3 rounded-lg border border-line text-xs text-ink-2 cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmEmptyTrash(true)}
                    className="h-9 px-3 rounded-lg border border-crimson/40 text-crimson hover:bg-crimson/10 text-xs font-semibold cursor-pointer"
                  >
                    إفراغ السلة
                  </button>
                )}
              </div>
            )}
          </div>

          {trashedJournalEntries.length === 0 ? (
            <div className="py-12 text-center text-ink-muted bg-ivory border border-line rounded-2xl">
              <Trash2 className="w-8 h-8 mx-auto mb-3 text-ink-faint" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-ink mb-1">سلة المحذوفات فارغة</p>
              <p className="text-xs">الخواطر التي تحذفها تُحفظ هنا مؤقتاً لتتمكن من استعادتها.</p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-line bg-ivory border border-line rounded-2xl px-4 sm:px-5">
              {trashedJournalEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-ink-muted mb-1">
                      <span className="tabular-nums">
                        تاريخ الخاطرة: {entry.entryDateKey}
                      </span>
                      {entry.deletedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            حُذفت في {entry.deletedAt.slice(0, 10)}
                          </span>
                        </>
                      )}
                    </div>
                    {entry.title && (
                      <h3 className="font-display text-base font-bold text-ink truncate">
                        {entry.title}
                      </h3>
                    )}
                    <p className="text-xs text-ink-2 line-clamp-2 mt-0.5">{entry.body}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreEntry(entry.id);
                        onToast('تمت استعادة الخاطرة إلى دفترك');
                      }}
                      className="h-9 px-3 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>استعادة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPermanentlyDeleteEntry(entry.id);
                        onToast('تم الحذف النهائي');
                      }}
                      className="h-9 px-3 rounded-lg border border-crimson/40 text-crimson hover:bg-crimson/10 text-xs font-semibold cursor-pointer"
                    >
                      حذف نهائي
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Rich Journal Composer Modal */}
      <JournalComposerModal
        open={composerOpen}
        editingEntry={editingEntry}
        initialDateKey={composerDateKey}
        memoryContext={composerMemoryCtx}
        likedIds={likedIds}
        existingTags={existingTagNames}
        onClose={() => setComposerOpen(false)}
        onSave={handleComposerSave}
        onToast={onToast}
      />

      {/* Optional Security / PIN Lock Modal */}
      <JournalSecurityModal
        open={securityModalOpen}
        onClose={() => setSecurityModalOpen(false)}
        onLockNow={onLockSession}
        onPinUpdated={() => {
          setPinVersion((v) => v + 1);
          if (hasJournalPin()) onUnlockSession();
        }}
        onToast={onToast}
      />

      {/* Full Reflection Reader Modal */}
      {readingEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="قراءة الخاطرة"
          className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReadingEntry(null);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-6 sm:p-8 w-full max-w-2xl max-h-[88dvh] overflow-y-auto shadow-[var(--shadow-dialog)] flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
              <div>
                <div className="text-xs text-ink-muted mb-1">
                  {formatArabicJournalDate(readingEntry.entryDateKey)}
                  {readingEntry.tags && readingEntry.tags.length > 0
                    ? ` · ${readingEntry.tags.map((t) => `#${t}`).join(' ')}`
                    : ''}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  {readingEntry.title || 'خاطرة شخصية'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReadingEntry(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {readingEntry.linkedQuoteId && quoteMap.get(readingEntry.linkedQuoteId) && (
              <div className="p-4 rounded-xl bg-canvas border border-line">
                <div className="text-[11px] font-semibold text-brass-text mb-1">
                  مرتبطة برسالة ({quoteMap.get(readingEntry.linkedQuoteId)!.category})
                </div>
                <p className="font-quote text-base text-ink">
                  «{quoteMap.get(readingEntry.linkedQuoteId)!.text}»
                </p>
              </div>
            )}

            <div
              className="journal-rich-body text-base text-ink-hover leading-[1.95]"
              dangerouslySetInnerHTML={{
                __html: readingEntry.bodyHtml
                  ? sanitizeJournalHtml(readingEntry.bodyHtml)
                  : plainTextToHtml(readingEntry.body),
              }}
            />

            {readingEntry.audioNotes && readingEntry.audioNotes.length > 0 && (
              <div className="flex flex-col gap-2 pt-2">
                {readingEntry.audioNotes.map((aud) => (
                  <div
                    key={aud.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-canvas border border-line"
                  >
                    <Volume2 className="w-4 h-4 text-brass-text shrink-0" />
                    <audio controls src={aud.dataUrl} className="h-8 flex-1" />
                  </div>
                ))}
              </div>
            )}

            {readingEntry.mediaDataUrls && readingEntry.mediaDataUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {readingEntry.mediaDataUrls.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxImage(src)}
                    className="rounded-xl overflow-hidden border border-line aspect-square cursor-pointer"
                  >
                    <img src={src} alt={`مرفق ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-line">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = readingEntry;
                    setReadingEntry(null);
                    openEditEntry(target);
                  }}
                  className="h-9 px-3 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport('pdf', [readingEntry])}
                  className="h-9 px-3 rounded-lg bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-brass-text" />
                  <span>تصدير PDF</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleSoftDelete(readingEntry)}
                className="h-9 px-3 rounded-lg text-xs font-semibold text-crimson hover:bg-crimson/10 cursor-pointer"
              >
                نقل إلى السلة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Linked Original Quote Preview Modal */}
      {previewQuote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="الرسالة الأصلية المرتبطة"
          className="fixed inset-0 z-[82] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewQuote(null);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-md shadow-[var(--shadow-dialog)] relative">
            <button
              type="button"
              onClick={() => setPreviewQuote(null)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="text-xs text-brass-text font-semibold mb-1">
              {previewQuote.category}
              {previewQuote.author ? ` · ${previewQuote.author}` : ''}
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-3">
              {previewQuote.title || 'الرسالة الأصلية'}
            </h3>
            <p className="font-quote text-lg text-ink leading-[1.9] mb-4">
              «{previewQuote.text}»
            </p>
            {previewQuote.sourceRef && (
              <div className="text-xs text-ink-muted pt-3 border-t border-line">
                المصدر: {previewQuote.sourceRef}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[88] bg-scrim flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <img
            src={lightboxImage}
            alt="معاينة الصورة المرفقة"
            className="max-w-full max-h-[88dvh] rounded-2xl border border-line shadow-2xl object-contain"
          />
        </div>
      )}

      {/* Time Capsule Composer Modal (Preserved) */}
      {capsuleComposerOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCapsuleComposerOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveCapsule}
            className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-lg pb-safe sm:pb-6 shadow-[var(--shadow-dialog)] flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-ink">رسالة إلى نفسي</h3>
              <button
                type="button"
                onClick={() => setCapsuleComposerOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={capsuleTitle}
              onChange={(e) => setCapsuleTitle(e.target.value)}
              placeholder="عنوان الرسالة (مثلاً: تذكير بعد عام)"
              className="bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none"
            />

            <textarea
              rows={4}
              value={capsuleBody}
              onChange={(e) => setCapsuleBody(e.target.value)}
              placeholder="اكتب لنفسك المستقبلية ما تود أن تقرأه حين يفتح الظرف..."
              className="w-full bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl p-3.5 text-sm text-ink outline-none resize-none"
            />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-ink-2">موعد فتح الرسالة</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'أسبوع', days: 7 },
                  { label: 'شهر', days: 30 },
                  { label: '3 أشهر', days: 90 },
                  { label: 'سنة', days: 365 },
                ].map((preset) => {
                  const val = addDaysKey(preset.days);
                  return (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => setCapsuleDate(val)}
                      className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        capsuleDate === val
                          ? 'bg-cta-bg border-cta-bg text-cta-fg'
                          : 'bg-canvas border-line text-ink-2'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="date"
                min={addDaysKey(1)}
                value={capsuleDate}
                onChange={(e) => setCapsuleDate(e.target.value)}
                className="bg-canvas border border-line rounded-lg px-3 py-2 text-xs text-ink tabular-nums outline-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-brass/50 text-xs text-brass-text cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>{capsuleMedia ? 'تغيير الصورة' : 'إرفاق صورة'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCapsulePhotoUpload}
                  className="hidden"
                />
              </label>
              {capsuleMedia && (
                <button
                  type="button"
                  onClick={() => setCapsuleMedia(undefined)}
                  className="text-xs text-crimson cursor-pointer"
                >
                  إزالة
                </button>
              )}
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-cta-bg text-cta-fg font-semibold text-sm cursor-pointer"
            >
              إغلاق الظرف وحفظه
            </button>
          </form>
        </div>
      )}

      {/* Unlocked Capsule Reader Modal (Preserved) */}
      {viewingCapsule && (
        <div
          className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingCapsule(null);
          }}
        >
          <div className="bg-ivory border border-brass/35 rounded-2xl p-6 w-full max-w-md relative shadow-[var(--shadow-dialog)]">
            <button
              type="button"
              onClick={() => setViewingCapsule(null)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="text-xs text-brass-text font-semibold mb-1">رسالة من الماضي</div>
            <h3 className="font-display text-2xl font-bold text-ink mb-4">
              {viewingCapsule.title}
            </h3>
            {viewingCapsule.mediaDataUrl && (
              <img
                src={viewingCapsule.mediaDataUrl}
                alt={viewingCapsule.title}
                className="w-full max-h-56 object-cover rounded-xl mb-4 border border-line"
              />
            )}
            <p className="text-sm text-ink-hover leading-[1.9] whitespace-pre-wrap mb-5">
              {viewingCapsule.body}
            </p>
            <div className="text-[11px] text-ink-muted pt-3 border-t border-line tabular-nums">
              كُتبت بتاريخ {viewingCapsule.createdAt.slice(0, 10)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
