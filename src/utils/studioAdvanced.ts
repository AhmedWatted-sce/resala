import { StudioLayer } from '../types';

export interface BackdropFilterState {
  blur: number;
  brightness: number;
  contrast: number;
  saturation: number;
}

const ARABIC_DIACRITIC_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

/** Detect whether text contains Arabic harakat/tashkeel marks */
export function hasArabicDiacritics(text: string): boolean {
  return ARABIC_DIACRITIC_RE.test(text);
}

/** Count visible base characters (excluding combining Arabic diacritics) */
export function countBaseCharacters(text: string): number {
  return text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length;
}

/**
 * Smart balanced Arabic line wrapper preserving whole words and diacritics.
 * Inserts gentle manual line breaks only when lines are clearly unbalanced.
 */
export function smartWrapArabicText(text: string, maxCharsPerLine = 26): string {
  const paragraphs = text.split('\n');
  return paragraphs
    .map((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length <= 2) return para.trim();
      const totalLen = countBaseCharacters(words.join(' '));
      if (totalLen <= maxCharsPerLine) return words.join(' ');

      const lineCount = Math.max(2, Math.ceil(totalLen / maxCharsPerLine));
      const targetLen = totalLen / lineCount;
      const lines: string[] = [];
      let current = '';

      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        const candLen = countBaseCharacters(candidate);
        const curLen = countBaseCharacters(current);
        if (current && candLen > targetLen * 1.18 && lines.length < lineCount - 1) {
          // Prefer breaking before a word if current line is already close to target
          if (curLen >= targetLen * 0.62) {
            lines.push(current);
            current = word;
            continue;
          }
        }
        current = candidate;
      }
      if (current) lines.push(current);
      return lines.join('\n');
    })
    .join('\n');
}

/**
 * Estimate an optimal Arabic font size that keeps the entire message visible
 * inside a logical container without overflowing or clipping diacritics.
 */
