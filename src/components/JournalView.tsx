import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Lock,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getMonthKey, getTodayKey, QUOTES_DATA } from '../data/quotes';
import { JournalEntry, TimeCapsule } from '../types';
import { compressImageFile } from '../utils/media';
import { hasJournalPin, verifyJournalPin } from '../utils/pinLock';
import {
  computeMonthlySummary,
  daysUntilUnlock,
  isCapsuleUnlocked,
  normalizeArabic,
} from '../utils/quoteEngine';
import { QuotePrintCard } from './QuotePrintCard';

interface JournalViewProps {
  streakCount: number;
  likedIds: string[];
  seenQuoteIds: string[];
  creationsCount: number;
  visitedDays: string[];
  journalEntries: JournalEntry[];
  timeCapsules: TimeCapsule[];
  pinUnlocked: boolean;
  onUnlockSession: () => void;
  onLockSession: () => void;
  onAddEntry: (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateEntry: (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => void;
  onDeleteEntry: (id: string) => void;
  onAddCapsule: (input: Omit<TimeCapsule, 'id' | 'createdAt'>) => void;
  onOpenCapsule: (id: string) => void;
  onDeleteCapsule: (id: string) => void;
  initialSubTab?: 'entries' | 'calendar' | 'capsules';
  onToast: (msg: string) => void;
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
  journalEntries,
  timeCapsules,
  pinUnlocked,
  onUnlockSession,
  onLockSession,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onAddCapsule,
  onOpenCapsule,
  onDeleteCapsule,
  initialSubTab = 'entries',
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'entries' | 'calendar' | 'capsules'>(initialSubTab);
  const [searchQuery, setSearchQuery] = useState('');

  // PIN lock prompt state
  const pinRequired = hasJournalPin();
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Entry editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryBody, setEntryBody] = useState('');
  const [entryDate, setEntryDate] = useState(() => getTodayKey());
  const [entryMedia, setEntryMedia] = useState<string[]>([]);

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

  const todayKey = useMemo(() => getTodayKey(), []);
  const currentMonthKey = useMemo(() => getMonthKey(), []);

  // Calm, factual monthly summary (zero mood tracking)
  const monthlySummary = useMemo(
    () =>
      computeMonthlySummary({
        monthKey: currentMonthKey,
        visitedDays,
        journalEntries,
        creationsCount,
        likedIds,
        seenQuoteIds,
        allQuotes: QUOTES_DATA,
      }),
    [currentMonthKey, visitedDays, journalEntries, creationsCount, likedIds, seenQuoteIds]
  );

  const sortedEntries = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    return [...journalEntries]
      .sort((a, b) => {
        const cmp = b.entryDateKey.localeCompare(a.entryDateKey);
        return cmp !== 0
          ? cmp
          : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      })
      .filter((e) => {
        if (!q) return true;
        return normalizeArabic(`${e.title} ${e.body}`).includes(q);
      });
  }, [journalEntries, searchQuery]);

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
        <h1 className="font-display text-3xl font-bold text-ink mb-2">
          دفتر تأملاتي مقفل
        </h1>
        <p className="text-xs text-ink-soft mb-6 leading-relaxed">
          أدخل رمز الخصوصية لفتح خواطرك ورسائلك إلى نفسك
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

  const openNewEntry = (dateKey?: string) => {
    setEditingEntry(null);
    setEntryTitle('');
    setEntryBody('');
    setEntryDate(dateKey || getTodayKey());
    setEntryMedia([]);
    setEditorOpen(true);
  };

  const openEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setEntryTitle(entry.title);
    setEntryBody(entry.body);
    setEntryDate(entry.entryDateKey);
    setEntryMedia(entry.mediaDataUrls || []);
    setEditorOpen(true);
  };

  const handleEntryPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (entryMedia.length >= 4) {
      onToast('الحد الأقصى 4 صور لكل خاطرة');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressImageFile(file, 1080, 0.8);
      setEntryMedia((prev) => [...prev, compressed]);
    } catch {
      onToast('تعذر إرفاق الصورة');
    }
    e.target.value = '';
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryBody.trim() && !entryTitle.trim()) {
      onToast('اكتب عنواناً أو نصاً للخاطرة');
      return;
    }
    if (editingEntry) {
      onUpdateEntry(editingEntry.id, {
        title: entryTitle.trim(),
        body: entryBody.trim(),
        entryDateKey: entryDate,
        mediaDataUrls: entryMedia,
      });
      onToast('تم تحديث الخاطرة');
    } else {
      onAddEntry({
        title: entryTitle.trim(),
        body: entryBody.trim(),
        entryDateKey: entryDate,
        mediaDataUrls: entryMedia,
      });
      onToast('تم حفظ الخاطرة في دفترك');
    }
    setEditorOpen(false);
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

  const selectedDayEntries = entriesByDay.get(selectedDayKey) || [];
  const monthLabel = calMonth.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
  const currentMonthLabel = new Date().toLocaleDateString('ar-EG', { month: 'long' });

  return (
    <section className="max-w-4xl w-full mx-auto mobile-page-padding md:pt-8 md:pb-12 px-4 md:px-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-4 border-b border-line">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink leading-[1.35]">
            تأملاتي
          </h1>
          <p className="text-xs text-ink-soft mt-1">
            دفترك الشخصي الخاص — محفوظ بأمان على جهازك
          </p>
        </div>

        <div className="flex items-center gap-2">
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
          <button
            type="button"
            onClick={() => openNewEntry()}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 text-xs font-semibold min-h-[40px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>خاطرة جديدة</span>
          </button>
        </div>
      </div>

      {/* Calm Monthly Summary Strip (Unboxed, zero mood metrics) */}
      <div className="pb-6 mb-6 border-b border-line">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-ink-2">
            ملخص شهر {currentMonthLabel}
          </span>
          {monthlySummary.topCategory && (
            <span className="text-xs text-brass-text font-medium">
              الأكثر قراءة: {monthlySummary.topCategory}
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-3 sm:gap-4">
          <div className="flex flex-col justify-between gap-1 min-w-0">
            <div className="text-[11px] leading-tight text-ink-muted">أيام المتابعة</div>
            <div className="font-display text-3xl font-bold text-ink tabular-nums leading-[1.2]">
              {streakCount}
            </div>
          </div>
          <div className="flex flex-col justify-between gap-1 min-w-0">
            <div className="text-[11px] leading-tight text-ink-muted">حضور الشهر</div>
            <div className="font-display text-3xl font-bold text-ink tabular-nums leading-[1.2]">
              {monthlySummary.activeDaysCount}
            </div>
          </div>
          <div className="flex flex-col justify-between gap-1 min-w-0">
            <div className="text-[11px] leading-tight text-ink-muted">خواطر الشهر</div>
            <div className="font-display text-3xl font-bold text-brass-text tabular-nums leading-[1.2]">
              {monthlySummary.journalCount}
            </div>
          </div>
          <div className="flex flex-col justify-between gap-1 min-w-0">
            <div className="text-[11px] leading-tight text-ink-muted">محفوظات</div>
            <div className="font-display text-3xl font-bold text-ink tabular-nums leading-[1.2]">
              {monthlySummary.savedCount + monthlySummary.creationsCount}
            </div>
          </div>
        </div>
      </div>

      {/* Inner Tabs */}
      <div className="flex items-center gap-6 border-b border-line mb-6 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSubTab('entries')}
          className={`relative pb-2.5 text-[13px] min-h-[40px] whitespace-nowrap cursor-pointer ${
            subTab === 'entries' ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
          }`}
        >
          الخواطر ({journalEntries.length})
          {subTab === 'entries' && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('calendar')}
          className={`relative pb-2.5 text-[13px] min-h-[40px] whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
            subTab === 'calendar' ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>التقويم</span>
          {subTab === 'calendar' && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('capsules')}
          className={`relative pb-2.5 text-[13px] min-h-[40px] whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
            subTab === 'capsules' ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>رسائلي للمستقبل ({timeCapsules.length})</span>
          {subTab === 'capsules' && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
          )}
        </button>
      </div>

      {/* TAB: ENTRIES LIST */}
      {subTab === 'entries' && (
        <div>
          <div className="relative max-w-sm mb-5">
            <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل خواطرك..."
              className="w-full bg-ivory border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg py-2.5 pr-10 pl-8 text-sm text-ink placeholder:text-ink-faint outline-none"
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

          {sortedEntries.length === 0 ? (
            <div className="py-12 text-center text-ink-muted">
              <BookOpen className="w-8 h-8 mx-auto mb-3 text-brass/60" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-ink mb-1">
                {journalEntries.length === 0 ? 'دفترك بانتظار أول خاطرة' : 'لا توجد خواطر مطابقة'}
              </p>
              <p className="text-xs mb-4">
                دوّن أفكارك بحرية مع عنوان وصور، أو أضف ملاحظة حول أي رسالة يومية.
              </p>
              {journalEntries.length === 0 && (
                <button
                  type="button"
                  onClick={() => openNewEntry()}
                  className="px-4 py-2 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold min-h-[40px] cursor-pointer"
                >
                  كتابة أول خاطرة
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-line">
              {sortedEntries.map((entry) => {
                const quote = entry.linkedQuoteId
                  ? QUOTES_DATA.find((q) => q.id === entry.linkedQuoteId)
                  : undefined;
                const dateLabel = new Date(`${entry.entryDateKey}T00:00:00`).toLocaleDateString(
                  'ar-EG',
                  { day: 'numeric', month: 'long', year: 'numeric' }
                );
                return (
                  <article key={entry.id} className="py-4 flex gap-4 items-start">
                    {quote && (
                      <div className="w-12 h-16 shrink-0 rounded-md overflow-hidden border border-line bg-ivory">
                        <QuotePrintCard quote={quote} variant="mini" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="min-w-0">
                          {entry.title && (
                            <h3 className="text-sm font-bold text-ink truncate">
                              {entry.title}
                            </h3>
                          )}
                          <div className="text-[11px] text-ink-muted">
                            <span>{dateLabel}</span>
                            {quote && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-brass-text">{quote.category}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditEntry(entry)}
                            aria-label="تعديل الخاطرة"
                            className="w-9 h-9 rounded-lg hover:bg-ink/[0.06] text-ink-soft hover:text-ink flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEntry(entry.id);
                              onToast('تم حذف الخاطرة');
                            }}
                            aria-label="حذف الخاطرة"
                            className="w-9 h-9 rounded-lg hover:bg-crimson/10 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-ink-hover leading-relaxed whitespace-pre-wrap">
                        {entry.body}
                      </p>

                      {entry.mediaDataUrls && entry.mediaDataUrls.length > 0 && (
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          {entry.mediaDataUrls.map((src, idx) => (
                            <img
                              key={idx}
                              src={src}
                              alt={`مرفق ${idx + 1}`}
                              className="w-16 h-16 rounded-lg object-cover border border-line"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: CALENDAR VIEW */}
      {subTab === 'calendar' && (
        <div className="flex flex-col gap-6">
          <div className="bg-ivory border border-line rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <button
                type="button"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                aria-label="الشهر السابق"
                className="w-9 h-9 rounded-lg bg-canvas hover:bg-linen text-ink flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <h2 className="font-display text-xl font-bold text-ink">{monthLabel}</h2>
              <button
                type="button"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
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
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-ink-2 tabular-nums">
                خواطر يوم {selectedDayKey} ({selectedDayEntries.length})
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
              <p className="text-xs text-ink-muted py-6 text-center bg-ivory rounded-xl border border-ink/[0.07]">
                لا توجد خواطر مدونة في هذا التاريخ
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {selectedDayEntries.map((e) => (
                  <div
                    key={e.id}
                    className="bg-ivory border border-line rounded-xl p-4"
                  >
                    {e.title && (
                      <div className="text-sm font-bold text-ink mb-1">{e.title}</div>
                    )}
                    <p className="text-sm text-ink-hover leading-relaxed whitespace-pre-wrap">
                      {e.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: TIME CAPSULES (رسالة إلى نفسي) */}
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

      {/* Entry Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditorOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveEntry}
            className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-lg pb-safe sm:pb-6 relative shadow-[var(--shadow-dialog)] flex flex-col gap-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-ink">
                {editingEntry ? 'تعديل الخاطرة' : 'خاطرة جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px] gap-2.5">
              <input
                type="text"
                value={entryTitle}
                onChange={(e) => setEntryTitle(e.target.value)}
                placeholder="عنوان الخاطرة (اختياري)"
                className="bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none"
              />
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3 py-2.5 text-xs text-ink tabular-nums outline-none"
              />
            </div>

            <textarea
              rows={5}
              value={entryBody}
              onChange={(e) => setEntryBody(e.target.value)}
              placeholder="اكتب ما في ذهنك بحرية وخصوصية..."
              className="w-full bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl p-3.5 text-sm text-ink leading-relaxed outline-none resize-none"
            />

            {/* Attached photos */}
            <div className="flex items-center gap-2 flex-wrap">
              {entryMedia.map((src, idx) => (
                <div key={idx} className="relative w-16 h-16">
                  <img
                    src={src}
                    alt={`صورة ${idx + 1}`}
                    className="w-full h-full object-cover rounded-lg border border-line"
                  />
                  <button
                    type="button"
                    onClick={() => setEntryMedia((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="إزالة الصورة"
                    className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-cta-bg text-cta-fg flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {entryMedia.length < 4 && (
                <label className="w-16 h-16 rounded-lg border border-dashed border-brass/50 bg-canvas/60 hover:bg-canvas text-brass-text flex flex-col items-center justify-center gap-0.5 cursor-pointer text-[10px]">
                  <ImagePlus className="w-4 h-4" />
                  <span>صورة</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEntryPhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 font-semibold text-sm cursor-pointer mt-1"
            >
              {editingEntry ? 'حفظ التعديلات' : 'حفظ الخاطرة'}
            </button>
          </form>
        </div>
      )}

      {/* Time Capsule Composer Modal */}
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
              <h3 className="font-display text-2xl font-bold text-ink">
                رسالة إلى نفسي
              </h3>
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

      {/* Unlocked Capsule Reader Modal */}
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
