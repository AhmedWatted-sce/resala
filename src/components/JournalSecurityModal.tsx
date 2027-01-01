import React, { useState } from 'react';
import { Lock, ShieldCheck, Unlock, X } from 'lucide-react';
import { clearJournalPin, hasJournalPin, setJournalPin } from '../utils/pinLock';

interface JournalSecurityModalProps {
  open: boolean;
  onClose: () => void;
  onLockNow: () => void;
  onPinUpdated: () => void;
  onToast: (msg: string) => void;
}

export const JournalSecurityModal: React.FC<JournalSecurityModalProps> = ({
  open,
  onClose,
  onLockNow,
  onPinUpdated,
  onToast,
}) => {
  const [pinEnabled, setPinEnabled] = useState(() => hasJournalPin());
  const [pinDraft, setPinDraft] = useState('');
  const [confirmDraft, setConfirmDraft] = useState('');

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinDraft.length < 4) {
      onToast('أدخل 4 إلى 6 أرقام لرمز القفل');
      return;
    }
    if (pinDraft !== confirmDraft) {
      onToast('الرمزان غير متطابقين');
      return;
    }
    await setJournalPin(pinDraft);
    setPinEnabled(true);
    setPinDraft('');
    setConfirmDraft('');
    onPinUpdated();
    onToast('تم تفعيل حماية الدفتر برمز سري');
  };

  const handleDisable = () => {
    clearJournalPin();
    setPinEnabled(false);
    setPinDraft('');
    setConfirmDraft('');
    onPinUpdated();
    onToast('تم إيقاف قفل الدفتر');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="حماية دفتر تأملاتي"
      className="fixed inset-0 z-[82] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-2xl p-5 sm:p-6 w-full max-w-md shadow-[var(--shadow-dialog)] flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brass-text" />
            <h3 className="font-display text-xl font-bold text-ink">
              حماية الدفتر والخصوصية
            </h3>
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

        <p className="text-xs text-ink-soft leading-relaxed">
          تُحفظ جميع خواطرك وتسجيلاتك وصورك محلياً على جهازك فقط. يمكنك إضافة رمز رقمي اختياري لقفل «تأملاتي».
        </p>

        {pinEnabled && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-canvas border border-line">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Lock className="w-4 h-4 text-brass-text" />
              <span>القفل الرقمي مفعّل حالياً</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLockNow();
                }}
                className="h-8 px-2.5 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer"
              >
                قفل الآن
              </button>
              <button
                type="button"
                onClick={handleDisable}
                className="h-8 px-2.5 rounded-lg border border-crimson/40 text-crimson text-[11px] font-semibold hover:bg-crimson/10 flex items-center gap-1 cursor-pointer"
              >
                <Unlock className="w-3 h-3" />
                <span>إلغاء القفل</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="text-xs font-semibold text-ink-2">
            {pinEnabled ? 'تغيير الرمز السري' : 'تعيين رمز سري (4 إلى 6 أرقام)'}
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pinDraft}
            onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
            placeholder="الرمز الجديد (4–6 أرقام)"
            className="bg-canvas border border-line focus:border-brass rounded-lg px-3.5 py-2.5 text-sm text-ink tracking-widest outline-none"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={confirmDraft}
            onChange={(e) => setConfirmDraft(e.target.value.replace(/\D/g, ''))}
            placeholder="تأكيد الرمز"
            className="bg-canvas border border-line focus:border-brass rounded-lg px-3.5 py-2.5 text-sm text-ink tracking-widest outline-none"
          />
          <button
            type="submit"
            disabled={pinDraft.length < 4}
            className="w-full min-h-[42px] py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-semibold disabled:opacity-45 cursor-pointer"
          >
            {pinEnabled ? 'تحديث الرمز' : 'تفعيل القفل'}
          </button>
        </form>
      </div>
    </div>
  );
};
