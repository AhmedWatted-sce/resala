import React from 'react';
import { QuoteItem } from '../types';

interface QuotePrintCardProps {
  quote: QuoteItem;
  variant?: 'hero' | 'thumbnail' | 'mini';
  className?: string;
}

/**
 * Renders either a photographic print artwork (legacy 44 cards)
 * or a richly typeset luxury stationery text quote card.
 */
export const QuotePrintCard: React.FC<QuotePrintCardProps> = ({
  quote,
  variant = 'hero',
  className = '',
}) => {
  if (quote.src) {
    return (
      <img
        src={quote.src}
        alt={quote.text || quote.title}
        draggable={false}
        loading={variant === 'thumbnail' ? 'lazy' : undefined}
        className={
          variant === 'hero'
            ? `max-h-full max-w-full w-auto h-full object-contain rounded-xl ${className}`
            : variant === 'mini'
            ? `w-full h-full object-cover rounded-md ${className}`
            : `w-full h-full object-contain rounded-lg bg-img-frame ${className}`
        }
      />
    );
  }

  const bg = quote.backdropStyle || 'linear-gradient(160deg, #FCFBF7 0%, #EFE9DC 100%)';
  const textColor = quote.textColor || '#1B1917';
  const accentColor = quote.accentColor || '#9A7B4F';

  if (variant === 'mini') {
    return (
      <div
        style={{ background: bg, color: textColor }}
        className={`w-full h-full rounded-md flex items-center justify-center p-1.5 text-center overflow-hidden ${className}`}
      >
        <span className="font-display text-[9px] leading-tight line-clamp-3">
          {quote.text}
        </span>
      </div>
    );
  }

  if (variant === 'thumbnail') {
    return (
      <div
        style={{ background: bg, color: textColor }}
        className={`w-full h-full rounded-lg flex flex-col items-center justify-between p-4 text-center relative overflow-hidden ${className}`}
      >
        <div
          style={{ backgroundColor: accentColor }}
          className="w-6 h-[1.5px] opacity-65 shrink-0 mt-1"
          aria-hidden="true"
        />
        <p className="font-display text-[15px] sm:text-[16px] leading-[1.7] font-normal line-clamp-6 my-auto">
          {quote.text}
        </p>
        <div
          style={{ color: accentColor }}
          className="text-[10px] font-medium truncate max-w-full opacity-90 shrink-0"
        >
          {quote.author || quote.sourceRef || quote.category}
        </div>
      </div>
    );
  }

  // Hero stage print card
  const isLong = quote.text.length > 105;
  return (
    <div
      style={{ background: bg, color: textColor }}
      className={`aspect-[9/16] max-h-full h-full max-w-full rounded-xl flex flex-col items-center justify-between px-7 py-9 sm:px-9 sm:py-11 text-center relative overflow-hidden ${className}`}
    >
      {/* Quiet hairline border inset */}
      <div
        style={{ borderColor: accentColor }}
        className="absolute inset-3.5 rounded-lg border opacity-[0.18] pointer-events-none"
        aria-hidden="true"
      />

      {/* Top category seal mark */}
      <div className="flex flex-col items-center gap-2 shrink-0 z-10">
        <span
          style={{ color: accentColor }}
          className="text-[11px] font-semibold tracking-wide"
        >
          {quote.category}
        </span>
        <span
          style={{ backgroundColor: accentColor }}
          className="w-8 h-[1.5px] opacity-55"
          aria-hidden="true"
        />
      </div>

      {/* Main quote body */}
      <div className="my-auto py-4 z-10 max-w-[96%]">
        <p
          className={`font-display font-normal leading-[1.85] ${
            isLong
              ? 'text-[22px] sm:text-[24px]'
              : 'text-[25px] sm:text-[29px]'
          }`}
        >
          {quote.text}
        </p>
      </div>

      {/* Source / attribution */}
      <div className="flex flex-col items-center gap-2 shrink-0 z-10">
        <span
          style={{ backgroundColor: accentColor }}
          className="w-6 h-[1px] opacity-45"
          aria-hidden="true"
        />
        <span
          style={{ color: accentColor }}
          className="text-[12px] font-medium leading-relaxed"
        >
          {quote.author || quote.sourceRef || 'رسالة اليوم'}
        </span>
      </div>
    </div>
  );
};
