import { QuoteCategory, QuoteItem, StudioBackdrop } from '../types';
import { resolveAssetPath } from '../utils/media';

export const CATEGORIES: ('الكل' | QuoteCategory)[] = [
  'الكل',
  'تفاؤل',
  'طمأنينة',
  'نجاح',
  'أدعية',
  'حكم',
];

const CATEGORY_ROTATION: QuoteCategory[] = [
  'أدعية',
  'تفاؤل',
  'طمأنينة',
  'نجاح',
  'حكم',
];

const CATEGORY_TITLES: Record<QuoteCategory, string[]> = {
  'أدعية': [
    'دعاء السكينة وبداية اليوم',
    'رجاء الخير والبركة',
    'مناجاة في أوقات الهدوء',
    'دعاء تيسير الأمور',
    'فتح أبواب الفرج',
    'حسن التوكل على الله',
    'دعاء الطمأنينة والرضا',
    'ذكر يشرح الصدر',
    'نفحة إيمانية صباحية',
  ],
  'تفاؤل': [
    'إشراقة أمل جديدة',
    'نور الغد القادم',
    'خطوة نحو الفرح',
    'ابتسامة لبداية مختلفة',
    'الأمل لا يغيب',
    'بشائر الخير قريبة',
    'طاقة إيجابية ليومك',
    'أفق واسع من الفرص',
    'ثقة بالقادم الأجمل',
  ],
  'طمأنينة': [
    'راحة البال وسكون النفس',
    'هدوء يلامس القلب',
    'تأمل في لحظة صفاء',
    'سلام داخلي متجدد',
    'الرضا مفتاح السكينة',
    'استراحة من صخب الحياة',
    'يقين يبدد القلق',
    'سكينة المساء والصباح',
    'توازن الروح والقلب',
  ],
  'نجاح': [
    'إصرار يصنع الفارق',
    'خطوات واثقة للقمة',
    'استمرارية تصنع المجد',
    'شغف العمل والإتقان',
    'بداية صغيرة وإنجاز كبير',
    'تحدي الذات كل يوم',
    'رؤية واضحة للهدف',
    'قوة الانضباط اليومي',
    'إنجاز يبدأ بفكرة',
  ],
  'حكم': [
    'حكمة من تجارب الحياة',
    'كلمة موجزة بمعنى عميق',
    'بصيرة تنير الطريق',
    'تأمل في قيمة الوقت',
    'أثر الكلمة الطيبة',
    'درس في الصبر والحكمة',
    'ميزان الفكر السليم',
    'قيمة الهدوء عند القرار',
  ],
};

export const QUOTES_DATA: QuoteItem[] = Array.from({ length: 44 }, (_, idx) => {
  const num = idx + 1;
  const category = CATEGORY_ROTATION[idx % CATEGORY_ROTATION.length];
  const titles = CATEGORY_TITLES[category];
  const title = titles[Math.floor(idx / CATEGORY_ROTATION.length) % titles.length];

  return {
    id: `quote-${num}`,
    index: idx,
    src: resolveAssetPath(`images/${num}.jpg`),
    category,
    title,
  };
});

export const STUDIO_GRADIENTS: StudioBackdrop[] = [
  {
    id: 'grad-obsidian',
    label: 'ليل فاخر',
    type: 'gradient',
    value: 'linear-gradient(160deg, #161513 0%, #08080A 55%, #1D1812 100%)',
  },
  {
    id: 'grad-gold-dusk',
    label: 'شفق ذهبي',
    type: 'gradient',
    value: 'linear-gradient(145deg, #2B2115 0%, #110F0D 52%, #070709 100%)',
  },
  {
    id: 'grad-emerald-night',
    label: 'زمرد هادئ',
    type: 'gradient',
    value: 'linear-gradient(155deg, #0E1F1B 0%, #091211 55%, #06080A 100%)',
  },
  {
    id: 'grad-royal-navy',
    label: 'كحلي عميق',
    type: 'gradient',
    value: 'linear-gradient(155deg, #101829 0%, #0A0E17 58%, #07080C 100%)',
  },
  {
    id: 'grad-warm-sand',
    label: 'رمال دافئة',
    type: 'gradient',
    value: 'linear-gradient(150deg, #3A3024 0%, #211B14 55%, #120F0C 100%)',
  },
  {
    id: 'grad-crimson-plum',
    label: 'عقيق داكن',
    type: 'gradient',
    value: 'linear-gradient(155deg, #261219 0%, #140A0E 55%, #080709 100%)',
  },
];

export const ARABIC_FONTS = [
  { value: 'Tajawal', label: 'خط تجوال' },
  { value: 'Amiri', label: 'خط أميري (كلاسيكي)' },
  { value: 'Cairo', label: 'خط كايرو' },
  { value: 'Reem Kufi', label: 'خط ريم كوفي' },
  { value: 'Almarai', label: 'خط المراعي' },
  { value: 'Lalezar', label: 'خط لاله زار' },
  { value: 'Changa', label: 'خط تشانجا' },
];

export const STUDIO_COLORS = [
  { value: '#FFFFFF', label: 'أبيض صافي' },
  { value: '#D6C5AE', label: 'ذهبي دافئ' },
  { value: '#F5D061', label: 'ذهبي لامع' },
  { value: '#E5E7EB', label: 'فضي هادئ' },
  { value: '#08080A', label: 'أسود داكن' },
  { value: '#A7F3D0', label: 'نعناعي ناعم' },
  { value: '#FECACA', label: 'وردي خافت' },
];

export function getDailyQuoteIndex(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  return (date.getFullYear() * 31 + dayOfYear) % QUOTES_DATA.length;
}

export function formatArabicDates(date: Date = new Date()): {
  greeting: string;
  gregorian: string;
  hijri: string;
} {
  const hour = date.getHours();
  let greeting = 'مساء الطمأنينة';
  if (hour >= 5 && hour < 12) greeting = 'صباح التفاؤل';
  else if (hour >= 12 && hour < 18) greeting = 'طاب يومك بكل خير';

  const gregorian = date.toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  let hijri = '';
  try {
    hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    hijri = '';
  }

  return { greeting, gregorian, hijri };
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
