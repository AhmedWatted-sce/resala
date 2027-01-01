import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FolderPlus,
  PenLine,
  Pin,
  Plus,
  Share2,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomCreation,
  FavoriteItemMeta,
  QuoteItem,
  SavedFolder,
  StudioRemixPayload,
} from '../types';
import {
  formatArabicShortDate,
  normalizeTagLabel,
} from '../utils/favoritesEngine';
import { copyShareLink, formatQuoteShareText } from '../utils/media';

interface FavoriteReaderModalProps {
  quote: QuoteItem | null;
  creation: CustomCreation | null;
  itemMeta?: FavoriteItemMeta;
  isPinned: boolean;
  tags: string[];
  assignedFolders: SavedFolder[];
  hasReminder: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onTogglePin: (id: string) => void;
  onAddTag: (id: string, tag: string) => void;
  onRemoveTag: (id: string, tag: string) => void;
  onOpenFolderAssign: (id: string) => void;
  onOpenRemind: () => void;
  onShare: () => void;
  onDownload?: (src: string) => void;
  onRemixInStudio?: (payload: StudioRemixPayload) => void;
  onRemove: () => void;
  onToast: (msg: string) => void;
}

export const FavoriteReaderModal: React.FC<FavoriteReaderModalProps> = ({
  quote,
  creation,
  itemMeta,
  isPinned,
  tags,
  assignedFolders,
  hasReminder,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onTogglePin,
  onAddTag,
  onRemoveTag,
  onOpenFolderAssign,
  onOpenRemind,
  onShare,
  onDownload,
  onRemixInStudio,
  onRemove,
  onToast,
}) => {
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    setTagInput('');
  }, [quote?.id, creation?.id]);

  useEffect(() => {
    if (!quote && !creation) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (!typing && (e.key === 'ArrowLeft' || e.key === 'ArrowDown') && hasNext) {
        e.preventDefault();
        onNext();
      } else if (!typing && (e.key === 'ArrowRight' || e.key === 'ArrowUp') && hasPrev) {
        e.preventDefault();
        onPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quote, creation, hasPrev, hasNext, onPrev, onNext, onClose]);

  if (!quote && !creation) return null;

  const activeId = quote ? quote.id : (creation as CustomCreation).id;

  const handleTagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeTagLabel(tagInput);
    if (!cleaned) return;
    onAddTag(activeId, cleaned);
    setTagInput('');
  };

  const handleCopyQuote = async () => {
    if (!quote) return;
    const txt = formatQuoteShareText(quote.text, quote.sourceRef, quote.author);
    const ok = await copyShareLink(txt);
    onToast(ok ? 'تم نسخ النص كاملاً' : 'تعذر النسخ');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="وضع القراءة الكاملة"
      className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col shadow-[var(--shadow-dialog)] overflow-hidden">
        {/* Clean Editorial Top Bar */}
        <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-line flex items-center justify-between gap-3 bg-canvas/55">
          <div className="flex items-center gap-2 min-w-0 text-xs text-ink-soft">
            {quote ? (
              <>
                <span className="font-semibold text-brass-text shrink-0">{quote.category}</span>
                {quote.title && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-ink font-semibold truncate">{quote.title}</span>
                  </>
                )}
              </>
            ) : (
              <span className="font-semibold text-ink truncate">
                {creation?.caption || 'تصميم محفوظ'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onPrev}
              aria-label="العنصر السابق"
              title="السابق"
              className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass disabled:opacity-35 text-ink flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={onNext}
              aria-label="العنصر التالي"
              title="التالي"
              className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass disabled:opacity-35 text-ink flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق وضع القراءة"
              className="w-9 h-9 rounded-lg bg-ivory border border-line hover:border-brass text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Unclipped Reading Canvas */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-10 py-6 sm:py-8 flex flex-col gap-6">
          {quote ? (
            quote.src ? (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={quote.src}
                  alt={quote.title}
                  className="max-h-[52vh] w-auto rounded-xl border border-line bg-canvas object-contain"
                />
                {quote.text && quote.text !== quote.title && (
                  <p className="font-quote text-lg sm:text-xl text-ink leading-[1.9] text-center max-w-2xl text-balance">
                    {quote.text}
                  </p>
                )}
              </div>
            ) : (
              <article className="max-w-2xl mx-auto w-full flex flex-col gap-5 py-2">
                {quote.title && (
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink text-center text-balance">
                    {quote.title}
                  </h2>
                )}
                <div className="py-5 px-4 sm:px-8 rounded-2xl bg-canvas/70 border border-line">
                  <p
                    style={{
                      lineHeight: 'var(--app-line-height, 1.95)',
                      fontSize: 'calc(clamp(20px, 2.5vw, 27px) * var(--app-font-scale, 1))',
                    }}
                    className="font-quote text-ink text-center text-balance whitespace-pre-wrap break-words"
                  >
                    {quote.text}
                  </p>
                </div>

                {/* Unboxed metadata row */}
                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-ink-soft">
                  {quote.author && <span className="font-semibold text-ink">{quote.author}</span>}
                  {quote.author && quote.sourceRef && <span aria-hidden="true">·</span>}
                  {quote.sourceRef && <span>{quote.sourceRef}</span>}
                  {(quote.author || quote.sourceRef) && <span aria-hidden="true">·</span>}
                  <span>{quote.category}</span>
                  {itemMeta?.savedAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>حُفظت في {formatArabicShortDate(itemMeta.savedAt)}</span>
                    </>
                  )}
                  {(itemMeta?.viewCount ?? 0) > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{itemMeta?.viewCount} قراءة</span>
                    </>
                  )}
                </div>
              </article>
            )
          ) : (
            creation && (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={creation.dataUrl}
                  alt={creation.caption || 'تصميم خاص'}
                  className="max-h-[54vh] w-auto rounded-xl border border-line bg-canvas object-contain"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-ink-soft">
                  <span className="font-semibold text-ink">
                    {creation.caption || 'تصميم محفوظ'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>أُنشئ في {formatArabicShortDate(creation.createdAt)}</span>
                </div>
              </div>
            )
          )}

          {/* Organization: Folders & Personal Tags */}
          <div className="max-w-2xl mx-auto w-full pt-4 border-t border-line flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-ink-soft">
                <span>المجلدات:</span>
                {assignedFolders.length === 0 ? (
                  <span className="text-ink-muted">غير مصنّفة في مجلد</span>
                ) : (
                  assignedFolders.map((f, i) => (
                    <React.Fragment key={f.id}>
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span className="font-semibold text-ink">{f.name}</span>
                    </React.Fragment>
                  ))
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenFolderAssign(activeId)}
                className="text-xs font-semibold text-brass-text hover:underline flex items-center gap-1 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>تعيين مجلد</span>
              </button>
            </div>

            {/* Personal Tags Management */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="flex items-center gap-1 text-xs text-ink-soft ml-1">
                  <Tag className="w-3.5 h-3.5 text-brass-text" />
                  <span>الوسوم:</span>
                </span>
                {tags.length === 0 && (
                  <span className="text-xs text-ink-muted">أضف وسماً لتسهيل الفرز والبحث</span>
                )}
                {tags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onRemoveTag(activeId, t)}
                    title="إزالة الوسم"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-canvas border border-line hover:border-crimson/50 text-xs text-ink cursor-pointer"
                  >
                    <span>#{t}</span>
                    <X className="w-3 h-3 text-ink-muted" />
                  </button>
                ))}
              </div>
              <form onSubmit={handleTagSubmit} className="flex items-center gap-2 max-w-sm">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="أضف وسماً جديداً (مثلاً: صباحي، للتأمل)..."
                  className="flex-1 h-9 bg-canvas border border-line focus:border-brass rounded-lg px-3 text-xs text-ink outline-none"
                />
                <button
                  type="submit"
                  disabled={!tagInput.trim()}
                  aria-label="إضافة وسم"
                  className="h-9 px-3 rounded-lg bg-canvas border border-line hover:border-brass text-ink text-xs font-semibold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bottom Actions Strip */}
        <footer className="shrink-0 px-4 sm:px-6 py-3 border-t border-line bg-canvas/55 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onTogglePin(activeId)}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isPinned
                  ? 'bg-cta-bg border-cta-bg text-cta-fg'
                  : 'bg-ivory border-line hover:border-brass text-ink'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              <span>{isPinned ? 'مثبتة' : 'تثبيت'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenRemind}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                hasReminder
                  ? 'bg-ivory border-brass text-brass-text'
                  : 'bg-ivory border-line hover:border-brass text-ink'
              }`}
            >
              <BellRing className="w-3.5 h-3.5 text-brass-text" />
              <span>ذكّرني بهذه الرسالة</span>
            </button>

            {quote && !quote.src && (
              <button
                type="button"
                onClick={handleCopyQuote}
                className="h-9 px-3 rounded-lg bg-ivory border border-line hover:border-brass text-ink text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-brass-text" />
                <span>نسخ</span>
              </button>
            )}

            {quote && onRemixInStudio && (
              <button
                type="button"
                onClick={() => {
                  onRemixInStudio({
                    backgroundSrc: quote.src,
                    quoteText: quote.src ? undefined : quote.text,
                    sourceLabel: quote.author || quote.sourceRef,
                  });
                  onClose();
                }}
                className="h-9 px-3 rounded-lg bg-ivory border border-line hover:border-brass text-ink text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5 text-brass-text" />
                <span>تصميم</span>
              </button>
            )}

            {creation && onDownload && (
              <button
                type="button"
                onClick={() => onDownload(creation.dataUrl)}
                className="h-9 px-3 rounded-lg bg-ivory border border-line hover:border-brass text-ink text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-brass-text" />
                <span>تحميل</span>
              </button>
            )}

            <button
              type="button"
              onClick={onShare}
              className="h-9 px-3 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onRemove();
              onClose();
            }}
            className="h-9 px-3 rounded-lg bg-ivory border border-line hover:border-crimson/50 hover:text-crimson text-ink-soft text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
};
