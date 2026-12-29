import { SocialPlatform } from '../types';

export interface SwatchOption {
  value: string;
  label: string;
}

export const COLOR_SWATCHES_EXTENDED: SwatchOption[] = [
  { value: '#1B1917', label: 'حبر فحمي' },
  { value: '#2C251F', label: 'إسبريسو' },
  { value: '#4A433A', label: 'بني رمادي' },
  { value: '#5C554B', label: 'حجر دافئ' },
  { value: '#8B7355', label: 'برونز ناعم' },
  { value: '#9A7B4F', label: 'برونز معتّق' },
  { value: '#B89A68', label: 'ذهبي مطفأ' },
  { value: '#C9AE86', label: 'شامبين ذهبي' },
  { value: '#E4DED2', label: 'كتان فاتح' },
  { value: '#F5EFE4', label: 'ورق دافئ' },
  { value: '#F9F7F2', label: 'عاجي صافي' },
  { value: '#FFFFFF', label: 'أبيض ناصع' },
  { value: '#3E5245', label: 'زيتوني داكن' },
  { value: '#6A7A68', label: 'مريمي هادئ' },
  { value: '#1F3044', label: 'أزرق ليلي' },
  { value: '#4E6278', label: 'أزرق رمادي' },
  { value: '#7A2E2B', label: 'عنابي ختم' },
  { value: '#9F332E', label: 'قرمزي دافئ' },
];

export const SOLID_BACKDROPS: SwatchOption[] = [
  { value: '#FCFBF8', label: 'عاجي فاتح' },
  { value: '#F2EEE5', label: 'ورق طبيعي' },
  { value: '#E5DDD0', label: 'رملي ناعم' },
  { value: '#D8CEBD', label: 'كتان معتّق' },
  { value: '#DDE3D9', label: 'مريمي هادئ' },
  { value: '#C8D1C4', label: 'زيتوني باهت' },
  { value: '#3E4C3E', label: 'غابي عميق' },
  { value: '#1D2939', label: 'أزرق ليلي' },
  { value: '#2F2620', label: 'بني ورقي' },
  { value: '#242322', label: 'رمادي ليلي' },
  { value: '#141210', label: 'فحمي فاخر' },
  { value: '#0B0A09', label: 'أسود مخملي' },
];

export const RADIAL_BACKDROPS = [
  {
    id: 'rad-ivory-glow',
    label: 'إشراقة عاجية',
    value: 'radial-gradient(circle at 50% 35%, #FFFEFB 0%, #EFE9DC 68%, #DFD5C2 100%)',
    recommendedTextColor: '#1B1917',
  },
  {
    id: 'rad-warm-sand',
    label: 'دفء رملي',
    value: 'radial-gradient(circle at 50% 30%, #F4ECE0 0%, #DFCFBA 65%, #C9B599 100%)',
    recommendedTextColor: '#1F1A15',
  },
  {
    id: 'rad-sage-halo',
    label: 'هالة زيتونية',
    value: 'radial-gradient(circle at 50% 40%, #EFF2EC 0%, #D5DDD0 65%, #BCC8B6 100%)',
    recommendedTextColor: '#1D241E',
  },
  {
    id: 'rad-obsidian-spot',
    label: 'ضوء فحمي',
    value: 'radial-gradient(circle at 50% 35%, #342E28 0%, #171411 65%, #0A0908 100%)',
    recommendedTextColor: '#F5EFE4',
  },
  {
    id: 'rad-midnight-aura',
    label: 'ليلي عميق',
    value: 'radial-gradient(circle at 50% 30%, #2B3D54 0%, #16202E 62%, #0C121B 100%)',
    recommendedTextColor: '#F4F1EA',
  },
  {
    id: 'rad-gold-dusk',
    label: 'غسق ذهبي',
    value: 'radial-gradient(circle at 50% 32%, #5A462F 0%, #281F16 62%, #120E0A 100%)',
    recommendedTextColor: '#F5EFE4',
  },
];

