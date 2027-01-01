import {
  CreateSharedLetterInput,
  EnvelopeDesignId,
  FutureOpeningOption,
  LetterBackgroundId,
  LetterFontId,
  LetterPaperDesignId,
  SharedEnvelopePublic,
  SharedLetterContent,
  SharedLetterFetchResult,
  TimeCapsule,
} from '../types';

export interface EnvelopeDesignSpec {
  id: EnvelopeDesignId;
  name: string;
  subtitle: string;
  outerBg: string;
  flapBg: string;
  innerLiner: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  sealBg: string;
  sealRing: string;
  sealText: string;
  accentLine: string;
}

export const ENVELOPE_DESIGNS: readonly EnvelopeDesignSpec[] = [
  {
    id: 'ivory-brass',
    name: 'العاجي الملكي',
    subtitle: 'ورق قطني دافئ بختم قرمزي وإطار نحاسي',
    outerBg: '#F9F4EA',
    flapBg: '#F1E8D7',
    innerLiner: '#E7DCC6',
    borderColor: '#CBB896',
    textColor: '#231D16',
    mutedColor: '#6E6150',
    sealBg: '#8F2D29',
    sealRing: '#D7B98A',
    sealText: '#FDF7EE',
    accentLine: '#B3935E',
  },
  {
    id: 'obsidian-gold',
    name: 'الأسود والذهبي',
    subtitle: 'مغلف مخملي داكن بختم ذهبي لامع',
    outerBg: '#171512',
    flapBg: '#221E19',
    innerLiner: '#2B251D',
    borderColor: '#7A633C',
    textColor: '#F5EFE3',
    mutedColor: '#C2B49A',
    sealBg: '#B89452',
    sealRing: '#EAD5A4',
    sealText: '#17140F',
    accentLine: '#C9A86A',
  },
  {
    id: 'olive-botanical',
    name: 'الأخضر الزيتوني',
    subtitle: 'درجة نباتية هادئة مع ختم برونزي دافئ',
    outerBg: '#EEF2E7',
    flapBg: '#E2E9D7',
    innerLiner: '#D3DEC4',
    borderColor: '#98A885',
    textColor: '#1E271A',
    mutedColor: '#56644E',
    sealBg: '#465B38',
    sealRing: '#C2CEB0',
    sealText: '#F6F9F1',
    accentLine: '#637B52',
  },
  {
    id: 'midnight-star',
    name: 'الأزرق الليلي',
    subtitle: 'سكون ليلي عميق ولمسة فضية هادئة',
    outerBg: '#121A2A',
    flapBg: '#1A2438',
    innerLiner: '#22304A',
    borderColor: '#4E678F',
    textColor: '#EEF2F8',
    mutedColor: '#AEBBD2',
    sealBg: '#6F93C2',
    sealRing: '#C7DAEE',
    sealText: '#0E1522',
    accentLine: '#84A8D6',
  },
  {
    id: 'parchment-ink',
    name: 'المخطوطة التراثية',
    subtitle: 'ورق رق عتيق بطابع المراسلات الكلاسيكية',
    outerBg: '#EFE2CE',
    flapBg: '#E4D3B8',
    innerLiner: '#D7C1A0',
    borderColor: '#AE8E67',
    textColor: '#2E2014',
    mutedColor: '#6D533C',
    sealBg: '#7A4F2C',
    sealRing: '#D5B58B',
    sealText: '#FBF5EC',
    accentLine: '#8E623C',
  },
  {
    id: 'rose-linen',
    name: 'الندى الوردي',
    subtitle: 'كتان ناعم دافئ للرسائل المفعمة بالود',
    outerBg: '#F8EEEC',
    flapBg: '#F1E1DE',
    innerLiner: '#E7CFCB',
    borderColor: '#CCA7A1',
    textColor: '#2D1E1D',
    mutedColor: '#745653',
    sealBg: '#9B5B56',
    sealRing: '#E8CAC4',
    sealText: '#FDF7F6',
    accentLine: '#B47972',
  },
] as const;

export interface LetterPaperDesignSpec {
  id: LetterPaperDesignId;
  name: string;
  description: string;
}

