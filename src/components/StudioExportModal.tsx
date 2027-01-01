import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { ELEGANT_PATTERNS, PAPER_TEXTURES } from '../data/studioAssets';
import { CanvasRatio, StudioTemplate } from '../types';
import {
  clampExportDimension,
  estimateExportSizeLabel,
  EXPORT_FORMATS,
  EXPORT_PRESETS,
  ExportFormat,
  ExportPresetId,
  mapCanvasRatioToPresetId,
  MOBILE_WALLPAPER_SIZES,
  renderElementToExport,
  shareExportFile,
  triggerBlobDownload,
} from '../utils/exportEngine';
import { resolveAssetPath } from '../utils/media';
import { buildTextShadowCss } from '../utils/studioAdvanced';
import { getLogicalArtboardSize } from '../utils/studioEngine';
import { StudioOrnamentSvg } from './StudioOrnamentSvg';
import { Crown, Feather, Heart, Moon, Quote, Sparkles, Star, Sun } from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
  feather: Feather,
  heart: Heart,
  moon: Moon,
  star: Star,
  sun: Sun,
  crown: Crown,
  quote: Quote,
  sparkles: Sparkles,
};

interface StudioExportModalProps {
  open: boolean;
  onClose: () => void;
  currentRatio: CanvasRatio;
  baseName: string;
  /** Optional template when exporting directly from «صمّم لي» without opening it in the canvas */
  templateOverride?: StudioTemplate | null;
  /** Returns live #captureArea node when exporting the active canvas */
  getLiveCanvasTarget?: () => {
    element: HTMLElement | null;
    width: number;
    height: number;
    fallbackBg: string;
  };
  /** Optional callback to also store exported preview into Creations */
  onSaveCreationDataUrl?: (dataUrl: string, caption: string) => void;
  onToast: (msg: string) => void;
}

