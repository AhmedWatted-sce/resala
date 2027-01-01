import { CanvasRatio, StudioLayer, StudioTemplate } from '../types';
import {
  computeAutoFontSize,
  countBaseCharacters as countArabicBaseChars,
  hasArabicDiacritics,
  smartWrapArabicText,
} from './studioAdvanced';
import { getLogicalArtboardSize } from './studioEngine';
import { resolveAssetPath } from './media';

export type AutoDesignStyleId =
  | 'auto'
  | 'editorial'
  | 'minimal'
  | 'islamic'
  | 'cinematic'
  | 'calligraphy'
  | 'warm-nature';

export interface AutoDesignStyleMeta {
  id: AutoDesignStyleId;
  label: string;
  description: string;
}

export const AUTO_DESIGN_STYLES: AutoDesignStyleMeta[] = [
  { id: 'auto', label: 'تلقائي متوازن', description: 'مزيج متنوّع من 6 مدارس تصميمية' },
  { id: 'editorial', label: 'تحريري فاخر', description: 'هوية مجلات وتكوينات عصرية' },
  { id: 'minimal', label: 'بسيط وهادئ', description: 'فراغ واسع وتركيز على الكلمة' },
  { id: 'islamic', label: 'إسلامي وزخرفي', description: 'محاريب ونجوم وأقواس أندلسية' },
  { id: 'cinematic', label: 'تصويري وداكن', description: 'صور فنية وتباين درامي أنيق' },
  { id: 'calligraphy', label: 'خطوط وتراثي', description: 'رقعة ونسخ وأختام ومخطوطات' },
  { id: 'warm-nature', label: 'طبيعي ودافئ', description: 'زيتون ورمال صحراوية وزهور' },
];

export type MessageLengthTier = 'short' | 'medium' | 'long' | 'very-long';

export interface ArabicMessageAnalysis {
  rawText: string;
  cleanText: string;
  baseChars: number;
  wordCount: number;
  hasDiacritics: boolean;
  tier: MessageLengthTier;
  tierLabel: string;
  recommendedLineChars: number;
  recommendedLineHeight: number;
}

export function analyzeArabicMessage(text: string): ArabicMessageAnalysis {
  const cleanText = (text || '').replace(/\r\n/g, '\n').trim();
  const baseChars = countArabicBaseChars(cleanText);
  const words = cleanText ? cleanText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const hasDiac = hasArabicDiacritics(cleanText);

  let tier: MessageLengthTier = 'medium';
  let tierLabel = 'متوسطة الطول';
  let recommendedLineChars = 24;
  if (baseChars <= 34) {
    tier = 'short';
    tierLabel = 'قصيرة ومكثّفة';
    recommendedLineChars = 18;
  } else if (baseChars <= 76) {
    tier = 'medium';
    tierLabel = 'متوسطة الطول';
    recommendedLineChars = 24;
  } else if (baseChars <= 135) {
    tier = 'long';
    tierLabel = 'موسّعة';
    recommendedLineChars = 30;
  } else {
    tier = 'very-long';
    tierLabel = 'طويلة أدبية';
    recommendedLineChars = 36;
  }

  return {
    rawText: text,
    cleanText,
    baseChars,
    wordCount,
    hasDiacritics: hasDiac,
    tier,
    tierLabel,
    recommendedLineChars,
    recommendedLineHeight: hasDiac ? 1.92 : tier === 'very-long' ? 1.82 : 1.72,
  };
}

export interface DesignVariation {
  id: string;
  name: string;
  styleTag: string;
  styleGroup: Exclude<AutoDesignStyleId, 'auto'>;
  layoutKind:
    | 'centered-flourish'
    | 'right-editorial'
    | 'framed-double'
    | 'mihrab-arch'
    | 'pill-card'
    | 'cinematic-scrim'
    | 'oval-seal'
    | 'minimal-dot'
    | 'corner-manuscript'
    | 'split-accent'
    | 'halo-poetic'
    | 'notched-crown'
    | 'desert-horizon'
    | 'botanical-card'
    | 'floral-veil';
  primaryFont: string;
  palette: [string, string, string];
  template: StudioTemplate;
  analysis: ArabicMessageAnalysis;
}