export const LETTER_PAPER_DESIGNS: readonly LetterPaperDesignSpec[] = [
  { id: 'classic-framed', name: 'كلاسيكي مؤطّر', description: 'إطار رفيع مزدوج وترويسة هادئة' },
  { id: 'editorial-minimal', name: 'تحريري بسيط', description: 'مساحة نقية تركز على جمال الحرف' },
  { id: 'manuscript-ornate', name: 'مخطوطة مزخرفة', description: 'زوايا زخرفية عربية وفواصل أنيقة' },
  { id: 'velvet-night', name: 'مخملي ليلي', description: 'ورق داكن بنقش ذهبي دافئ' },
  { id: 'botanical-calm', name: 'نباتي هادئ', description: 'إطار رقيق مستوحى من غصن الزيتون' },
] as const;

export interface LetterBackgroundSpec {
  id: LetterBackgroundId;
  name: string;
  pageBg: string;
  paperBg: string;
  paperBorder: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  isDark: boolean;
}

export const LETTER_BACKGROUNDS: readonly LetterBackgroundSpec[] = [
  {
    id: 'alabaster',
    name: 'عاج دافئ',
    pageBg: 'radial-gradient(circle at 50% 20%, #FBF8F1 0%, #EFEAE0 100%)',
    paperBg: '#FCFBF7',
    paperBorder: '#DFD6C5',
    textColor: '#211E1A',
    mutedColor: '#6B6256',
    accentColor: '#9C7E4C',
    isDark: false,
  },
  {
    id: 'warm-parchment',
    name: 'ورق مخطوطة',
    pageBg: 'radial-gradient(circle at 50% 20%, #F4EBDD 0%, #E3D3BC 100%)',
    paperBg: '#F9F2E6',
    paperBorder: '#CEBA9B',
    textColor: '#2A1E14',
    mutedColor: '#6E5641',
    accentColor: '#8B5D36',
    isDark: false,
  },
  {
    id: 'sage-mist',
    name: 'ضباب الزيتون',
    pageBg: 'radial-gradient(circle at 50% 20%, #F2F5EE 0%, #DFE6D6 100%)',
    paperBg: '#FAFBF7',
    paperBorder: '#CBD5BF',
    textColor: '#1E251B',
    mutedColor: '#566450',
    accentColor: '#4F6A40',
    isDark: false,
  },
  {
    id: 'rose-dawn',
    name: 'فجر وردي',
    pageBg: 'radial-gradient(circle at 50% 20%, #FAF1EF 0%, #ECDAD6 100%)',
    paperBg: '#FDF8F7',
    paperBorder: '#DEC2BD',
    textColor: '#2D1E1D',
    mutedColor: '#755855',
    accentColor: '#9D5C57',
    isDark: false,
  },
  {
    id: 'midnight-silk',
    name: 'حرير الليل',
    pageBg: 'radial-gradient(circle at 50% 20%, #172235 0%, #0B101B 100%)',
    paperBg: '#131C2D',
    paperBorder: '#35496B',
    textColor: '#EDF2F9',
    mutedColor: '#A6B6CF',
    accentColor: '#8FB2DF',
    isDark: true,
  },
  {
    id: 'obsidian-velvet',
    name: 'مخمل داكن',
    pageBg: 'radial-gradient(circle at 50% 20%, #1B1814 0%, #0B0A08 100%)',
    paperBg: '#161411',
    paperBorder: '#574830',
    textColor: '#F5EFE5',
    mutedColor: '#BFB29B',
    accentColor: '#D6B77A',
    isDark: true,
  },
] as const;

export interface LetterFontSpec {
  id: LetterFontId;
  name: string;
  cssFamily: string;
  sample: string;
}

export const LETTER_FONTS: readonly LetterFontSpec[] = [
  { id: 'amiri', name: 'الأميري الكلاسيكي', cssFamily: "'Amiri', 'Noto Naskh Arabic', serif", sample: 'كلماتٌ تبقى في القلب' },
  { id: 'naskh', name: 'النسخ الهادئ', cssFamily: "'Noto Naskh Arabic', 'Amiri', serif", sample: 'سطورٌ صادقة إليك' },
  { id: 'scheherazade', name: 'شهرزاد الأدبي', cssFamily: "'Scheherazade New', 'Amiri', serif", sample: 'رسالة من الأعماق' },
  { id: 'markazi', name: 'المركزي الأنيق', cssFamily: "'Markazi Text', 'Amiri', serif", sample: 'ذكرى لا تُنسى' },
  { id: 'tajawal', name: 'تجوال الحديث', cssFamily: "'Tajawal', 'IBM Plex Sans Arabic', sans-serif", sample: 'بأسلوب عصري دافئ' },
  { id: 'aref-ruqaa', name: 'الرقعة اليدوي', cssFamily: "'Aref Ruqaa', 'Amiri', serif", sample: 'بخطٍّ يحمل الدفء' },
] as const;