export const StudioExportModal: React.FC<StudioExportModalProps> = ({
  open,
  onClose,
  currentRatio,
  baseName,
  templateOverride = null,
  getLiveCanvasTarget,
  onSaveCreationDataUrl,
  onToast,
}) => {
  const effectiveRatio = templateOverride?.ratio || currentRatio;
  const [presetId, setPresetId] = useState<ExportPresetId>(() =>
    mapCanvasRatioToPresetId(effectiveRatio)
  );
  const [customWidth, setCustomWidth] = useState<number>(1080);
  const [customHeight, setCustomHeight] = useState<number>(1920);
  const [format, setFormat] = useState<ExportFormat>('png');
  const [quality, setQuality] = useState<number>(92);
  const [progress, setProgress] = useState<number>(0);
  const [stageLabel, setStageLabel] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lastFilename, setLastFilename] = useState<string>('');
  const [doneFlash, setDoneFlash] = useState<boolean>(false);

  const offscreenRef = useRef<HTMLDivElement | null>(null);
  const seqRef = useRef<number>(0);
  const lastPreviewKeyRef = useRef<string>('');

  useEffect(() => {
    if (!open) return;
    lastPreviewKeyRef.current = '';
    const mapped = mapCanvasRatioToPresetId(effectiveRatio);
    setPresetId(mapped);
    const p = EXPORT_PRESETS.find((x) => x.id === mapped)!;
    setCustomWidth(p.width);
    setCustomHeight(p.height);
    setPreviewUrl(null);
    setProgress(0);
    setStageLabel('');
    setDoneFlash(false);
  }, [open, effectiveRatio]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activePreset = useMemo(
    () => EXPORT_PRESETS.find((p) => p.id === presetId) || EXPORT_PRESETS[0],
    [presetId]
  );

  const targetWidth = activePreset.allowCustomDimensions
    ? clampExportDimension(customWidth, activePreset.width)
    : activePreset.width;
  const targetHeight = activePreset.allowCustomDimensions
    ? clampExportDimension(customHeight, activePreset.height)
    : activePreset.height;

  const estSize = useMemo(
    () => estimateExportSizeLabel(targetWidth, targetHeight, format, quality),
    [targetWidth, targetHeight, format, quality]
  );

  const formatMeta = useMemo(
    () => EXPORT_FORMATS.find((f) => f.id === format) || EXPORT_FORMATS[0],
    [format]
  );

  const templateTexture = useMemo(() => {
    if (!templateOverride) return null;
    if (templateOverride.backdropType === 'texture') {
      return PAPER_TEXTURES.find((t) => t.id === templateOverride.backdropValue) || null;
    }
    if (templateOverride.backdropType === 'pattern') {
      return ELEGANT_PATTERNS.find((p) => p.id === templateOverride.backdropValue) || null;
    }
    return null;
  }, [templateOverride]);

  const templateArtboard = useMemo(
    () => getLogicalArtboardSize(effectiveRatio),
    [effectiveRatio]
  );

  const runExport = async (action: 'download' | 'share' | 'preview') => {
    const source = templateOverride
      ? {
          element: offscreenRef.current,
          width: templateArtboard.width,
          height: templateArtboard.height,
          fallbackBg:
            templateOverride.backdropType === 'solid'
              ? templateOverride.backdropValue
              : templateOverride.backdropBaseColor || '#F7F5EF',
        }
      : getLiveCanvasTarget?.() || { element: null, width: 360, height: 640, fallbackBg: '#F7F5EF' };

    if (!source.element) {
      onToast('تعذر الوصول إلى لوحة التصميم للتصدير');
      return;
    }

    const mySeq = ++seqRef.current;
    setIsBusy(true);
    setDoneFlash(false);
    setProgress(8);
    setStageLabel('جاري بدء التصدير...');

    try {
      const result = await renderElementToExport(
        {
          element: source.element,
          sourceWidth: source.width,
          sourceHeight: source.height,
          targetWidth,
          targetHeight,
          format,
          quality,
          fallbackBgColor: source.fallbackBg,
          previewOnly: action === 'preview',
          onProgress: (pct, label) => {
            if (seqRef.current !== mySeq) return;
            setProgress(pct);
            setStageLabel(label);
          },
        },
        baseName
      );

      if (seqRef.current !== mySeq) return;
      setPreviewUrl(result.dataUrl);
      setLastFilename(result.filename);

      if (action === 'download') {
        triggerBlobDownload(result.blob, result.filename);
        setDoneFlash(true);
        onToast(`تم تنزيل ${result.filename} بدقة ${result.width}×${result.height}`);
        if (onSaveCreationDataUrl && format !== 'pdf') {
          onSaveCreationDataUrl(result.dataUrl, baseName.slice(0, 60));
        }
      } else if (action === 'share') {
        const outcome = await shareExportFile(
          result.blob,
          result.filename,
          result.mimeType,
          baseName || 'رسالة'
        );
        if (outcome === 'shared') {
          setDoneFlash(true);
          onToast('تمت المشاركة بنجاح');
        } else if (outcome === 'unsupported') {
          triggerBlobDownload(result.blob, result.filename);
          onToast('جهازك لا يدعم المشاركة المباشرة للملفات — تم تنزيله بدلاً من ذلك');
        }
      }
    } catch {
      if (seqRef.current === mySeq) {
        onToast('تعذر تجهيز الملف، جرّب أبعاداً أصغر أو حاول مجدداً');
        setStageLabel('حدث خطأ أثناء التصدير');
      }
    } finally {
      if (seqRef.current === mySeq) {
        setIsBusy(false);
      }
    }
  };

  // Auto-generate a crisp export preview when transparency/dimensions/template change
  const previewKey = `${templateOverride?.id || 'live'}|${presetId}|${targetWidth}x${targetHeight}|${format === 'png-transparent' ? 'tr' : 'bg'}`;
  useEffect(() => {
    if (!open) return;
    if (lastPreviewKeyRef.current === previewKey) return;
    lastPreviewKeyRef.current = previewKey;
    const t = window.setTimeout(() => {
      runExport('preview');
    }, 100);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, previewKey]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تصدير التصميم"
      className="fixed inset-0 z-[85] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Hidden 1:1 Offscreen Render Stage when exporting directly from «صمّم لي» */}
      {templateOverride && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-9999px',
            top: 0,
            pointerEvents: 'none',
            opacity: 1,
          }}
        >
          <div
            id="offscreenExportArtboard"
            ref={offscreenRef}
            style={{
              position: 'relative',
              width: `${templateArtboard.width}px`,
              height: `${templateArtboard.height}px`,
              overflow: 'hidden',
              backgroundColor:
                templateOverride.backdropType === 'solid'
                  ? templateOverride.backdropValue
                  : templateOverride.backdropBaseColor || templateTexture?.baseColor || '#0E0C0A',
              backgroundImage:
                templateOverride.backdropType === 'gradient' ||
                templateOverride.backdropType === 'radial'
                  ? templateOverride.backdropValue
                  : templateTexture
                  ? templateTexture.cssBackgroundImage
                  : undefined,
              backgroundSize: templateTexture?.backgroundSize,
            }}
          >
            {templateOverride.backdropType === 'image' && (
              <img
                data-backdrop-layer="true"
                src={resolveAssetPath(templateOverride.backdropValue)}
                alt=""
                crossOrigin="anonymous"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
            )}
            {(templateOverride.bgOverlayOpacity ?? templateOverride.bgDim ?? 0) > 0 && (
              <div
                data-backdrop-layer="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: templateOverride.bgOverlayColor || '#08080A',
                  opacity:
                    (templateOverride.bgOverlayOpacity ?? templateOverride.bgDim ?? 0) / 100,
                  zIndex: 1,
                }}
              />
            )}
            {(templateOverride.bgVignette ?? 0) > 0 && (
              <div
                data-backdrop-layer="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `radial-gradient(ellipse at center, transparent 42%, rgba(8,8,10,${((templateOverride.bgVignette ?? 0) / 100).toFixed(2)}) 100%)`,
                  zIndex: 2,
                }}
              />
            )}
            {templateOverride.layers
              .filter((l) => !l.hidden)
              .map((layer) => {
                const IconComp =
                  layer.type === 'icon'
                    ? ICON_MAP[layer.iconName || 'sparkles'] || Sparkles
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
                      width:
                        layer.type === 'text' ||
                        layer.type === 'ornament' ||
                        layer.type === 'shape' ||
                        layer.type === 'icon'
                          ? 'max-content'
                          : undefined,
                      maxWidth:
                        layer.type === 'text'
                          ? `${Math.max(200, templateArtboard.width - 48)}px`
                          : undefined,
                      padding: '6px',
                    }}
                  >
                    {layer.type === 'text' && (
                      <div
                        dir="rtl"
                        style={{
                          color: layer.color || '#1B1917',
                          fontFamily: layer.fontFamily || 'Amiri',
                          fontSize: `${layer.fontSize || 26}px`,
                          fontWeight: layer.fontWeight ?? 700,
                          textAlign: layer.textAlign || 'center',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'keep-all',
                          overflowWrap: 'break-word',
                          textWrap: layer.smartWrap ? 'balance' : undefined,
                          minWidth: '100px',
                          maxWidth: `${Math.max(190, templateArtboard.width - 64)}px`,
                          width: '100%',
                          lineHeight: layer.diacriticSafe
                            ? Math.max(1.9, layer.lineHeight ?? 1.9)
                            : layer.lineHeight ?? 1.7,
                          letterSpacing: '0px',
                          textShadow: buildTextShadowCss(layer),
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
                              : layer.diacriticSafe
                              ? '4px'
                              : '0px',
                        }}
                      >
                        {layer.text}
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
      )}

      {/* Main Export Dialog */}
      <div className="bg-ivory border border-line rounded-2xl w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-[var(--shadow-dialog)] overflow-hidden">
        {/* Header */}
        <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-line flex items-center justify-between gap-3 bg-ivory">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-tight">
              تصدير التصميم
            </h2>
            <p className="text-[11px] text-ink-soft mt-0.5 tabular-nums">
              الدقة النهائية: <span dir="ltr" className="inline-block">{targetWidth} × {targetHeight}</span> بكسل · {formatMeta.label} · الحجم التقديري: <span dir="ltr" className="inline-block">{estSize.replace(/^~/, '')}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التصدير"
            className="w-9 h-9 rounded-full bg-canvas border border-line hover:border-brass/60 text-ink flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
          {/* Preview pane */}
          <div className="shrink-0 md:w-[44%] bg-canvas/80 border-b md:border-b-0 md:border-l border-line p-4 sm:p-5 flex flex-col items-center justify-center gap-3 min-h-[260px]">
            <div
              className="relative rounded-xl border border-line overflow-hidden shadow-[var(--shadow-md)] flex items-center justify-center"
              style={{
                aspectRatio: `${targetWidth} / ${targetHeight}`,
                width: targetWidth >= targetHeight ? 'min(300px, 100%)' : 'auto',
                height: targetWidth >= targetHeight ? 'auto' : 'min(360px, 48vh)',
                maxWidth: '100%',
                backgroundImage:
                  format === 'png-transparent'
                    ? 'linear-gradient(45deg, #dcd8cf 25%, transparent 25%), linear-gradient(-45deg, #dcd8cf 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #dcd8cf 75%), linear-gradient(-45deg, transparent 75%, #dcd8cf 75%)'
                    : undefined,
                backgroundSize: '18px 18px',
                backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                backgroundColor: format === 'png-transparent' ? '#f7f5ef' : '#eae4d8',
              }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="معاينة التصدير"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-ink-muted text-xs">
                  <Loader2 className="w-5 h-5 animate-spin text-brass-text" />
                  <span>جاري تجهيز المعاينة...</span>
                </div>
              )}
            </div>

            {lastFilename && (
              <div className="text-[10px] font-ui text-ink-muted truncate max-w-full" dir="ltr">
                {lastFilename}
              </div>
            )}

            {/* Progress bar */}
            {(isBusy || progress > 0) && (
              <div className="w-full max-w-[290px] flex flex-col gap-1">
                <div className="h-1.5 rounded-full bg-line overflow-hidden">
                  <div
                    className="h-full bg-brass transition-all duration-200"
                    style={{ width: `${Math.min(100, progress)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-ink-2">
                  <span>{stageLabel}</span>
                  <span className="tabular-nums font-bold">{progress}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Options pane */}
          <div className="flex-1 min-w-0 p-4 sm:p-5 md:overflow-y-auto flex flex-col gap-4">
            {/* Dimension Presets */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold text-ink">أبعاد التصدير</div>
              <div className="grid grid-cols-2 gap-1.5">
                {EXPORT_PRESETS.map((p) => {
                  const active = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPresetId(p.id);
                        setCustomWidth(p.width);
                        setCustomHeight(p.height);
                      }}
                      className={`text-right px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                        p.id === 'custom' ? 'col-span-2' : ''
                      } ${
                        active
                          ? 'bg-cta-bg text-cta-fg border-cta-bg'
                          : 'bg-canvas text-ink border-line hover:border-brass/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold truncate" dir="ltr">
                          {p.label}
                        </span>
                        <span
                          dir={p.allowCustomDimensions ? undefined : 'ltr'}
                          className={`text-[9px] tabular-nums shrink-0 ${
                            active ? 'text-cta-fg/80' : 'text-ink-muted'
                          }`}
                        >
                          {p.allowCustomDimensions ? 'مخصّص' : `${p.width}×${p.height}`}
                        </span>
                      </div>
                      <div
                        className={`text-[10px] mt-0.5 truncate ${
                          active ? 'text-cta-fg/80' : 'text-ink-soft'
                        }`}
                      >
                        {p.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Mobile / Custom dimension inputs */}
              {activePreset.allowCustomDimensions && (
                <div className="p-3 rounded-xl bg-canvas border border-line flex flex-col gap-2.5">
                  {presetId === 'mobile-custom' && (
                    <div className="flex flex-wrap gap-1.5">
                      {MOBILE_WALLPAPER_SIZES.map((m) => (
                        <button
                          key={m.label}
                          type="button"
                          onClick={() => {
                            setCustomWidth(m.width);
                            setCustomHeight(m.height);
                          }}
                          className={`px-2 py-1 rounded-md border text-[10px] font-semibold cursor-pointer ${
                            customWidth === m.width && customHeight === m.height
                              ? 'bg-brass text-ivory border-brass'
                              : 'bg-ivory text-ink-2 border-line'
                          }`}
                          dir="ltr"
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-[10px] font-semibold text-ink-2">
                      <span>العرض (px)</span>
                      <input
                        type="number"
                        min={200}
                        max={4096}
                        value={customWidth}
                        onChange={(e) => setCustomWidth(Number(e.target.value))}
                        className="ds-input h-8 px-2.5 text-xs tabular-nums"
                        dir="ltr"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-semibold text-ink-2">
                      <span>الارتفاع (px)</span>
                      <input
                        type="number"
                        min={200}
                        max={4096}
                        value={customHeight}
                        onChange={(e) => setCustomHeight(Number(e.target.value))}
                        className="ds-input h-8 px-2.5 text-xs tabular-nums"
                        dir="ltr"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Format selector */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold text-ink">صيغة الملف</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {EXPORT_FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`py-2 px-2 rounded-lg border text-center cursor-pointer transition-colors ${
                      format === f.id
                        ? 'bg-cta-bg text-cta-fg border-cta-bg'
                        : 'bg-canvas text-ink border-line hover:border-brass/60'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{f.label}</div>
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-ink-muted">{formatMeta.note}</p>
            </div>

            {/* Quality slider for JPG / PDF */}
            {formatMeta.supportsQuality && (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <span>جودة الصورة</span>
                  <span className="tabular-nums text-brass-text font-bold">{quality}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-brass"
                />
              </div>
            )}

            {/* Primary actions */}
            <div className="mt-auto pt-3 border-t border-line flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => runExport('download')}
                className="flex-1 h-10 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : doneFlash ? (
                  <Check className="w-4 h-4 text-brass-light" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isBusy ? 'جاري التجهيز...' : `تحميل ${formatMeta.ext.toUpperCase()}`}</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => runExport('share')}
                className="h-10 px-4 rounded-xl bg-canvas border border-line hover:border-brass/70 text-ink text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-brass-text" />
                <span>مشاركة</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
