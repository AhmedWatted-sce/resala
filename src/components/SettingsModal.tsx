import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  Download,
  Globe,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/quotes';
import {
  AppBackupPayload,
  PreferredMessageLength,
  QuoteCategory,
  RecommendationSettings,
  ReminderRule,
  ScheduledMessageReminder,
} from '../types';
import { formatReminderArabic } from '../utils/favoritesEngine';
import { downloadJsonFile } from '../utils/media';
import { clearJournalPin, hasJournalPin, setJournalPin } from '../utils/pinLock';
import { THEME_DEFINITIONS, ThemeDefinition, ThemeId } from '../utils/themes';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  focusSection?: 'recommendations' | null;
  activeTheme: ThemeDefinition;
  onSetTheme: (theme: ThemeId) => void;
  onOpenAppearance: () => void;
  recommendationSettings: RecommendationSettings;
  onUpdateRecommendationSettings: (patch: Partial<RecommendationSettings>) => void;
  onToggleRecommendationInterest: (category: QuoteCategory) => void;
  onClearReadingHistory: () => void;
  onResetRecommendations: () => void;
  openedCount: number;
  reminderRules: ReminderRule[];
  onAddReminder: (label: string, time: string, category: 'الكل' | QuoteCategory) => void;
  onUpdateReminder: (id: string, patch: Partial<ReminderRule>) => void;
  onDeleteReminder: (id: string) => void;
  scheduledMessageReminders?: ScheduledMessageReminder[];
  onDeleteScheduledMessageReminder?: (id: string) => void;
  hiddenCount: number;
  seenCount: number;
  onRestoreHidden: () => void;
  onResetSeenCycle: () => void;
  onExportBackup: () => AppBackupPayload;
  onImportBackup: (data: Partial<AppBackupPayload>) => boolean;
  onPinChanged: () => void;
  onToast: (msg: string) => void;
}

const CORE_INTEREST_CATEGORIES: QuoteCategory[] = CATEGORIES.filter(
  (c): c is QuoteCategory => c !== 'الكل'
);

