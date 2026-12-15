import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Pause,
  PenTool,
  Play,
  Send,
  X,
} from 'lucide-react';
import { QuoteItem } from '../types';
import { resolveAssetPath } from '../utils/media';

interface StoryViewerProps {
  title: string;
  quotes: QuoteItem[];
  initialIndex?: number;
  likedIds: string[];
  onClose: () => void;
  onToggleLike: (quoteId: string) => void;
  onShare: (src: string, title: string) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (src: string) => void;
}

const STORY_DURATION_MS = 6500;

export const StoryViewer: React.FC<StoryViewerProps> = ({
  title,
  quotes,
  initialIndex = 0,
  likedIds,
  onClose,
  onToggleLike,
  onShare,
  onDownload,
  onRemixInStudio,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const current = quotes[index];

  useEffect(() => {
    setIndex(initialIndex);
    setProgress(0);
  }, [initialIndex, title]);

  const goNext = () => {
    if (index < quotes.length - 1) {
      setIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (index > 0) {
      setIndex((i) => i - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  useEffect(() => {
    if (isPaused || !current) return;
    const stepMs = 50;
    const increment = (stepMs / STORY_DURATION_MS) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          goNext();
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [index, isPaused, quotes.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goNext();
      else if (e.key === 'ArrowRight') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, quotes.length]);

  if (!current) return null;

  const isLiked = likedIds.includes(current.id);

  return (
    <div className="fixed inset-0 z-50 bg-[#050506] flex items-center justify-center p-0 sm:p-6">
      {/* Soft Ambient Blur Behind Story Frame */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-25 blur-3xl scale-110 pointer-events-none transition-all duration-500"
        style={{ backgroundImage: `url('${current.src}')` }}
      />

      {/* Desktop Left/Right Arrows */}
      <button
        type="button"
        onClick={goPrev}
        disabled={index === 0}
        aria-label="القصة السابقة"
        className="hidden sm:flex relative z-20 ml-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-[#F5F2EC] disabled:opacity-25 items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Instagram Story Frame */}
      <div
        className="relative z-10 w-full h-[100dvh] sm:h-[88vh] sm:max-w-[420px] sm:rounded-3xl overflow-hidden bg-[#0A0A0C] border-0 sm:border sm:border-[#D6C5AE]/25 shadow-2xl flex flex-col justify-between"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Story Image */}
        <img
          key={current.id}
          src={current.src}
          alt={current.title}
          className="absolute inset-0 w-full h-full object-cover animate-story-in"
        />

        {/* Top Contrast Scrim */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/80 via-black/35 to-transparent pointer-events-none z-10" />

        {/* Bottom Contrast Scrim */}
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none z-10" />

        {/* Top Progress Bars + Header */}
        <div className="relative z-20 p-3.5 pt-4 flex flex-col gap-3">
          {/* Segmented Progress Bars */}
          <div className="flex items-center gap-1" dir="rtl">
            {quotes.map((q, i) => {
              const pct = i < index ? 100 : i === index ? progress : 0;
              return (
                <div
                  key={q.id}
                  className="flex-1 h-[3px] rounded-full bg-white/25 overflow-hidden"
                >
                  <div
                    className="h-full bg-[#D6C5AE] transition-[width] duration-75 ease-linear"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={resolveAssetPath('images/icon.png')}
                alt="شعار"
                className="w-8 h-8 rounded-full object-cover border border-[#D6C5AE]/60 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F5F2EC] truncate">
                  {title}
                </div>
                <div className="text-[11px] text-[#D6C5AE]/90 tabular-nums">
                  {current.category} · {index + 1} / {quotes.length}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPaused((p) => !p);
                }}
                aria-label={isPaused ? 'تشغيل' : 'إيقاف مؤقت'}
                className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/65 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="إغلاق القصة"
                className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/65 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tap Zones (RTL: Left = Next, Right = Previous) */}
        <div className="absolute inset-0 z-15 grid grid-cols-2">
          <button
            type="button"
            aria-label="البطاقة التالية"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="h-full w-full bg-transparent cursor-pointer"
          />
          <button
            type="button"
            aria-label="البطاقة السابقة"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="h-full w-full bg-transparent cursor-pointer"
          />
        </div>

        {/* Bottom Caption & Actions */}
        <div className="relative z-20 p-4 pb-6 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[#F5F2EC] truncate">
              {current.title}
            </h3>
            <p className="text-[11px] text-[#B8B3AA]">
              اضغط يميناً أو يساراً للتنقل · اضغط مطولاً للإيقاف
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLike(current.id);
              }}
              aria-label="حفظ بالمفضلة"
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isLiked
                  ? 'bg-[#D6C5AE] text-[#08080A]'
                  : 'bg-black/50 border border-white/20 text-[#F5F2EC]'
              }`}
            >
              <Heart className={`w-5 h-5 ${isLiked ? 'fill-[#08080A]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemixInStudio(current.src);
                onClose();
              }}
              aria-label="تعديل في الاستوديو"
              className="w-11 h-11 rounded-full bg-black/50 border border-white/20 text-[#D6C5AE] flex items-center justify-center cursor-pointer"
            >
              <PenTool className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownload(current.src);
              }}
              aria-label="تنزيل"
              className="w-11 h-11 rounded-full bg-black/50 border border-white/20 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShare(current.src, current.title);
              }}
              aria-label="مشاركة"
              className="w-11 h-11 rounded-full bg-black/50 border border-white/20 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Right Arrow (Previous in RTL) */}
      <button
        type="button"
        onClick={goNext}
        aria-label="القصة التالية"
        className="hidden sm:flex relative z-20 mr-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-[#F5F2EC] items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
    </div>
  );
};