interface VariationRecipe {
  id: string;
  name: string;
  styleTag: string;
  styleGroup: Exclude<AutoDesignStyleId, 'auto'>;
  layoutKind: DesignVariation['layoutKind'];
  primaryFont: string;
  secondaryFont: string;
  palette: [string, string, string]; // [bg, text, accent]
  backdropType: StudioTemplate['backdropType'];
  backdropValue: string;
  backdropBaseColor?: string;
  bgDim?: number;
  bgOverlayColor?: string;
  bgOverlayOpacity?: number;
  bgNoise?: number;
  bgVignette?: number;
  textAlign: 'center' | 'right' | 'left';
  textYOffsetRatio: number; // fraction of artboard height from center (-0.2 .. +0.2)
  textXOffsetRatio?: number;
  maxWidthRatio?: number;
  textContainer?: {
    bg: string;
    px: number;
    py: number;
    radius: number;
  };
  textShadow?: boolean;
  buildDecorations: (
    w: number,
    h: number,
    accent: string,
    textColor: string
  ) => StudioLayer[];
  sourcePos?: { xRatio: number; yRatio: number; align: 'center' | 'right' | 'left' };
  eyebrowText?: string;
}

const mkOrn = (
  id: string,
  ornamentId: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  rotation = 0,
  opacity = 1,
  zIndex = 3
): StudioLayer => ({
  id,
  type: 'ornament',
  ornamentId,
  x: Math.round(x),
  y: Math.round(y),
  scale,
  rotation,
  zIndex,
  color,
  opacity,
});

const mkShape = (
  id: string,
  shapeKind: 'circle' | 'square' | 'line' | 'ring',
  x: number,
  y: number,
  color: string,
  scale = 1,
  rotation = 0,
  opacity = 1,
  zIndex = 3
): StudioLayer => ({
  id,
  type: 'shape',
  shapeKind,
  x: Math.round(x),
  y: Math.round(y),
  scale,
  rotation,
  zIndex,
  color,
  opacity,
});

const mkIcon = (
  id: string,
  iconName: string,
  x: number,
  y: number,
  color: string,
  scale = 0.6,
  opacity = 1,
  zIndex = 5
): StudioLayer => ({
  id,
  type: 'icon',
  iconName,
  x: Math.round(x),
  y: Math.round(y),
  scale,
  rotation: 0,
  zIndex,
  color,
  opacity,
});

/**
 * Rich curated pool of 18 structurally distinct recipes covering every style family.
 * Every generation selects 6 recipes with distinct layoutKind + font + backdrop + palette.
 */
