import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Download,
  Folder,
  FolderPlus,
  PenLine,
  Plus,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { QUOTES_DATA } from '../data/quotes';
import {
  CustomCreation,
  FolderTone,
  QuoteItem,
  SavedFolder,
  StudioRemixPayload,
} from '../types';
import { matchesQuoteQuery, normalizeArabic } from '../utils/quoteEngine';
import { QuotePrintCard } from './QuotePrintCard';

interface FavoritesViewProps {
  likedIds: string[];
  customCreations: CustomCreation[];
  folders: SavedFolder[];
  folderAssignments: Record<string, string[]>;
  onCreateFolder: (name: string, tone: FolderTone) => SavedFolder;
  onDeleteFolder: (folderId: string) => void;
  onOpenFolderAssign: (itemId: string) => void;
  onRemoveLike: (quoteId: string) => void;
  onRemoveCreation: (id: string) => void;
  onShareQuote: (quote: QuoteItem) => void;
  onShareCreation: (creation: CustomCreation) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (payload: StudioRemixPayload) => void;
  onToast: (msg: string) => void;
}

const TONE_SWATCHES: { tone: FolderTone; label: string; color: string }[] = [
  { tone: 'brass', label: 'برونز', color: '#9A7B4F' },
  { tone: 'obsidian', label: 'فحمي', color: '#1B1917' },
  { tone: 'sage', label: 'زيتوني', color: '#5E6E58' },
  { tone: 'crimson', label: 'قرمزي', color: '#9F332E' },
  { tone: 'stone', label: 'حجري', color: '#7C7469' },
];

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  likedIds,
  customCreations,
  folders,
  folderAssignments,
  onCreateFolder,
  onDeleteFolder,
  onOpenFolderAssign,
  onRemoveLike,
  onRemoveCreation,
  onShareQuote,
  onShareCreation,
  onDownload,
  onRemixInStudio,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'saved' | 'creations' | 'folders'>('saved');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderTone, setNewFolderTone] = useState<FolderTone>('brass');
  const [previewQuote, setPreviewQuote] = useState<QuoteItem | null>(null);
  const [previewCreation, setPreviewCreation] = useState<CustomCreation | null>(null);

  const savedQuotes = useMemo(() => {
    return likedIds
      .map((id) => QUOTES_DATA.find((q) => q.id === id))
      .filter((q): q is QuoteItem => Boolean(q));
  }, [likedIds]);

  const filteredQuotes = useMemo(() => {
    return savedQuotes.filter((q) => {
      if (selectedFolderId && !(folderAssignments[q.id] || []).includes(selectedFolderId)) {
        return false;
      }
      return matchesQuoteQuery(q, searchQuery);
    });
  }, [savedQuotes, selectedFolderId, folderAssignments, searchQuery]);

  const filteredCreations = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    return customCreations.filter((c) => {
      if (selectedFolderId && !(folderAssignments[c.id] || []).includes(selectedFolderId)) {
        return false;
      }
      if (!q) return true;
      return normalizeArabic(c.caption || '').includes(q);
    });
  }, [customCreations, selectedFolderId, folderAssignments, searchQuery]);

  const folderItemCount = (folderId: string) => {
    let count = 0;
    Object.entries(folderAssignments).forEach(([itemId, ids]) => {
      if (!ids.includes(folderId)) return;
      if (
        likedIds.includes(itemId) ||
        customCreations.some((c) => c.id === itemId)
      ) {
        count += 1;
      }
    });
    return count;
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const f = onCreateFolder(newFolderName.trim(), newFolderTone);
    setNewFolderName('');
    onToast(`تم إنشاء مجلد "${f.name}"`);
  };

  return (
    <section className="max-w-6xl w-full mx-auto mobile-page-padding md:pt-8 md:pb-12 px-4 md:px-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6 pb-4 border-b border-line">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink leading-[1.35]">
            مفضلاتي
          </h1>
          <p className="text-xs text-ink-soft mt-1 tabular-nums">
            {savedQuotes.length} رسالة · {customCreations.length} تصميم · {folders.length} مجلد
          </p>
        </div>

        <div className="flex items-center gap-5 self-start sm:self-end overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`relative pb-2 text-[13px] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'saved'
                ? 'text-ink font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            الرسائل ({savedQuotes.length})
            {subTab === 'saved' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('creations')}
            className={`relative pb-2 text-[13px] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'creations'
                ? 'text-ink font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            تصاميمي ({customCreations.length})
            {subTab === 'creations' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('folders')}
            className={`relative pb-2 text-[13px] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'folders'
                ? 'text-ink font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            المجلدات ({folders.length})
            {subTab === 'folders' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
            )}
          </button>
        </div>
      </div>

      {/* Search & Active Folder Filter Bar */}
      {subTab !== 'folders' && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل محفوظاتك..."
              className="w-full bg-ivory border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg py-2.5 pr-10 pl-8 text-sm text-ink placeholder:text-ink-faint outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {folders.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedFolderId(null)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors min-h-[36px] cursor-pointer border ${
                  !selectedFolderId
                    ? 'bg-cta-bg border-cta-bg text-cta-fg font-semibold'
                    : 'bg-ivory border-line text-ink-2 hover:border-brass/40'
                }`}
              >
                الكل
              </button>
              {folders.map((f) => {
                const active = selectedFolderId === f.id;
                const dotColor = TONE_SWATCHES.find((t) => t.tone === f.tone)?.color || '#9A7B4F';
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFolderId(active ? null : f.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors min-h-[36px] cursor-pointer border ${
                      active
                        ? 'bg-cta-bg border-cta-bg text-cta-fg font-semibold'
                        : 'bg-ivory border-line text-ink-2 hover:border-brass/40'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: active ? '#C9AE86' : dotColor }}
                      className="w-2 h-2 rounded-full shrink-0"
                    />
                    <span>{f.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SAVED QUOTES */}
      {subTab === 'saved' && (
        filteredQuotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-ink-muted">
            <Bookmark className="w-8 h-8 mb-3 text-brass/60" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-ink mb-1">
              {savedQuotes.length === 0 ? 'لا توجد رسائل محفوظة بعد' : 'لا توجد نتائج مطابقة'}
            </p>
            <p className="text-xs">
              {savedQuotes.length === 0
                ? 'اضغط مرتين على أي بطاقة أو استخدم زر القلب لحفظها هنا'
                : 'جرّب مسح البحث أو اختيار مجلد آخر'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filteredQuotes.map((quote) => (
              <button
                key={quote.id}
                type="button"
                onClick={() => setPreviewQuote(quote)}
                className="group flex flex-col gap-2 text-right cursor-pointer"
              >
                <div className="aspect-[9/16] w-full p-1.5 rounded-xl overflow-hidden bg-ivory border border-line group-hover:border-brass shadow-[var(--shadow-xs)] group-hover:shadow-[var(--shadow-sm)] group-hover:-translate-y-0.5 transition-all duration-200">
                  <QuotePrintCard quote={quote} variant="thumbnail" />
                </div>
                <div className="px-0.5 min-w-0">
                  <div className="text-[13px] font-semibold text-ink truncate">
                    {quote.title}
                  </div>
                  <div className="text-[11px] text-brass-text">{quote.category}</div>
                </div>
              </button>
            ))}
          </div>
        )
      )}

      {/* TAB: CUSTOM CREATIONS */}
      {subTab === 'creations' && (
        filteredCreations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-ink-muted">
            <PenLine className="w-8 h-8 mb-3 text-brass/60" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-ink mb-1">
              {customCreations.length === 0 ? 'لم تحفظ أي تصميم بعد' : 'لا توجد تصاميم مطابقة'}
            </p>
            <p className="text-xs">
              صمّم بطاقتك من الاستوديو واختر &quot;حفظ في تصاميمي&quot;
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filteredCreations.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreviewCreation(item)}
                className="group flex flex-col gap-2 text-right cursor-pointer"
              >
                <div className="aspect-[9/16] w-full p-1.5 rounded-xl overflow-hidden bg-ivory border border-line group-hover:border-brass shadow-[var(--shadow-xs)] group-hover:shadow-[var(--shadow-sm)] group-hover:-translate-y-0.5 transition-all duration-200">
                  <img
                    src={item.dataUrl}
                    alt={item.caption}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <div className="text-[13px] font-semibold text-ink truncate px-0.5">
                  {item.caption || 'تصميم خاص'}
                </div>
              </button>
            ))}
          </div>
        )
      )}

      {/* TAB: FOLDERS MANAGEMENT */}
      {subTab === 'folders' && (
        <div className="max-w-2xl flex flex-col gap-6">
          <form
            onSubmit={handleCreateFolderSubmit}
            className="bg-ivory border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
          >
            <h2 className="text-xs font-semibold text-ink-2">إنشاء مجلد جديد</h2>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="مثال: أدعية الصباح، رسائل للإهداء..."
                className="flex-1 bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none min-h-[42px]"
              />
              <button
                type="submit"
                disabled={!newFolderName.trim()}
                className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold disabled:opacity-40 min-h-[42px] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة مجلد</span>
              </button>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-ink-muted">اللون:</span>
              {TONE_SWATCHES.map((sw) => (
                <button
                  key={sw.tone}
                  type="button"
                  title={sw.label}
                  aria-label={sw.label}
                  onClick={() => setNewFolderTone(sw.tone)}
                  style={{ backgroundColor: sw.color }}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    newFolderTone === sw.tone ? 'scale-110 ring-2 ring-offset-2 ring-brass' : 'opacity-75'
                  }`}
                />
              ))}
            </div>
          </form>

          <div className="flex flex-col divide-y divide-line">
            {folders.map((folder) => {
              const count = folderItemCount(folder.id);
              const color = TONE_SWATCHES.find((t) => t.tone === folder.tone)?.color || '#9A7B4F';
              return (
                <div
                  key={folder.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFolderId(folder.id);
                      setSubTab('saved');
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-right cursor-pointer"
                  >
                    <span
                      style={{ backgroundColor: color }}
                      className="w-10 h-10 rounded-xl text-[#F9F7F2] flex items-center justify-center shrink-0"
                    >
                      <Folder className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink truncate">
                        {folder.name}
                      </div>
                      <div className="text-xs text-ink-muted tabular-nums">
                        {count} عناصر محفوظة
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteFolder(folder.id);
                      if (selectedFolderId === folder.id) setSelectedFolderId(null);
                      onToast('تم حذف المجلد');
                    }}
                    aria-label="حذف المجلد"
                    className="w-9 h-9 rounded-lg hover:bg-crimson/10 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quote Preview Modal */}
      {previewQuote && (
        <div
          className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewQuote(null);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-4 w-full max-w-sm relative shadow-[var(--shadow-dialog)]">
            <button
              type="button"
              onClick={() => setPreviewQuote(null)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-canvas text-ink flex items-center justify-center cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-full max-h-[54vh] aspect-[9/16] mx-auto mb-4 flex items-center justify-center rounded-xl overflow-hidden bg-canvas">
              <QuotePrintCard quote={previewQuote} variant="hero" />
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveLike(previewQuote.id);
                  setPreviewQuote(null);
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-canvas hover:bg-crimson/10 text-ink-2 hover:text-crimson text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                <span>إزالة</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFolderAssign(previewQuote.id)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-canvas hover:bg-chip-hover text-ink text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <FolderPlus className="w-4 h-4" strokeWidth={1.8} />
                <span>مجلد</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemixInStudio({
                    backgroundSrc: previewQuote.src,
                    quoteText: previewQuote.src ? undefined : previewQuote.text,
                    sourceLabel: previewQuote.author || previewQuote.sourceRef,
                  });
                  setPreviewQuote(null);
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-canvas hover:bg-chip-hover text-ink text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <PenLine className="w-4 h-4" strokeWidth={1.8} />
                <span>تصميم</span>
              </button>
              <button
                type="button"
                onClick={() => onShareQuote(previewQuote)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Share2 className="w-4 h-4" strokeWidth={2} />
                <span>مشاركة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Creation Preview Modal */}
      {previewCreation && (
        <div
          className="fixed inset-0 z-50 bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCreation(null);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-4 w-full max-w-sm relative shadow-[var(--shadow-dialog)]">
            <button
              type="button"
              onClick={() => setPreviewCreation(null)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-canvas text-ink flex items-center justify-center cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={previewCreation.dataUrl}
              alt={previewCreation.caption}
              className="w-full max-h-[54vh] object-contain rounded-xl mb-4 bg-canvas"
            />

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveCreation(previewCreation.id);
                  setPreviewCreation(null);
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-canvas hover:bg-crimson/10 text-ink-2 hover:text-crimson text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                <span>حذف</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFolderAssign(previewCreation.id)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-canvas hover:bg-chip-hover text-ink text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <FolderPlus className="w-4 h-4" strokeWidth={1.8} />
                <span>مجلد</span>
              </button>
              <button
                type="button"
                onClick={() => onShareCreation(previewCreation)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-canvas hover:bg-chip-hover text-ink text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Share2 className="w-4 h-4" strokeWidth={1.8} />
                <span>مشاركة</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload(previewCreation.dataUrl)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Download className="w-4 h-4" strokeWidth={2} />
                <span>تحميل</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
