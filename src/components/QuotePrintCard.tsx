import React from 'react';
import { QuoteItem } from '../types';
import { getAdaptiveQuoteTypography } from '../utils/cardLayout';

interface QuotePrintCardProps {
  quote: QuoteItem;
  variant?: 'hero' | 'fullscreen' | 'thumbnail' | 'mini';
  className?: string;
}

/**
 * Renders either a photographic print artwork (legacy 44 cards)
 * or a richly typeset luxury stationery text quote card with
 * adaptive glyph-based typography and zero diacritic clipping.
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
          variant === 'hero' || variant === 'fullscreen'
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
  const adaptiveType = getAdaptiveQuoteTypography(quote.text, variant);

  if (variant === 'mini') {
    return (
      <div
        style={{ background: bg, color: textColor }}
        className={`w-full h-full rounded-md flex items-center justify-center p-1.5 text-center overflow-hidden ${className}`}
      >
        <span className={`font-quote line-clamp-3 py-0.5 ${adaptiveType}`}>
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
          style={{ borderColor: accentColor }}
          className="absolute inset-2 rounded-md border opacity-[0.14] pointer-events-none"
          aria-hidden="true"
        />
        <span
          style={{ color: accentColor }}
          className="font-ui text-[10px] font-semibold opacity-80 shrink-0 z-10"
        >
          {quote.category}
        </span>
        <p className={`font-quote font-normal line-clamp-5 my-auto py-1 z-10 text-balance ${adaptiveType}`}>
          {quote.text}
        </p>
        <div
          style={{ color: accentColor }}
          className="font-ui text-[10px] font-medium truncate max-w-full opacity-90 shrink-0 pb-0.5 z-10"
        >
          {quote.author || quote.sourceRef || quote.category}
        </div>
      </div>
    );
  }

  // Hero & Fullscreen luxury editorial card — wider 3:4 portrait proportion
  // gives ~25–33% more presence and comfortable Arabic line wrapping without clipping.
  const isFullscreen = variant === 'fullscreen';
  return (
    <div
      style={{ background: bg, color: textColor }}
      className={`${
        isFullscreen ? 'aspect-[3/4] sm:aspect-[4/5]' : 'aspect-[3/4]'
      } max-h-full h-full max-w-full rounded-xl flex flex-col items-center justify-between px-7 py-7 sm:px-10 sm:py-9 text-center relative overflow-hidden ${className}`}
    >
      {/* Subtle architectural inset hairline frame */}
      <div
        style={{ borderColor: accentColor }}
        className="absolute inset-3 sm:inset-4 rounded-lg border opacity-[0.2] pointer-events-none"
        aria-hidden="true"
      />

      {/* Top category seal */}
      <div className="w-full flex flex-col items-center gap-2 shrink-0 z-10">
        <span
          style={{ color: accentColor }}
          className="font-ui text-[clamp(10.5px,1.5vh,12.5px)] font-semibold tracking-wide whitespace-nowrap truncate max-w-[94%] text-center"
        >
          {quote.category}
        </span>
        <span
          style={{ backgroundColor: accentColor }}
          className="w-8 h-[1.5px] opacity-55"
          aria-hidden="true"
        />
      </div>

      {/* Adaptive quote body — balanced wrapping, user typography prefs & generous diacritic clearance */}
      <div
        style={{ fontSize: 'calc(100% * var(--app-font-scale, 1))' }}
        className="my-auto py-2 sm:py-4 z-10 w-full max-w-[94%] min-h-0 flex items-center justify-center"
      >
        <p
          style={{ lineHeight: 'var(--app-line-height, 1.9)' }}
          className={`font-quote font-normal py-1.5 text-balance break-words ${adaptiveType}`}
        >
          {quote.text}
        </p>
      </div>

      {/* Attribution / source footer */}
      <div className="w-full flex flex-col items-center gap-2 shrink-0 z-10">
        <span
          style={{ backgroundColor: accentColor }}
          className="w-7 h-[1px] opacity-45"
          aria-hidden="true"
        />
        <span
          style={{ color: accentColor }}
          className="font-ui text-[clamp(10.5px,1.5vh,12.5px)] font-medium leading-relaxed whitespace-nowrap truncate max-w-[94%] text-center"
        >
          {quote.author || quote.sourceRef || 'رسالة اليوم'}
        </span>
      </div>
    </div>
  );
};
