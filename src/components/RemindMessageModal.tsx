import React, { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, Calendar, Check, Clock, Trash2, X } from 'lucide-react';
import { ReminderSchedulePreset, ScheduledMessageReminder } from '../types';
import {
  computeReminderTimestamp,
  formatReminderArabic,
} from '../utils/favoritesEngine';

interface RemindMessageModalProps {
  open: boolean;
  target: {
    quoteId?: string;
    creationId?: string;
    title: string;
    snippet: string;
  } | null;
  existingReminders: ScheduledMessageReminder[];
  onSchedule: (input: {
    quoteId?: string;
    creationId?: string;
    title: string;
    snippet: string;
    scheduledFor: string;
    preset: ReminderSchedulePreset;
  }) => void;
  onDeleteReminder: (id: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const PRESET_OPTIONS: {
  id: ReminderSchedulePreset;
  label: string;
  hint: string;
}[] = [
  { id: 'later-today', label: 'لاحقًا اليوم', hint: 'بعد 3 ساعات من الآن' },
  { id: 'tomorrow', label: 'غدًا', hint: 'غدًا الساعة 9:00 صباحًا' },
  { id: 'next-week', label: 'بعد أسبوع', hint: 'بعد 7 أيام الساعة 9:00 ص' },
  { id: 'next-month', label: 'بعد شهر', hint: 'في الشهر القادم الساعة 9:00 ص' },
  { id: 'custom', label: 'تاريخ ووقت مخصص', hint: 'اختر التاريخ والساعة بدقة' },
];

function toLocalDateInputDefault(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const RemindMessageModal: React.FC<RemindMessageModalProps> = ({
  open,
  target,
  existingReminders,
  onSchedule,
  onDeleteReminder,
  onClose,
  onToast,
}) => {
  const [preset, setPreset] = useState<ReminderSchedulePreset>('later-today');
  const [customLocal, setCustomLocal] = useState<string>(() =>
    toLocalDateInputDefault(new Date(Date.now() + 2 * 60 * 60 * 1000))
  );
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  useEffect(() => {
    if (!open) return;
    setPreset('later-today');
    setCustomLocal(toLocalDateInputDefault(new Date(Date.now() + 2 * 60 * 60 * 1000)));
    setNotifPerm(
      typeof window !== 'undefined' && 'Notification' in window
        ? Notification.permission
        : 'unsupported'
    );
  }, [open, target?.quoteId, target?.creationId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const previewIso = useMemo(
    () => computeReminderTimestamp(preset, new Date(), customLocal),
    [preset, customLocal]
  );

  const itemReminders = useMemo(() => {
    if (!target) return [];
    return existingReminders.filter(
      (r) =>
        !r.dismissed &&
        ((target.quoteId && r.quoteId === target.quoteId) ||
          (target.creationId && r.creationId === target.creationId))
    );
  }, [existingReminders, target]);

  if (!open || !target) return null;

  const handleRequestNotifPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
      if (result === 'granted') {
        onToast('تم تفعيل إشعارات المتصفح لهذه التذكيرات');
      }
    } catch {
      // Ignore permission rejection
    }
  };

  const handleConfirm = async () => {
    const scheduledFor = computeReminderTimestamp(preset, new Date(), customLocal);
    if (preset === 'custom' && Date.parse(scheduledFor) <= Date.now()) {
      onToast('اختر وقتاً في المستقبل ليصلك التذكير في موعده');
      return;
    }
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        setNotifPerm(perm);
      } catch {
        // graceful fallback to in-app notification toast
      }
    }
    onSchedule({
      quoteId: target.quoteId,
      creationId: target.creationId,
      title: target.title,
      snippet: target.snippet,
      scheduledFor,
      preset,
    });
    onToast(`تمت جدولة التذكير: ${formatReminderArabic(scheduledFor)}`);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ذكّرني بهذه الرسالة"
      className="fixed inset-0 z-[84] bg-scrim backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto pb-safe sm:pb-6 shadow-[var(--shadow-dialog)] flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-canvas border border-line text-brass-text flex items-center justify-center shrink-0">
              <BellRing className="w-4.5 h-4.5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-xl font-bold text-ink leading-tight">
                ذكّرني بهذه الرسالة
              </h3>
              <p className="text-xs text-ink-soft truncate mt-0.5">{target.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message snippet context */}
        <div className="p-3.5 rounded-xl bg-canvas border border-line text-sm text-ink leading-relaxed font-quote line-clamp-3">
          {target.snippet}
        </div>

        {/* Options */}
        <div className="flex flex-col gap-2">
          {PRESET_OPTIONS.map((opt) => {
            const active = preset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreset(opt.id)}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-right transition-colors cursor-pointer min-h-[46px] ${
                  active
                    ? 'bg-canvas border-brass ring-1 ring-brass/35 text-ink'
                    : 'bg-transparent border-line hover:border-brass/50 text-ink-2'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-ink">{opt.label}</div>
                  <div className="text-[11px] text-ink-muted">{opt.hint}</div>
                </div>
                {active && <Check className="w-4 h-4 text-brass-text shrink-0" />}
              </button>
            );
          })}
        </div>

        {preset === 'custom' && (
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-brass-text" />
              <span>التاريخ والوقت</span>
            </span>
            <input
              type="datetime-local"
              value={customLocal}
              onChange={(e) => setCustomLocal(e.target.value)}
              dir="ltr"
              className="w-full h-10 bg-canvas border border-line focus:border-brass rounded-lg px-3 text-xs text-ink tabular-nums outline-none"
            />
          </label>
        )}

        {/* Scheduled timestamp readout */}
        <div className="flex items-center justify-between gap-2 text-xs text-ink-soft px-1">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-brass-text shrink-0" />
            <span>الموعد المحدد:</span>
          </span>
          <span className="font-semibold text-ink tabular-nums">
            {formatReminderArabic(previewIso)}
          </span>
        </div>

        {/* Browser notification permission helper */}
        {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-canvas border border-line text-[11px] text-ink-soft">
            <span>
              {notifPerm === 'denied'
                ? 'إشعارات المتصفح محظورة؛ سيظهر التنبيه داخل التطبيق'
                : 'فعّل إشعارات المتصفح لوصول التذكير حتى بالخلفية'}
            </span>
            {notifPerm === 'default' && (
              <button
                type="button"
                onClick={handleRequestNotifPermission}
                className="px-2.5 py-1 rounded-md bg-ivory border border-line hover:border-brass text-ink font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                سماح
              </button>
            )}
          </div>
        )}

        {/* Existing reminders for this message */}
        {itemReminders.length > 0 && (
          <div className="pt-2 border-t border-line flex flex-col gap-1.5">
            <div className="text-[11px] font-semibold text-ink-muted">
              تذكيرات مجدولة حالياً لهذه الرسالة
            </div>
            {itemReminders.map((rem) => (
              <div
                key={rem.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-canvas border border-line text-xs"
              >
                <span className="text-ink tabular-nums truncate">
                  {formatReminderArabic(rem.scheduledFor)}
                  {rem.firedAt ? ' · تم الإرسال' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteReminder(rem.id)}
                  aria-label="حذف هذا التذكير"
                  className="text-ink-muted hover:text-crimson cursor-pointer p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>حفظ التذكير</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-canvas border border-line hover:border-brass/60 text-ink text-xs font-semibold cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