const VARIATION_RECIPES: VariationRecipe[] = [
  // Editorial (3)
  {
    id: 'ed-magazine-ivory',
    name: 'تحريري عاجي بفاصل',
    styleTag: 'تحريري فاخر',
    styleGroup: 'editorial',
    layoutKind: 'right-editorial',
    primaryFont: 'IBM Plex Sans Arabic',
    secondaryFont: 'Tajawal',
    palette: ['#FAF8F3', '#1E1B17', '#9A7B4F'],
    backdropType: 'pattern',
    backdropValue: 'pat-notebook-dots',
    backdropBaseColor: '#FAF8F3',
    textAlign: 'right',
    textYOffsetRatio: -0.02,
    textXOffsetRatio: 0.0,
    maxWidthRatio: 0.72,
    eyebrowText: 'رسالة اليوم',
    sourcePos: { xRatio: 0.0, yRatio: 0.30, align: 'right' },
    buildDecorations: (_w, h, accent, text) => [
      mkShape('ed1-top', 'line', 0, -h * 0.32, text, Math.min(2.1, _w / 180), 0, 0.85),
      mkShape('ed1-bot', 'line', 0, h * 0.24, accent, Math.min(2.1, _w / 180), 0, 0.65),
    ],
  },
  {
    id: 'ed-sand-pill-card',
    name: 'بطاقة عصرية مؤطّرة',
    styleTag: 'تحريري حديث',
    styleGroup: 'editorial',
    layoutKind: 'pill-card',
    primaryFont: 'Cairo',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#EAE4D8', '#1F1D1A', '#211E1A'],
    backdropType: 'pattern',
    backdropValue: 'pat-fine-lines',
    backdropBaseColor: '#EAE4D8',
    textAlign: 'center',
    textYOffsetRatio: 0.0,
    maxWidthRatio: 0.68,
    textContainer: {
      bg: 'rgba(252, 251, 248, 0.94)',
      px: 20,
      py: 20,
      radius: 16,
    },
    eyebrowText: 'مقتطف مختار',
    sourcePos: { xRatio: 0, yRatio: 0.31, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkShape('ed2-dot1', 'circle', 0, -h * 0.33, accent, 0.11, 0, 0.65),
    ],
  },
  {
    id: 'ed-split-block',
    name: 'عمود جانبي متوازن',
    styleTag: 'تحريري هندسي',
    styleGroup: 'editorial',
    layoutKind: 'split-accent',
    primaryFont: 'Tajawal',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#F2EEE5', '#1B1917', '#7A2E2B'],
    backdropType: 'solid',
    backdropValue: '#F2EEE5',
    backdropBaseColor: '#F2EEE5',
    textAlign: 'right',
    textYOffsetRatio: -0.02,
    textXOffsetRatio: -0.04,
    maxWidthRatio: 0.64,
    sourcePos: { xRatio: -0.04, yRatio: 0.28, align: 'right' },
    buildDecorations: (w, h, accent) => [
      mkShape('ed3-bar', 'line', w * 0.36, 0, accent, Math.min(1.4, h / 320), 90, 0.92),
      mkShape('ed3-dot', 'circle', w * 0.36, -h * 0.25, accent, 0.13, 0, 0.92),
    ],
  },

  // Minimal (3)
  {
    id: 'min-alabaster-dot',
    name: 'همس أبيض بسيط',
    styleTag: 'بسيط وهادئ',
    styleGroup: 'minimal',
    layoutKind: 'minimal-dot',
    primaryFont: 'Almarai',
    secondaryFont: 'Tajawal',
    palette: ['#FCFBF8', '#211E1A', '#A58A5D'],
    backdropType: 'solid',
    backdropValue: '#FCFBF8',
    backdropBaseColor: '#FCFBF8',
    textAlign: 'center',
    textYOffsetRatio: -0.01,
    maxWidthRatio: 0.68,
    sourcePos: { xRatio: 0, yRatio: 0.3, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkShape('min1-dot', 'circle', 0, -h * 0.27, accent, 0.14),
      mkOrn('min1-line', 'lin-triple-dots', 0, h * 0.24, accent, 0.8),
    ],
  },
  {
    id: 'min-warm-linen',
    name: 'كتان ناعم مشطوف',
    styleTag: 'بسيط أنيق',
    styleGroup: 'minimal',
    layoutKind: 'notched-crown',
    primaryFont: 'Reem Kufi',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#EFECE3', '#231E18', '#8B7355'],
    backdropType: 'texture',
    backdropValue: 'tex-linen-fine',
    backdropBaseColor: '#EFECE3',
    textAlign: 'center',
    textYOffsetRatio: 0.0,
    maxWidthRatio: 0.56,
    sourcePos: { xRatio: 0, yRatio: 0.28, align: 'center' },
    buildDecorations: (w, h, accent) => [
      mkOrn('min2-frm', 'frm-notched-corners', 0, 0, accent, Math.min(w, h) / 280, 0, 0.72, 2),
    ],
  },
  {
    id: 'min-cotton-halo',
    name: 'صفحة قطنية بهالة',
    styleTag: 'بسيط ناعم',
    styleGroup: 'minimal',
    layoutKind: 'halo-poetic',
    primaryFont: 'Changa',
    secondaryFont: 'Tajawal',
    palette: ['#F7F3EA', '#241F1A', '#9A7B4F'],
    backdropType: 'texture',
    backdropValue: 'tex-cotton-ivory',
    backdropBaseColor: '#F7F3EA',
    textAlign: 'center',
    textYOffsetRatio: -0.02,
    maxWidthRatio: 0.66,
    sourcePos: { xRatio: 0, yRatio: 0.29, align: 'center' },
    buildDecorations: (w, h, accent) => [
      mkOrn('min3-halo', 'ovl-soft-halo', 0, 0, accent, Math.min(w, h) / 210, 0, 0.35, 2),
      mkOrn('min3-rule', 'lin-tapered-fine', 0, h * 0.22, accent, 0.7),
    ],
  },

  // Islamic (3)
  {
    id: 'isl-mihrab-ivory',
    name: 'محراب أندلسي ذهبي',
    styleTag: 'إسلامي وزخرفي',
    styleGroup: 'islamic',
    layoutKind: 'mihrab-arch',
    primaryFont: 'Amiri',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#F1ECE1', '#1E1A16', '#9A7B4F'],
    backdropType: 'pattern',
    backdropValue: 'pat-arch-lattice',
    backdropBaseColor: '#F1ECE1',
    bgOverlayColor: '#F9F6EF',
    bgOverlayOpacity: 55,
    textAlign: 'center',
    textYOffsetRatio: 0.04,
    maxWidthRatio: 0.56,
    sourcePos: { xRatio: 0, yRatio: 0.28, align: 'center' },
    buildDecorations: (w, h, accent) => {
      const archScale = Math.min((w * 0.78) / 160, (h * 0.78) / 220);
      return [
        mkOrn('isl1-arch', 'geo-mihrab-arch', 0, 4, accent, archScale, 0, 0.85, 2),
        mkOrn('isl1-star', 'geo-octagram', 0, -h * 0.23, accent, 0.38, 0, 0.9, 4),
      ];
    },
  },
  {
    id: 'isl-rosette-navy',
    name: 'وردة هندسية كحلية',
    styleTag: 'هندسة إسلامية',
    styleGroup: 'islamic',
    layoutKind: 'centered-flourish',
    primaryFont: 'Scheherazade New',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#172230', '#F5EFE4', '#C9AE86'],
    backdropType: 'pattern',
    backdropValue: 'pat-geo-rosette',
    backdropBaseColor: '#172230',
    bgOverlayColor: '#111A26',
    bgOverlayOpacity: 42,
    textAlign: 'center',
    textYOffsetRatio: 0.0,
    maxWidthRatio: 0.68,
    sourcePos: { xRatio: 0, yRatio: 0.28, align: 'center' },
    buildDecorations: (w, h, accent) => [
      mkOrn('isl2-rose', 'geo-rosette-12', 0, 0, accent, Math.min(w, h) / 130, 0, 0.24, 2),
      mkOrn('isl2-rule', 'lin-diamond-rule', 0, h * 0.21, accent, 0.76),
    ],
  },
  {
    id: 'isl-star-obsidian',
    name: 'ثريا فحمية مذهّبة',
    styleTag: 'إسلامي فاخر',
    styleGroup: 'islamic',
    layoutKind: 'framed-double',
    primaryFont: 'Amiri',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#141210', '#F7F1E5', '#D4B684'],
    backdropType: 'pattern',
    backdropValue: 'pat-diamond-grid',
    backdropBaseColor: '#141210',
    bgOverlayColor: '#0E0C0A',
    bgOverlayOpacity: 45,
    textAlign: 'center',
    textYOffsetRatio: 0.02,
    maxWidthRatio: 0.56,
    sourcePos: { xRatio: 0, yRatio: 0.29, align: 'center' },
    buildDecorations: (w, h, accent) => [
      mkOrn('isl3-frm', 'frm-double-rect', 0, 0, accent, Math.min((w * 0.82) / 240, (h * 0.78) / 300), 0, 0.85, 2),
      mkOrn('isl3-fin', 'orn-crescent-finial', 0, -h * 0.25, accent, 0.72),
    ],
  },

  // Cinematic / Dark Photography (3)
  {
    id: 'cin-dark-stone',
    name: 'ضوء على حجر داكن',
    styleTag: 'تصويري داكن',
    styleGroup: 'cinematic',
    layoutKind: 'cinematic-scrim',
    primaryFont: 'Amiri',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#181614', '#F6F0E6', '#C9AE86'],
    backdropType: 'image',
    backdropValue: resolveAssetPath('images/studio/dark_stone.jpg'),
    bgDim: 22,
    bgOverlayColor: '#0B0A09',
    bgOverlayOpacity: 32,
    bgVignette: 26,
    textAlign: 'center',
    textYOffsetRatio: -0.01,
    maxWidthRatio: 0.7,
    textShadow: true,
    sourcePos: { xRatio: 0, yRatio: 0.28, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkIcon('cin1-q', 'quote', 0, -h * 0.26, accent, 0.62, 0.9),
      mkOrn('cin1-r', 'lin-tapered-fine', 0, h * 0.21, accent, 0.7),
    ],
  },
  {
    id: 'cin-night-sky',
    name: 'سكون سماء الليل',
    styleTag: 'ليلي سينمائي',
    styleGroup: 'cinematic',
    layoutKind: 'halo-poetic',
    primaryFont: 'Scheherazade New',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#101A28', '#F5F0E6', '#D6C098'],
    backdropType: 'image',
    backdropValue: resolveAssetPath('images/studio/night_sky.jpg'),
    bgDim: 10,
    bgOverlayColor: '#09111B',
    bgOverlayOpacity: 28,
    bgVignette: 22,
    textAlign: 'center',
    textYOffsetRatio: 0.04,
    maxWidthRatio: 0.7,
    textShadow: true,
    sourcePos: { xRatio: 0, yRatio: 0.3, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkIcon('cin2-sp', 'sparkles', 0, -h * 0.21, accent, 0.52, 0.85),
      mkOrn('cin2-d', 'lin-triple-dots', 0, h * 0.23, accent, 0.75),
    ],
  },
  {
    id: 'cin-obsidian-bronze',
    name: 'فحمي وبرونزي ملكي',
    styleTag: 'داكن فاخر',
    styleGroup: 'cinematic',
    layoutKind: 'centered-flourish',
    primaryFont: 'Markazi Text',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#181512', '#F5EFE4', '#D4B684'],
    backdropType: 'radial',
    backdropValue: 'radial-gradient(circle at 50% 35%, #342C24 0%, #161310 65%, #090807 100%)',
    bgNoise: 12,
    bgVignette: 28,
    textAlign: 'center',
    textYOffsetRatio: -0.01,
    maxWidthRatio: 0.68,
    sourcePos: { xRatio: 0, yRatio: 0.28, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkOrn('cin3-top', 'orn-basmala-flourish', 0, -h * 0.25, accent, 0.82),
      mkOrn('cin3-bot', 'lin-diamond-rule', 0, h * 0.21, accent, 0.72),
    ],
  },

  // Calligraphy & Traditional (3)
  {
    id: 'cal-ruqaa-sand',
    name: 'رقعة فنية دافئة',
    styleTag: 'خط عربي',
    styleGroup: 'calligraphy',
    layoutKind: 'halo-poetic',
    primaryFont: 'Aref Ruqaa',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#E6D8C3', '#1F1A15', '#7C5A37'],
    backdropType: 'gradient',
    backdropValue: 'linear-gradient(155deg, #F0E4D2 0%, #D3C0A5 100%)',
    textAlign: 'center',
    textYOffsetRatio: -0.02,
    maxWidthRatio: 0.7,
    sourcePos: { xRatio: 0, yRatio: 0.28, align: 'center' },
    buildDecorations: (w, h, accent) => [
      mkOrn('cal1-h', 'ovl-soft-halo', 0, 0, '#FCFBF8', Math.min(w, h) / 180, 0, 0.72, 2),
      mkOrn('cal1-f', 'lin-tapered-fine', 0, h * 0.21, accent, 0.66),
    ],
  },
  {
    id: 'cal-parchment-seal',
    name: 'مخطوطة بختم عنابي',
    styleTag: 'تراثي مختوم',
    styleGroup: 'calligraphy',
    layoutKind: 'oval-seal',
    primaryFont: 'Markazi Text',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#DFD0B5', '#2B1F14', '#7A2E2B'],
    backdropType: 'image',
    backdropValue: resolveAssetPath('images/studio/vintage_paper.jpg'),
    bgOverlayColor: '#F5E9D6',
    bgOverlayOpacity: 14,
    bgVignette: 20,
    textAlign: 'center',
    textYOffsetRatio: 0.01,
    maxWidthRatio: 0.56,
    sourcePos: { xRatio: 0, yRatio: 0.29, align: 'center' },
    buildDecorations: (w, h, accent) => [
      mkOrn('cal2-ov', 'frm-oval-seal', 0, 0, accent, Math.min((w * 0.78) / 190, (h * 0.72) / 240), 0, 0.78, 2),
      mkOrn('cal2-dr', 'orn-arabesque-drop', 0, -h * 0.24, accent, 0.42),
    ],
  },
  {
    id: 'cal-corners-manuscript',
    name: 'ديوان بأركان أندلسية',
    styleTag: 'تراثي مزخرف',
    styleGroup: 'calligraphy',
    layoutKind: 'corner-manuscript',
    primaryFont: 'Amiri',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#F5F0E6', '#261E16', '#9A7B4F'],
    backdropType: 'pattern',
    backdropValue: 'pat-star-8',
    backdropBaseColor: '#F5F0E6',
    bgOverlayColor: '#F8F4EC',
    bgOverlayOpacity: 62,
    textAlign: 'center',
    textYOffsetRatio: -0.01,
    maxWidthRatio: 0.64,
    sourcePos: { xRatio: 0, yRatio: 0.26, align: 'center' },
    buildDecorations: (w, h, accent) => {
      const ox = w * 0.33;
      const oy = h * 0.34;
      const sc = Math.min(0.72, Math.min(w, h) / 480);
      return [
        mkOrn('cal3-tl', 'orn-corner-flourish', -ox, -oy, accent, sc, 0),
        mkOrn('cal3-tr', 'orn-corner-flourish', ox, -oy, accent, sc, 90),
        mkOrn('cal3-br', 'orn-corner-flourish', ox, oy, accent, sc, 180),
        mkOrn('cal3-bl', 'orn-corner-flourish', -ox, oy, accent, sc, 270),
      ];
    },
  },

  // Warm Nature (3)
  {
    id: 'nat-desert-dawn',
    name: 'فجر الكثبان الذهبية',
    styleTag: 'طبيعي وصحراوي',
    styleGroup: 'warm-nature',
    layoutKind: 'desert-horizon',
    primaryFont: 'Amiri',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#D9C09A', '#2B1D12', '#7D512C'],
    backdropType: 'image',
    backdropValue: resolveAssetPath('images/studio/desert_dunes.jpg'),
    bgOverlayColor: '#FFF6E8',
    bgOverlayOpacity: 18,
    textAlign: 'center',
    textYOffsetRatio: -0.08,
    maxWidthRatio: 0.7,
    sourcePos: { xRatio: 0, yRatio: 0.2, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkOrn('nat1-r', 'lin-diamond-rule', 0, h * 0.14, accent, 0.72),
    ],
  },
  {
    id: 'nat-olive-stationery',
    name: 'سكينة غصن الزيتون',
    styleTag: 'زيتوني هادئ',
    styleGroup: 'warm-nature',
    layoutKind: 'botanical-card',
    primaryFont: 'Markazi Text',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#DCE3D7', '#1D241E', '#51634C'],
    backdropType: 'image',
    backdropValue: resolveAssetPath('images/studio/olive_botanical.jpg'),
    bgOverlayColor: '#F7F4EC',
    bgOverlayOpacity: 24,
    textAlign: 'center',
    textYOffsetRatio: 0.0,
    maxWidthRatio: 0.64,
    textContainer: {
      bg: 'rgba(252, 251, 248, 0.80)',
      px: 18,
      py: 16,
      radius: 14,
    },
    sourcePos: { xRatio: 0, yRatio: 0.29, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkOrn('nat2-br', 'bot-olive-branch', 0, -h * 0.28, accent, 0.72, 0, 0.82),
    ],
  },
  {
    id: 'nat-floral-ivory',
    name: 'زهور مجففة رقيقة',
    styleTag: 'زهور وعاجي',
    styleGroup: 'warm-nature',
    layoutKind: 'floral-veil',
    primaryFont: 'Aref Ruqaa',
    secondaryFont: 'IBM Plex Sans Arabic',
    palette: ['#F4EFE6', '#2B241E', '#8B7968'],
    backdropType: 'image',
    backdropValue: resolveAssetPath('images/studio/floral_ivory.jpg'),
    bgOverlayColor: '#FAF7F1',
    bgOverlayOpacity: 22,
    textAlign: 'center',
    textYOffsetRatio: -0.02,
    maxWidthRatio: 0.64,
    textContainer: {
      bg: 'rgba(252, 251, 248, 0.82)',
      px: 18,
      py: 16,
      radius: 16,
    },
    sourcePos: { xRatio: 0, yRatio: 0.29, align: 'center' },
    buildDecorations: (_w, h, accent) => [
      mkOrn('nat3-d', 'lin-triple-dots', 0, h * 0.22, accent, 0.75),
    ],
  },
];