export interface FutureOpeningPresetSpec {
  id: FutureOpeningOption;
  label: string;
  hint: string;
}

export const FUTURE_OPENING_OPTIONS: readonly FutureOpeningPresetSpec[] = [
  { id: '1-week', label: 'بعد أسبوع', hint: '7 أيام من الآن' },
  { id: '1-month', label: 'بعد شهر', hint: 'شهر واحد' },
  { id: '3-months', label: 'بعد ثلاثة أشهر', hint: 'فصل جديد' },
  { id: '6-months', label: 'بعد ستة أشهر', hint: 'نصف عام' },
  { id: '1-year', label: 'بعد سنة', hint: 'عام كامل' },
  { id: 'birthday', label: 'يوم ميلادي', hint: 'تذكير في عيد ميلادك القادم' },
  { id: 'graduation', label: 'يوم تخرجي', hint: 'لحظة الإنجاز المنتظرة' },
  { id: 'custom', label: 'تاريخ مخصص', hint: 'اختر التاريخ الذي يناسبك' },
] as const;

export function getEnvelopeDesign(id?: EnvelopeDesignId | string): EnvelopeDesignSpec {
  return ENVELOPE_DESIGNS.find((d) => d.id === id) || ENVELOPE_DESIGNS[0];
}

export function getLetterBackground(id?: LetterBackgroundId | string): LetterBackgroundSpec {
  return LETTER_BACKGROUNDS.find((b) => b.id === id) || LETTER_BACKGROUNDS[0];
}

export function getLetterFont(id?: LetterFontId | string): LetterFontSpec {
  return LETTER_FONTS.find((f) => f.id === id) || LETTER_FONTS[0];
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsClampedDateKey(base: Date, months: number): string {
  const targetMonthIndex = base.getMonth() + months;
  const candidate = new Date(base.getFullYear(), targetMonthIndex, 1);
  const lastDay = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
  const day = Math.min(base.getDate(), lastDay);
  return toDateKey(new Date(candidate.getFullYear(), candidate.getMonth(), day));
}

export function computeNextBirthdayDateKey(monthDayOrDate: string, now = new Date()): string {
  const todayKey = toDateKey(now);
  const match = monthDayOrDate.match(/(?:\d{4}-)?(\d{2})-(\d{2})/);
  if (!match) {
    return addMonthsClampedDateKey(now, 12);
  }
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return addMonthsClampedDateKey(now, 12);
  }
  let year = now.getFullYear();
  const makeKey = (yr: number) => {
    const lastDay = new Date(yr, month, 0).getDate();
    return toDateKey(new Date(yr, month - 1, Math.min(day, lastDay)));
  };
  let key = makeKey(year);
  if (key <= todayKey) {
    year += 1;
    key = makeKey(year);
  }
  return key;
}

export function computeFutureOpeningDateKey(
  option: FutureOpeningOption,
  now = new Date(),
  inputs?: { birthdayDate?: string; graduationDate?: string; customDate?: string }
): string {
  switch (option) {
    case '1-week': {
      const d = new Date(now);
      d.setDate(d.getDate() + 7);
      return toDateKey(d);
    }
    case '1-month':
      return addMonthsClampedDateKey(now, 1);
    case '3-months':
      return addMonthsClampedDateKey(now, 3);
    case '6-months':
      return addMonthsClampedDateKey(now, 6);
    case '1-year':
      return addMonthsClampedDateKey(now, 12);
    case 'birthday':
      return inputs?.birthdayDate
        ? computeNextBirthdayDateKey(inputs.birthdayDate, now)
        : addMonthsClampedDateKey(now, 6);
    case 'graduation':
      return inputs?.graduationDate && inputs.graduationDate > toDateKey(now)
        ? inputs.graduationDate
        : addMonthsClampedDateKey(now, 6);
    case 'custom':
      return inputs?.customDate && inputs.customDate > toDateKey(now)
        ? inputs.customDate
        : addMonthsClampedDateKey(now, 1);
    default:
      return addMonthsClampedDateKey(now, 1);
  }
}

