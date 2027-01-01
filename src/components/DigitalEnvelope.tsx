import React from 'react';
import { Lock, MailOpen } from 'lucide-react';
import { EnvelopeDesignId } from '../types';
import { getEnvelopeDesign } from '../utils/lettersEngine';

interface DigitalEnvelopeProps {
  designId?: EnvelopeDesignId;
  recipientName?: string;
  senderName?: string;
  title?: string;
  kicker?: string;
  subtitle?: string;
  isOpening?: boolean;
  isLocked?: boolean;
  compact?: boolean;
  ctaLabel?: string;
  onClick?: () => void;
  className?: string;
}

export const DigitalEnvelope: React.FC<DigitalEnvelopeProps> = ({
  designId,
  recipientName,
  senderName,
  title,
  kicker,
  subtitle,
  isOpening = false,
  isLocked = false,
  compact = false,
  ctaLabel,
  onClick,
  className = '',
}) => {
  const spec = getEnvelopeDesign(designId);

  const innerContent = (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border select-none transition-transform duration-200 ${
        compact ? 'min-h-[188px] p-4' : 'min-h-[260px] sm:min-h-[300px] p-6 sm:p-8'
      } ${onClick ? 'group-hover:-translate-y-0.5' : ''} ${className}`}
      style={{
        backgroundColor: spec.outerBg,
        borderColor: spec.borderColor,
        color: spec.textColor,
        boxShadow: compact
          ? 'var(--shadow-sm)'
          : '0 24px 56px -20px rgba(24, 20, 15, 0.28), 0 4px 16px -6px rgba(24, 20, 15, 0.12)',
      }}
    >
      {/* Subtle Inner Hairline Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-xl border opacity-55"
        style={{ borderColor: spec.accentLine }}
      />

      {/* Envelope Side & Bottom Fold Seams */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 250"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <polygon
          points="0,250 200,122 400,250"
          fill={spec.innerLiner}
          opacity="0.45"
        />
        <line
          x1="0"
          y1="250"
          x2="165"
          y2="144"
          stroke={spec.borderColor}
          strokeWidth="1"
          opacity="0.7"
        />
        <line
          x1="400"
          y1="250"
          x2="235"
          y2="144"
          stroke={spec.borderColor}
          strokeWidth="1"
          opacity="0.7"
        />
      </svg>

      {/* Top Triangular Flap (Animated on open) */}
      <div
        aria-hidden="true"
        className={`envelope-flap pointer-events-none absolute inset-x-0 top-0 ${
          compact ? 'h-[52%]' : 'h-[54%]'
        } ${isOpening ? 'envelope-flap-open' : ''}`}
      >
        <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="w-full h-full">
          <polygon
            points="0,0 400,0 200,136"
            fill={spec.flapBg}
            stroke={spec.borderColor}
            strokeWidth="1.2"
          />
          <polyline
            points="16,4 200,124 384,4"
            fill="none"
            stroke={spec.accentLine}
            strokeWidth="0.9"
            opacity="0.55"
          />
        </svg>
      </div>

      {/* Postage / Archival Stamp Mark */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-3.5 left-3.5 z-10 rounded-md border border-dashed flex flex-col items-center justify-center gap-0.5 opacity-85 ${
          compact ? 'w-8 h-9' : 'w-10 h-11'
        }`}
        style={{
          borderColor: spec.accentLine,
          backgroundColor: spec.innerLiner,
          color: spec.textColor,
        }}
      >
        <span className={`font-display font-bold leading-none ${compact ? 'text-xs' : 'text-sm'}`}>ر</span>
        <span className="text-[8px] font-medium" style={{ color: spec.mutedColor }}>
          رسالة
        </span>
      </div>

      {/* Centered Recipient / Title inside the Flap Clear Zone */}
      <div
        className={`relative z-10 flex flex-col items-center text-center mx-auto max-w-[68%] ${
          compact ? 'mb-4 pt-0.5' : 'mb-7 sm:mb-8 pt-1'
        }`}
      >
        {kicker && (
          <div
            className="text-[11px] font-semibold tracking-wide truncate max-w-full"
            style={{ color: spec.mutedColor }}
          >
            {kicker}
          </div>
        )}
        {recipientName && (
          <div
            className={`font-display font-bold truncate max-w-full ${
              compact ? 'text-base' : 'text-xl sm:text-2xl'
            }`}
            style={{ color: spec.textColor }}
          >
            إلى {recipientName}
          </div>
        )}
        {title && (
          <div
            className={`font-display font-bold truncate max-w-full ${
              compact ? 'text-base' : 'text-xl sm:text-2xl'
            }`}
            style={{ color: spec.textColor }}
          >
            {title}
          </div>
        )}
      </div>

      {/* Center Wax Seal Medallion */}
      <div className="relative z-10 flex flex-col items-center justify-center my-1">
        <div
          className={`envelope-wax-seal relative flex items-center justify-center rounded-full shadow-md ${
            compact ? 'w-12 h-12' : 'w-16 h-16 sm:w-[70px] sm:h-[70px]'
          } ${isOpening ? 'envelope-wax-broken' : ''}`}
          style={{
            backgroundColor: spec.sealBg,
            border: `2px solid ${spec.sealRing}`,
            color: spec.sealText,
            boxShadow: '0 6px 18px rgba(0,0,0,0.22), inset 0 2px 4px rgba(255,255,255,0.2)',
          }}
        >
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-full border opacity-55"
            style={{ borderColor: spec.sealRing }}
          />
          {isLocked ? (
            <Lock className={compact ? 'w-4 h-4' : 'w-5 h-5'} strokeWidth={2} />
          ) : isOpening ? (
            <MailOpen className={compact ? 'w-4 h-4' : 'w-5 h-5'} strokeWidth={2} />
          ) : (
            <span
              className={`font-display font-bold leading-none ${
                compact ? 'text-xl' : 'text-2xl sm:text-[28px]'
              }`}
            >
              رسالة
            </span>
          )}
        </div>
      </div>

      {/* Bottom Metadata / Sender / CTA */}
      <div
        className={`relative z-10 flex flex-wrap items-end justify-between gap-2 ${
          compact ? 'mt-4' : 'mt-6 sm:mt-8'
        }`}
      >
        <div className="text-right min-w-0">
          {senderName && (
            <div className="text-xs truncate" style={{ color: spec.mutedColor }}>
              من: {senderName}
            </div>
          )}
          {subtitle && (
            <div
              className="text-xs font-medium truncate tabular-nums"
              style={{ color: spec.mutedColor }}
            >
              {subtitle}
            </div>
          )}
        </div>

        {ctaLabel && (
          <span
            className="text-xs font-semibold px-3 py-1.5 rounded-[8px] border transition-colors"
            style={{
              backgroundColor: spec.flapBg,
              borderColor: spec.borderColor,
              color: spec.textColor,
            }}
          >
            {ctaLabel}
          </span>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group w-full text-right block cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-brass"
      >
        {innerContent}
      </button>
    );
  }

  return innerContent;
};