export function computeAutoFontSize(
  text: string,
  containerWidthPx: number,
  containerHeightPx: number,
  options: {
    lineHeight?: number;
    minSize?: number;
    maxSize?: number;
    hasDiacritics?: boolean;
  } = {}
): number {
  const clean = text.trim();
  if (!clean) return options.maxSize ?? 28;
  const lineHeight = options.lineHeight ?? 1.65;
  const minSize = options.minSize ?? 15;
  const maxSize = options.maxSize ?? 44;
  const diacriticFactor = (options.hasDiacritics ?? hasArabicDiacritics(clean)) ? 1.12 : 1.0;

  const explicitLines = clean.split('\n').map((l) => Math.max(1, countBaseCharacters(l.trim())));
  const maxLineChars = Math.max(...explicitLines);
  const totalBaseChars = explicitLines.reduce((sum, n) => sum + n, 0);

  // Binary search the largest font size that fits comfortably inside W x H
  let lo = minSize;
  let hi = maxSize;
  let best = minSize;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    // Bold Arabic display/naskh glyphs average ~0.62em wide (extra margin prevents wrapping)
    const avgCharW = mid * 0.62;
    const charsPerLine = Math.max(6, Math.floor(containerWidthPx / avgCharW));
    const estWrappedLines = explicitLines.reduce(
      (sum, len) => sum + Math.max(1, Math.ceil(len / charsPerLine)),
      0
    );
    const estHeight = estWrappedLines * mid * lineHeight * diacriticFactor;
    const fitsWidth = maxLineChars <= charsPerLine * Math.max(1, estWrappedLines);
    if (fitsWidth && estHeight <= containerHeightPx * 0.85 && totalBaseChars < 1200) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

/** Build CSS text-shadow string from structured layer properties */
export function buildTextShadowCss(layer: StudioLayer): string {
  const enabled = Boolean(layer.textShadowEnabled ?? layer.textShadow);
  if (!enabled) return 'none';
  const x = layer.textShadowX ?? 0;
  const y = layer.textShadowY ?? 2;
  const blur = layer.textShadowBlur ?? 12;
  const color = layer.textShadowColor || 'rgba(0, 0, 0, 0.55)';
  return `${x}px ${y}px ${blur}px ${color}`;
}

/** Build CSS filter string for backdrop image adjustments */
export function buildBackdropCssFilter(f: BackdropFilterState): string {
  const parts: string[] = [];
  if (f.blur > 0) parts.push(`blur(${f.blur}px)`);
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
  if (f.saturation !== 100) parts.push(`saturate(${f.saturation}%)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g)
    .toString(16)
    .padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return null;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return null;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function isLightColor(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return true;
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return lum >= 0.56;
}

function colorDist(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
): number {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

/**
 * Deterministic color quantization over RGBA pixel data returning up to `maxColors`
 * visually distinct hex swatches sorted by frequency.
 */
export function extractPaletteFromPixels(
  rgba: Uint8ClampedArray,
  maxColors = 5,
  minDistance = 38
): string[] {
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  const step = Math.max(4, Math.floor(rgba.length / 4 / 2000) * 4);

  for (let i = 0; i + 3 < rgba.length; i += step) {
    const a = rgba[i + 3];
    if (a < 180) continue;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    // Quantize into 24-unit buckets to group subtle JPEG shading noise
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
  }

  const sorted = Array.from(buckets.values())
    .map((b) => ({
      r: b.r / b.count,
      g: b.g / b.count,
      b: b.b / b.count,
      count: b.count,
    }))
    .sort((a, b) => b.count - a.count);

  const chosen: { r: number; g: number; b: number }[] = [];
  for (const c of sorted) {
    if (chosen.every((prev) => colorDist(prev, c) >= minDistance)) {
      chosen.push(c);
      if (chosen.length >= maxColors) break;
    }
  }
  return chosen.map((c) => rgbToHex(c.r, c.g, c.b));
}

/** Extract dominant color palette directly from an image URL/dataURL via offscreen canvas */
export async function extractPaletteFromImage(src: string, maxColors = 5): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 96;
        const h = Math.max(1, Math.round((img.height / Math.max(1, img.width)) * w));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve([]);
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        resolve(extractPaletteFromPixels(data, maxColors));
      } catch {
        resolve([]);
      }
    };
    img.onerror = () => resolve([]);
    img.src = src;
  });
}

export interface BgRemovalOptions {
  mode: 'auto-corners' | 'color';
  targetHex?: string;
  tolerance?: number; // 0..140
  feather?: number; // 0..45
}

/**
 * Pure client-side edge-flood background removal.
 * Floods connected background pixels from the image borders (auto-corners mode)
 * or knocks out matching color pixels globally (color mode), with smooth alpha feathering.
 */
export function removeBackgroundFromPixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: BgRemovalOptions
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const tolerance = Math.max(8, Math.min(160, options.tolerance ?? 42));
  const feather = Math.max(0, Math.min(60, options.feather ?? 18));
  const totalPixels = width * height;

  const sampleCornerColors = (): { r: number; g: number; b: number }[] => {
    const coords = [
      [0, 0],
      [width - 1, 0],
      [0, height - 1],
      [width - 1, height - 1],
    ];
    const seeds: { r: number; g: number; b: number }[] = [];
    for (const [cx, cy] of coords) {
      const idx = (cy * width + cx) * 4;
      if (out[idx + 3] < 20) continue;
      const col = { r: out[idx], g: out[idx + 1], b: out[idx + 2] };
      if (seeds.every((s) => colorDist(s, col) > 18)) {
        seeds.push(col);
      }
    }
    return seeds;
  };

  const targets =
    options.mode === 'color' && options.targetHex && hexToRgb(options.targetHex)
      ? [hexToRgb(options.targetHex)!]
      : sampleCornerColors();

  if (targets.length === 0) return out;

  const minDistToTargets = (r: number, g: number, b: number) => {
    let best = Infinity;
    for (const t of targets) {
      const d = Math.hypot(r - t.r, g - t.g, b - t.b);
      if (d < best) best = d;
    }
    return best;
  };

  if (options.mode === 'color') {
    for (let i = 0; i < totalPixels; i++) {
      const p = i * 4;
      const d = minDistToTargets(out[p], out[p + 1], out[p + 2]);
      if (d <= tolerance) {
        out[p + 3] = 0;
      } else if (feather > 0 && d < tolerance + feather) {
        const ratio = (d - tolerance) / feather;
        out[p + 3] = Math.round(out[p + 3] * ratio);
      }
    }
    return out;
  }

  // Edge-flood BFS so interior colors matching the background remain untouched!
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const enqueueIfMatch = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    const d = minDistToTargets(out[p], out[p + 1], out[p + 2]);
    if (d <= tolerance + feather) {
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    enqueueIfMatch(x, 0);
    enqueueIfMatch(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfMatch(0, y);
    enqueueIfMatch(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    const d = minDistToTargets(out[p], out[p + 1], out[p + 2]);
    if (d <= tolerance) {
      out[p + 3] = 0;
    } else if (feather > 0) {
      const ratio = (d - tolerance) / feather;
      out[p + 3] = Math.round(out[p + 3] * Math.min(1, ratio));
    }
    // Only propagate through clear/near-clear background pixels
    if (d <= tolerance + feather * 0.45) {
      const x = idx % width;
      const y = (idx - x) / width;
      if (x > 0) enqueueIfMatch(x - 1, y);
      if (x + 1 < width) enqueueIfMatch(x + 1, y);
      if (y > 0) enqueueIfMatch(x, y - 1);
      if (y + 1 < height) enqueueIfMatch(x, y + 1);
    }
  }

  return out;
}

/** Run local client-side background removal on an image URL/dataURL and return a PNG data URL */
export async function removeImageBackground(
  src: string,
  options: BgRemovalOptions
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const processed = removeBackgroundFromPixels(imgData.data, w, h, options);
        ctx.putImageData(new ImageData(new Uint8ClampedArray(processed), w, h), 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

/** Generate a crisp inline SVG subtle noise texture data URL for paper/grain overlays */
export function buildNoiseOverlayDataUrl(opacity = 0.08): string {
  const safeOp = Math.max(0.01, Math.min(0.45, opacity)).toFixed(3);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/></filter><rect width='180' height='180' filter='url(%23n)' opacity='${safeOp}'/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${svg.replace(/#/g, '%23')}`;
}
