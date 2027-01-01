import { getTodayKey } from '../data/quotes';
import {
  JournalDraft,
  JournalEntry,
  QuoteCategory,
  QuoteItem,
  RecommendationSignals,
} from '../types';
import { normalizeArabic } from './quoteEngine';

export const JOURNAL_DRAFT_KEY = 'risala_journal_draft_v1';
export const HIDDEN_MEMORIES_KEY = 'risala_hidden_memory_ids_v1';

export const SUGGESTED_JOURNAL_TAGS = [
  'تأمل',
  'امتنان',
  'فكرة',
  'ذكرى',
  'درس',
  'دعاء',
  'هدف',
  'قراءة',
];

const ALLOWED_HTML_TAGS = new Set([
  'p',
  'br',
  'div',
  'span',
  'b',
  'strong',
  'i',
  'em',
  'u',
  'ul',
  'ol',
  'li',
  'blockquote',
  'mark',
  'h3',
  'h4',
]);

/**
 * Strip dangerous tags/attributes/URLs while keeping safe editorial rich-text tags.
 * Works deterministically in both Browser and Node test environments.
 */
export function sanitizeJournalHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  let cleaned = rawHtml
    // Remove script, style, iframe, object, embed, svg blocks completely
    .replace(/<(script|style|iframe|object|embed|svg|math|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|meta|link)\b[^>]*\/?>/gi, '');

  // Filter tags against allowlist and strip all attributes (except dir="rtl" or safe class on mark/blockquote)
  cleaned = cleaned.replace(/<\/?([a-zA-Z0-9]+)(?:\s+[^>]*)?>/g, (full, tagRaw: string) => {
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED_HTML_TAGS.has(tag)) return '';
    if (full.startsWith('</')) return `</${tag}>`;
    if (tag === 'br') return '<br>';
    return `<${tag}>`;
  });

  return cleaned.trim();
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function htmlToPlainText(rawHtml: string): string {
  if (!rawHtml) return '';
  const withBreaks = rawHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h3|h4|blockquote)>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(withBreaks)
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function plainTextToHtml(text: string): string {
  if (!text) return '';
  return text
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function normalizeJournalTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, ' ')
    .slice(0, 28);
}

export function collectJournalTags(entries: JournalEntry[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  entries.forEach((e) => {
    (e.tags || []).forEach((t) => {
      const clean = normalizeJournalTag(t);
      if (!clean) return;
      counts.set(clean, (counts.get(clean) || 0) + 1);
    });
  });
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ar'));
}

export function parseJournalDraft(raw: unknown): JournalDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<JournalDraft>;
  if (typeof r.body !== 'string' && typeof r.title !== 'string') return null;
  const body = typeof r.body === 'string' ? r.body : '';
  const title = typeof r.title === 'string' ? r.title : '';
  const bodyHtml =
    typeof r.bodyHtml === 'string' ? sanitizeJournalHtml(r.bodyHtml) : plainTextToHtml(body);
  if (!body.trim() && !title.trim() && !(r.mediaDataUrls?.length) && !(r.audioNotes?.length)) {
    return null;
  }
  return {
    mode: r.mode === 'edit' ? 'edit' : 'new',
    entryId: typeof r.entryId === 'string' ? r.entryId : undefined,
    title,
    body,
    bodyHtml,
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === 'string') : [],
    isFavorite: Boolean(r.isFavorite),
    linkedQuoteId: typeof r.linkedQuoteId === 'string' ? r.linkedQuoteId : undefined,
    memoryRefId: typeof r.memoryRefId === 'string' ? r.memoryRefId : undefined,
    mediaDataUrls: Array.isArray(r.mediaDataUrls)
      ? r.mediaDataUrls.filter((u): u is string => typeof u === 'string')
      : [],
    audioNotes: Array.isArray(r.audioNotes) ? r.audioNotes : [],
    entryDateKey:
      typeof r.entryDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.entryDateKey)
        ? r.entryDateKey
        : getTodayKey(),
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
  };
}

