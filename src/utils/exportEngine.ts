import { getFontEmbedCSS, toCanvas } from 'html-to-image';
import html2canvas from 'html2canvas';
import { CanvasRatio } from '../types';

const fontDataUrlCache = new Map<string, Promise<string>>();

async function fetchAsDataUrl(url: string): Promise<string> {
  const existing = fontDataUrlCache.get(url);
  if (existing) return existing;
  const p = (async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Font fetch failed: ${res.status}`);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('readAsDataURL'));
      reader.onerror = () => reject(new Error('FileReader error'));
      reader.readAsDataURL(blob);
    });
  })().catch((err) => {
    fontDataUrlCache.delete(url);
    throw err;
  });
  fontDataUrlCache.set(url, p);
  return p;
}

function collectElementFontFamilies(root: HTMLElement): Set<string> {
  const families = new Set<string>();
  const addFromCss = (raw: string) => {
    for (const part of raw.split(',')) {
      const clean = part.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
      if (clean && clean !== 'serif' && clean !== 'sans-serif' && clean !== 'monospace') {
        families.add(clean);
      }
    }
  };
  addFromCss(window.getComputedStyle(root).fontFamily || '');
  const descendants = root.querySelectorAll<HTMLElement>('*');
  for (const el of descendants) {
    if (el.style.fontFamily) addFromCss(el.style.fontFamily);
    const computed = window.getComputedStyle(el).fontFamily;
    if (computed) addFromCss(computed);
  }
  return families;
}

async function getFastFontEmbedCss(element: HTMLElement): Promise<string> {
  try {
    const usedFamilies = collectElementFontFamilies(element);
    if (usedFamilies.size === 0) return '';

    const matchedRules: { cssText: string; url: string }[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of Array.from(rules)) {
        if (rule.type !== CSSRule.FONT_FACE_RULE) continue;
        const ff = (rule as CSSFontFaceRule).style?.fontFamily
          ?.replace(/^['"]|['"]$/g, '')
          .toLowerCase();
        if (!ff || !usedFamilies.has(ff)) continue;

        const cssText = rule.cssText;
        // Keep Arabic, Arabic Presentation Forms, or Basic Latin subsets; skip Greek/Cyrillic/Vietnamese
        const urMatch = /unicode-range\s*:\s*([^;]+)/i.exec(cssText);
        if (urMatch) {
          const ur = urMatch[1].toUpperCase();
          const relevant =
            ur.includes('U+06') ||
            ur.includes('U+07') ||
            ur.includes('U+FB') ||
            ur.includes('U+FE') ||
            ur.includes('U+0000-00FF');
          if (!relevant) continue;
        }

        const urlMatch = /url\(["']?([^"')]+)["']?\)/.exec(cssText);
        if (!urlMatch || !urlMatch[1] || urlMatch[1].startsWith('data:')) {
          if (cssText.includes('data:')) matchedRules.push({ cssText, url: '' });
          continue;
        }
        const resolvedUrl = new URL(urlMatch[1], sheet.href || window.location.href).toString();
        matchedRules.push({ cssText, url: resolvedUrl });
      }
    }

    if (matchedRules.length === 0) {
      return await getFontEmbedCSS(element, { preferredFontFormat: 'woff2' });
    }

    const embedded = await Promise.all(
      matchedRules.map(async ({ cssText, url }) => {
        if (!url) return cssText;
        try {
          const dataUrl = await fetchAsDataUrl(url);
          return cssText.replace(/url\(["']?[^"')]+["']?\)/, `url("${dataUrl}")`);
        } catch {
          return '';
        }
      })
    );
    return embedded.filter(Boolean).join('\n');
  } catch {
    return await getFontEmbedCSS(element, { preferredFontFormat: 'woff2' }).catch(() => '');
  }
}

export type ExportPresetId =
  | 'ig-story'
  | 'wa-status'
  | 'ig-post'
  | 'square'
  | 'desktop'
  | 'mobile-custom'
  | 'custom';

export type ExportFormat = 'png' | 'jpg' | 'pdf' | 'png-transparent';

export interface ExportPreset {
  id: ExportPresetId;
  label: string;
  subtitle: string;
  width: number;
  height: number;
  ratioHint: CanvasRatio;
  allowCustomDimensions?: boolean;
}

export const EXPORT_PRESETS: ExportPreset[] = [
  {
    id: 'ig-story',
    label: 'Instagram Story',
    subtitle: 'قصة إنستغرام',
    width: 1080,
    height: 1920,
    ratioHint: '9/16',
  },
  {
    id: 'wa-status',
    label: 'WhatsApp Status',
    subtitle: 'حالة واتساب',
    width: 1080,
    height: 1920,
    ratioHint: '9/16',
  },
  {
    id: 'ig-post',
    label: 'Instagram Post',
    subtitle: 'منشور إنستغرام',
    width: 1080,
    height: 1350,
    ratioHint: '4/5',
  },
  {
    id: 'square',
    label: 'Square',
    subtitle: 'مربع متوازن',
    width: 1080,
    height: 1080,
    ratioHint: '1/1',
  },
  {
    id: 'desktop',
    label: 'Desktop Wallpaper',
    subtitle: 'خلفية حاسوب',
    width: 1920,
    height: 1080,
    ratioHint: '16/9',
  },
  {
    id: 'mobile-custom',
    label: 'Mobile Wallpaper',
    subtitle: 'خلفية هاتف مخصّصة',
    width: 1170,
    height: 2532,
    ratioHint: '9/16',
    allowCustomDimensions: true,
  },
  {
    id: 'custom',
    label: 'أبعاد مخصّصة',
    subtitle: 'تحديد العرض والارتفاع',
    width: 1200,
    height: 1500,
    ratioHint: '4/5',
    allowCustomDimensions: true,
  },
];

export const MOBILE_WALLPAPER_SIZES = [
  { label: '1170×2532 (iPhone)', width: 1170, height: 2532 },
  { label: '1080×2400 (Android)', width: 1080, height: 2400 },
  { label: '1440×3120 (QHD+)', width: 1440, height: 3120 },
  { label: '1080×1920 (Full HD)', width: 1080, height: 1920 },
];

export const EXPORT_FORMATS: {
  id: ExportFormat;
  label: string;
  ext: string;
  supportsQuality: boolean;
  note: string;
}[] = [
  {
    id: 'png',
    label: 'PNG عالي الدقة',
    ext: 'png',
    supportsQuality: false,
    note: 'أعلى وضوح للنصوص العربية والزخارف',
  },
  {
    id: 'jpg',
    label: 'JPG',
    ext: 'jpg',
    supportsQuality: true,
    note: 'حجم أصغر مثالي للمشاركة السريعة',
  },
  {
    id: 'pdf',
    label: 'PDF',
    ext: 'pdf',
    supportsQuality: true,
    note: 'جاهز للطباعة والأرشفة بدقة كاملة',
  },
  {
    id: 'png-transparent',
    label: 'PNG شفاف',
    ext: 'png',
    supportsQuality: false,
    note: 'النص والزخارف فقط بدون خلفية',
  },
];

export function clampExportDimension(val: number, fallback = 1080): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(200, Math.min(4096, Math.round(val)));
}

export function resolveExportMimeType(format: ExportFormat): string {
  switch (format) {
    case 'jpg':
      return 'image/jpeg';
    case 'pdf':
      return 'application/pdf';
    case 'png':
    case 'png-transparent':
      return 'image/png';
  }
}

export function getExportExtension(format: ExportFormat): string {
  return format === 'jpg' ? 'jpg' : format === 'pdf' ? 'pdf' : 'png';
}

export function buildExportFilename(
  baseName: string,
  width: number,
  height: number,
  format: ExportFormat
): string {
  const safe = (baseName || 'رسالتي')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const suffix = format === 'png-transparent' ? '_transparent' : '';
  return `${safe || 'رسالتي'}_${width}x${height}${suffix}.${getExportExtension(format)}`;
}

export interface DrawRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/**
 * Compute destination rectangle to fit/fill source canvas into target dimensions
 * without stretching or adding unintended whitespace.
 */
export function computeDrawRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  mode: 'cover' | 'contain' = 'cover'
): DrawRect {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    return { dx: 0, dy: 0, dw: dstW, dh: dstH };
  }
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;
  let dw = dstW;
  let dh = dstH;

  if (mode === 'cover') {
    if (srcRatio > dstRatio) {
      dh = dstH;
      dw = dh * srcRatio;
    } else {
      dw = dstW;
      dh = dw / srcRatio;
    }
  } else {
    if (srcRatio > dstRatio) {
      dw = dstW;
      dh = dw / srcRatio;
    } else {
      dh = dstH;
      dw = dh * srcRatio;
    }
  }

  return {
    dx: Math.round((dstW - dw) / 2),
    dy: Math.round((dstH - dh) / 2),
    dw: Math.round(dw),
    dh: Math.round(dh),
  };
}

export function estimateExportSizeLabel(
  width: number,
  height: number,
  format: ExportFormat,
  quality: number
): string {
  const px = Math.max(1, width * height);
  const q = Math.max(0.35, Math.min(1, quality / 100));
  let bytes: number;
  if (format === 'png') bytes = px * 0.65;
  else if (format === 'png-transparent') bytes = px * 0.25;
  else if (format === 'jpg') bytes = px * (0.08 + q * 0.24);
  else bytes = px * (0.12 + q * 0.28);

  if (bytes >= 1024 * 1024) {
    return `~${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `~${Math.max(20, Math.round(bytes / 1024))} KB`;
}

export function mapCanvasRatioToPresetId(ratio: CanvasRatio): ExportPresetId {
  switch (ratio) {
    case '9/16':
      return 'ig-story';
    case '4/5':
      return 'ig-post';
    case '1/1':
      return 'square';
    case '16/9':
      return 'desktop';
  }
}

/** Ensure every <img> inside an element finishes decoding before html2canvas captures it */
export async function waitForImagesLoaded(
  container: HTMLElement,
  timeoutMs = 5000
): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  if (imgs.length === 0) return;

  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const timer = window.setTimeout(() => resolve(), timeoutMs);
          const done = () => {
            window.clearTimeout(timer);
            resolve();
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        })
    )
  );
}