export interface TexturePreset {
  id: string;
  label: string;
  baseColor: string;
  cssBackgroundImage: string;
  backgroundSize?: string;
  recommendedTextColor: string;
}

const enc = (svg: string) =>
  `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

export const PAPER_TEXTURES: TexturePreset[] = [
  {
    id: 'tex-cotton-ivory',
    label: 'ورق قطني عاجي',
    baseColor: '#F7F3EA',
    recommendedTextColor: '#1B1917',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='p'><feTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='220' height='220' filter='url(%23p)' opacity='0.10'/></svg>`
    ),
    backgroundSize: '220px 220px',
  },
  {
    id: 'tex-parchment-warm',
    label: 'رقّ قديم دافئ',
    baseColor: '#E8DEC9',
    recommendedTextColor: '#241C14',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='r'><feTurbulence type='fractalNoise' baseFrequency='0.04 0.14' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='240' height='240' filter='url(%23r)' opacity='0.14'/></svg>`
    ),
    backgroundSize: '240px 240px',
  },
  {
    id: 'tex-linen-fine',
    label: 'كتان منسوج',
    baseColor: '#EFECE3',
    recommendedTextColor: '#1B1917',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><path d='M0 4h16M0 12h16M4 0v16M12 0v16' stroke='#8A7960' stroke-opacity='0.11' stroke-width='0.7'/></svg>`
    ),
    backgroundSize: '16px 16px',
  },
  {
    id: 'tex-olive-grain',
    label: 'حبيبات زيتونية',
    baseColor: '#DCE2D7',
    recommendedTextColor: '#1D241E',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='180' height='180' filter='url(%23g)' opacity='0.12'/></svg>`
    ),
    backgroundSize: '180px 180px',
  },
  {
    id: 'tex-obsidian-noise',
    label: 'نسيج فحمي ناعم',
    baseColor: '#181614',
    recommendedTextColor: '#F5EFE4',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='d'><feTurbulence type='fractalNoise' baseFrequency='0.92' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='180' height='180' filter='url(%23d)' opacity='0.11'/></svg>`
    ),
    backgroundSize: '180px 180px',
  },
  {
    id: 'tex-midnight-grain',
    label: 'حبر ليلي محبّب',
    baseColor: '#15202E',
    recommendedTextColor: '#F5EFE4',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='m'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='180' height='180' filter='url(%23m)' opacity='0.12'/></svg>`
    ),
    backgroundSize: '180px 180px',
  },
];

export const ELEGANT_PATTERNS: TexturePreset[] = [
  {
    id: 'pat-star-8',
    label: 'نجمة ثمانية',
    baseColor: '#F5F0E6',
    recommendedTextColor: '#1B1917',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' fill='none' stroke='#A58A5D' stroke-opacity='0.22' stroke-width='1'><rect x='18' y='18' width='28' height='28'/><rect x='18' y='18' width='28' height='28' transform='rotate(45 32 32)'/><circle cx='32' cy='32' r='4'/></svg>`
    ),
    backgroundSize: '64px 64px',
  },
  {
    id: 'pat-arch-lattice',
    label: 'أقواس أندلسية',
    baseColor: '#F1ECE1',
    recommendedTextColor: '#1B1917',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' fill='none' stroke='#9A7B4F' stroke-opacity='0.20' stroke-width='1'><path d='M0 60V30a30 30 0 0 1 60 0v30'/><path d='M10 60V32a20 20 0 0 1 40 0v28'/></svg>`
    ),
    backgroundSize: '60px 60px',
  },
  {
    id: 'pat-diamond-grid',
    label: 'معينات ذهبية',
    baseColor: '#191614',
    recommendedTextColor: '#F5EFE4',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' fill='none' stroke='#C9AE86' stroke-opacity='0.18' stroke-width='0.9'><path d='M24 0L48 24L24 48L0 24Z'/><circle cx='24' cy='24' r='3'/></svg>`
    ),
    backgroundSize: '48px 48px',
  },
  {
    id: 'pat-geo-rosette',
    label: 'زخرفة هندسية',
    baseColor: '#172230',
    recommendedTextColor: '#F5EFE4',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72' fill='none' stroke='#C9AE86' stroke-opacity='0.17' stroke-width='0.9'><circle cx='36' cy='36' r='22'/><path d='M36 0v72M0 36h72' stroke-opacity='0.08'/><rect x='22' y='22' width='28' height='28' transform='rotate(45 36 36)'/></svg>`
    ),
    backgroundSize: '72px 72px',
  },
  {
    id: 'pat-notebook-dots',
    label: 'نقاط دقيقة',
    baseColor: '#FAF8F3',
    recommendedTextColor: '#1B1917',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><circle cx='11' cy='11' r='1.1' fill='#A58A5D' fill-opacity='0.28'/></svg>`
    ),
    backgroundSize: '22px 22px',
  },
  {
    id: 'pat-fine-lines',
    label: 'خطوط مائلة',
    baseColor: '#EAE4D8',
    recommendedTextColor: '#1B1917',
    cssBackgroundImage: enc(
      `<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20'><path d='M0 20L20 0M-5 5L5 -5M15 25L25 15' stroke='#9A7B4F' stroke-opacity='0.15' stroke-width='0.8'/></svg>`
    ),
    backgroundSize: '20px 20px',
  },
];

