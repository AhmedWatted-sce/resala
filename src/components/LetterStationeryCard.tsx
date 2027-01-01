import React from 'react';
import {
  EnvelopeDesignId,
  LetterBackgroundId,
  LetterFontId,
  LetterPaperDesignId,
} from '../types';
import {
  formatArabicDateFriendly,
  getEnvelopeDesign,
  getLetterBackground,
  getLetterFont,
} from '../utils/lettersEngine';

interface LetterStationeryCardProps {
  recipientName: string;
  senderName?: string;
  message: string;
  envelopeDesign?: EnvelopeDesignId;
  letterDesign?: LetterPaperDesignId;
  backgroundId?: LetterBackgroundId;
  fontId?: LetterFontId;
  signature?: string;
  imageDataUrl?: string | null;
  createdAt?: string;
  cardRef?: React.RefObject<HTMLDivElement | null>;
}

export const LetterStationeryCard: React.FC<LetterStationeryCardProps> = ({
  recipientName,
  senderName,
  message,
  envelopeDesign = 'ivory-brass',
  letterDesign = 'classic-framed',
  backgroundId = 'alabaster',
  fontId = 'amiri',
  signature,
  imageDataUrl,
  createdAt,
  cardRef,
}) => {
  const bg = getLetterBackground(backgroundId);
  const font = getLetterFont(fontId);
  const env = getEnvelopeDesign(envelopeDesign);

  const isNightPaper = letterDesign === 'velvet-night';
  const surfaceBg = isNightPaper ? '#151310' : bg.paperBg;
  const surfaceText = isNightPaper ? '#F5EFE5' : bg.textColor;
  const surfaceMuted = isNightPaper ? '#C2B49A' : bg.mutedColor;
  const surfaceBorder = isNightPaper ? '#6E5A38' : bg.paperBorder;
  const accent = isNightPaper ? '#D5B679' : bg.accentColor;

  return (
    <div
      ref={cardRef}
      dir="rtl"
      className={`relative w-full rounded-2xl transition-colors ${
        letterDesign === 'manuscript-ornate' ? 'p-7 sm:p-11' : 'p-6 sm:p-10'
      }`}
      style={{
        backgroundColor: surfaceBg,
        border: `1px solid ${surfaceBorder}`,
        color: surfaceText,
        boxShadow: 'var(--shadow-print)',
      }}
    >
      {/* Classic Framed Inner Double Border */}
      {letterDesign === 'classic-framed' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-xl border opacity-60"
          style={{ borderColor: accent }}
        />
      )}

      {/* Manuscript Ornate Corner Flourishes */}
      {letterDesign === 'manuscript-ornate' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-xl border"
            style={{ borderColor: accent, opacity: 0.48 }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 60 60"
            className="pointer-events-none absolute top-3.5 right-3.5 w-6 h-6 opacity-70 -scale-x-100"
            style={{ color: accent }}
          >
            <path d="M56 4 H24 C12 4 4 12 4 24 V56" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="14" cy="14" r="2.2" fill="currentColor" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 60 60"
            className="pointer-events-none absolute bottom-3.5 left-3.5 w-6 h-6 opacity-70 -scale-y-100"
            style={{ color: accent }}
          >
            <path d="M56 4 H24 C12 4 4 12 4 24 V56" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="14" cy="14" r="2.2" fill="currentColor" />
          </svg>
        </>
      )}

      {/* Velvet Night Top Accent Line */}
      {letterDesign === 'velvet-night' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-xl border opacity-50"
          style={{ borderColor: accent }}
        />
      )}

      {/* Botanical Calm Subtle Leaf Divider Accent */}
      {letterDesign === 'botanical-calm' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 rounded-xl border border-dashed opacity-50"
          style={{ borderColor: accent }}
        />
      )}

      <div className="relative z-10 flex flex-col gap-6">
        {/* Letter Header */}
        <div
          className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b"
          style={{ borderColor: surfaceBorder }}
        >
          <div>
            <div className="text-xs font-semibold mb-1" style={{ color: accent }}>
              رسالة خاصة
            </div>
            <h2
              className="text-xl sm:text-2xl font-bold"
              style={{ fontFamily: font.cssFamily, color: surfaceText }}
            >
              إلى {recipientName || 'شخص عزيز'}،
            </h2>
          </div>

          <div className="text-xs tabular-nums" style={{ color: surfaceMuted }}>
            {createdAt ? formatArabicDateFriendly(createdAt) : formatArabicDateFriendly(new Date().toISOString())}
          </div>
        </div>

        {/* Optional Attached Photo */}
        {imageDataUrl && (
          <div
            className="overflow-hidden rounded-xl border"
            style={{ borderColor: surfaceBorder }}
          >
            <img
              src={imageDataUrl}
              alt="صورة مرفقة مع الرسالة"
              referrerPolicy="no-referrer"
              className="w-full max-h-[340px] object-cover block"
            />
          </div>
        )}

        {/* Message Prose */}
        <div
          className="text-base sm:text-lg md:text-[20px] leading-[2] whitespace-pre-wrap break-words"
          style={{ fontFamily: font.cssFamily, color: surfaceText }}
        >
          {message || 'اكتب كلماتك الصادقة هنا لتظهر كما سيقرأها من تحب...'}
        </div>

        {/* Botanical or Ornate Divider before signature */}
        <div
          className="flex flex-wrap items-end justify-between gap-4 pt-5 border-t"
          style={{ borderColor: surfaceBorder }}
        >
          <div>
            {senderName && (
              <div className="text-xs mb-0.5" style={{ color: surfaceMuted }}>
                من {senderName}
              </div>
            )}
            {(signature || senderName) && (
              <div
                className="text-lg sm:text-xl font-bold"
                style={{ fontFamily: font.cssFamily, color: accent }}
              >
                {signature || senderName}
              </div>
            )}
          </div>

          {/* Small Matching Wax Emblem */}
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-full flex items-center justify-center font-display text-sm font-bold border"
            style={{
              backgroundColor: env.sealBg,
              borderColor: env.sealRing,
              color: env.sealText,
            }}
          >
            ر
          </div>
        </div>
      </div>
    </div>
  );
};