const PREFERRED_LENGTH_OPTIONS: { id: PreferredMessageLength; label: string }[] = [
  { id: 'any', label: 'كل الأطوال' },
  { id: 'short', label: 'قصيرة' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'deep', label: 'عميقة' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  focusSection,
  activeTheme,
  onSetTheme,
  onOpenAppearance,
  recommendationSettings,
  onUpdateRecommendationSettings,
  onToggleRecommendationInterest,
  onClearReadingHistory,
  onResetRecommendations,
  openedCount,
  reminderRules,
  onAddReminder,
  onUpdateReminder,
  onDeleteReminder,
  scheduledMessageReminders = [],
  onDeleteScheduledMessageReminder,
  hiddenCount,
  seenCount,
  onRestoreHidden,
  onResetSeenCycle,
  onExportBackup,
  onImportBackup,
  onPinChanged,
  onToast,
}) => {
  const [remLabel, setRemLabel] = useState('رسالة المساء');
  const [remTime, setRemTime] = useState('21:00');
  const [remCategory, setRemCategory] = useState<'الكل' | QuoteCategory>('طمأنينة');
  const [pinDraft, setPinDraft] = useState('');
  const [pinEnabled, setPinEnabled] = useState(() => hasJournalPin());
  const recSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open && focusSection === 'recommendations') {
      const id = window.setTimeout(() => {
        recSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return () => window.clearTimeout(id);
    }
  }, [open, focusSection]);

  if (!open) return null;

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinDraft.length < 4) {
      onToast('أدخل 4 أرقام على الأقل');
      return;
    }
    await setJournalPin(pinDraft);
    setPinEnabled(true);
    setPinDraft('');
    onPinChanged();
    onToast('تم تفعيل قفل تأملاتي');
  };

  const handleClearPin = () => {
    clearJournalPin();
    setPinEnabled(false);
    onPinChanged();
    onToast('تم إيقاف قفل تأملاتي');
  };

  const handleExport = () => {
    const payload = onExportBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(payload, `risala-backup-${dateStamp}.json`);
    onToast('تم تنزيل النسخة الاحتياطية');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppBackupPayload>;
        const ok = onImportBackup(parsed);
        onToast(ok ? 'تم استعادة النسخة الاحتياطية بنجاح' : 'صيغة الملف غير مدعومة');
      } catch {
        onToast('تعذر قراءة ملف النسخة الاحتياطية');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    onAddReminder(remLabel, remTime, remCategory);
    setRemLabel('تذكير جديد');
    onToast('تم إضافة التذكير');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-lg max-h-[88vh] overflow-y-auto pb-safe sm:pb-6 shadow-[var(--shadow-dialog)] flex flex-col gap-6">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <h2 className="font-display text-2xl font-bold text-ink">
            الإعدادات والخصوصية
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Appearance / Theme Picker (opens full 'المظهر' customization panel) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <Palette className="w-4 h-4 text-brass-text" />
              <span>المظهر</span>
            </div>
            <span className="text-[11px] text-ink-muted font-ui">
              {activeTheme.name}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAppearance();
            }}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-canvas border border-line hover:border-brass transition-colors cursor-pointer text-right"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                style={{
                  backgroundColor: activeTheme.preview.canvas,
                  borderColor: activeTheme.preview.border,
                }}
                className="w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden p-1 gap-0.5"
              >
                <span
                  style={{ backgroundColor: activeTheme.preview.rail }}
                  className="w-2.5 h-full rounded-[3px]"
                />
                <span
                  style={{
                    backgroundColor: activeTheme.preview.surface,
                    borderColor: activeTheme.preview.accent,
                  }}
                  className="flex-1 h-full rounded-[3px] border"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-ink truncate">
                  تخصيص المظهر والخطوط
                </div>
                <div className="text-[11px] text-ink-soft truncate">
                  7 سمات احترافية · مزامنة النظام · حجم الخط
                </div>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-ink-muted shrink-0" />
          </button>

          {/* Quick 7-theme swatch bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {THEME_DEFINITIONS.map((t) => {
              const active = t.id === activeTheme.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.name}
                  aria-label={`تفعيل سمة ${t.name}`}
                  aria-pressed={active}
                  onClick={() => {
                    onSetTheme(t.id);
                    onToast(`تم تفعيل سمة «${t.name}»`);
                  }}
                  style={{
                    backgroundColor: t.preview.canvas,
                    borderColor: active ? t.preview.accent : t.preview.border,
                  }}
                  className={`w-8 h-8 rounded-full border-2 shrink-0 flex items-center justify-center transition-transform cursor-pointer ${
                    active ? 'scale-110 ring-2 ring-brass/35' : 'hover:scale-105'
                  }`}
                >
                  <span
                    style={{ backgroundColor: t.preview.accent }}
                    className="w-2.5 h-2.5 rounded-full"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Personalized Recommendations & Privacy Controls */}
        <section
          ref={recSectionRef}
          id="settings-recommendations"
          className="pt-4 border-t border-line flex flex-col gap-3.5 scroll-mt-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <SlidersHorizontal className="w-4 h-4 text-brass-text" />
              <span>التوصيات المخصصة والخصوصية</span>
            </div>
            <span className="text-[11px] font-ui text-ink-muted">
              {recommendationSettings.enabled ? 'مفعّلة محلياً' : 'متوقفة'}
            </span>
          </div>

          <p className="flex items-start gap-2 text-[11px] text-ink-muted leading-relaxed bg-canvas/70 border border-line rounded-xl px-3 py-2.5">
            <ShieldCheck className="w-3.5 h-3.5 text-brass-text shrink-0 mt-0.5" />
            <span>
              تعتمد التوصيات على تفاعلك الاختياري داخل التطبيق فقط (المفضلة، التصنيفات، الطول المفضل)، ولا تحلل يومياتك أو خواطرك ولا ترسل أي بيانات خارج جهازك.
            </span>
          </p>

          {/* Toggle: تفعيل التوصيات المخصصة */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-canvas border border-line">
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink">تفعيل التوصيات المخصصة</div>
              <div className="text-[11px] text-ink-soft leading-relaxed mt-0.5">
                إيقافه يعرض اختيارات متنوعة دون الاعتماد على سجل تفاعلك.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={recommendationSettings.enabled}
              aria-label="تفعيل التوصيات المخصصة"
              onClick={() => {
                const next = !recommendationSettings.enabled;
                onUpdateRecommendationSettings({ enabled: next });
                onToast(next ? 'تم تفعيل التوصيات المخصصة' : 'تم إيقاف التخصيص مؤقتاً');
              }}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer border ${
                recommendationSettings.enabled
                  ? 'bg-cta-bg border-cta-bg'
                  : 'bg-ivory border-line-strong'
              }`}
            >
              <span
                className={`block w-4.5 h-4.5 rounded-full transition-transform ${
                  recommendationSettings.enabled
                    ? 'bg-cta-fg -translate-x-5'
                    : 'bg-ink-muted translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Optional Random Discovery Mode */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-canvas border border-line">
            <div className="flex items-start gap-2.5 min-w-0">
              <Shuffle className="w-3.5 h-3.5 text-brass-text shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-ink">وضع الاكتشاف العشوائي</div>
                <div className="text-[11px] text-ink-soft leading-relaxed mt-0.5">
                  عرض رسائل عشوائية متنوعة في «مقترحة لك» بدلاً من الترتيب المخصّص.
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={recommendationSettings.randomDiscoveryMode}
              aria-label="وضع الاكتشاف العشوائي"
              onClick={() => {
                const next = !recommendationSettings.randomDiscoveryMode;
                onUpdateRecommendationSettings({ randomDiscoveryMode: next });
                onToast(next ? 'تم تفعيل الاكتشاف العشوائي' : 'تم العودة للترتيب الذكي');
              }}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer border ${
                recommendationSettings.randomDiscoveryMode
                  ? 'bg-cta-bg border-cta-bg'
                  : 'bg-ivory border-line-strong'
              }`}
            >
              <span
                className={`block w-4.5 h-4.5 rounded-full transition-transform ${
                  recommendationSettings.randomDiscoveryMode
                    ? 'bg-cta-fg -translate-x-5'
                    : 'bg-ink-muted translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Interests Manager: إدارة الاهتمامات */}
          <div
            className={`flex flex-col gap-2 transition-opacity ${
              recommendationSettings.enabled ? 'opacity-100' : 'opacity-55 pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-ink">إدارة الاهتمامات</span>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {recommendationSettings.selectedInterests.length > 0
                  ? `${recommendationSettings.selectedInterests.length} مختارة`
                  : 'تلقائي حسب القراءة'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {CORE_INTEREST_CATEGORIES.map((cat) => {
                const selected = recommendationSettings.selectedInterests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleRecommendationInterest(cat)}
                    className={`h-[34px] px-2 rounded-lg font-ui text-[11px] font-medium border transition-colors cursor-pointer truncate ${
                      selected
                        ? 'bg-cta-bg text-cta-fg border-cta-bg font-semibold'
                        : 'bg-canvas text-ink-2 border-line hover:border-brass/65 hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferred Message Length */}
          <div
            className={`flex flex-col gap-2 transition-opacity ${
              recommendationSettings.enabled ? 'opacity-100' : 'opacity-55 pointer-events-none'
            }`}
          >
            <span className="text-xs font-bold text-ink">طول الرسائل المفضّل</span>
            <div className="grid grid-cols-4 gap-1.5">
              {PREFERRED_LENGTH_OPTIONS.map((opt) => {
                const active = recommendationSettings.preferredLength === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateRecommendationSettings({ preferredLength: opt.id })
                    }
                    className={`h-[32px] px-2 rounded-lg font-ui text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-canvas text-ink border-brass font-semibold ring-1 ring-brass/35'
                        : 'bg-ivory text-ink-2 border-line hover:border-brass/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Privacy Reset Controls: مسح سجل القراءة & إعادة ضبط التوصيات */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClearReadingHistory();
                onToast('تم مسح سجل القراءة المحلي');
              }}
              className="flex items-center justify-center gap-1.5 h-[38px] px-3 rounded-lg bg-canvas border border-line hover:border-brass/65 text-xs font-semibold text-ink cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-brass-text" />
              <span>مسح سجل القراءة</span>
              {seenCount + openedCount > 0 && (
                <span className="text-[10px] text-ink-muted tabular-nums">
                  ({seenCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onResetRecommendations();
                onToast('تمت إعادة ضبط التوصيات مع الاحتفاظ بمفضلاتك');
              }}
              className="flex items-center justify-center gap-1.5 h-[38px] px-3 rounded-lg bg-canvas border border-line hover:border-brass/65 text-xs font-semibold text-ink cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-brass-text" />
              <span>إعادة ضبط التوصيات</span>
            </button>
          </div>
        </section>

        {/* Multi-Reminder Schedule */}
        <section className="pt-4 border-t border-line flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <Bell className="w-4 h-4 text-brass-text" />
            <span>جدولة التذكيرات</span>
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            يعمل التنبيه أثناء فتح التطبيق على المتصفح؛ وتتوفر إشعارات الخلفية والويدجت في نسخة iOS الأصلية.
          </p>

          <div className="flex flex-col gap-2">
            {reminderRules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-canvas border border-line"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-ink truncate">{rule.label}</div>
                  <div className="text-[11px] text-ink-soft tabular-nums">
                    {rule.time} · {rule.category}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateReminder(rule.id, { enabled: !rule.enabled })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      rule.enabled
                        ? 'bg-cta-bg text-cta-fg'
                        : 'bg-ivory text-ink-muted border border-line'
                    }`}
                  >
                    {rule.enabled ? 'مفعّل' : 'متوقف'}
                  </button>
                  {reminderRules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rule.id)}
                      aria-label="حذف التذكير"
                      className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddRule} className="flex flex-col gap-2">
            <input
              type="text"
              value={remLabel}
              onChange={(e) => setRemLabel(e.target.value)}
              placeholder="اسم التذكير"
              className="w-full min-w-0 bg-canvas border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none"
            />
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_42px] gap-2">
              <input
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className="w-full min-w-0 h-[38px] bg-canvas border border-line rounded-lg px-2.5 text-xs text-ink tabular-nums outline-none"
              />
              <select
                value={remCategory}
                onChange={(e) => setRemCategory(e.target.value as 'الكل' | QuoteCategory)}
                className="w-full min-w-0 h-[38px] bg-canvas border border-line rounded-lg px-2.5 text-xs text-ink outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button
                type="submit"
                aria-label="إضافة تذكير"
                className="h-[38px] rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {scheduledMessageReminders.filter((r) => !r.dismissed).length > 0 && (
            <div className="pt-2 border-t border-line flex flex-col gap-2">
              <div className="text-xs font-bold text-ink">
                تذكيرات الرسائل المحفوظة ({scheduledMessageReminders.filter((r) => !r.dismissed).length})
              </div>
              {scheduledMessageReminders
                .filter((r) => !r.dismissed)
                .map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-canvas border border-line"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate">
                        {rem.title}
                      </div>
                      <div className="text-[11px] text-ink-soft tabular-nums">
                        {formatReminderArabic(rem.scheduledFor)}
                        {rem.firedAt ? ' · أُرسل' : ''}
                      </div>
                    </div>
                    {onDeleteScheduledMessageReminder && (
                      <button
                        type="button"
                        onClick={() => onDeleteScheduledMessageReminder(rem.id)}
                        aria-label="حذف تذكير الرسالة"
                        className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
            </div>
          )}
        </section>

        {/* Journal PIN Lock */}
        <section className="pt-4 border-t border-line flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <Lock className="w-4 h-4 text-brass-text" />
            <span>قفل دفتر تأملاتي</span>
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            رمز خصوصية مشفّر محلياً لحماية خواطرك (يدعم Face ID أصلياً عند تغليف تطبيق iOS).
          </p>

          {pinEnabled ? (
            <div className="flex items-center justify-between p-3 rounded-xl bg-canvas">
              <span className="text-xs font-semibold text-ink">القفل مفعّل حالياً</span>
              <button
                type="button"
                onClick={handleClearPin}
                className="text-xs font-semibold text-crimson hover:underline cursor-pointer"
              >
                إيقاف القفل
              </button>
            </div>
          ) : (
            <form onSubmit={handleSavePin} className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
                placeholder="اختر رمزاً (4–6 أرقام)"
                className="flex-1 min-w-0 bg-canvas border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 text-xs font-semibold shrink-0 cursor-pointer"
              >
                تفعيل
              </button>
            </form>
          )}
        </section>

        {/* Backup & Restore */}
        <section className="pt-4 border-t border-line flex flex-col gap-3">
          <div className="text-sm font-bold text-ink">النسخ الاحتياطي ونقل البيانات</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 text-xs font-semibold min-h-[42px] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تصدير نسخة</span>
            </button>
            <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-canvas border border-line text-ink text-xs font-semibold min-h-[42px] cursor-pointer">
              <Upload className="w-4 h-4 text-brass-text" />
              <span>استعادة نسخة</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>
        </section>

        {/* Anti-repetition & Hidden reset */}
        <section className="pt-4 border-t border-line flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-2 tabular-nums">
              دورة القراءة ({seenCount} رسالة شوهدت)
            </span>
            <button
              type="button"
              onClick={() => {
                onResetSeenCycle();
                onToast('أُعيد ضبط دورة الرسائل');
              }}
              className="flex items-center gap-1 text-brass-text font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          </div>
          {hiddenCount > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-2 tabular-nums">
                الرسائل المخفية ({hiddenCount})
              </span>
              <button
                type="button"
                onClick={() => {
                  onRestoreHidden();
                  onToast('تمت استعادة الرسائل المخفية');
                }}
                className="text-brass-text font-semibold cursor-pointer"
              >
                إظهار الكل
              </button>
            </div>
          )}
        </section>

        {/* Language foundation */}
        <section className="pt-4 border-t border-line flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 text-ink-2">
            <Globe className="w-4 h-4 text-brass-text" />
            <span>اللغة</span>
          </span>
          <span className="font-semibold text-ink">العربية (RTL)</span>
        </section>
      </div>
    </div>
  );
};