export interface RenderExportOptions {
  element: HTMLElement;
  sourceWidth: number;
  sourceHeight: number;
  targetWidth: number;
  targetHeight: number;
  format: ExportFormat;
  quality: number; // 50..100
  fallbackBgColor?: string;
  previewOnly?: boolean;
  onProgress?: (percent: number, stageLabel: string) => void;
}

export interface ExportResult {
  blob: Blob;
  dataUrl: string;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
}

/**
 * Renders an exact, high-resolution, editor-chrome-free image or PDF blob
 * matching the editor preview pixel-for-pixel.
 */
export async function renderElementToExport(
  options: RenderExportOptions,
  baseName = 'رسالتي'
): Promise<ExportResult> {
  const {
    element,
    sourceWidth,
    sourceHeight,
    format,
    quality,
    fallbackBgColor = '#F7F5EF',
    previewOnly = false,
    onProgress,
  } = options;
  const fullTargetW = clampExportDimension(options.targetWidth, 1080);
  const fullTargetH = clampExportDimension(options.targetHeight, 1920);
  const previewScale = previewOnly
    ? Math.min(1, 360 / Math.max(fullTargetW, fullTargetH))
    : 1;
  const targetWidth = Math.max(120, Math.round(fullTargetW * previewScale));
  const targetHeight = Math.max(120, Math.round(fullTargetH * previewScale));
  const transparent = format === 'png-transparent';

  onProgress?.(15, 'جاري تحميل الخطوط العربية...');
  if ('fonts' in document && document.fonts?.ready) {
    await document.fonts.ready;
  }

  onProgress?.(32, 'جاري تجهيز الصور والزخارف...');
  await waitForImagesLoaded(element, 6000);
  await new Promise((r) => setTimeout(r, 30));

  const scaleX = targetWidth / Math.max(1, sourceWidth);
  const scaleY = targetHeight / Math.max(1, sourceHeight);
  const captureScale = previewOnly
    ? Math.min(1.25, Math.max(1, Math.max(scaleX, scaleY)))
    : Math.min(3.5, Math.max(2, Math.max(scaleX, scaleY)));

  onProgress?.(54, 'جاري تصيير اللوحة بدقة عالية...');

  // Temporarily hide layer selection outlines during capture without triggering React re-renders
  const layerNodes = Array.from(
    element.querySelectorAll<HTMLElement>('[data-studio-layer="true"]')
  );
  const savedOutlines = layerNodes.map((n) => n.style.outline);
  layerNodes.forEach((n) => {
    n.style.outline = 'none';
  });

  // Also temporarily hide editor-only guides/handles if present
  const editorNodes = Array.from(
    element.querySelectorAll<HTMLElement>('[data-editor-only="true"]')
  );
  const savedEditorDisplays = editorNodes.map((n) => n.style.display);
  editorNodes.forEach((n) => {
    n.style.display = 'none';
  });

  let rawCanvas: HTMLCanvasElement;
  try {
    try {
      const fontEmbedCSS = await getFastFontEmbedCss(element);
      rawCanvas = await toCanvas(element, {
        width: sourceWidth,
        height: sourceHeight,
        pixelRatio: captureScale,
        backgroundColor: transparent ? undefined : fallbackBgColor,
        cacheBust: false,
        fontEmbedCSS,
        preferredFontFormat: 'woff2',
        cloneTimeSliceMs: 0,
        filter: (node) => {
          if (node instanceof Element) {
            if (node.getAttribute('data-editor-only') === 'true') return false;
            if (transparent && node.getAttribute('data-backdrop-layer') === 'true') return false;
          }
          return true;
        },
        style: {
          transform: 'none',
          margin: '0',
          borderRadius: '0px',
          border: 'none',
          boxShadow: 'none',
          ...(transparent
            ? {
                backgroundColor: 'transparent',
                backgroundImage: 'none',
              }
            : {}),
        },
      });
    } catch {
      // Fallback to html2canvas if SVG foreignObject fails (e.g. non-CORS asset)
      rawCanvas = await html2canvas(element, {
        scale: captureScale,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: transparent ? null : fallbackBgColor,
        width: sourceWidth,
        height: sourceHeight,
        ignoreElements: (node) => {
          if (!(node instanceof Element)) return false;
          if (node.getAttribute('data-editor-only') === 'true') return true;
          if (transparent && node.getAttribute('data-backdrop-layer') === 'true') return true;
          if (node === element || element.contains(node) || node.contains(element)) {
            return false;
          }
          const tag = node.tagName;
          if (tag === 'HTML' || tag === 'HEAD' || tag === 'BODY' || tag === 'STYLE' || tag === 'LINK') {
            return false;
          }
          return true;
        },
        onclone: (doc) => {
          const scaleWrapper = doc.getElementById('studioScaleWrapper');
          if (scaleWrapper) scaleWrapper.style.transform = 'none';
          const clonedRoot =
            doc.getElementById(element.id) || doc.getElementById('captureArea');
          if (clonedRoot) {
            clonedRoot.style.borderRadius = '0px';
            clonedRoot.style.border = 'none';
            clonedRoot.style.boxShadow = 'none';
            clonedRoot.style.transform = 'none';
            if (transparent) {
              clonedRoot.style.backgroundColor = 'transparent';
              clonedRoot.style.backgroundImage = 'none';
            }
          }
        },
      });
    }
  } finally {
    layerNodes.forEach((n, i) => {
      n.style.outline = savedOutlines[i];
    });
    editorNodes.forEach((n, i) => {
      n.style.display = savedEditorDisplays[i];
    });
  }

  onProgress?.(78, 'جاري ضبط الأبعاد النهائية...');
  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetWidth;
  outCanvas.height = targetHeight;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (transparent) {
    ctx.clearRect(0, 0, targetWidth, targetHeight);
  } else {
    ctx.fillStyle = fallbackBgColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  const rect = computeDrawRect(
    rawCanvas.width,
    rawCanvas.height,
    targetWidth,
    targetHeight,
    transparent ? 'contain' : 'cover'
  );
  ctx.drawImage(rawCanvas, rect.dx, rect.dy, rect.dw, rect.dh);

  const filename = buildExportFilename(baseName, fullTargetW, fullTargetH, format);
  const mimeType = resolveExportMimeType(format);
  const qNorm = Math.max(0.5, Math.min(1, quality / 100));

  onProgress?.(90, 'جاري إنشاء الملف...');

  if (previewOnly) {
    const previewMime = format === 'png-transparent' ? 'image/png' : 'image/jpeg';
    const dataUrl = outCanvas.toDataURL(
      previewMime,
      previewMime === 'image/jpeg' ? 0.88 : undefined
    );
    onProgress?.(100, 'المعاينة جاهزة');
    return {
      blob: new Blob(),
      dataUrl,
      filename,
      mimeType,
      width: fullTargetW,
      height: fullTargetH,
    };
  }

  if (format === 'pdf') {
    const { jsPDF } = await import('jspdf');
    const orientation = fullTargetW >= fullTargetH ? 'landscape' : 'portrait';
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [fullTargetW, fullTargetH],
      hotfixes: ['px_scaling'],
    });
    const jpgData = outCanvas.toDataURL('image/jpeg', qNorm);
    pdf.addImage(jpgData, 'JPEG', 0, 0, fullTargetW, fullTargetH);
    const blob = pdf.output('blob');
    onProgress?.(100, 'اكتمل إنشاء ملف PDF');
    return {
      blob,
      dataUrl: jpgData,
      filename,
      mimeType,
      width: fullTargetW,
      height: fullTargetH,
    };
  }

  const blob: Blob = await new Promise((resolve, reject) => {
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to create image blob'))),
      mimeType,
      format === 'jpg' ? qNorm : undefined
    );
  });

  const dataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(blob);
  });

  onProgress?.(100, 'اكتمل تجهيز الملف');
  return {
    blob,
    dataUrl,
    filename,
    mimeType,
    width: fullTargetW,
    height: fullTargetH,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Attempt native Web Share API with file attachment; returns 'shared' | 'unsupported' | 'cancelled' */
export async function shareExportFile(
  blob: Blob,
  filename: string,
  mimeType: string,
  title = 'رسالة'
): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  try {
    const file = new File([blob], filename, { type: mimeType });
    const canShareFiles =
      typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    if (!canShareFiles) return 'unsupported';
    await navigator.share({ title, files: [file] });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}
