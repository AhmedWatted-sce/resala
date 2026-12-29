import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Feather, Heart, Moon, Quote, Sparkles, Star, Sun } from 'lucide-react';
import { ELEGANT_PATTERNS, PAPER_TEXTURES } from '../data/studioAssets';
import { StudioTemplate } from '../types';
import { resolveAssetPath } from '../utils/media';
import {
  buildTextShadowCss,
  computeAutoFontSize,
  hasArabicDiacritics,
} from '../utils/studioAdvanced';
import { getLogicalArtboardSize } from '../utils/studioEngine';
import { getPrimaryTextLayer, isMeaningfulUserText } from '../utils/templateEngine';
import { StudioOrnamentSvg } from './StudioOrnamentSvg';

const PREVIEW_ICON_MAP: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
  feather: Feather,
  heart: Heart,
  moon: Moon,
  star: Star,
  sun: Sun,
  crown: Crown,
  quote: Quote,
  sparkles: Sparkles,
};

interface StudioTemplatePreviewProps {
  template: StudioTemplate;
  /** Optional live message text to preview inside the template's primary quote layer */
  previewText?: string;
  /** Fixed preview frame aspect ratio class or 'native' */
  fitMode?: 'native' | 'cover-frame';
  className?: string;
}

/**
 * Renders a faithful, scaled-down miniature of the actual Studio artboard
 * for any template — including textures, patterns, photos, overlays, vignettes,
 * inline vector ornaments, shapes, icons, and Arabic typography with diacritics.
 */