export type OrnamentCategory =
  | 'ornament'
  | 'geometric'
  | 'frame'
  | 'line'
  | 'botanical'
  | 'overlay';

export interface OrnamentAsset {
  id: string;
  label: string;
  category: OrnamentCategory;
  width: number;
  height: number;
  viewBox: string;
  /** Raw SVG body using currentColor */
  body: string;
}

export const ORNAMENT_CATEGORY_LABELS: Record<OrnamentCategory, string> = {
  ornament: 'زخارف عربية',
  geometric: 'هندسة إسلامية',
  frame: 'إطارات',
  line: 'فواصل وخطوط',
  botanical: 'نباتات',
  overlay: 'لمسات شفافة',
};

export const STUDIO_ORNAMENTS: OrnamentAsset[] = [
  // Arabic ornaments
  {
    id: 'orn-crescent-finial',
    label: 'تاج هلالي',
    category: 'ornament',
    width: 140,
    height: 44,
    viewBox: '0 0 140 44',
    body: `<path d='M8 22h42M90 22h42' stroke='currentColor' stroke-width='1.5' stroke-linecap='round'/><path d='M70 6l5 10 11 6-11 6-5 10-5-10-11-6 11-6z' fill='none' stroke='currentColor' stroke-width='1.5'/><circle cx='70' cy='22' r='3' fill='currentColor'/>`,
  },
  {
    id: 'orn-basmala-flourish',
    label: 'فاصل عربي فاخر',
    category: 'ornament',
    width: 180,
    height: 34,
    viewBox: '0 0 180 34',
    body: `<path d='M10 17h48c8 0 10-10 18-10s10 10 14 10 6-10 14-10 10 10 18 10h48' fill='none' stroke='currentColor' stroke-width='1.5' stroke-linecap='round'/><circle cx='90' cy='17' r='3.5' fill='currentColor'/><circle cx='58' cy='17' r='1.8' fill='currentColor'/><circle cx='122' cy='17' r='1.8' fill='currentColor'/>`,
  },
  {
    id: 'orn-corner-flourish',
    label: 'ركن أندلسي',
    category: 'ornament',
    width: 90,
    height: 90,
    viewBox: '0 0 90 90',
    body: `<path d='M8 82V22C8 14 14 8 22 8h60' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'/><path d='M18 72V28c0-5 5-10 10-10h44' fill='none' stroke='currentColor' stroke-width='1' stroke-opacity='0.65'/><circle cx='20' cy='20' r='3' fill='currentColor'/>`,
  },
  {
    id: 'orn-arabesque-drop',
    label: 'قطرة أرابيسك',
    category: 'ornament',
    width: 64,
    height: 82,
    viewBox: '0 0 64 82',
    body: `<path d='M32 6C20 26 10 38 10 52a22 22 0 0 0 44 0C54 38 44 26 32 6z' fill='none' stroke='currentColor' stroke-width='1.8'/><path d='M32 22c-6 11-12 18-12 28a12 12 0 0 0 24 0c0-10-6-17-12-28z' fill='none' stroke='currentColor' stroke-width='1' stroke-opacity='0.6'/><circle cx='32' cy='50' r='3.5' fill='currentColor'/>`,
  },

  // Islamic geometric patterns
  {
    id: 'geo-octagram',
    label: 'نجمة ثمانية',
    category: 'geometric',
    width: 96,
    height: 96,
    viewBox: '0 0 96 96',
    body: `<rect x='22' y='22' width='52' height='52' fill='none' stroke='currentColor' stroke-width='1.8'/><rect x='22' y='22' width='52' height='52' transform='rotate(45 48 48)' fill='none' stroke='currentColor' stroke-width='1.8'/><circle cx='48' cy='48' r='11' fill='none' stroke='currentColor' stroke-width='1.2'/><circle cx='48' cy='48' r='3.5' fill='currentColor'/>`,
  },
  {
    id: 'geo-rosette-12',
    label: 'وردة هندسية',
    category: 'geometric',
    width: 100,
    height: 100,
    viewBox: '0 0 100 100',
    body: `<circle cx='50' cy='50' r='42' fill='none' stroke='currentColor' stroke-width='1.4'/><polygon points='50,12 88,50 50,88 12,50' fill='none' stroke='currentColor' stroke-width='1.4'/><polygon points='50,12 88,50 50,88 12,50' transform='rotate(30 50 50)' fill='none' stroke='currentColor' stroke-width='1.1' stroke-opacity='0.7'/><polygon points='50,12 88,50 50,88 12,50' transform='rotate(60 50 50)' fill='none' stroke='currentColor' stroke-width='1.1' stroke-opacity='0.7'/>`,
  },
  {
    id: 'geo-mihrab-arch',
    label: 'قوس محراب',
    category: 'geometric',
    width: 160,
    height: 220,
    viewBox: '0 0 160 220',
    body: `<path d='M16 208V84C16 48 46 26 80 10c34 16 64 38 64 74v124z' fill='none' stroke='currentColor' stroke-width='1.8'/><path d='M26 198V88C26 57 50 38 80 24c30 14 54 33 54 64v110z' fill='none' stroke='currentColor' stroke-width='0.9' stroke-opacity='0.55'/>`,
  },

  // Decorative frames
  {
    id: 'frm-double-rect',
    label: 'إطار مزدوج كلاسيكي',
    category: 'frame',
    width: 240,
    height: 300,
    viewBox: '0 0 240 300',
    body: `<rect x='8' y='8' width='224' height='284' rx='6' fill='none' stroke='currentColor' stroke-width='1.8'/><rect x='17' y='17' width='206' height='266' rx='3' fill='none' stroke='currentColor' stroke-width='0.9' stroke-opacity='0.65'/><circle cx='17' cy='17' r='3' fill='currentColor'/><circle cx='223' cy='17' r='3' fill='currentColor'/><circle cx='17' cy='283' r='3' fill='currentColor'/><circle cx='223' cy='283' r='3' fill='currentColor'/>`,
  },
  {
    id: 'frm-notched-corners',
    label: 'إطار بزوايا مشطوفة',
    category: 'frame',
    width: 240,
    height: 260,
    viewBox: '0 0 240 260',
    body: `<polygon points='26,10 214,10 230,26 230,234 214,250 26,250 10,234 10,26' fill='none' stroke='currentColor' stroke-width='1.8'/>`,
  },
  {
    id: 'frm-oval-seal',
    label: 'ختم بيضاوي',
    category: 'frame',
    width: 190,
    height: 240,
    viewBox: '0 0 190 240',
    body: `<ellipse cx='95' cy='120' rx='84' ry='108' fill='none' stroke='currentColor' stroke-width='1.8'/><ellipse cx='95' cy='120' rx='75' ry='99' fill='none' stroke='currentColor' stroke-width='0.9' stroke-dasharray='4 4'/>`,
  },

  // Minimal lines
  {
    id: 'lin-diamond-rule',
    label: 'خط بماسة وسطى',
    category: 'line',
    width: 180,
    height: 20,
    viewBox: '0 0 180 20',
    body: `<path d='M6 10h74M100 10h74' stroke='currentColor' stroke-width='1.6' stroke-linecap='round'/><polygon points='90,4 97,10 90,16 83,10' fill='currentColor'/>`,
  },
  {
    id: 'lin-tapered-fine',
    label: 'خط متدرج رفيع',
    category: 'line',
    width: 170,
    height: 12,
    viewBox: '0 0 170 12',
    body: `<path d='M6 6h158' stroke='currentColor' stroke-width='1.4' stroke-linecap='round'/><circle cx='6' cy='6' r='2.5' fill='currentColor'/><circle cx='164' cy='6' r='2.5' fill='currentColor'/>`,
  },
  {
    id: 'lin-triple-dots',
    label: 'نقاط فاصلة أنيقة',
    category: 'line',
    width: 110,
    height: 18,
    viewBox: '0 0 110 18',
    body: `<circle cx='32' cy='9' r='2.5' fill='currentColor' fill-opacity='0.55'/><circle cx='55' cy='9' r='4' fill='currentColor'/><circle cx='78' cy='9' r='2.5' fill='currentColor' fill-opacity='0.55'/>`,
  },

  // Botanical elements
  {
    id: 'bot-olive-branch',
    label: 'غصن زيتون',
    category: 'botanical',
    width: 150,
    height: 58,
    viewBox: '0 0 150 58',
    body: `<path d='M14 40C48 24 98 20 136 28' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linecap='round'/><path d='M42 30c-4-12 6-20 16-18-2 10-8 16-16 18zM66 25c-2-12 8-18 18-15-4 9-10 14-18 15zM94 23c0-11 10-16 20-12-5 8-12 12-20 12zM58 29c2 12 12 18 22 14-5-9-12-13-22-14zM88 26c3 11 12 16 22 12-5-8-12-11-22-12z' fill='none' stroke='currentColor' stroke-width='1.3'/>`,
  },
  {
    id: 'bot-minimal-leaf',
    label: 'ورقة بسيطة',
    category: 'botanical',
    width: 66,
    height: 92,
    viewBox: '0 0 66 92',
    body: `<path d='M33 84V14' stroke='currentColor' stroke-width='1.4' stroke-linecap='round'/><path d='M33 12C14 26 10 52 33 74 56 52 52 26 33 12z' fill='none' stroke='currentColor' stroke-width='1.6'/><path d='M33 34l-11 10M33 34l11 10M33 52l-9 8M33 52l9 8' stroke='currentColor' stroke-width='1' stroke-opacity='0.6'/>`,
  },
  {
    id: 'bot-palm-silhouette',
    label: 'سعفة نخل ناعمة',
    category: 'botanical',
    width: 110,
    height: 110,
    viewBox: '0 0 110 110',
    body: `<path d='M16 98C36 66 64 38 96 14' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'/><path d='M42 64L20 48M54 52L34 32M68 40L52 18M48 60L74 68M62 46L88 52M76 32L98 34' stroke='currentColor' stroke-width='1.3' stroke-linecap='round'/>`,
  },

  // Transparent aesthetic overlays
  {
    id: 'ovl-light-wash',
    label: 'طبقة عاجية شفافة',
    category: 'overlay',
    width: 240,
    height: 180,
    viewBox: '0 0 240 180',
    body: `<rect x='0' y='0' width='240' height='180' rx='18' fill='currentColor' fill-opacity='0.14'/>`,
  },
  {
    id: 'ovl-soft-halo',
    label: 'هالة دائرية شفافة',
    category: 'overlay',
    width: 200,
    height: 200,
    viewBox: '0 0 200 200',
    body: `<circle cx='100' cy='100' r='92' fill='currentColor' fill-opacity='0.11'/><circle cx='100' cy='100' r='64' fill='currentColor' fill-opacity='0.09'/>`,
  },
];

