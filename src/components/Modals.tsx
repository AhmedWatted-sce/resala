import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { QuoteItem } from '../types';
import { buildWhatsAppHref, copyShareLink, downloadImageUrl, shareImageSource } from '../utils/media';

export interface ToastItem {
  id: number;
  message: string;
}

export const ToastContainer: React.FC<{ toasts: ToastItem[] }> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[90%] max-w-xs pointer-events-none"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 74px)' }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-[#1B1917] text-[#F9F7F2] px-4 py-2.5 rounded-lg text-xs font-semibold shadow-xl flex items-center justify-center gap-2 text-center border border-[#C9AE86]/25"
        >
          <Check className="w-3.5 h-3.5 shrink-0 text-[#C9AE86]" strokeWidth={2.5} />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
};

interface ReminderModalProps {
  open: boolean;
  onClose: () => void;
  enabled: boolean;
  time: string;
  onSave: (time: string) => void;
  onDisable: () => void;
}

export const ReminderModal: React.FC<ReminderModalProps> = ({
  open,
  onClose,
  enabled,
  time,
  onSave,
  onDisable,
}) => {
  const [chosenTime, setChosenTime] = useState(time);

  useEffect(() => {
    setChosenTime(time);
  }, [time, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-2xl p-6 w-full max-w-sm relative text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg hover:bg-[#EFEBE2] text-[#5C554B] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-11 h-11 rounded-xl bg-[#EFEBE2] border border-[#9A7B4F]/30 text-[#9A7B4F] flex items-center justify-center mx-auto mb-3">
          <Bell className="w-5 h-5" strokeWidth={1.75} />
        </div>

        <h3 className="font-display text-2xl font-bold text-[#1B1917] mb-1">
          التنبيه اليومي
        </h3>
        <p className="text-xs text-[#665E53] leading-relaxed mb-5">
          اختر وقتاً مناسباً لتصلك رسالة اليوم كل صباح
        </p>

        <input
          type="time"
          value={chosenTime}
          onChange={(e) => setChosenTime(e.target.value)}
          className="w-full bg-[#EFEBE2] border border-[#1B1917]/[0.12] rounded-xl py-3 px-4 text-center text-xl font-semibold text-[#1B1917] tabular-nums mb-4 focus:border-[#9A7B4F] outline-none"
        />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onSave(chosenTime)}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#1B1917] text-[#F9F7F2] font-semibold text-sm hover:bg-[#2E2A26] transition-colors cursor-pointer"
          >
            تفعيل التذكير
          </button>
          {enabled && (
            <button
              type="button"
              onClick={onDisable}
              className="w-full min-h-[40px] py-2 px-4 rounded-lg text-[#7C7469] hover:text-[#1B1917] font-medium text-xs transition-colors cursor-pointer"
            >
              إيقاف التنبيه
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface ShareSheetModalProps {
  src: string | null;
  title?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const ShareSheetModal: React.FC<ShareSheetModalProps> = ({
  src,
  title = 'رسالة اليوم',
  onClose,
  onToast,
}) => {
  if (!src) return null;

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const waHref = buildWhatsAppHref(`${title}\n${shareUrl}`);

  const handleNativeShare = async () => {
    const result = await shareImageSource(src, title);
    if (result === 'downloaded') onToast('تم تنزيل الصورة للمشاركة');
    onClose();
  };

  const handleCopy = async () => {
    const ok = await copyShareLink(`${title} — ${shareUrl}`);
    onToast(ok ? 'تم نسخ الرابط' : 'تعذر نسخ الرابط');
    onClose();
  };

  const handleDownload = () => {
    downloadImageUrl(src);
    onToast('بدأ تحميل البطاقة');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-md pb-safe sm:pb-6 relative shadow-2xl">
        <div className="w-10 h-1 bg-[#1B1917]/15 rounded-full mx-auto mb-4 sm:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg text-[#5C554B] hover:text-[#1B1917] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-2xl font-bold text-[#1B1917] text-center mb-5">
          مشاركة البطاقة
        </h3>

        <div className="grid grid-cols-4 gap-3 mb-2">
          <button
            type="button"
            onClick={handleDownload}
            className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-[#EFEBE2] transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-[#1B1917] text-[#F9F7F2] flex items-center justify-center">
              <Download className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-xs font-medium text-[#1B1917] whitespace-nowrap">حفظ</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-[#EFEBE2] transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-[#EFEBE2] border border-[#9A7B4F]/30 text-[#9A7B4F] flex items-center justify-center">
              <Share2 className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-xs font-medium text-[#1B1917] whitespace-nowrap">مشاركة</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-[#EFEBE2] transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-[#EFEBE2] border border-[#9A7B4F]/30 text-[#9A7B4F] flex items-center justify-center">
              <Copy className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-xs font-medium text-[#1B1917] whitespace-nowrap">نسخ</span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-[#EFEBE2] transition-colors min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-[#25D366] text-white flex items-center justify-center">
              <MessageCircle className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-xs font-medium text-[#1B1917] whitespace-nowrap">واتساب</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export const IOSInstallModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-2xl p-6 w-full max-w-sm relative text-right shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg text-[#5C554B] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-2xl font-bold text-[#1B1917] mb-3">
          تثبيت على آيفون
        </h3>
        <ol className="text-sm text-[#5C554B] space-y-2.5 leading-relaxed pr-4 list-decimal mb-5">
          <li>اضغط على زر <strong>المشاركة</strong> في Safari بالأسفل.</li>
          <li>اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
          <li>اضغط <strong>إضافة</strong> ليفتح التطبيق بملء الشاشة.</li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#1B1917] text-[#F9F7F2] font-semibold text-sm cursor-pointer"
        >
          فهمت
        </button>
      </div>
    </div>
  );
};

interface ContemplationModalProps {
  quote: QuoteItem | null;
  onClose: () => void;
}

export const ContemplationModal: React.FC<ContemplationModalProps> = ({ quote, onClose }) => {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setSecondsLeft(60);
    setRunning(true);
  }, [quote?.id]);

  useEffect(() => {
    if (!quote || !running || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quote, running, secondsLeft]);

  useEffect(() => {
    if (!quote) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quote, onClose]);

  if (!quote) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-50 bg-stationery flex flex-col items-center justify-between p-4 pt-safe pb-safe sm:p-8">
      <div className="w-full max-w-md flex items-center justify-between pt-2 text-xs text-[#665E53]">
        <span>تأمل هادئ · <span className="text-[#9A7B4F] font-semibold">{quote.category}</span></span>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#1B1917] hover:bg-[#1B1917]/[0.06] min-h-[40px] cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>خروج</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 w-full max-w-md flex items-center justify-center py-4">
        <div className="max-h-full max-w-full h-full p-2 bg-[#F9F7F2] rounded-2xl border border-[#1B1917]/[0.08] print-elevation flex items-center justify-center">
          <img
            src={quote.src}
            alt={quote.title}
            className="max-h-full max-w-full w-auto h-auto object-contain rounded-xl"
          />
        </div>
      </div>

      <div className="w-full max-w-md flex items-center justify-between border-t border-[#1B1917]/[0.1] pt-3 pb-2">
        <span className="text-sm text-[#1B1917] font-semibold tabular-nums">
          {secondsLeft > 0 ? `${mins}:${secs}` : 'اكتملت دقيقة التأمل'}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'إيقاف مؤقت' : 'استئناف'}
            className="w-10 h-10 rounded-lg hover:bg-[#1B1917]/[0.06] text-[#1B1917] flex items-center justify-center cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(60);
              setRunning(true);
            }}
            aria-label="إعادة ضبط المؤقت"
            className="w-10 h-10 rounded-lg hover:bg-[#1B1917]/[0.06] text-[#1B1917] flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