export const StudioTemplatePreview: React.FC<StudioTemplatePreviewProps> = ({
  template,
  previewText,
  fitMode = 'cover-frame',
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const artboard = useMemo(() => getLogicalArtboardSize(template.ratio), [template.ratio]);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 140, h: 175 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        setBoxSize({ w: r.width, h: r.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const texturePreset = useMemo(() => {
    if (template.backdropType === 'texture') {
      return PAPER_TEXTURES.find((t) => t.id === template.backdropValue) || null;
    }
    if (template.backdropType === 'pattern') {
      return ELEGANT_PATTERNS.find((p) => p.id === template.backdropValue) || null;
    }
    return null;
  }, [template.backdropType, template.backdropValue]);

  const primaryLayerId = useMemo(
    () => getPrimaryTextLayer(template.layers)?.id ?? null,
    [template.layers]
  );

  const liveOverride = useMemo(() => {
    if (!previewText || !isMeaningfulUserText(previewText)) return null;
    return previewText.trim();
  }, [previewText]);

  const innerWidth =
    fitMode === 'native' ? Math.max(40, boxSize.w - 14) : boxSize.w;
  const innerHeight =
    fitMode === 'native' ? Math.max(40, boxSize.h - 14) : boxSize.h;

  const scale = useMemo(() => {
    const sx = innerWidth / artboard.width;
    const sy = innerHeight / artboard.height;
    return fitMode === 'native' ? Math.min(sx, sy) : Math.max(sx, sy);
  }, [innerWidth, innerHeight, artboard.width, artboard.height, fitMode]);

  const overlayOpacity = template.bgOverlayOpacity ?? template.bgDim ?? 0;
  const overlayColor = template.bgOverlayColor || '#08080A';

  return (
    <div
      ref={hostRef}
      className={`relative w-full h-full overflow-hidden flex items-center justify-center select-none pointer-events-none ${
        fitMode === 'native' ? 'bg-canvas p-[7px]' : 'bg-canvas'
      } ${className}`}
    >
      <div
        style={{
          position: 'relative',
          width: `${artboard.width}px`,
          height: `${artboard.height}px`,
          flexShrink: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          overflow: 'hidden',
          borderRadius: fitMode === 'native' ? '10px' : '0px',
          boxShadow:
            fitMode === 'native'
              ? '0 8px 24px rgba(18, 15, 11, 0.14), 0 0 0 1px rgba(165, 138, 93, 0.22)'
              : undefined,
          backgroundColor:
            template.backdropType === 'solid'
              ? template.backdropValue
              : template.backdropBaseColor || texturePreset?.baseColor || '#0E0C0A',
          backgroundImage:
            template.backdropType === 'gradient' || template.backdropType === 'radial'
              ? template.backdropValue
              : texturePreset
              ? texturePreset.cssBackgroundImage
              : undefined,
          backgroundSize: texturePreset?.backgroundSize,
        }}
      >
        {template.backdropType === 'image' && (
          <img
            src={resolveAssetPath(template.backdropValue)}
            alt={template.name}
            loading="lazy"
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: template.bgBlur > 0 ? `blur(${template.bgBlur}px)` : undefined,
            }}
          />
        )}

        {overlayOpacity > 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: overlayColor,
              opacity: overlayOpacity / 100,
              zIndex: 1,
            }}
          />
        )}

        {(template.bgVignette ?? 0) > 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(ellipse at center, transparent 42%, rgba(8,8,10,${((template.bgVignette ?? 0) / 100).toFixed(2)}) 100%)`,
              zIndex: 2,
            }}
          />
        )}

        {template.layers
          .filter((l) => !l.hidden)
          .map((layer) => {
            const isPrimary = layer.id === primaryLayerId;
            const displayText =
              layer.type === 'text' && isPrimary && liveOverride ? liveOverride : layer.text;

            const safeTextWidth = Math.max(170, Math.round(artboard.width * 0.68));
            let fontSize = layer.fontSize || 26;
            let lineHeight = layer.lineHeight ?? 1.75;
            if (layer.type === 'text' && isPrimary && liveOverride) {
              const hasDiac = hasArabicDiacritics(liveOverride);
              if (hasDiac) lineHeight = Math.max(1.85, lineHeight);
              fontSize = computeAutoFontSize(
                liveOverride,
                safeTextWidth,
                Math.min(220, Math.round(artboard.height * 0.4)),
                {
                  lineHeight,
                  minSize: 15,
                  maxSize: Math.min(34, layer.fontSize ?? 30),
                  hasDiacritics: hasDiac,
                }
              );
            }

            const isOffsetLabel =
              layer.type === 'text' && !isPrimary && (layer.x !== 0 || (layer.fontSize ?? 24) <= 20);
            const useWrappedBox = layer.type === 'text' && !isOffsetLabel;

            const IconComp =
              layer.type === 'icon'
                ? PREVIEW_ICON_MAP[layer.iconName || 'sparkles'] || Sparkles
                : null;

            return (
              <div
                key={layer.id}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  zIndex: layer.zIndex,
                  opacity: layer.opacity ?? 1,
                  transform: `translate(calc(-50% + ${layer.x}px), calc(-50% + ${layer.y}px)) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                  width: useWrappedBox ? `${safeTextWidth + 24}px` : layer.type === 'text' ? 'max-content' : undefined,
                  maxWidth: useWrappedBox ? `${safeTextWidth + 24}px` : layer.type === 'text' ? `${artboard.width - 48}px` : undefined,
                  padding: '6px',
                  display: useWrappedBox ? 'flex' : undefined,
                  justifyContent: useWrappedBox ? 'center' : undefined,
                }}
              >
                {layer.type === 'text' && (
                  <div
                    dir="rtl"
                    style={{
                      color: layer.color || '#1B1917',
                      fontFamily: layer.fontFamily || 'Amiri',
                      fontSize: `${fontSize}px`,
                      fontWeight: layer.fontWeight ?? 700,
                      textAlign: layer.textAlign || 'center',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'keep-all',
                      overflowWrap: 'break-word',
                      textWrap: useWrappedBox ? 'balance' : undefined,
                      width: useWrappedBox ? '100%' : 'auto',
                      maxWidth: useWrappedBox ? `${safeTextWidth}px` : `${artboard.width - 56}px`,
                      lineHeight,
                      letterSpacing: '0px',
                      textShadow: buildTextShadowCss(layer),
                      WebkitTextStroke:
                        (layer.textOutlineWidth ?? 0) > 0
                          ? `${layer.textOutlineWidth}px ${layer.textOutlineColor || '#9A7B4F'}`
                          : undefined,
                      paintOrder: (layer.textOutlineWidth ?? 0) > 0 ? 'stroke fill' : undefined,
                      backgroundColor:
                        layer.textBgColor && layer.textBgColor !== 'transparent'
                          ? layer.textBgColor
                          : 'transparent',
                      borderRadius:
                        layer.textBgColor && layer.textBgColor !== 'transparent'
                          ? `${layer.textBgRadius ?? 12}px`
                          : '0px',
                      padding:
                        layer.textBgColor && layer.textBgColor !== 'transparent'
                          ? `${layer.textBgPaddingY ?? 10}px ${layer.textBgPaddingX ?? 16}px`
                          : '0px',
                    }}
                  >
                    {displayText}
                  </div>
                )}

                {layer.type === 'icon' && IconComp && (
                  <IconComp size={46} color={layer.color || '#9A7B4F'} />
                )}

                {layer.type === 'shape' && (
                  <div
                    style={{
                      width: layer.shapeKind === 'line' ? '150px' : '90px',
                      height: layer.shapeKind === 'line' ? '6px' : '90px',
                      borderRadius:
                        layer.shapeKind === 'circle' || layer.shapeKind === 'ring'
                          ? '9999px'
                          : layer.shapeKind === 'line'
                          ? '4px'
                          : '14px',
                      backgroundColor:
                        layer.shapeKind === 'ring' ? 'transparent' : layer.color || '#9A7B4F',
                      border:
                        layer.shapeKind === 'ring'
                          ? `5px solid ${layer.color || '#9A7B4F'}`
                          : 'none',
                    }}
                  />
                )}

                {layer.type === 'ornament' && layer.ornamentId && (
                  <StudioOrnamentSvg
                    ornamentId={layer.ornamentId}
                    color={layer.color || '#9A7B4F'}
                  />
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
