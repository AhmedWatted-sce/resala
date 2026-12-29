import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FolderPlus,
  Heart,
  Maximize2,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Timer,
  X,
} from 'lucide-react';
import { FolderTone, QuoteItem, SavedFolder } from '../types';
import {
  buildWhatsAppHref,
  copyShareLink,
  downloadImageUrl,
  formatQuoteShareText,
  shareImageSource,
} from '../utils/media';
import { QuotePrintCard } from './QuotePrintCard';

export interface ToastItem {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss?: (id: number) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 bottom-[calc(env(safe-area-inset-bottom,0px)+74px)] md:left-6 md:translate-x-0 md:bottom-6 z-[100] flex flex-col gap-2 w-[92%] max-w-sm pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto bg-toast-bg text-toast-fg px-4 py-2.5 rounded-lg text-xs font-semibold shadow-xl flex items-center justify-between gap-3 border border-toast-border"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Check className="w-3.5 h-3.5 shrink-0 text-toast-accent" strokeWidth={2.5} />
            <span className="truncate">{t.message}</span>
          </div>
          {t.actionLabel && t.onAction && (
            <button
              type="button"
              onClick={() => {
                t.onAction?.();
                onDismiss?.(t.id);
              }}
              className="shrink-0 px-2.5 py-1 rounded-md bg-toast-fg/15 hover:bg-toast-fg/25 text-toast-fg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.actionLabel}
            </button>
          )}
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
  onOpenSettings?: () => void;
}