/** Deterministic seeded pseudo-random helper so regeneration is reproducible & testable */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(arr: T[], seed: number): T[] {
  const rng = mulberry32(seed);
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Pick 6 genuinely diverse recipes ensuring distinct layout/font/style families.
 * When a specific style is selected, prioritize recipes in that style first (up to 3),
 * then complement with 3 distinct harmonizing families so all 6 remain visibly different.
 */
function selectSixRecipes(styleId: AutoDesignStyleId, seed: number): VariationRecipe[] {
  const families: Exclude<AutoDesignStyleId, 'auto'>[] = [
    'editorial',
    'minimal',
    'islamic',
    'cinematic',
    'calligraphy',
    'warm-nature',
  ];

  const orderedFamilies =
    styleId === 'auto'
      ? shuffleWithSeed(families, seed + 17)
      : [styleId, ...shuffleWithSeed(families.filter((f) => f !== styleId), seed + 31)];

  const chosen: VariationRecipe[] = [];
  const usedIds = new Set<string>();
  const usedFonts = new Set<string>();
  const usedLayouts = new Set<string>();

  if (styleId === 'auto') {
    // Exactly 1 from each of the 6 style families -> guaranteed maximum diversity!
    for (const fam of orderedFamilies) {
      const pool = shuffleWithSeed(
        VARIATION_RECIPES.filter((r) => r.styleGroup === fam),
        seed + fam.length * 97
      );
      const pick =
        pool.find((r) => !usedFonts.has(r.primaryFont) && !usedLayouts.has(r.layoutKind)) ||
        pool.find((r) => !usedLayouts.has(r.layoutKind)) ||
        pool.find((r) => !usedIds.has(r.id)) ||
        pool[0];
      if (pick) {
        chosen.push(pick);
        usedIds.add(pick.id);
        usedFonts.add(pick.primaryFont);
        usedLayouts.add(pick.layoutKind);
      }
    }
  } else {
    // Start with all 3 recipes from the requested style family
    const preferred = shuffleWithSeed(
      VARIATION_RECIPES.filter((r) => r.styleGroup === styleId),
      seed + 11
    );
    for (const pick of preferred) {
      if (chosen.length >= 3) break;
      chosen.push(pick);
      usedIds.add(pick.id);
      usedFonts.add(pick.primaryFont);
      usedLayouts.add(pick.layoutKind);
    }
    // Fill remaining 3 slots from different other families with fresh fonts & layouts
    for (const fam of orderedFamilies.slice(1)) {
      if (chosen.length >= 6) break;
      const pool = shuffleWithSeed(
        VARIATION_RECIPES.filter((r) => r.styleGroup === fam && !usedIds.has(r.id)),
        seed + fam.length * 53
      );
      const pick =
        pool.find((r) => !usedFonts.has(r.primaryFont) && !usedLayouts.has(r.layoutKind)) ||
        pool.find((r) => !usedFonts.has(r.primaryFont)) ||
        pool[0];
      if (pick) {
        chosen.push(pick);
        usedIds.add(pick.id);
        usedFonts.add(pick.primaryFont);
        usedLayouts.add(pick.layoutKind);
      }
    }
  }

  return chosen.slice(0, 6);
}

export interface GenerateDesignInput {
  text: string;
  sourceLabel?: string;
  ratio: CanvasRatio;
  styleId?: AutoDesignStyleId;
  seed?: number;
}

/**
 * Generates 6 distinct, print-ready Arabic design variations purely locally
 * (zero external AI calls). Automatically analyzes message length and diacritics
 * to tune font sizes, balanced line breaks, line heights, and placement.
 */
export function generateDesignVariations(input: GenerateDesignInput): DesignVariation[] {
  const fallback = 'الهدوءُ نعمةٌ، والكلمةُ الطيبةُ أثرٌ لا يزول.';
  const analysis = analyzeArabicMessage(input.text?.trim() ? input.text : fallback);
  const ratio = input.ratio || '9/16';
  const artboard = getLogicalArtboardSize(ratio);
  const styleId = input.styleId || 'auto';
  const seed = input.seed ?? 1;
  const sourceClean = (input.sourceLabel || '').trim();

  const recipes = selectSixRecipes(styleId, seed);

  return recipes.map((recipe, idx) => {
    const uid = `auto-${recipe.id}-${seed}-${idx}`;
    const maxW = Math.round(artboard.width * (recipe.maxWidthRatio ?? 0.68));
    const maxH = Math.round(
      artboard.height * (analysis.tier === 'very-long' ? 0.54 : analysis.tier === 'long' ? 0.46 : 0.38)
    );

    const wrappedText =
      analysis.tier === 'short'
        ? analysis.cleanText
        : smartWrapArabicText(analysis.cleanText, analysis.recommendedLineChars);

    const lineHeight =
      recipe.primaryFont === 'Aref Ruqaa' || recipe.primaryFont === 'Scheherazade New'
        ? Math.max(1.9, analysis.recommendedLineHeight)
        : analysis.recommendedLineHeight;

    const fontSize = computeAutoFontSize(wrappedText, maxW, maxH, {
      lineHeight,
      minSize: 15,
      maxSize:
        recipe.primaryFont === 'Aref Ruqaa' || recipe.primaryFont === 'Scheherazade New'
          ? 34
          : analysis.tier === 'short'
          ? 32
          : 28,
      hasDiacritics: analysis.hasDiacritics,
    });

    const decorations = recipe.buildDecorations(
      artboard.width,
      artboard.height,
      recipe.palette[2],
      recipe.palette[1]
    ).map((d, di) => ({ ...d, id: `${uid}-dec-${di}` }));

    const layers: StudioLayer[] = [...decorations];

    if (recipe.eyebrowText && analysis.tier !== 'very-long') {
      layers.push({
        id: `${uid}-eye`,
        type: 'text',
        name: 'عنوان علوي',
        x: Math.round(artboard.width * (recipe.textXOffsetRatio ?? 0)),
        y: Math.round(-artboard.height * (ratio === '16/9' ? 0.36 : 0.35)),
        scale: 1,
        rotation: 0,
        zIndex: 5,
        text: recipe.eyebrowText,
        fontFamily: recipe.secondaryFont,
        fontSize: ratio === '16/9' ? 11 : 12,
        fontWeight: 600,
        lineHeight: 1.4,
        letterSpacing: 0,
        color: recipe.palette[2],
        textAlign: recipe.textAlign,
        textShadow: false,
      });
    }

    layers.push({
      id: `${uid}-main`,
      type: 'text',
      name: 'النص الرئيسي',
      x: Math.round(artboard.width * (recipe.textXOffsetRatio ?? 0)),
      y: Math.round(artboard.height * recipe.textYOffsetRatio),
      scale: 1,
      rotation: 0,
      zIndex: 7,
      text: wrappedText,
      fontFamily: recipe.primaryFont,
      fontSize,
      fontWeight: recipe.primaryFont === 'Cairo' || recipe.primaryFont === 'Almarai' ? 700 : 700,
      lineHeight,
      letterSpacing: 0,
      color: recipe.palette[1],
      textAlign: recipe.textAlign,
      smartWrap: true,
      diacriticSafe: analysis.hasDiacritics || recipe.primaryFont === 'Aref Ruqaa',
      textShadow: Boolean(recipe.textShadow),
      textShadowEnabled: Boolean(recipe.textShadow),
      textShadowColor: recipe.textShadow ? 'rgba(0,0,0,0.58)' : undefined,
      textShadowBlur: recipe.textShadow ? 12 : undefined,
      textShadowY: recipe.textShadow ? 3 : undefined,
      textBgColor: recipe.textContainer?.bg,
      textBgPaddingX: recipe.textContainer?.px,
      textBgPaddingY: recipe.textContainer?.py,
      textBgRadius: recipe.textContainer?.radius,
    });

    if (sourceClean) {
      const sp = recipe.sourcePos || { xRatio: 0, yRatio: 0.28, align: 'center' };
      layers.push({
        id: `${uid}-src`,
        type: 'text',
        name: 'المصدر',
        x: Math.round(artboard.width * sp.xRatio),
        y: Math.round(artboard.height * sp.yRatio),
        scale: 1,
        rotation: 0,
        zIndex: 6,
        text: sourceClean,
        fontFamily: recipe.secondaryFont,
        fontSize: ratio === '16/9' ? 12 : 13,
        fontWeight: 500,
        lineHeight: 1.4,
        letterSpacing: 0,
        color: recipe.palette[2],
        textAlign: sp.align,
        textShadow: Boolean(recipe.textShadow),
        textShadowEnabled: Boolean(recipe.textShadow),
        textShadowColor: recipe.textShadow ? 'rgba(0,0,0,0.5)' : undefined,
        textShadowBlur: recipe.textShadow ? 8 : undefined,
      });
    }

    const template: StudioTemplate = {
      id: uid,
      name: recipe.name,
      subtitle: recipe.styleTag,
      ratio,
      supportedRatios: [ratio],
      primaryFont: recipe.primaryFont,
      palette: recipe.palette,
      backdropType: recipe.backdropType,
      backdropValue: recipe.backdropValue,
      backdropBaseColor: recipe.backdropBaseColor,
      bgDim: recipe.bgDim ?? 0,
      bgBlur: 0,
      bgOverlayColor: recipe.bgOverlayColor,
      bgOverlayOpacity: recipe.bgOverlayOpacity,
      bgNoise: recipe.bgNoise,
      bgVignette: recipe.bgVignette,
      layers,
    };

    return {
      id: uid,
      name: recipe.name,
      styleTag: recipe.styleTag,
      styleGroup: recipe.styleGroup,
      layoutKind: recipe.layoutKind,
      primaryFont: recipe.primaryFont,
      palette: recipe.palette,
      template,
      analysis,
    };
  });
}