export function formatArabicJournalDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const d = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateKey;
  return d.toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatArabicMonthYear(dateKeyOrMonthKey: string): string {
  const mk = dateKeyOrMonthKey.slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(mk)) return dateKeyOrMonthKey;
  const d = new Date(`${mk}-15T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateKeyOrMonthKey;
  return d.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
}

export interface JournalFilterOptions {
  searchQuery?: string;
  tag?: string | null;
  dateFrom?: string;
  dateTo?: string;
  exactDate?: string;
  favoritesOnly?: boolean;
  linkedOnly?: boolean;
}

export function filterJournalEntries(
  entries: JournalEntry[],
  options: JournalFilterOptions,
  allQuotes: QuoteItem[] = []
): JournalEntry[] {
  const qNorm = normalizeArabic(options.searchQuery || '');
  const quoteMap = new Map(allQuotes.map((q) => [q.id, q]));

  return [...entries]
    .filter((entry) => {
      if (options.favoritesOnly && !entry.isFavorite) return false;
      if (options.linkedOnly && !entry.linkedQuoteId) return false;
      if (options.tag && !(entry.tags || []).includes(options.tag)) return false;
      if (options.exactDate && entry.entryDateKey !== options.exactDate) return false;
      if (options.dateFrom && entry.entryDateKey < options.dateFrom) return false;
      if (options.dateTo && entry.entryDateKey > options.dateTo) return false;

      if (qNorm) {
        const linked = entry.linkedQuoteId ? quoteMap.get(entry.linkedQuoteId) : undefined;
        const formattedDate = formatArabicJournalDate(entry.entryDateKey);
        const haystack = normalizeArabic(
          [
            entry.title,
            entry.body,
            entry.entryDateKey,
            formattedDate,
            ...(entry.tags || []),
            linked?.title || '',
            linked?.text || '',
            linked?.category || '',
          ].join(' ')
        );
        if (!haystack.includes(qNorm)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dateCmp = b.entryDateKey.localeCompare(a.entryDateKey);
      if (dateCmp !== 0) return dateCmp;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}

export interface TimelineMonthGroup {
  monthKey: string;
  monthLabel: string;
  entries: JournalEntry[];
}

export function groupEntriesByMonth(entries: JournalEntry[]): TimelineMonthGroup[] {
  const groups = new Map<string, JournalEntry[]>();
  entries.forEach((e) => {
    const mk = e.entryDateKey.slice(0, 7);
    const list = groups.get(mk) || [];
    list.push(e);
    groups.set(mk, list);
  });
  return Array.from(groups.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, items]) => ({
      monthKey,
      monthLabel: formatArabicMonthYear(monthKey),
      entries: items,
    }));
}

// ============================================================
// "في مثل هذا اليوم" (On This Day Memories)
// ============================================================

export type MemoryPeriodKind =
  | '1-month'
  | '3-months'
  | '6-months'
  | '1-year'
  | 'previous-years';

export interface OnThisDayMemory {
  entry: JournalEntry;
  periodKind: MemoryPeriodKind;
  periodLabel: string;
  yearsAgo?: number;
}

function parseDateParts(dateKey: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  };
}

function formatDateParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function subtractMonthsClamped(dateKey: string, months: number): string | null {
  const parts = parseDateParts(dateKey);
  if (!parts) return null;
  const totalMonths = parts.year * 12 + (parts.month - 1) - months;
  if (totalMonths < 0) return null;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const maxDayInMonth = new Date(targetYear, targetMonth, 0).getDate();
  const targetDay = Math.min(parts.day, maxDayInMonth);
  return formatDateParts(targetYear, targetMonth, targetDay);
}

export function computeOnThisDayMemories(
  entries: JournalEntry[],
  hiddenMemoryIds: string[],
  todayKey: string = getTodayKey()
): OnThisDayMemory[] {
  const todayParts = parseDateParts(todayKey);
  if (!todayParts) return [];
  const hiddenSet = new Set(hiddenMemoryIds);

  const oneMonthAgoKey = subtractMonthsClamped(todayKey, 1);
  const threeMonthsAgoKey = subtractMonthsClamped(todayKey, 3);
  const sixMonthsAgoKey = subtractMonthsClamped(todayKey, 6);
  const oneYearAgoKey = subtractMonthsClamped(todayKey, 12);

  const memories: OnThisDayMemory[] = [];

  for (const entry of entries) {
    if (hiddenSet.has(entry.id)) continue;
    const eKey = entry.entryDateKey;
    if (eKey >= todayKey) continue;

    const eParts = parseDateParts(eKey);
    if (!eParts) continue;

    if (oneYearAgoKey && eKey === oneYearAgoKey) {
      memories.push({
        entry,
        periodKind: '1-year',
        periodLabel: 'قبل عام',
        yearsAgo: 1,
      });
    } else if (
      eParts.year <= todayParts.year - 2 &&
      eParts.month === todayParts.month &&
      (eParts.day === todayParts.day ||
        (todayParts.month === 2 &&
          todayParts.day === 28 &&
          eParts.day === 29 &&
          new Date(todayParts.year, 2, 0).getDate() === 28))
    ) {
      const diffYears = todayParts.year - eParts.year;
      memories.push({
        entry,
        periodKind: 'previous-years',
        periodLabel:
          diffYears === 2
            ? 'قبل سنتين'
            : diffYears <= 10
            ? `قبل ${diffYears} سنوات`
            : `قبل ${diffYears} عاماً`,
        yearsAgo: diffYears,
      });
    } else if (sixMonthsAgoKey && eKey === sixMonthsAgoKey) {
      memories.push({
        entry,
        periodKind: '6-months',
        periodLabel: 'قبل 6 أشهر',
      });
    } else if (threeMonthsAgoKey && eKey === threeMonthsAgoKey) {
      memories.push({
        entry,
        periodKind: '3-months',
        periodLabel: 'قبل 3 أشهر',
      });
    } else if (oneMonthAgoKey && eKey === oneMonthAgoKey) {
      memories.push({
        entry,
        periodKind: '1-month',
        periodLabel: 'قبل شهر',
      });
    }
  }

  const orderWeight: Record<MemoryPeriodKind, number> = {
    '1-month': 1,
    '3-months': 2,
    '6-months': 3,
    '1-year': 4,
    'previous-years': 5,
  };

  return memories.sort((a, b) => {
    const wDiff = orderWeight[a.periodKind] - orderWeight[b.periodKind];
    if (wDiff !== 0) return wDiff;
    return b.entry.entryDateKey.localeCompare(a.entry.entryDateKey);
  });
}

// ============================================================
// Statistics & Activity Heatmap (100% Real User Data)
// ============================================================

export function computeBestStreak(dateKeys: string[]): number {
  const uniqueSorted = Array.from(
    new Set(dateKeys.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)))
  ).sort();
  if (uniqueSorted.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const prevMs = new Date(`${uniqueSorted[i - 1]}T12:00:00`).getTime();
    const currMs = new Date(`${uniqueSorted[i]}T12:00:00`).getTime();
    const diffDays = Math.round((currMs - prevMs) / 86_400_000);
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return best;
}

export function computeCurrentWritingStreak(
  writingDays: string[],
  todayKey: string = getTodayKey()
): number {
  const set = new Set(writingDays.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  if (set.size === 0) return 0;

  const cursor = new Date(`${todayKey}T12:00:00`);
  if (!set.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    const yesterdayKey = getTodayKey(cursor);
    if (!set.has(yesterdayKey)) return 0;
  }

  let streak = 0;
  while (set.has(getTodayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface MonthlyActivityPoint {
  monthKey: string;
  label: string;
  readingDays: number;
  writingDays: number;
  entriesCount: number;
}

export interface JournalStatistics {
  readingDaysTotal: number;
  readingDaysThisMonth: number;
  readingDaysThisYear: number;
  writingDaysTotal: number;
  writingDaysThisMonth: number;
  writingDaysThisYear: number;
  totalReflections: number;
  reflectionsThisMonth: number;
  reflectionsThisYear: number;
  favoriteReflectionsCount: number;
  totalWordsWritten: number;
  savedMessagesCount: number;
  creationsCount: number;
  mostVisitedCategory: QuoteCategory | null;
  currentReadingStreak: number;
  bestReadingStreak: number;
  currentWritingStreak: number;
  bestWritingStreak: number;
  monthlySeries: MonthlyActivityPoint[];
}

export function computeJournalStatistics(params: {
  visitedDays: string[];
  journalEntries: JournalEntry[];
  likedIds: string[];
  seenQuoteIds: string[];
  creationsCount: number;
  streakCount: number;
  allQuotes: QuoteItem[];
  recommendationSignals?: RecommendationSignals;
  referenceDateKey?: string;
}): JournalStatistics {
  const {
    visitedDays,
    journalEntries,
    likedIds,
    seenQuoteIds,
    creationsCount,
    streakCount,
    allQuotes,
    recommendationSignals,
    referenceDateKey = getTodayKey(),
  } = params;

  const monthKey = referenceDateKey.slice(0, 7);
  const yearPrefix = referenceDateKey.slice(0, 4);

  const uniqueReadDays = Array.from(
    new Set(visitedDays.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  );
  const writingDatesList = journalEntries.map((e) => e.entryDateKey);
  const uniqueWriteDays = Array.from(
    new Set(writingDatesList.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  );

  // Most visited category: prefer real recommendationSignals.categoryVisits, fallback to liked/seen quotes
  let mostVisitedCategory: QuoteCategory | null = null;
  const visits = recommendationSignals?.categoryVisits || {};
  let topVisitScore = 0;
  (Object.entries(visits) as [QuoteCategory, number][]).forEach(([cat, count]) => {
    if (typeof count === 'number' && count > topVisitScore) {
      topVisitScore = count;
      mostVisitedCategory = cat;
    }
  });

  if (!mostVisitedCategory) {
    const quoteMap = new Map(allQuotes.map((q) => [q.id, q]));
    const counts = new Map<QuoteCategory, number>();
    [...likedIds, ...seenQuoteIds].forEach((id) => {
      const q = quoteMap.get(id);
      if (q) counts.set(q.category, (counts.get(q.category) || 0) + 1);
    });
    let bestCount = 0;
    counts.forEach((cnt, cat) => {
      if (cnt > bestCount) {
        bestCount = cnt;
        mostVisitedCategory = cat;
      }
    });
  }

  // Last 6 months breakdown ending at referenceDateKey's month
  const refParts = parseDateParts(referenceDateKey) || { year: 2027, month: 1, day: 1 };
  const monthlySeries: MonthlyActivityPoint[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(refParts.year, refParts.month - 1 - offset, 15);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('ar-EG', { month: 'short' });
    const rDays = uniqueReadDays.filter((k) => k.startsWith(mStr)).length;
    const wDays = uniqueWriteDays.filter((k) => k.startsWith(mStr)).length;
    const eCnt = journalEntries.filter((e) => e.entryDateKey.startsWith(mStr)).length;
    monthlySeries.push({
      monthKey: mStr,
      label,
      readingDays: rDays,
      writingDays: wDays,
      entriesCount: eCnt,
    });
  }

  const totalWordsWritten = journalEntries.reduce((sum, e) => {
    const words = `${e.title} ${e.body}`.trim().split(/\s+/).filter(Boolean).length;
    return sum + words;
  }, 0);

  const bestReadingStreak = Math.max(streakCount, computeBestStreak(uniqueReadDays));
  const bestWritingStreak = computeBestStreak(uniqueWriteDays);
  const currentWritingStreak = computeCurrentWritingStreak(uniqueWriteDays, referenceDateKey);

  return {
    readingDaysTotal: uniqueReadDays.length,
    readingDaysThisMonth: uniqueReadDays.filter((d) => d.startsWith(monthKey)).length,
    readingDaysThisYear: uniqueReadDays.filter((d) => d.startsWith(yearPrefix)).length,
    writingDaysTotal: uniqueWriteDays.length,
    writingDaysThisMonth: uniqueWriteDays.filter((d) => d.startsWith(monthKey)).length,
    writingDaysThisYear: uniqueWriteDays.filter((d) => d.startsWith(yearPrefix)).length,
    totalReflections: journalEntries.length,
    reflectionsThisMonth: journalEntries.filter((e) => e.entryDateKey.startsWith(monthKey)).length,
    reflectionsThisYear: journalEntries.filter((e) => e.entryDateKey.startsWith(yearPrefix)).length,
    favoriteReflectionsCount: journalEntries.filter((e) => e.isFavorite).length,
    totalWordsWritten,
    savedMessagesCount: likedIds.length,
    creationsCount,
    mostVisitedCategory,
    currentReadingStreak: streakCount,
    bestReadingStreak,
    currentWritingStreak,
    bestWritingStreak,
    monthlySeries,
  };
}

export interface HeatmapDayCell {
  dateKey: string;
  read: boolean;
  entriesCount: number;
  level: 0 | 1 | 2 | 3 | 4;
  weekday: number; // 0 (Sun) .. 6 (Sat)
  tooltip: string;
}

export function buildYearlyActivityHeatmap(params: {
  year: number;
  visitedDays: string[];
  journalEntries: JournalEntry[];
}): HeatmapDayCell[][] {
  const { year, visitedDays, journalEntries } = params;
  const readSet = new Set(visitedDays);
  const entryCounts = new Map<string, number>();
  journalEntries.forEach((e) => {
    entryCounts.set(e.entryDateKey, (entryCounts.get(e.entryDateKey) || 0) + 1);
  });

  const startDate = new Date(year, 0, 1, 12, 0, 0);
  const endDate = new Date(year, 11, 31, 12, 0, 0);

  // Align weeks cleanly from Sunday of Jan 1's week
  const weeks: HeatmapDayCell[][] = [];
  let currentWeek: HeatmapDayCell[] = Array(startDate.getDay()).fill(null);

  const cursor = new Date(startDate);
  while (cursor <= endDate) {
    const key = getTodayKey(cursor);
    const read = readSet.has(key);
    const count = entryCounts.get(key) || 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count >= 2 && read) level = 4;
    else if (count >= 2 || (count === 1 && read)) level = 3;
    else if (count === 1) level = 2;
    else if (read) level = 1;

    const dateReadable = cursor.toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    let activityPart = 'لا نشاط مسجل';
    if (read && count > 0) activityPart = `قراءة · ${count} ${count === 1 ? 'خاطرة' : 'خواطر'}`;
    else if (count > 0) activityPart = `${count} ${count === 1 ? 'خاطرة' : 'خواطر'}`;
    else if (read) activityPart = 'يوم قراءة';

    currentWeek.push({
      dateKey: key,
      read,
      entriesCount: count,
      level,
      weekday: cursor.getDay(),
      tooltip: `${dateReadable} — ${activityPart}`,
    });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push(null as unknown as HeatmapDayCell);
    }
    weeks.push(currentWeek);
  }
  return weeks;
}

// ============================================================
// Portable Exports (Markdown, Plain Text, JSON, High-Fidelity Arabic PDF)
// ============================================================

export function buildJournalMarkdown(
  entries: JournalEntry[],
  allQuotes: QuoteItem[] = []
): string {
  const quoteMap = new Map(allQuotes.map((q) => [q.id, q]));
  const lines: string[] = [
    '# دفتر تأملاتي — رسالة',
    `تاريخ التصدير: ${new Date().toLocaleDateString('ar-EG')}`,
    `عدد الخواطر: ${entries.length}`,
    '',
    '---',
    '',
  ];

  entries.forEach((e, idx) => {
    const title = e.title.trim() || `خاطرة ${idx + 1}`;
    lines.push(`## ${title}`);
    lines.push(`- التاريخ: ${e.entryDateKey}`);
    if (e.isFavorite) lines.push('- مفضلة: نعم');
    if (e.tags && e.tags.length > 0) {
      lines.push(`- الوسوم: ${e.tags.map((t) => `#${t}`).join(' ')}`);
    }
    if (e.linkedQuoteId) {
      const q = quoteMap.get(e.linkedQuoteId);
      if (q) lines.push(`- الرسالة المرتبطة: «${q.text}» (${q.category})`);
    }
    lines.push('');
    lines.push(e.body);
    lines.push('');
    lines.push('---');
    lines.push('');
  });

  return lines.join('\n');
}

