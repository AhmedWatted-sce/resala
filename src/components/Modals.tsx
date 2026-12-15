import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Copy,
  Download,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Timer,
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
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[90%] max-w-xs pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-[#17171B] text-[#D6C5AE] border border-[#D6C5AE]/35 px-4 py-3 rounded-xl text-sm font-semibold shadow-2xl flex items-center justify-center gap-2 text-center"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121216] border border-[#D6C5AE]/20 rounded-2xl p-6 w-full max-w-sm relative text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-full bg-[#D6C5AE]/12 border border-[#D6C5AE]/35 text-[#D6C5AE] flex items-center justify-center mx-auto mb-3">
          <Bell className="w-5 h-5" />
        </div>

        <h3 className="font-display text-lg font-bold text-[#F5F2EC] mb-1">
          الإشعار الصباحي الذكي
        </h3>
        <p className="text-xs text-[#9C978E] leading-relaxed mb-5">
          اختر الوقت المناسب ليصلك تنبيه يومي بعنوان: &quot;رسالتك لليوم جاهزة&quot;
        </p>

        <input
          type="time"
          value={chosenTime}
          onChange={(e) => setChosenTime(e.target.value)}
          className="w-full bg-[#19191F] border border-[#D6C5AE]/25 rounded-xl py-3 px-4 text-center text-xl font-bold text-[#D6C5AE] tabular-nums mb-4 focus:border-[#D6C5AE] outline-none"
        />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onSave(chosenTime)}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#D6C5AE] text-[#08080A] font-bold text-sm hover:bg-[#E5D4BC] transition-colors cursor-pointer"
          >
            تفعيل التذكير اليومي
          </button>
          {enabled && (
            <button
              type="button"
              onClick={onDisable}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white/5 text-[#A8A39B] hover:text-[#F5F2EC] font-semibold text-xs transition-colors cursor-pointer"
            >
              إيقاف الإشعارات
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
    onToast(ok ? 'تم نسخ رابط المشاركة' : 'تعذر نسخ الرابط');
    onClose();
  };

  const handleDownload = () => {
    downloadImageUrl(src);
    onToast('بدأ تحميل البطاقة');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121216] border border-[#D6C5AE]/20 rounded-t-3xl sm:rounded-2xl p-6 w-full max-w-md pb-8 sm:pb-6 relative">
        <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-4 sm:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/5 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-base font-bold text-[#F5F2EC] text-center mb-5">
          مشاركة الرسالة
        </h3>

        <div className="grid grid-cols-4 gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-12 h-12 rounded-full bg-[#D6C5AE] text-[#08080A] flex items-center justify-center">
              <Download className="w-5 h-5" />
            </span>
            <span className="text-xs font-semibold text-[#F5F2EC] whitespace-nowrap">حفظ الصورة</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-12 h-12 rounded-full bg-[#1C1C22] border border-[#D6C5AE]/25 text-[#D6C5AE] flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </span>
            <span className="text-xs font-semibold text-[#F5F2EC] whitespace-nowrap">مشاركة سريعة</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-12 h-12 rounded-full bg-[#1C1C22] border border-[#D6C5AE]/25 text-[#D6C5AE] flex items-center justify-center">
              <Copy className="w-5 h-5" />
            </span>
            <span className="text-xs font-semibold text-[#F5F2EC] whitespace-nowrap">نسخ الرابط</span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-white/5 transition-colors min-h-[44px]"
          >
            <span className="w-12 h-12 rounded-full bg-[#25D366] text-white flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="text-xs font-semibold text-[#F5F2EC] whitespace-nowrap">واتساب</span>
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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121216] border border-[#D6C5AE]/20 rounded-2xl p-6 w-full max-w-sm relative text-right">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/5 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-lg font-bold text-[#F5F2EC] mb-2">
          تثبيت التطبيق على آيفون وآيباد
        </h3>
        <ol className="text-sm text-[#B8B3AA] space-y-2 leading-relaxed pr-4 list-decimal mb-5">
          <li>اضغط على زر <strong>المشاركة</strong> في شريط متصفح Safari بالأسفل.</li>
          <li>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong> (Add to Home Screen).</li>
          <li>اضغط <strong>إضافة</strong> ليظهر التطبيق على شاشتك ويعمل دون إنترنت.</li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#D6C5AE] text-[#08080A] font-bold text-sm cursor-pointer"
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
    <div className="fixed inset-0 z-50 bg-[#050507] flex flex-col items-center justify-center p-4 sm:p-8">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-110 pointer-events-none"
        style={{ backgroundImage: `url('${quote.src}')` }}
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-5">
        <div className="w-full flex items-center justify-between text-xs text-[#A8A39B]">
          <span>وضع التأمل الصافي · {quote.category}</span>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-[#F5F2EC] min-h-[40px] cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>

        <div className="w-full max-h-[68vh] aspect-[9/16] rounded-2xl overflow-hidden border border-[#D6C5AE]/25 bg-[#0D0D10] shadow-2xl">
          <img
            src={quote.src}
            alt={quote.title}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="w-full flex items-center justify-between bg-[#111115]/90 border border-[#D6C5AE]/15 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-[#D6C5AE] font-semibold tabular-nums">
            <Timer className="w-4 h-4 shrink-0" />
            <span>{secondsLeft > 0 ? `${mins}:${secs}` : 'اكتملت دقيقة التأمل'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              aria-label={running ? 'إيقاف مؤقت' : 'استئناف'}
              className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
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
              className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
