import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  BellOff,
  Calendar,
  Download,
  ImagePlus,
  Lock,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import {
  EnvelopeDesignId,
  FutureOpeningOption,
  TimeCapsule,
} from '../types';
import {
  computeFutureOpeningDateKey,
  ENVELOPE_DESIGNS,
  formatArabicDateFriendly,
  FUTURE_OPENING_OPTIONS,
  getCountdownBreakdown,
  isFutureCapsuleReady,
  toDateKey,
} from '../utils/lettersEngine';
import { compressImageFile } from '../utils/media';
import { DigitalEnvelope } from './DigitalEnvelope';
import { LetterStationeryCard } from './LetterStationeryCard';

interface FutureLettersViewProps {
  timeCapsules: TimeCapsule[];
  signature: string;
  onAddCapsule: (input: Omit<TimeCapsule, 'id' | 'createdAt'>) => TimeCapsule;
  onUpdateCapsule: (id: string, patch: Partial<Omit<TimeCapsule, 'id' | 'createdAt'>>) => void;
  onOpenCapsule: (id: string) => void;
  onDeleteCapsule: (id: string) => void;
  onToast: (message: string) => void;
}

type FutureTabFilter = 'scheduled' | 'ready' | 'archive';

export const FutureLettersView: React.FC<FutureLettersViewProps> = ({
  timeCapsules,
  signature,
  onAddCapsule,
  onUpdateCapsule,
  onOpenCapsule,
  onDeleteCapsule,
  onToast,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [filterTab, setFilterTab] = useState<FutureTabFilter>('scheduled');

  // Composer / Edit modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [openingOption, setOpeningOption] = useState<FutureOpeningOption>('1-month');
  const [birthdayInput, setBirthdayInput] = useState('');
  const [graduationInput, setGraduationInput] = useState('');
  const [customDateInput, setCustomDateInput] = useState(() =>
    computeFutureOpeningDateKey('1-month')
  );
  const [envelopeDesign, setEnvelopeDesign] = useState<EnvelopeDesignId>('ivory-brass');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [mediaDataUrl, setMediaDataUrl] = useState<string | undefined>(undefined);

  // Opening ceremony & archive reader state
  const [openingStageCapsule, setOpeningStageCapsule] = useState<TimeCapsule | null>(null);
  const [stagePhase, setStagePhase] = useState<'sealed' | 'opening' | 'revealed'>('sealed');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exportingImage, setExportingImage] = useState(false);
  const openedLetterRef = useRef<HTMLDivElement | null>(null);

  // Live 1-second countdown ticker while sealed scheduled letters exist
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const computedUnlockAt = useMemo(
    () =>
      computeFutureOpeningDateKey(openingOption, now, {
        birthdayDate: birthdayInput,
        graduationDate: graduationInput,
        customDate: customDateInput,
      }),
    [openingOption, now, birthdayInput, graduationInput, customDateInput]
  );

  const { readyList, scheduledList, archiveList } = useMemo(() => {
    const ready: TimeCapsule[] = [];
    const scheduled: TimeCapsule[] = [];
    const archive: TimeCapsule[] = [];

    timeCapsules.forEach((c) => {
      if (c.openedAt) {
        archive.push(c);
      } else if (isFutureCapsuleReady(c, now)) {
        ready.push(c);
      } else {
        scheduled.push(c);
      }
    });

    scheduled.sort((a, b) => a.unlockAt.localeCompare(b.unlockAt));
    ready.sort((a, b) => a.unlockAt.localeCompare(b.unlockAt));
    archive.sort((a, b) => (b.openedAt || b.createdAt).localeCompare(a.openedAt || a.createdAt));

    return { readyList: ready, scheduledList: scheduled, archiveList: archive };
  }, [timeCapsules, now]);

  // Auto-select Ready tab if user arrives with ready unopened letters & no scheduled filter override
  useEffect(() => {
    if (readyList.length > 0 && scheduledList.length === 0 && filterTab === 'scheduled') {
      setFilterTab('ready');
    }
  }, [readyList.length, scheduledList.length, filterTab]);

  const openNewComposer = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setOpeningOption('1-month');
    setBirthdayInput('');
    setGraduationInput('');
    setCustomDateInput(computeFutureOpeningDateKey('1-month'));
    setEnvelopeDesign('ivory-brass');
    setReminderEnabled(true);
    setMediaDataUrl(undefined);
    setComposerOpen(true);
  };

  const openEditScheduled = (cap: TimeCapsule) => {
    setEditingId(cap.id);
    setTitle(cap.title);
    setBody(cap.body);
    setOpeningOption(cap.openingOption || 'custom');
    setCustomDateInput(cap.unlockAt.slice(0, 10));
    setBirthdayInput(cap.openingOption === 'birthday' ? cap.unlockAt.slice(0, 10) : '');
    setGraduationInput(cap.openingOption === 'graduation' ? cap.unlockAt.slice(0, 10) : '');
    setEnvelopeDesign(cap.envelopeDesign || 'ivory-brass');
    setReminderEnabled(cap.reminderEnabled !== false);
    setMediaDataUrl(cap.mediaDataUrl);
    setComposerOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 960, 0.8);
      setMediaDataUrl(compressed);
    } catch {
      onToast('تعذر قراءة الصورة');
    }
  };

  const handleSaveLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) {
      onToast('اكتب نص رسالتك لنفسك المستقبلية أولاً');
      return;
    }

    if (reminderEnabled && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // fallback cleanly to in-app reminder toast
      }
    }

    const finalTitle = title.trim() || 'رسالة إلى نفسي المستقبلية';
    if (editingId) {
      onUpdateCapsule(editingId, {
        title: finalTitle,
        body: body.trim(),
        unlockAt: computedUnlockAt,
        openingOption,
        envelopeDesign,
        reminderEnabled,
        mediaDataUrl,
      });
      onToast('تم تحديث موعد وإعدادات الرسالة');
    } else {
      onAddCapsule({
        title: finalTitle,
        body: body.trim(),
        unlockAt: computedUnlockAt,
        openingOption,
        envelopeDesign,
        reminderEnabled,
        mediaDataUrl,
      });
      setFilterTab('scheduled');
      onToast(`تم ختم الظرف وحفظه حتى ${formatArabicDateFriendly(computedUnlockAt)}`);
    }
    setComposerOpen(false);
  };

  const startOpeningCeremony = (cap: TimeCapsule) => {
    setOpeningStageCapsule(cap);
    if (cap.openedAt) {
      setStagePhase('revealed');
    } else {
      setStagePhase('sealed');
    }
  };

  const triggerUnsealAnimation = () => {
    if (!openingStageCapsule || stagePhase !== 'sealed') return;
    const reduced =
      document.documentElement.getAttribute('data-reduced-motion') === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setStagePhase('opening');
    window.setTimeout(
      () => {
        onOpenCapsule(openingStageCapsule.id);
        setOpeningStageCapsule((prev) =>
          prev ? { ...prev, openedAt: prev.openedAt || new Date().toISOString() } : prev
        );
        setStagePhase('revealed');
      },
      reduced ? 60 : 580
    );
  };

  const handleDownloadLetterImage = async () => {
    if (!openedLetterRef.current || !openingStageCapsule) return;
    setExportingImage(true);
    try {
      const dataUrl = await toPng(openedLetterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `risala-future-${openingStageCapsule.createdAt.slice(0, 10)}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onToast('تم حفظ الرسالة كصورة');
    } catch {
      onToast('تعذر حفظ الرسالة كصورة');
    } finally {
      setExportingImage(false);
    }
  };

  const activeList =
    filterTab === 'ready'
      ? readyList
      : filterTab === 'archive'
        ? archiveList
        : scheduledList;

  return (
    <div className="flex flex-col gap-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            رسائلي للمستقبل
          </h2>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            أغلق كلماتك اليوم في ظرف مختوم، وحدد موعد فتحها لتصل إليك حين يحين وقتها.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewComposer}
          className="shrink-0 h-11 px-4 rounded-[8px] bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-[var(--shadow-xs)]"
        >
          <Plus className="w-4 h-4 text-brass-light" />
          <span>اكتب رسالة للمستقبل</span>
        </button>
      </div>

      {/* Ready To Open Spotlight */}
      {readyList.length > 0 && filterTab !== 'ready' && (
        <div className="bg-ivory border border-brass/50 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 print-elevation">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-cta-bg text-cta-fg flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-brass-light" />
            </span>
            <div>
              <div className="text-sm font-bold text-ink">
                لديك {readyList.length === 1 ? 'رسالة واحدة جاهزة للفتح' : `${readyList.length} رسائل جاهزة للفتح`}
              </div>
              <div className="text-xs text-ink-soft">
                حان الموعد المحدد لفتح ظرفك من الماضي.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => startOpeningCeremony(readyList[0])}
            className="h-10 px-4 rounded-[8px] bg-cta-bg text-cta-fg text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            افتح الظرف الآن
          </button>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-linen rounded-xl border border-line">
          <button
            type="button"
            onClick={() => setFilterTab('scheduled')}
            className={`h-9 px-3.5 rounded-[8px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              filterTab === 'scheduled'
                ? 'bg-ivory text-ink shadow-[var(--shadow-xs)]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>المختومة ({scheduledList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterTab('ready')}
            className={`h-9 px-3.5 rounded-[8px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              filterTab === 'ready'
                ? 'bg-ivory text-ink shadow-[var(--shadow-xs)]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <MailOpen className="w-3.5 h-3.5" />
            <span>جاهزة للفتح ({readyList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterTab('archive')}
            className={`h-9 px-3.5 rounded-[8px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              filterTab === 'archive'
                ? 'bg-ivory text-ink shadow-[var(--shadow-xs)]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>أرشيف المفتوحة ({archiveList.length})</span>
          </button>
        </div>

        <div className="text-xs text-ink-muted tabular-nums">
          إجمالي الرسائل: {timeCapsules.length}
        </div>
      </div>

      {/* Empty States */}
      {timeCapsules.length === 0 ? (
        <div className="py-14 px-6 text-center bg-ivory border border-line rounded-2xl">
          <div className="max-w-sm mx-auto mb-6">
            <DigitalEnvelope
              designId="ivory-brass"
              title="رسالة إلى نفسي"
              subtitle="تُفتح حين يحين موعدها"
              isLocked
              compact
            />
          </div>
          <h3 className="font-display text-2xl font-bold text-ink mb-2">
            لا توجد رسائل مختومة بعد
          </h3>
          <p className="text-sm text-ink-soft max-w-md mx-auto mb-5">
            اكتب كلمات تحب أن تصل إليك في عامك القادم أو يوم ميلادك أو لحظة تخرجك.
          </p>
          <button
            type="button"
            onClick={openNewComposer}
            className="h-11 px-5 rounded-[8px] bg-cta-bg text-cta-fg text-sm font-semibold cursor-pointer"
          >
            اكتب رسالتك الأولى
          </button>
        </div>
      ) : activeList.length === 0 ? (
        <div className="py-12 px-4 text-center bg-ivory border border-line rounded-2xl text-ink-muted">
          <Mail className="w-8 h-8 mx-auto mb-2.5 text-brass/65" strokeWidth={1.5} />
          <p className="text-sm font-semibold text-ink mb-1">
            {filterTab === 'ready'
              ? 'لا توجد رسائل جاهزة للفتح اليوم'
              : filterTab === 'archive'
                ? 'الأرشيف فارغ حالياً'
                : 'لا توجد رسائل مجدولة قيد الانتظار'}
          </p>
          <p className="text-xs">
            {filterTab === 'archive'
              ? 'ستظهر هنا كل الرسائل التي فتحتها للعودة إليها متى شئت.'
              : 'يمكنك كتابة رسالة جديدة وتحديد موعد فتحها القادم.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activeList.map((cap) => {
            const countdown = getCountdownBreakdown(cap.unlockAt, now);
            const isOpened = Boolean(cap.openedAt);
            const isReady = !isOpened && countdown.isReady;

            return (
              <div
                key={cap.id}
                className="bg-ivory border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
              >
                <DigitalEnvelope
                  designId={cap.envelopeDesign || 'ivory-brass'}
                  title={cap.title}
                  kicker={
                    isOpened
                      ? `فُتحت في ${formatArabicDateFriendly(cap.openedAt!)}`
                      : isReady
                        ? 'جاهزة للفتح الآن'
                        : `تُفتح في ${formatArabicDateFriendly(cap.unlockAt)}`
                  }
                  subtitle={
                    isOpened
                      ? `كُتبت في ${formatArabicDateFriendly(cap.createdAt)}`
                      : isReady
                        ? 'اضغط لفتح الظرف'
                        : countdown.formattedShort
                  }
                  isLocked={!isReady && !isOpened}
                  isOpening={isOpened}
                  compact
                  onClick={
                    isReady || isOpened
                      ? () => startOpeningCeremony(cap)
                      : undefined
                  }
                />

                {/* Live Countdown Strip for Sealed Letters */}
                {!isOpened && !isReady && (
                  <div className="grid grid-cols-4 gap-2 py-2.5 px-3 rounded-xl bg-canvas border border-line text-center tabular-nums">
                    <div>
                      <div className="font-display text-lg font-bold text-ink leading-tight">
                        {countdown.days}
                      </div>
                      <div className="text-[10px] text-ink-muted">يوم</div>
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-ink leading-tight">
                        {String(countdown.hours).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] text-ink-muted">ساعة</div>
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-ink leading-tight">
                        {String(countdown.minutes).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] text-ink-muted">دقيقة</div>
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-brass-text leading-tight">
                        {String(countdown.seconds).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] text-ink-muted">ثانية</div>
                    </div>
                  </div>
                )}

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
                  <div className="flex items-center gap-1.5">
                    {(isReady || isOpened) && (
                      <button
                        type="button"
                        onClick={() => startOpeningCeremony(cap)}
                        className="h-9 px-3.5 rounded-[8px] bg-cta-bg text-cta-fg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <MailOpen className="w-3.5 h-3.5" />
                        <span>{isOpened ? 'قراءة من الأرشيف' : 'فتح الظرف'}</span>
                      </button>
                    )}

                    {!isOpened && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditScheduled(cap)}
                          className="h-9 px-3 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs font-medium text-ink-2 flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !(cap.reminderEnabled !== false);
                            onUpdateCapsule(cap.id, { reminderEnabled: next });
                            onToast(
                              next
                                ? 'تم تفعيل التذكير عند موعد الفتح'
                                : 'تم إيقاف تذكير هذه الرسالة'
                            );
                          }}
                          aria-label={
                            cap.reminderEnabled !== false ? 'إيقاف التذكير' : 'تفعيل التذكير'
                          }
                          className={`h-9 px-2.5 rounded-[8px] border text-xs flex items-center gap-1 cursor-pointer ${
                            cap.reminderEnabled !== false
                              ? 'bg-canvas border-brass/50 text-brass-text'
                              : 'bg-canvas border-line text-ink-muted'
                          }`}
                        >
                          {cap.reminderEnabled !== false ? (
                            <Bell className="w-3.5 h-3.5" />
                          ) : (
                            <BellOff className="w-3.5 h-3.5" />
                          )}
                          <span className="hidden sm:inline">
                            {cap.reminderEnabled !== false ? 'تذكير مفعّل' : 'بلا تذكير'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>

                  {confirmDeleteId === cap.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCapsule(cap.id);
                          setConfirmDeleteId(null);
                          onToast('تم حذف الرسالة');
                        }}
                        className="h-8 px-2.5 rounded-[8px] bg-crimson text-white text-xs font-semibold cursor-pointer"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-2 rounded-[8px] text-xs text-ink-muted cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(cap.id)}
                      aria-label="حذف الرسالة"
                      className="w-9 h-9 rounded-[8px] hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Composer / Edit Modal */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'تعديل رسالة المستقبل' : 'رسالة جديدة إلى نفسي'}
          className="fixed inset-0 z-[75] bg-scrim backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setComposerOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveLetter}
            className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-2xl max-h-[92dvh] overflow-y-auto pb-safe sm:pb-6 shadow-[var(--shadow-dialog)] flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h3 className="font-display text-2xl font-bold text-ink">
                  {editingId ? 'تعديل إعدادات الرسالة' : 'رسالة إلى نفسي المستقبلية'}
                </h3>
                <p className="text-xs text-ink-soft">
                  تبقى محفوظة بخصوصية على جهازك حتى يحين موعد فتح الظرف.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-[8px] hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 flex flex-col gap-3.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="عنوان الرسالة (مثلاً: حين أنظر إلى هذا العام...)"
                  className="bg-canvas border border-line focus:border-brass rounded-[8px] px-3.5 py-2.5 text-sm text-ink outline-none"
                />

                <textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="اكتب لنفسك المستقبلية ما تود أن تتذكره أو تحتفل به..."
                  className="w-full bg-canvas border border-line focus:border-brass rounded-xl p-3.5 text-sm leading-relaxed text-ink outline-none resize-y"
                />

                {/* All 8 Opening Options */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-ink-2 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-brass-text" />
                    <span>موعد فتح الظرف</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {FUTURE_OPENING_OPTIONS.map((opt) => {
                      const active = openingOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setOpeningOption(opt.id)}
                          className={`py-2 px-2 rounded-[8px] text-xs font-medium border text-center cursor-pointer ${
                            active
                              ? 'bg-cta-bg border-cta-bg text-cta-fg'
                              : 'bg-canvas border-line text-ink-2 hover:border-brass'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {openingOption === 'birthday' && (
                    <div className="flex flex-col gap-1 pt-1">
                      <span className="text-[11px] text-ink-soft">
                        اختر تاريخ ميلادك (سيُحسب موعد عيد ميلادك القادم تلقائياً):
                      </span>
                      <input
                        type="date"
                        value={birthdayInput}
                        onChange={(e) => setBirthdayInput(e.target.value)}
                        className="bg-canvas border border-line rounded-[8px] px-3 py-2 text-xs text-ink tabular-nums outline-none"
                      />
                    </div>
                  )}

                  {openingOption === 'graduation' && (
                    <div className="flex flex-col gap-1 pt-1">
                      <span className="text-[11px] text-ink-soft">اختر تاريخ التخرج المتوقع:</span>
                      <input
                        type="date"
                        min={toDateKey(new Date(Date.now() + 86400000))}
                        value={graduationInput}
                        onChange={(e) => setGraduationInput(e.target.value)}
                        className="bg-canvas border border-line rounded-[8px] px-3 py-2 text-xs text-ink tabular-nums outline-none"
                      />
                    </div>
                  )}

                  {openingOption === 'custom' && (
                    <div className="flex flex-col gap-1 pt-1">
                      <span className="text-[11px] text-ink-soft">حدد التاريخ المخصص:</span>
                      <input
                        type="date"
                        min={toDateKey(new Date(Date.now() + 86400000))}
                        value={customDateInput}
                        onChange={(e) => setCustomDateInput(e.target.value)}
                        className="bg-canvas border border-line rounded-[8px] px-3 py-2 text-xs text-ink tabular-nums outline-none"
                      />
                    </div>
                  )}

                  <div className="text-[11px] text-brass-text font-medium tabular-nums">
                    سيُفتح الظرف في: {formatArabicDateFriendly(computedUnlockAt)}
                  </div>
                </div>

                {/* Envelope Design Selector */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-ink-2">تصميم الظرف</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {ENVELOPE_DESIGNS.map((design) => {
                      const active = envelopeDesign === design.id;
                      return (
                        <button
                          key={design.id}
                          type="button"
                          onClick={() => setEnvelopeDesign(design.id)}
                          className={`p-2 rounded-[8px] border text-right flex items-center gap-2 cursor-pointer ${
                            active
                              ? 'border-brass bg-canvas font-semibold text-ink'
                              : 'border-line bg-ivory text-ink-2 hover:border-brass/60'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border shrink-0"
                            style={{
                              backgroundColor: design.outerBg,
                              borderColor: design.sealBg,
                            }}
                          />
                          <span className="text-[11px] truncate">{design.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reminder & Optional Image */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="flex items-center gap-2 text-xs text-ink-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reminderEnabled}
                      onChange={(e) => setReminderEnabled(e.target.checked)}
                      className="accent-[var(--brass)]"
                    />
                    <span>تذكيري عند حلول موعد الفتح</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-dashed border-brass/50 text-xs text-brass-text cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{mediaDataUrl ? 'تغيير الصورة' : 'إرفاق صورة'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {mediaDataUrl && (
                      <button
                        type="button"
                        onClick={() => setMediaDataUrl(undefined)}
                        className="text-xs text-crimson cursor-pointer"
                      >
                        إزالة
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Live Envelope Preview */}
              <div className="lg:col-span-5 flex flex-col gap-2">
                <span className="text-xs font-semibold text-ink-2">معاينة الظرف المختوم</span>
                <DigitalEnvelope
                  designId={envelopeDesign}
                  title={title.trim() || 'رسالة إلى نفسي'}
                  kicker="رسالة للمستقبل"
                  subtitle={`تُفتح في ${formatArabicDateFriendly(computedUnlockAt)}`}
                  isLocked
                  compact
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 rounded-[8px] bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-sm cursor-pointer"
            >
              {editingId ? 'حفظ التعديلات' : 'ختم الظرف وحفظ الرسالة'}
            </button>
          </form>
        </div>
      )}

      {/* Envelope Opening Stage & Archive Reader Modal */}
      {openingStageCapsule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="فتح رسالة المستقبل"
          className="fixed inset-0 z-[82] bg-scrim backdrop-blur-[3px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpeningStageCapsule(null);
          }}
        >
          <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto flex flex-col gap-4">
            <div className="flex items-center justify-between text-white">
              <span className="text-xs font-semibold">
                {stagePhase === 'revealed'
                  ? `كُتبت في ${formatArabicDateFriendly(openingStageCapsule.createdAt)}`
                  : 'ظرف من الماضي'}
              </span>
              <button
                type="button"
                onClick={() => setOpeningStageCapsule(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-[8px] bg-black/40 hover:bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {stagePhase !== 'revealed' ? (
              <div className="flex flex-col items-center gap-4">
                <DigitalEnvelope
                  designId={openingStageCapsule.envelopeDesign || 'ivory-brass'}
                  title={openingStageCapsule.title}
                  kicker="رسالة إلى نفسك المستقبلية"
                  subtitle={`كُتبت في ${formatArabicDateFriendly(openingStageCapsule.createdAt)}`}
                  isOpening={stagePhase === 'opening'}
                  ctaLabel={stagePhase === 'opening' ? 'جارٍ فتح الظرف...' : 'اضغط لفتح الظرف'}
                  onClick={triggerUnsealAnimation}
                />
              </div>
            ) : (
              <div className="animate-letter-rise flex flex-col gap-3">
                <LetterStationeryCard
                  cardRef={openedLetterRef}
                  recipientName={signature.trim() || 'نفسي العزيزة'}
                  senderName="من نفسي في الماضي"
                  message={openingStageCapsule.body}
                  envelopeDesign={openingStageCapsule.envelopeDesign || 'ivory-brass'}
                  letterDesign="classic-framed"
                  backgroundId="alabaster"
                  fontId="amiri"
                  signature={openingStageCapsule.title}
                  imageDataUrl={openingStageCapsule.mediaDataUrl}
                  createdAt={openingStageCapsule.createdAt}
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={exportingImage}
                    onClick={() => void handleDownloadLetterImage()}
                    className="h-10 px-4 rounded-[8px] bg-ivory border border-line text-ink text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-brass-text" />
                    <span>{exportingImage ? 'جارٍ التجهيز...' : 'حفظ كصورة'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