export const ReminderModal: React.FC<ReminderModalProps> = ({
  open,
  onClose,
  enabled,
  time,
  onSave,
  onDisable,
  onOpenSettings,
}) => {
  const [chosenTime, setChosenTime] = useState(time);

  useEffect(() => {
    setChosenTime(time);
  }, [time, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-sm relative text-center shadow-[var(--shadow-dialog)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-11 h-11 rounded-xl bg-canvas border border-brass/30 text-brass-text flex items-center justify-center mx-auto mb-3">
          <Bell className="w-5 h-5" strokeWidth={1.75} />
        </div>

        <h3 className="font-display text-2xl font-bold text-ink mb-1">
          التنبيه اليومي
        </h3>
        <p className="text-xs text-ink-soft leading-relaxed mb-5">
          اختر وقتاً مناسباً لتصلك رسالة اليوم كل صباح
        </p>

        <input
          type="time"
          value={chosenTime}
          onChange={(e) => setChosenTime(e.target.value)}
          className="w-full bg-canvas border border-line rounded-xl py-3 px-4 text-center text-xl font-semibold text-ink tabular-nums mb-4 focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] outline-none"
        />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onSave(chosenTime)}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-cta-bg text-cta-fg font-semibold text-sm hover:bg-cta-hover transition-colors cursor-pointer"
          >
            تفعيل التذكير
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="w-full min-h-[38px] py-2 px-4 rounded-lg text-brass-text hover:bg-canvas font-medium text-xs transition-colors cursor-pointer"
            >
              إدارة تذكيرات متعددة وجدولتها
            </button>
          )}
          {enabled && (
            <button
              type="button"
              onClick={onDisable}
              className="w-full min-h-[38px] py-2 px-4 rounded-lg text-ink-muted hover:text-ink font-medium text-xs transition-colors cursor-pointer"
            >
              إيقاف التنبيه الرئيسي
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export interface ShareTargetPayload {
  src?: string;
  title: string;
  text?: string;
  sourceRef?: string;
  author?: string;
}

interface ShareSheetModalProps {
  target: ShareTargetPayload | null;
  onClose: () => void;
  onToast: (msg: string) => void;
  onOpenStudio?: () => void;
}

export const ShareSheetModal: React.FC<ShareSheetModalProps> = ({
  target,
  onClose,
  onToast,
  onOpenStudio,
}) => {
  if (!target) return null;

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const formattedText = target.text
    ? formatQuoteShareText(target.text, target.sourceRef, target.author)
    : `${target.title}\n${shareUrl}`;
  const waHref = buildWhatsAppHref(formattedText);

  const handleNativeShare = async () => {
    if (target.src) {
      const result = await shareImageSource(target.src, target.title, formattedText);
      if (result === 'downloaded') onToast('تم تنزيل الصورة للمشاركة');
    } else if (navigator.share) {
      try {
        await navigator.share({ title: target.title, text: formattedText });
      } catch {
        // cancelled
      }
    } else {
      const ok = await copyShareLink(formattedText);
      onToast(ok ? 'تم نسخ النص للمشاركة' : 'تعذر النسخ');
    }
    onClose();
  };

  const handleCopyText = async () => {
    const ok = await copyShareLink(formattedText);
    onToast(ok ? 'تم نسخ النص مع المصدر' : 'تعذر النسخ');
    onClose();
  };

  const handleDownload = () => {
    if (target.src) {
      downloadImageUrl(target.src);
      onToast('بدأ تحميل البطاقة');
      onClose();
    } else if (onOpenStudio) {
      onClose();
      onOpenStudio();
    }
  };

  const handleInstagram = () => {
    if (target.src) {
      downloadImageUrl(target.src, 'رسالة_ستوري.jpg');
      onToast('حُفظت الصورة — افتح قصص Instagram لإضافتها');
    } else if (onOpenStudio) {
      onOpenStudio();
      onToast('صدّر البطاقة بمقاس 9:16 لمشاركتها في Instagram');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-md pb-safe sm:pb-6 relative shadow-[var(--shadow-dialog)]">
        <div className="w-10 h-1 bg-ink/15 rounded-full mx-auto mb-4 sm:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-2xl font-bold text-ink text-center mb-5">
          مشاركة الرسالة
        </h3>

        <div className="grid grid-cols-5 gap-2 mb-2">
          <button
            type="button"
            onClick={handleDownload}
            className="flex flex-col items-center gap-2 py-2 px-1 rounded-lg hover:bg-canvas transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-cta-bg text-cta-fg flex items-center justify-center">
              <Download className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-ink whitespace-nowrap">
              {target.src ? 'حفظ صورة' : 'تصميم'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="flex flex-col items-center gap-2 py-2 px-1 rounded-lg hover:bg-canvas transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-canvas border border-brass/30 text-brass-text flex items-center justify-center">
              <Share2 className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-ink whitespace-nowrap">مشاركة</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="flex flex-col items-center gap-2 py-2 px-1 rounded-lg hover:bg-canvas transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-canvas border border-brass/30 text-brass-text flex items-center justify-center">
              <Copy className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-ink whitespace-nowrap">نسخ النص</span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex flex-col items-center gap-2 py-2 px-1 rounded-lg hover:bg-canvas transition-colors min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-[#25D366] text-white flex items-center justify-center">
              <MessageCircle className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-ink whitespace-nowrap">واتساب</span>
          </a>

          <button
            type="button"
            onClick={handleInstagram}
            className="flex flex-col items-center gap-2 py-2 px-1 rounded-lg hover:bg-canvas transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-11 h-11 rounded-xl bg-[#E1306C] text-white flex items-center justify-center">
              <Camera className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-medium text-ink whitespace-nowrap">إنستغرام</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface FolderAssignModalProps {
  itemId: string | null;
  folders: SavedFolder[];
  assignedFolderIds: string[];
  onToggleFolder: (itemId: string, folderId: string) => void;
  onCreateFolder: (name: string, tone: FolderTone) => SavedFolder;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const FOLDER_TONE_DOT: Record<FolderTone, string> = {
  brass: '#9A7B4F',
  obsidian: '#1B1917',
  sage: '#5E6E58',
  crimson: '#9F332E',
  stone: '#7C7469',
};

export const FolderAssignModal: React.FC<FolderAssignModalProps> = ({
  itemId,
  folders,
  assignedFolderIds,
  onToggleFolder,
  onCreateFolder,
  onClose,
  onToast,
}) => {
  const [newName, setNewName] = useState('');

  if (!itemId) return null;

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = onCreateFolder(newName.trim(), 'brass');
    onToggleFolder(itemId, created.id);
    setNewName('');
    onToast(`أُضيف إلى مجلد "${created.name}"`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-sm pb-safe sm:pb-5 relative shadow-[var(--shadow-dialog)]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-brass-text" strokeWidth={1.8} />
            <h3 className="font-display text-2xl font-bold text-ink">
              حفظ في مجلد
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

        <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto mb-4">
          {folders.length === 0 ? (
            <p className="text-xs text-ink-muted py-4 text-center">
              أنشئ أول مجلد بالأسفل لتنظيم محفوظاتك
            </p>
          ) : (
            folders.map((folder) => {
              const checked = assignedFolderIds.includes(folder.id);
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onToggleFolder(itemId, folder.id)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer min-h-[44px] ${
                    checked
                      ? 'bg-canvas border-brass text-ink font-semibold'
                      : 'bg-transparent border-line text-ink-2 hover:bg-canvas/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      style={{ backgroundColor: FOLDER_TONE_DOT[folder.tone] }}
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                    />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  {checked && <Check className="w-4 h-4 text-brass-text shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={handleQuickCreate} className="flex items-center gap-2 pt-3 border-t border-line">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="اسم مجلد جديد..."
            className="flex-1 bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3 py-2 text-xs text-ink outline-none min-h-[40px]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="px-3.5 rounded-lg bg-cta-bg text-cta-fg disabled:opacity-35 flex items-center justify-center min-h-[40px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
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
      className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-sm relative text-right shadow-[var(--shadow-dialog)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg text-ink-2 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-2xl font-bold text-ink mb-3">
          تثبيت على آيفون
        </h3>
        <ol className="text-sm text-ink-2 space-y-2.5 leading-relaxed pr-4 list-decimal mb-5">
          <li>اضغط على زر <strong>المشاركة</strong> في Safari بالأسفل.</li>
          <li>اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
          <li>اضغط <strong>إضافة</strong> ليفتح التطبيق بملء الشاشة.</li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 rounded-lg bg-cta-bg text-cta-fg font-semibold text-sm cursor-pointer"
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
  isLiked?: boolean;
  onToggleLike?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  startWithTimer?: boolean;
}

export const ContemplationModal: React.FC<ContemplationModalProps> = ({
  quote,
  onClose,
  isLiked = false,
  onToggleLike,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  startWithTimer = false,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [showTimer, setShowTimer] = useState(startWithTimer);
  const [running, setRunning] = useState(startWithTimer);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  useEffect(() => {
    setSecondsLeft(60);
    setShowTimer(startWithTimer);
    setRunning(startWithTimer);
  }, [quote?.id, startWithTimer]);

  useEffect(() => {
    if (!quote || !showTimer || !running || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quote, showTimer, running, secondsLeft]);

  useEffect(() => {
    if (!quote) return;
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowLeft') && hasNext && onNext) {
        e.preventDefault();
        onNext();
      } else if ((e.key === 'ArrowUp' || e.key === 'ArrowRight') && hasPrev && onPrev) {
        e.preventDefault();
        onPrev();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [quote, onClose, hasPrev, hasNext, onPrev, onNext]);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Safe fallback inside restricted iframes
    }
  };

  if (!quote) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="وضع القراءة بملء الشاشة"
      className="fixed inset-0 z-[80] bg-stationery flex flex-col items-center justify-between p-4 pt-safe pb-safe sm:p-6 lg:p-8"
    >
      {/* Top quiet header */}
      <div className="w-full max-w-2xl flex items-center justify-between pt-1 text-xs font-ui text-ink-soft">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="text-brass-text font-semibold">{quote.category}</span>
          {quote.title && (
            <>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span className="text-ink font-medium truncate">{quote.title}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleBrowserFullscreen}
            aria-label={isBrowserFullscreen ? 'إنهاء ملء الشاشة' : 'توسيع الشاشة'}
            title={isBrowserFullscreen ? 'إنهاء ملء الشاشة' : 'توسيع الشاشة'}
            className="w-9 h-9 rounded-lg hover:bg-ivory border border-transparent hover:border-line text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer transition-colors"
          >
            {isBrowserFullscreen ? (
              <Minimize2 className="w-4 h-4" strokeWidth={1.8} />
            ) : (
              <Maximize2 className="w-4 h-4" strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              }
              onClose();
            }}
            className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-ivory border border-line hover:border-brass text-ink text-xs font-medium cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Centered enlarged card */}
      <div className="flex-1 min-h-0 w-full max-w-2xl flex items-center justify-center py-4 sm:py-6">
        <div
          key={quote.id}
          className="h-full max-h-full max-w-full p-2 bg-ivory rounded-2xl border border-line print-elevation flex items-center justify-center animate-card-next"
        >
          <QuotePrintCard quote={quote} variant="fullscreen" />
        </div>
      </div>

      {/* Calm bottom controls bar */}
      <div className="w-full max-w-2xl flex items-center justify-between gap-3 border-t border-line pt-3 pb-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowTimer((v) => {
                const next = !v;
                setRunning(next);
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-ui font-medium transition-colors cursor-pointer ${
              showTimer
                ? 'bg-ivory border-brass/50 text-ink'
                : 'bg-transparent border-line text-ink-2 hover:text-ink hover:bg-ivory'
            }`}
          >
            <Timer className="w-3.5 h-3.5 text-brass-text" strokeWidth={1.8} />
            <span className="tabular-nums">
              {showTimer ? (secondsLeft > 0 ? `${mins}:${secs}` : 'اكتملت الدقيقة') : 'مؤقت دقيقة'}
            </span>
          </button>

          {showTimer && (
            <>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                aria-label={running ? 'إيقاف مؤقت' : 'استئناف'}
                className="w-9 h-9 rounded-lg hover:bg-ivory text-ink flex items-center justify-center cursor-pointer"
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
                className="w-9 h-9 rounded-lg hover:bg-ivory text-ink flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleLike && (
            <button
              type="button"
              onClick={onToggleLike}
              aria-label={isLiked ? 'إزالة من المفضلة' : 'حفظ بالمفضلة'}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                isLiked
                  ? 'border-crimson/35 bg-crimson/10 text-crimson'
                  : 'border-line bg-ivory text-ink-2 hover:text-ink'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-crimson' : ''}`} strokeWidth={1.8} />
            </button>
          )}
          {onPrev && onNext && (
            <>
              <button
                type="button"
                disabled={!hasPrev}
                onClick={onPrev}
                aria-label="الرسالة السابقة"
                className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass text-ink disabled:opacity-30 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!hasNext}
                onClick={onNext}
                aria-label="الرسالة التالية"
                className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass text-ink disabled:opacity-30 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
