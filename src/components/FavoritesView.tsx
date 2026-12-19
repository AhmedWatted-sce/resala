import React, { useState } from 'react';
import { Bookmark, Download, PenLine, Share2, Trash2, X } from 'lucide-react';
import { QUOTES_DATA } from '../data/quotes';
import { CustomCreation, QuoteItem } from '../types';

interface FavoritesViewProps {
  likedIds: string[];
  customCreations: CustomCreation[];
  onRemoveLike: (quoteId: string) => void;
  onRemoveCreation: (id: string) => void;
  onShare: (src: string, title: string) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (src: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  likedIds,
  customCreations,
  onRemoveLike,
  onRemoveCreation,
  onShare,
  onDownload,
  onRemixInStudio,
}) => {
  const [subTab, setSubTab] = useState<'saved' | 'creations'>('saved');
  const [previewQuote, setPreviewQuote] = useState<QuoteItem | null>(null);
  const [previewCreation, setPreviewCreation] = useState<CustomCreation | null>(null);

  const savedQuotes = likedIds
    .map((id) => QUOTES_DATA.find((q) => q.id === id))
    .filter((q): q is QuoteItem => Boolean(q));

  return (
    <section className="max-w-6xl w-full mx-auto mobile-page-padding md:pt-8 md:pb-12 px-4 md:px-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7 pb-4 border-b border-[#1B1917]/[0.09]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#1B1917] leading-tight">
            المحفوظات
          </h1>
          <p className="text-xs text-[#665E53] mt-1 tabular-nums">
            {savedQuotes.length} رسالة · {customCreations.length} تصميم خاص
          </p>
        </div>

        <div className="flex items-center gap-6 self-start sm:self-end">
          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`relative pb-2 text-[13px] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'saved'
                ? 'text-[#1B1917] font-semibold'
                : 'text-[#7C7469] hover:text-[#1B1917]'
            }`}
          >
            الرسائل المحفوظة ({savedQuotes.length})
            {subTab === 'saved' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9A7B4F] rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('creations')}
            className={`relative pb-2 text-[13px] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'creations'
                ? 'text-[#1B1917] font-semibold'
                : 'text-[#7C7469] hover:text-[#1B1917]'
            }`}
          >
            تصاميمي ({customCreations.length})
            {subTab === 'creations' && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9A7B4F] rounded-full" />
            )}
          </button>
        </div>
      </div>

      {subTab === 'saved' ? (
        savedQuotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center text-[#7C7469]">
            <Bookmark className="w-8 h-8 mb-3 text-[#9A7B4F]/60" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-[#1B1917] mb-1">
              لا توجد رسائل محفوظة بعد
            </p>
            <p className="text-xs">
              اضغط مرتين على أي بطاقة أو استخدم زر القلب لحفظها هنا
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {savedQuotes.map((quote) => (
              <button
                key={quote.id}
                type="button"
                onClick={() => setPreviewQuote(quote)}
                className="group flex flex-col gap-2 text-right cursor-pointer"
              >
                <div className="aspect-[9/16] w-full p-1.5 rounded-xl overflow-hidden bg-[#F9F7F2] border border-[#1B1917]/[0.08] group-hover:border-[#9A7B4F]/55 shadow-[0_8px_24px_-16px_rgba(27,25,23,0.2)] transition-colors">
                  <img
                    src={quote.src}
                    alt={quote.title}
                    loading="lazy"
                    className="w-full h-full object-contain rounded-lg bg-[#CECCC1]"
                  />
                </div>
                <div className="px-0.5 min-w-0">
                  <div className="text-[13px] font-semibold text-[#1B1917] truncate">
                    {quote.title}
                  </div>
                  <div className="text-[11px] text-[#9A7B4F]">{quote.category}</div>
                </div>
              </button>
            ))}
          </div>
        )
      ) : customCreations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center text-[#7C7469]">
          <PenLine className="w-8 h-8 mb-3 text-[#9A7B4F]/60" strokeWidth={1.5} />
          <p className="text-sm font-semibold text-[#1B1917] mb-1">
            لم تحفظ أي تصميم بعد
          </p>
          <p className="text-xs">
            صمّم بطاقتك من الاستوديو واختر &quot;حفظ في تصاميمي&quot;
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {customCreations.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreviewCreation(item)}
              className="group flex flex-col gap-2 text-right cursor-pointer"
            >
              <div className="aspect-[9/16] w-full p-1.5 rounded-xl overflow-hidden bg-[#F9F7F2] border border-[#1B1917]/[0.08] group-hover:border-[#9A7B4F]/55 shadow-[0_8px_24px_-16px_rgba(27,25,23,0.2)] transition-colors">
                <img
                  src={item.dataUrl}
                  alt={item.caption}
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
              <div className="text-[13px] font-semibold text-[#1B1917] truncate px-0.5">
                {item.caption || 'تصميم خاص'}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Quote Preview Modal */}
      {previewQuote && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewQuote(null);
          }}
        >
          <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-2xl p-4 w-full max-w-sm relative shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewQuote(null)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-[#EFEBE2] text-[#1B1917] flex items-center justify-center cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={previewQuote.src}
              alt={previewQuote.title}
              className="w-full max-h-[58vh] object-contain rounded-xl mb-4 bg-[#EFEBE2]"
            />

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveLike(previewQuote.id);
                  setPreviewQuote(null);
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#EFEBE2] hover:bg-[#9F332E]/10 text-[#5C554B] hover:text-[#9F332E] text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                <span>إزالة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemixInStudio(previewQuote.src);
                  setPreviewQuote(null);
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#EFEBE2] hover:bg-[#E4DCCE] text-[#1B1917] text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <PenLine className="w-4 h-4" strokeWidth={1.8} />
                <span>تعديل</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(previewQuote.src, previewQuote.title)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#EFEBE2] hover:bg-[#E4DCCE] text-[#1B1917] text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Share2 className="w-4 h-4" strokeWidth={1.8} />
                <span>مشاركة</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload(previewQuote.src)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#1B1917] text-[#F9F7F2] text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Download className="w-4 h-4" strokeWidth={2} />
                <span>حفظ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Creation Preview Modal */}
      {previewCreation && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCreation(null);
          }}
        >
          <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-2xl p-4 w-full max-w-sm relative shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewCreation(null)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-[#EFEBE2] text-[#1B1917] flex items-center justify-center cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={previewCreation.dataUrl}
              alt={previewCreation.caption}
              className="w-full max-h-[58vh] object-contain rounded-xl mb-4 bg-[#EFEBE2]"
            />

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveCreation(previewCreation.id);
                  setPreviewCreation(null);
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#EFEBE2] hover:bg-[#9F332E]/10 text-[#5C554B] hover:text-[#9F332E] text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                <span>حذف</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(previewCreation.dataUrl, previewCreation.caption)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#EFEBE2] hover:bg-[#E4DCCE] text-[#1B1917] text-[11px] font-medium cursor-pointer min-h-[44px]"
              >
                <Share2 className="w-4 h-4" strokeWidth={1.8} />
                <span>مشاركة</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload(previewCreation.dataUrl)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-[#1B1917] text-[#F9F7F2] text-[11px] font-semibold cursor-pointer min-h-[44px]"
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
