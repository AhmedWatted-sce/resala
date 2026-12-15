import React, { useState } from 'react';
import { Bookmark, Download, PenTool, Send, Trash2, X } from 'lucide-react';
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
    <section className="max-w-6xl w-full mx-auto pt-16 md:pt-8 px-4 md:px-8 pb-24 md:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#F5F2EC]">
            مفضلتي وتصاميمي
          </h1>
          <p className="text-xs text-[#9C978E] mt-1 tabular-nums">
            {savedQuotes.length} رسالة محفوظة · {customCreations.length} تصميم خاص
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#131317] border border-white/[0.08] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'saved'
                ? 'bg-[#D6C5AE] text-[#08080A]'
                : 'text-[#A8A39B] hover:text-[#F5F2EC]'
            }`}
          >
            الرسائل المحفوظة ({savedQuotes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('creations')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              subTab === 'creations'
                ? 'bg-[#D6C5AE] text-[#08080A]'
                : 'text-[#A8A39B] hover:text-[#F5F2EC]'
            }`}
          >
            تصاميمي ({customCreations.length})
          </button>
        </div>
      </div>

      {subTab === 'saved' ? (
        savedQuotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center text-[#8C877E]">
            <Bookmark className="w-10 h-10 mb-3 text-[#D6C5AE]/40" />
            <p className="text-sm font-semibold text-[#F5F2EC] mb-1">
              لا توجد رسائل مفضلة بعد
            </p>
            <p className="text-xs">
              اضغط مرتين على أي رسالة أو استخدم زر القلب لحفظها هنا
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {savedQuotes.map((quote) => (
              <button
                key={quote.id}
                type="button"
                onClick={() => setPreviewQuote(quote)}
                className="group relative aspect-[9/14] rounded-2xl overflow-hidden bg-[#111114] border border-[#D6C5AE]/18 hover:border-[#D6C5AE]/60 transition-colors cursor-pointer text-right"
              >
                <img
                  src={quote.src}
                  alt={quote.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
                  <div className="text-[11px] text-[#D6C5AE] font-semibold">
                    {quote.category}
                  </div>
                  <div className="text-xs font-bold text-[#F5F2EC] truncate">
                    {quote.title}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )
      ) : customCreations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-[#8C877E]">
          <PenTool className="w-10 h-10 mb-3 text-[#D6C5AE]/40" />
          <p className="text-sm font-semibold text-[#F5F2EC] mb-1">
            لم تحفظ أي تصميم من الاستوديو بعد
          </p>
          <p className="text-xs">
            صمم بطاقتك في استوديو التصميم واختر &quot;حفظ في تصاميمي&quot;
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {customCreations.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreviewCreation(item)}
              className="group relative aspect-[9/14] rounded-2xl overflow-hidden bg-[#111114] border border-[#D6C5AE]/18 hover:border-[#D6C5AE]/60 transition-colors cursor-pointer text-right"
            >
              <img
                src={item.dataUrl}
                alt={item.caption}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
                <div className="text-xs font-bold text-[#F5F2EC] truncate">
                  {item.caption || 'تصميم خاص'}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Quote Preview Modal */}
      {previewQuote && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewQuote(null);
          }}
        >
          <div className="bg-[#121216] border border-[#D6C5AE]/20 rounded-2xl p-5 w-full max-w-sm relative">
            <button
              type="button"
              onClick={() => setPreviewQuote(null)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/10 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={previewQuote.src}
              alt={previewQuote.title}
              className="w-full max-h-[55vh] object-contain rounded-xl mb-4 bg-[#08080A]"
            />

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveLike(previewQuote.id);
                  setPreviewQuote(null);
                }}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-[#A8A39B] hover:text-red-300 text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" />
                <span>إزالة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemixInStudio(previewQuote.src);
                  setPreviewQuote(null);
                }}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#D6C5AE] text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <PenTool className="w-4 h-4" />
                <span>تعديل</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(previewQuote.src, previewQuote.title)}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#D6C5AE] text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Send className="w-4 h-4" />
                <span>مشاركة</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload(previewQuote.src)}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-[#D6C5AE] text-[#08080A] text-[11px] font-bold cursor-pointer min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                <span>حفظ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Creation Preview Modal */}
      {previewCreation && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCreation(null);
          }}
        >
          <div className="bg-[#121216] border border-[#D6C5AE]/20 rounded-2xl p-5 w-full max-w-sm relative">
            <button
              type="button"
              onClick={() => setPreviewCreation(null)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/10 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={previewCreation.dataUrl}
              alt={previewCreation.caption}
              className="w-full max-h-[55vh] object-contain rounded-xl mb-4 bg-[#08080A]"
            />

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemoveCreation(previewCreation.id);
                  setPreviewCreation(null);
                }}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-[#A8A39B] hover:text-red-300 text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(previewCreation.dataUrl, previewCreation.caption)}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#D6C5AE] text-[11px] font-semibold cursor-pointer min-h-[44px]"
              >
                <Send className="w-4 h-4" />
                <span>مشاركة</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload(previewCreation.dataUrl)}
                className="flex flex-col items-center gap-1 py-2 rounded-xl bg-[#D6C5AE] text-[#08080A] text-[11px] font-bold cursor-pointer min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                <span>تحميل</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
