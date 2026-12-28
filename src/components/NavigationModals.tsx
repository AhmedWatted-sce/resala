import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  Feather,
  Flame,
  HelpCircle,
  Keyboard,
  Mail,
  PenLine,
  Settings,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { formatArabicStreak, getSignatureInitial } from '../utils/navigationConfig';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  signature: string;
  onSignatureChange: (value: string) => void;
  streakCount: number;
  savedCount: number;
  journalCount: number;
  creationsCount: number;
  capsulesCount: number;
  onOpenSettings: () => void;
  onToast: (msg: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  signature,
  onSignatureChange,
  streakCount,
  savedCount,
  journalCount,
  creationsCount,
  capsulesCount,
  onOpenSettings,
  onToast,
}) => {
  const [draftName, setDraftName] = useState(signature);

  useEffect(() => {
    if (open) setDraftName(signature);
  }, [open, signature]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    onSignatureChange(cleaned);
    onToast(cleaned ? 'تم حفظ اسمك وتوقيعك الشخصي' : 'تم مسح التوقيع الشخصي');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="ds-dialog rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-md pb-safe sm:pb-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-full bg-canvas border border-brass/45 text-brass-text font-display text-xl font-bold flex items-center justify-center shrink-0">
              {getSignatureInitial(draftName || signature)}
            </span>
            <div className="min-w-0">
              <h2
                id="profile-modal-title"
                className="font-display text-2xl font-bold text-ink leading-[1.2]"
              >
                الحساب الشخصي
              </h2>
              <p className="font-ui text-[11px] text-ink-muted mt-0.5 truncate">
                هوية محلية خاصة محفوظة على جهازك
              </p>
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

        {/* Name / Signature Form */}
        <form onSubmit={handleSave} className="flex flex-col gap-2.5">
          <label
            htmlFor="profile-signature-input"
            className="font-ui text-xs font-semibold text-ink-2"
          >
            الاسم أو توقيع التصاميم
          </label>
          <input
            id="profile-signature-input"
            type="text"
            maxLength={40}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="مثال: أحمد، أو @username"
            className="ds-input ds-input-surface px-3.5 py-2.5 text-sm"
          />
          <p className="font-ui text-[11px] text-ink-muted leading-relaxed">
            يُستخدم هذا التوقيع تلقائياً في استوديو التصميم ويظهر كاسمك الشخصي داخل التطبيق.
          </p>
          <button
            type="submit"
            className="ds-btn-primary mt-1 min-h-[42px] px-4 py-2 text-xs cursor-pointer"
          >
            حفظ الهوية الشخصية
          </button>
        </form>

        {/* Compact Local Library Summary */}
        <div className="pt-4 border-t border-line flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-ui">
            <span className="font-semibold text-ink-2">ملخص مكتبتك</span>
            <span className="inline-flex items-center gap-1.5 text-brass-text font-semibold tabular-nums">
              <Flame className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>{formatArabicStreak(streakCount)}</span>
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl bg-canvas border border-line py-2.5 px-1">
              <Bookmark className="w-3.5 h-3.5 mx-auto mb-1 text-brass-text" strokeWidth={1.8} />
              <div className="font-display text-xl font-bold text-ink leading-none tabular-nums">
                {savedCount}
              </div>
              <div className="font-ui text-[10px] text-ink-muted mt-1">مفضلة</div>
            </div>
            <div className="rounded-xl bg-canvas border border-line py-2.5 px-1">
              <PenLine className="w-3.5 h-3.5 mx-auto mb-1 text-brass-text" strokeWidth={1.8} />
              <div className="font-display text-xl font-bold text-ink leading-none tabular-nums">
                {creationsCount}
              </div>
              <div className="font-ui text-[10px] text-ink-muted mt-1">تصميم</div>
            </div>
            <div className="rounded-xl bg-canvas border border-line py-2.5 px-1">
              <BookOpen className="w-3.5 h-3.5 mx-auto mb-1 text-brass-text" strokeWidth={1.8} />
              <div className="font-display text-xl font-bold text-ink leading-none tabular-nums">
                {journalCount}
              </div>
              <div className="font-ui text-[10px] text-ink-muted mt-1">خاطرة</div>
            </div>
            <div className="rounded-xl bg-canvas border border-line py-2.5 px-1">
              <Mail className="w-3.5 h-3.5 mx-auto mb-1 text-brass-text" strokeWidth={1.8} />
              <div className="font-display text-xl font-bold text-ink leading-none tabular-nums">
                {capsulesCount}
              </div>
              <div className="font-ui text-[10px] text-ink-muted mt-1">رسالة</div>
            </div>
          </div>
        </div>

        {/* Privacy & Backup Shortcut */}
        <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-ui text-[11px] text-ink-muted min-w-0">
            <ShieldCheck className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.8} />
            <span className="truncate">لا يتم إرسال خواطرك لأي خادم خارجي</span>
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="shrink-0 inline-flex items-center gap-1.5 font-ui text-xs font-semibold text-brass-text hover:underline cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>النسخ الاحتياطي</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  isInstalled: boolean;
  onOpenIOSInstall: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  open,
  onClose,
  isIOS,
  isInstalled,
  onOpenIOSInstall,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const guides = [
    {
      icon: Feather,
      title: 'التنقل بين الرسائل',
      desc: 'مرّر بعجلة الفأرة أو استخدم الأسهم (أعلى/أسفل) للانتقال رسالةً تلو الأخرى، وانقر مرتين لحفظ البطاقة في مفضلاتي.',
    },
    {
      icon: Compass,
      title: 'استكشف والبحث',
      desc: 'افتح «استكشف» لتصفح جميع البطاقات والبحث فيها حسب الكلمة أو التصنيف أو المصدر.',
    },
    {
      icon: Mail,
      title: 'رسائلي للمستقبل',
      desc: 'اكتب رسالة مختومة لنفسك واختر موعد فتحها؛ تبقى مغلقة ومحمية على جهازك حتى يحين التاريخ.',
    },
    {
      icon: Keyboard,
      title: 'القائمة الجانبية',
      desc: 'يمكنك طيّ القائمة الجانبية من السهم على حافتها لتوسيع مساحة القراءة، وسيُحفظ اختيارك تلقائياً.',
    },
    {
      icon: ShieldCheck,
      title: 'الخصوصية والنسخ الاحتياطي',
      desc: 'جميع مفضلاتك وخواطرك وتصاميمك محفوظة محلياً. يُنصح بتصدير نسخة احتياطية من الإعدادات دورياً.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
        className="ds-dialog rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[86vh] overflow-y-auto pb-safe sm:pb-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-canvas border border-brass/35 text-brass-text flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" strokeWidth={1.9} />
            </span>
            <div>
              <h2
                id="help-modal-title"
                className="font-display text-2xl font-bold text-ink leading-[1.2]"
              >
                المساعدة
              </h2>
              <p className="font-ui text-[11px] text-ink-muted">
                دليل سريع لاستخدام تطبيق رسالة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="flex flex-col divide-y divide-line">
          {guides.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-canvas border border-line text-brass-text flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-ui text-xs font-semibold text-ink mb-0.5">
                    {item.title}
                  </h3>
                  <p className="font-body text-xs text-ink-soft leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="pt-3 border-t border-line flex items-center gap-2">
          {isIOS && !isInstalled && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenIOSInstall();
              }}
              className="ds-btn-secondary flex-1 min-h-[40px] px-3 py-2 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-brass-text" />
              <span>تثبيت على آيفون</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ds-btn-primary flex-1 min-h-[40px] px-4 py-2 text-xs cursor-pointer"
          >
            فهمت
          </button>
        </div>
      </div>
    </div>
  );
};