export function parseUnlockTimestamp(unlockAt: string): number {
  if (/^\d{4}-\d{2}-\d{2}$/.test(unlockAt)) {
    const [y, m, d] = unlockAt.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  }
  const parsed = Date.parse(unlockAt);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export function isFutureCapsuleReady(capsule: Pick<TimeCapsule, 'unlockAt'>, now = new Date()): boolean {
  return now.getTime() >= parseUnlockTimestamp(capsule.unlockAt);
}

export interface CountdownBreakdown {
  isReady: boolean;
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedShort: string;
}

export function getCountdownBreakdown(targetDateOrIso: string, now = new Date()): CountdownBreakdown {
  const targetMs = parseUnlockTimestamp(targetDateOrIso);
  const diff = targetMs - now.getTime();
  if (diff <= 0) {
    return {
      isReady: true,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      formattedShort: 'جاهزة للفتح الآن',
    };
  }

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  let formattedShort = '';
  if (days > 0) {
    formattedShort = `${days} ${days === 1 ? 'يوم' : 'أيام'} و${hours} س`;
  } else if (hours > 0) {
    formattedShort = `${hours} ساعة و${minutes} د`;
  } else {
    formattedShort = `${minutes} د و${seconds} ث`;
  }

  return {
    isReady: false,
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    formattedShort,
  };
}

export function formatArabicDateFriendly(dateOrIso: string): string {
  const ts = parseUnlockTimestamp(dateOrIso);
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    return dateOrIso.slice(0, 10);
  }
}

export function parseShareTokenFromLocation(pathname: string, search: string): string | null {
  const match = pathname.match(/^\/l\/([A-Za-z0-9_-]{12,128})\/?$/);
  if (match) return match[1];
  try {
    const params = new URLSearchParams(search);
    const paramToken = params.get('letter');
    if (paramToken && /^[A-Za-z0-9_-]{12,128}$/.test(paramToken)) {
      return paramToken;
    }
  } catch {
    // ignore malformed search string
  }
  return null;
}

export async function createSharedLetterOnServer(input: CreateSharedLetterInput): Promise<{
  id: string;
  shareToken: string;
  manageToken: string;
  sharePath: string;
  envelope: SharedEnvelopePublic;
  createdAt: string;
}> {
  const res = await fetch('/api/letters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'تعذر إنشاء رابط الرسالة');
  }
  return data;
}

export async function fetchPublicLetterFromServer(token: string): Promise<SharedLetterFetchResult> {
  const res = await fetch(`/api/letters/${encodeURIComponent(token)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = await res.json();
  if (res.status === 404) return { status: 'not_found' };
  if (res.status === 410) {
    return data?.status === 'revoked'
      ? { status: 'revoked', revokedAt: data.revokedAt || '' }
      : { status: 'expired', expiresAt: data.expiresAt || '' };
  }
  if (!res.ok) {
    throw new Error(data?.error || 'تعذر تحميل الرسالة');
  }
  return data as SharedLetterFetchResult;
}

export async function unlockSharedLetterOnServer(
  token: string,
  accessCode: string
): Promise<{ envelope: SharedEnvelopePublic; letter: SharedLetterContent }> {
  const res = await fetch(`/api/letters/${encodeURIComponent(token)}/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessCode }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'رمز الوصول غير صحيح');
  }
  return { envelope: data.envelope, letter: data.letter };
}

export async function revokeSharedLetterOnServer(
  shareToken: string,
  manageToken: string
): Promise<{ revokedAt: string }> {
  const res = await fetch(`/api/letters/${encodeURIComponent(shareToken)}/revoke`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${manageToken}`,
      'Content-Type': 'application/json',
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'تعذر إلغاء الرابط');
  }
  return { revokedAt: data.revokedAt };
}

export async function updateSharedLetterOnServer(
  shareToken: string,
  manageToken: string,
  patch: { openingAt?: string | null; expiresAt?: string | null }
): Promise<{ status: 'active' | 'scheduled' | 'revoked' | 'expired'; openingAt: string | null; expiresAt: string | null }> {
  const res = await fetch(`/api/letters/${encodeURIComponent(shareToken)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${manageToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'تعذر تحديث إعدادات الرابط');
  }
  return data;
}

export async function fetchManageStatusFromServer(
  shareToken: string,
  manageToken: string
): Promise<{
  status: 'active' | 'scheduled' | 'revoked' | 'expired';
  openingAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
}> {
  const res = await fetch(`/api/letters/${encodeURIComponent(shareToken)}/manage-status`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${manageToken}`,
      'Content-Type': 'application/json',
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'تعذر التحقق من حالة الرابط');
  }
  return data;
}