export const SOCIAL_PLATFORMS: {
  id: SocialPlatform;
  label: string;
  prefix: string;
}[] = [
  { id: 'instagram', label: 'إنستغرام', prefix: '@' },
  { id: 'x', label: 'إكس (تويتر)', prefix: '@' },
  { id: 'tiktok', label: 'تيك توك', prefix: '@' },
  { id: 'youtube', label: 'يوتيوب', prefix: '@' },
  { id: 'telegram', label: 'تيليجرام', prefix: '@' },
  { id: 'snapchat', label: 'سناب شات', prefix: '@' },
  { id: 'website', label: 'موقع إلكتروني', prefix: '' },
];

export interface TextEffectPreset {
  id: string;
  label: string;
  patch: {
    textShadowEnabled: boolean;
    textShadowColor?: string;
    textShadowBlur?: number;
    textShadowX?: number;
    textShadowY?: number;
    textOutlineWidth: number;
    textOutlineColor?: string;
    textBgColor: string;
    textBgPaddingX?: number;
    textBgPaddingY?: number;
    textBgRadius?: number;
  };
}

export const TEXT_EFFECT_PRESETS: TextEffectPreset[] = [
  {
    id: 'fx-clean',
    label: 'نظيف بلا تأثيرات',
    patch: {
      textShadowEnabled: false,
      textOutlineWidth: 0,
      textBgColor: 'transparent',
    },
  },
  {
    id: 'fx-soft-shadow',
    label: 'ظل ناعم دافئ',
    patch: {
      textShadowEnabled: true,
      textShadowColor: 'rgba(18, 15, 11, 0.55)',
      textShadowBlur: 14,
      textShadowX: 0,
      textShadowY: 4,
      textOutlineWidth: 0,
      textBgColor: 'transparent',
    },
  },
  {
    id: 'fx-brass-outline',
    label: 'حدّ برونزي رفيع',
    patch: {
      textShadowEnabled: false,
      textOutlineWidth: 1.5,
      textOutlineColor: '#9A7B4F',
      textBgColor: 'transparent',
    },
  },
  {
    id: 'fx-ivory-box',
    label: 'حاوية عاجية مستديرة',
    patch: {
      textShadowEnabled: false,
      textOutlineWidth: 0,
      textBgColor: 'rgba(252, 251, 248, 0.88)',
      textBgPaddingX: 16,
      textBgPaddingY: 12,
      textBgRadius: 14,
    },
  },
  {
    id: 'fx-obsidian-pill',
    label: 'حاوية فحمية هادئة',
    patch: {
      textShadowEnabled: false,
      textOutlineWidth: 0,
      textBgColor: 'rgba(24, 21, 18, 0.78)',
      textBgPaddingX: 16,
      textBgPaddingY: 12,
      textBgRadius: 16,
    },
  },
  {
    id: 'fx-crisp-lift',
    label: 'بروز قراءة عالٍ',
    patch: {
      textShadowEnabled: true,
      textShadowColor: 'rgba(0, 0, 0, 0.72)',
      textShadowBlur: 6,
      textShadowX: 0,
      textShadowY: 2,
      textOutlineWidth: 1,
      textOutlineColor: 'rgba(0, 0, 0, 0.35)',
      textBgColor: 'transparent',
    },
  },
];