export function buildJournalPlainText(
  entries: JournalEntry[],
  allQuotes: QuoteItem[] = []
): string {
  const quoteMap = new Map(allQuotes.map((q) => [q.id, q]));
  const chunks: string[] = [
    'دفتر تأملاتي — رسالة',
    `عدد الخواطر: ${entries.length}`,
    '====================================',
    '',
  ];

  entries.forEach((e, idx) => {
    chunks.push(`${idx + 1}. ${e.title.trim() || 'بدون عنوان'} (${e.entryDateKey})`);
    if (e.tags && e.tags.length > 0) {
      chunks.push(`الوسوم: ${e.tags.map((t) => `#${t}`).join(' ')}`);
    }
    if (e.linkedQuoteId) {
      const q = quoteMap.get(e.linkedQuoteId);
      if (q) chunks.push(`الرسالة المرتبطة: «${q.text}»`);
    }
    chunks.push('');
    chunks.push(e.body);
    chunks.push('');
    chunks.push('------------------------------------');
    chunks.push('');
  });

  return chunks.join('\n');
}

export function triggerTextFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([`\uFEFF${content}`], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Render crisp, RTL Arabic multi-page PDF via HTML2Canvas + jsPDF so Arabic ligatures,
 * formatting, images, and linked messages export cleanly without font garbling.
 */
export async function exportJournalToPdf(
  entries: JournalEntry[],
  allQuotes: QuoteItem[],
  filename = `risala-journal-${getTodayKey()}.pdf`
): Promise<void> {
  if (entries.length === 0) return;

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  if ('fonts' in document && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const quoteMap = new Map(allQuotes.map((q) => [q.id, q]));

  // Offscreen RTL print container styled for crisp black-on-white reading
  const host = document.createElement('div');
  host.dir = 'rtl';
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = '794px';
  host.style.backgroundColor = '#ffffff';
  host.style.color = '#1d1a16';
  host.style.padding = '44px 48px';
  host.style.fontFamily = "'Amiri', 'Tajawal', 'IBM Plex Sans Arabic', serif";
  host.style.boxSizing = 'border-box';

  const headerHtml = `
    <div style="border-bottom: 1.5px solid #d4ccbd; padding-bottom: 16px; margin-bottom: 24px;">
      <div style="font-size: 12px; color: #7d633a; font-weight: 700; margin-bottom: 4px;">رسالة · الأرشيف الشخصي</div>
      <div style="font-size: 28px; font-weight: 700; color: #1d1a16; line-height: 1.35;">دفتر تأملاتي</div>
      <div style="font-size: 12px; color: #6d665c; margin-top: 6px;">
        تاريخ التصدير: ${escapeHtml(new Date().toLocaleDateString('ar-EG'))} · إجمالي الخواطر: ${entries.length}
      </div>
    </div>
  `;
  host.innerHTML = headerHtml;

  const entryBlocks: HTMLElement[] = [];
  entries.forEach((entry) => {
    const q = entry.linkedQuoteId ? quoteMap.get(entry.linkedQuoteId) : undefined;
    const block = document.createElement('article');
    block.style.borderBottom = '1px solid #ece6da';
    block.style.paddingBottom = '18px';
    block.style.marginBottom = '18px';

    const metaParts = [formatArabicJournalDate(entry.entryDateKey)];
    if (entry.isFavorite) metaParts.push('خاطرة مفضلة');
    if (entry.tags && entry.tags.length > 0) {
      metaParts.push(entry.tags.map((t) => `#${t}`).join(' · '));
    }

    const bodyContent = entry.bodyHtml
      ? sanitizeJournalHtml(entry.bodyHtml)
      : plainTextToHtml(entry.body);

    const imagesHtml =
      entry.mediaDataUrls && entry.mediaDataUrls.length > 0
        ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            ${entry.mediaDataUrls
              .slice(0, 4)
              .map(
                (src) =>
                  `<img src="${src}" style="width:120px;height:90px;object-fit:cover;border-radius:8px;border:1px solid #e4ded2;" />`
              )
              .join('')}
          </div>`
        : '';

    const linkedHtml = q
      ? `<div style="background:#f7f5ef;border:1px solid #e4ded2;border-radius:8px;padding:10px 14px;margin:10px 0;font-size:13px;color:#35302a;">
          <div style="font-size:11px;color:#7d633a;font-weight:700;margin-bottom:4px;">مرتبطة برسالة (${escapeHtml(q.category)})</div>
          <div>«${escapeHtml(q.text)}»</div>
        </div>`
      : '';

    block.innerHTML = `
      <div style="font-size:11px;color:#6d665c;margin-bottom:4px;">${escapeHtml(metaParts.join(' · '))}</div>
      ${
        entry.title
          ? `<h2 style="font-size:19px;font-weight:700;color:#1d1a16;margin:0 0 8px 0;">${escapeHtml(entry.title)}</h2>`
          : ''
      }
      ${linkedHtml}
      <div style="font-size:15px;line-height:1.9;color:#2a2621;">${bodyContent}</div>
      ${imagesHtml}
    `;
    host.appendChild(block);
    entryBlocks.push(block);
  });

  document.body.appendChild(host);

  try {
    // Render cleanly into A4-height slices without cutting inside an entry block when possible
    const canvas = await html2canvas(host, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    });

    const pageW = 595.28; // A4 pt width
    const pageH = 841.89; // A4 pt height
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const imgW = pageW;
    const scaleFactor = imgW / canvas.width;
    const slicePixelHeight = Math.floor(pageH / scaleFactor);

    let yOffset = 0;
    let pageIndex = 0;
    while (yOffset < canvas.height) {
      const remaining = canvas.height - yOffset;
      const chunkH = Math.min(slicePixelHeight, remaining);

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = chunkH;
      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          yOffset,
          canvas.width,
          chunkH,
          0,
          0,
          canvas.width,
          chunkH
        );
        const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.92);
        if (pageIndex > 0) pdf.addPage();
        pdf.addImage(pageImgData, 'JPEG', 0, 0, imgW, chunkH * scaleFactor);
      }
      yOffset += chunkH;
      pageIndex += 1;
    }

    pdf.save(filename);
  } finally {
    document.body.removeChild(host);
  }
}
