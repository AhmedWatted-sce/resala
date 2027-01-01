import {
  CustomCreation,
  FavoriteItemMeta,
  FavoritesCardSize,
  FavoritesShelfFilter,
  FavoritesSortOption,
  FavoritesViewMode,
  FolderTone,
  QuoteItem,
  ReminderSchedulePreset,
  SavedFolder,
  ScheduledMessageReminder,
} from '../types';
import { visibleArabicLength } from './cardLayout';
import { normalizeArabic } from './quoteEngine';

export const PINNED_IDS_KEY = 'risala_pinned_ids_v1';
export const ITEM_TAGS_KEY = 'risala_item_tags_v1';
export const ITEM_META_KEY = 'risala_item_meta_v1';
export const SCHEDULED_REMINDERS_KEY = 'risala_scheduled_reminders_v1';
export const FAVORITES_PREFS_KEY = 'risala_favorites_prefs_v1';

export interface FavoritesUiPreferences {
  viewMode: FavoritesViewMode;
  cardSize: FavoritesCardSize;
  sortBy: FavoritesSortOption;
}

export const DEFAULT_FAVORITES_PREFS: FavoritesUiPreferences = {
  viewMode: 'grid',
  cardSize: 'md',
  sortBy: 'newest',
};

export interface FolderColorOption {
  tone: FolderTone;
  label: string;
  color: string;
  tint: string;
}

export const FOLDER_COLOR_SWATCHES: FolderColorOption[] = [
  { tone: 'brass', label: 'برونز عتيق', color: '#9A7B4F', tint: 'rgba(154, 123, 79, 0.14)' },
  { tone: 'obsidian', label: 'فحمي عميق', color: '#24201C', tint: 'rgba(36, 32, 28, 0.14)' },
  { tone: 'sage', label: 'زيتوني هادئ', color: '#51664C', tint: 'rgba(81, 102, 76, 0.14)' },
  { tone: 'crimson', label: 'عنابي دافئ', color: '#8E3530', tint: 'rgba(142, 53, 48, 0.14)' },
  { tone: 'stone', label: 'حجري رمادي', color: '#6E675E', tint: 'rgba(110, 103, 94, 0.14)' },
];

export const EXTRA_FOLDER_HEX_PALETTE: { label: string; color: string }[] = [
  { label: 'أزرق ليلي', color: '#243B55' },
  { label: 'أخضر زمردي', color: '#2A594B' },
  { label: 'ترابي دافئ', color: '#8C583A' },
  { label: 'بنفسجي داكن', color: '#4B3B5E' },
  { label: 'رملي ناعم', color: '#B59B78' },
];

export interface FolderCoverPattern {
  id: string;
  label: string;
  backgroundCss: string;
  accentColor: string;
}

export const FOLDER_COVER_PATTERNS: FolderCoverPattern[] = [
  {
    id: 'cover-linen',
    label: 'كتان ناعم',
    backgroundCss:
      'repeating-linear-gradient(0deg, rgba(154,123,79,0.06) 0 1px, transparent 1px 14px), repeating-linear-gradient(90deg, rgba(154,123,79,0.06) 0 1px, transparent 1px 14px), linear-gradient(155deg, #FAF7F0 0%, #EAE2D3 100%)',
    accentColor: '#7D633A',
  },
  {
    id: 'cover-desert',
    label: 'رمال دافئة',
    backgroundCss:
      'radial-gradient(circle at 80% 20%, rgba(212,175,115,0.34), transparent 55%), linear-gradient(145deg, #EFE3D0 0%, #CDB494 100%)',
    accentColor: '#6C4A27',
  },
  {
    id: 'cover-olive',
    label: 'بستان زيتون',
    backgroundCss:
      'radial-gradient(circle at 20% 80%, rgba(81,102,76,0.22), transparent 60%), linear-gradient(145deg, #EFF3EA 0%, #D5DFCC 100%)',
    accentColor: '#3F5432',
  },
  {
    id: 'cover-night',
    label: 'سماء ليلية',
    backgroundCss:
      'radial-gradient(circle at 75% 25%, rgba(200,170,115,0.25), transparent 50%), linear-gradient(155deg, #1E283B 0%, #0F1724 100%)',
    accentColor: '#E5CE9E',
  },
  {
    id: 'cover-obsidian',
    label: 'مخمل داكن',
    backgroundCss:
      'radial-gradient(circle at 50% 30%, rgba(200,170,115,0.2), transparent 58%), linear-gradient(160deg, #27231E 0%, #14120F 100%)',
    accentColor: '#DFC48F',
  },
  {
    id: 'cover-editorial',
    label: 'ورق مجلات',
    backgroundCss:
      'linear-gradient(135deg, #FDFCF9 0%, #EFEAE0 55%, #E4DDD0 100%)',
    accentColor: '#5B4E3F',
  },
];

export function resolveFolderAccentColor(folder: SavedFolder): string {
  if (folder.customColor && /^#[0-9a-fA-F]{6}$/.test(folder.customColor)) {
    return folder.customColor;
  }
  return FOLDER_COLOR_SWATCHES.find((s) => s.tone === folder.tone)?.color || '#9A7B4F';
}

export function resolveFolderCoverStyle(folder: SavedFolder): {
  backgroundImage?: string;
  backgroundColor: string;
  isDarkSurface: boolean;
} {
  const accent = resolveFolderAccentColor(folder);
  if (folder.coverType === 'image' && folder.coverValue) {
    return {
      backgroundImage: `linear-gradient(180deg, rgba(16,14,12,0.12) 0%, rgba(16,14,12,0.68) 100%), url("${folder.coverValue}")`,
      backgroundColor: accent,
      isDarkSurface: true,
    };
  }
  if (folder.coverType === 'pattern' && folder.coverValue) {
    const pat = FOLDER_COVER_PATTERNS.find((p) => p.id === folder.coverValue);
    if (pat) {
      const darkPat = pat.id === 'cover-night' || pat.id === 'cover-obsidian';
      return {
        backgroundImage: pat.backgroundCss,
        backgroundColor: accent,
        isDarkSurface: darkPat,
      };
    }
  }
  return {
    backgroundImage: `linear-gradient(145deg, ${accent}22 0%, ${accent}40 100%)`,
    backgroundColor: `${accent}18`,
    isDarkSurface: false,
  };
}

export function parseFavoritesUiPreferences(raw: unknown): FavoritesUiPreferences {
  if (!raw || typeof raw !== 'object') return DEFAULT_FAVORITES_PREFS;
  const obj = raw as Record<string, unknown>;
  const viewMode: FavoritesViewMode =
    obj.viewMode === 'list' || obj.viewMode === 'compact' || obj.viewMode === 'grid'
      ? obj.viewMode
      : 'grid';
  const cardSize: FavoritesCardSize =
    obj.cardSize === 'sm' || obj.cardSize === 'md' || obj.cardSize === 'lg'
      ? obj.cardSize
      : 'md';
  const sortBy: FavoritesSortOption =
    obj.sortBy === 'newest' ||
    obj.sortBy === 'oldest' ||
    obj.sortBy === 'most-read' ||
    obj.sortBy === 'category' ||
    obj.sortBy === 'author'
      ? obj.sortBy
      : 'newest';
  return { viewMode, cardSize, sortBy };
}

/** Normalize personal tag text consistently across Arabic inputs */
export function normalizeTagLabel(raw: string): string {
  return raw
    .replace(/^#+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

/** Compute readable excerpt without awkward mid-word cutting */
export function getReadableExcerpt(
  text: string,
  maxChars = 155
): { excerpt: string; isTruncated: boolean } {
  const clean = text.trim();
  if (!clean) return { excerpt: '', isTruncated: false };
  if (visibleArabicLength(clean) <= maxChars && clean.length <= maxChars + 30) {
    return { excerpt: clean, isTruncated: false };
  }
  const hardSlice = clean.slice(0, maxChars);
  const lastSpace = hardSlice.lastIndexOf(' ');
  const cutPoint = lastSpace > Math.floor(maxChars * 0.6) ? lastSpace : maxChars;
  return {
    excerpt: `${clean.slice(0, cutPoint).trim()}…`,
    isTruncated: true,
  };
}

export interface LibraryFilterParams {
  quotes: QuoteItem[];
  likedOrder: string[];
  folderAssignments: Record<string, string[]>;
  folders: SavedFolder[];
  pinnedIds: string[];
  itemTags: Record<string, string[]>;
  itemMeta: Record<string, FavoriteItemMeta>;
  scheduledReminders: ScheduledMessageReminder[];
  searchQuery: string;
  selectedFolderId: string | null;
  selectedTag: string | null;
  shelfFilter: FavoritesShelfFilter;
  sortBy: FavoritesSortOption;
  pinPriority?: boolean;
}

export function getSavedTimestamp(
  id: string,
  orderList: string[],
  itemMeta: Record<string, FavoriteItemMeta>,
  fallbackIso?: string
): number {
  const metaTime = itemMeta[id]?.savedAt ? Date.parse(itemMeta[id].savedAt) : NaN;
  if (!Number.isNaN(metaTime)) return metaTime;
  if (fallbackIso) {
    const t = Date.parse(fallbackIso);
    if (!Number.isNaN(t)) return t;
  }
  // likedIds are prepended (newest at index 0)
  const idx = orderList.indexOf(id);
  const pos = idx === -1 ? orderList.length : idx;
  return Date.now() - pos * 60_000;
}

const arabicCollator = new Intl.Collator('ar', { sensitivity: 'base' });

export function filterAndSortSavedQuotes(params: LibraryFilterParams): QuoteItem[] {
  const {
    quotes,
    likedOrder,
    folderAssignments,
    folders,
    pinnedIds,
    itemTags,
    itemMeta,
    scheduledReminders,
    searchQuery,
    selectedFolderId,
    selectedTag,
    shelfFilter,
    sortBy,
    pinPriority = true,
  } = params;

  const pinnedSet = new Set(pinnedIds);
  const folderMap = new Map(folders.map((f) => [f.id, f.name]));
  const reminderQuoteIds = new Set(
    scheduledReminders
      .filter((r) => !r.dismissed && r.quoteId)
      .map((r) => r.quoteId as string)
  );

  const normQuery = normalizeArabic(searchQuery);
  const normTagFilter = selectedTag ? normalizeArabic(selectedTag) : '';

  const filtered = quotes.filter((quote) => {
    const assignedFolders = folderAssignments[quote.id] || [];
    if (selectedFolderId && !assignedFolders.includes(selectedFolderId)) {
      return false;
    }

    const customTags = itemTags[quote.id] || [];
    if (normTagFilter) {
      const hasTag =
        customTags.some((t) => normalizeArabic(t) === normTagFilter) ||
        quote.tags.some((t) => normalizeArabic(t) === normTagFilter);
      if (!hasTag) return false;
    }

    if (shelfFilter === 'pinned' && !pinnedSet.has(quote.id)) {
      return false;
    }
    if (shelfFilter === 'recent-viewed' && !itemMeta[quote.id]?.lastViewedAt) {
      return false;
    }
    if (shelfFilter === 'reminders' && !reminderQuoteIds.has(quote.id)) {
      return false;
    }

    if (!normQuery) return true;

    const folderNames = assignedFolders.map((fid) => folderMap.get(fid) || '').join(' ');
    const haystack = normalizeArabic(
      [
        quote.text,
        quote.title,
        quote.author || '',
        quote.sourceRef || '',
        quote.category,
        ...quote.tags,
        ...customTags,
        folderNames,
      ].join(' ')
    );
    return haystack.includes(normQuery);
  });

  // Sort comparator
  const sorted = [...filtered].sort((a, b) => {
    // Keep pinned messages at top unless inspecting strictly chronological views where pins also help
    if (pinPriority && shelfFilter !== 'recent-viewed') {
      const aPin = pinnedSet.has(a.id) ? 1 : 0;
      const bPin = pinnedSet.has(b.id) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
    }

    if (shelfFilter === 'recent-viewed') {
      const aView = itemMeta[a.id]?.lastViewedAt ? Date.parse(itemMeta[a.id].lastViewedAt!) : 0;
      const bView = itemMeta[b.id]?.lastViewedAt ? Date.parse(itemMeta[b.id].lastViewedAt!) : 0;
      if (aView !== bView) return bView - aView;
    }

    if (shelfFilter === 'recent-saved') {
      const aSave = getSavedTimestamp(a.id, likedOrder, itemMeta);
      const bSave = getSavedTimestamp(b.id, likedOrder, itemMeta);
      return bSave - aSave;
    }

    switch (sortBy) {
      case 'oldest': {
        const aTime = getSavedTimestamp(a.id, likedOrder, itemMeta);
        const bTime = getSavedTimestamp(b.id, likedOrder, itemMeta);
        return aTime - bTime;
      }
      case 'most-read': {
        const aReads = itemMeta[a.id]?.viewCount || 0;
        const bReads = itemMeta[b.id]?.viewCount || 0;
        if (aReads !== bReads) return bReads - aReads;
        return getSavedTimestamp(b.id, likedOrder, itemMeta) - getSavedTimestamp(a.id, likedOrder, itemMeta);
      }
      case 'category': {
        const cmp = arabicCollator.compare(a.category, b.category);
        if (cmp !== 0) return cmp;
        return arabicCollator.compare(a.title, b.title);
      }
      case 'author': {
        const aAuthor = (a.author || a.sourceRef || 'غير محدد').trim();
        const bAuthor = (b.author || b.sourceRef || 'غير محدد').trim();
        const aMissing = aAuthor === 'غير محدد' ? 1 : 0;
        const bMissing = bAuthor === 'غير محدد' ? 1 : 0;
        if (aMissing !== bMissing) return aMissing - bMissing;
        const cmp = arabicCollator.compare(aAuthor, bAuthor);
        if (cmp !== 0) return cmp;
        return arabicCollator.compare(a.title, b.title);
      }
      case 'newest':
      default: {
        const aTime = getSavedTimestamp(a.id, likedOrder, itemMeta);
        const bTime = getSavedTimestamp(b.id, likedOrder, itemMeta);
        return bTime - aTime;
      }
    }
  });

  if (shelfFilter === 'recent-saved') {
    return sorted.slice(0, 18);
  }
  if (shelfFilter === 'recent-viewed') {
    return sorted.slice(0, 18);
  }

  return sorted;
}

export function filterAndSortCreations(params: {
  creations: CustomCreation[];
  folderAssignments: Record<string, string[]>;
  folders: SavedFolder[];
  pinnedIds: string[];
  itemTags: Record<string, string[]>;
  itemMeta: Record<string, FavoriteItemMeta>;
  scheduledReminders: ScheduledMessageReminder[];
  searchQuery: string;
  selectedFolderId: string | null;
  selectedTag: string | null;
  shelfFilter: FavoritesShelfFilter;
  sortBy: FavoritesSortOption;
}): CustomCreation[] {
  const {
    creations,
    folderAssignments,
    folders,
    pinnedIds,
    itemTags,
    itemMeta,
    scheduledReminders,
    searchQuery,
    selectedFolderId,
    selectedTag,
    shelfFilter,
    sortBy,
  } = params;

  const pinnedSet = new Set(pinnedIds);
  const folderMap = new Map(folders.map((f) => [f.id, f.name]));
  const reminderCreationIds = new Set(
    scheduledReminders
      .filter((r) => !r.dismissed && r.creationId)
      .map((r) => r.creationId as string)
  );

  const normQuery = normalizeArabic(searchQuery);
  const normTag = selectedTag ? normalizeArabic(selectedTag) : '';

  const filtered = creations.filter((c) => {
    const assigned = folderAssignments[c.id] || [];
    if (selectedFolderId && !assigned.includes(selectedFolderId)) return false;

    const tags = itemTags[c.id] || [];
    if (normTag && !tags.some((t) => normalizeArabic(t) === normTag)) return false;

    if (shelfFilter === 'pinned' && !pinnedSet.has(c.id)) return false;
    if (shelfFilter === 'recent-viewed' && !itemMeta[c.id]?.lastViewedAt) return false;
    if (shelfFilter === 'reminders' && !reminderCreationIds.has(c.id)) return false;

    if (!normQuery) return true;
    const folderNames = assigned.map((fid) => folderMap.get(fid) || '').join(' ');
    const hay = normalizeArabic([c.caption || '', ...tags, folderNames].join(' '));
    return hay.includes(normQuery);
  });

  return [...filtered].sort((a, b) => {
    if (shelfFilter !== 'recent-viewed') {
      const aPin = pinnedSet.has(a.id) ? 1 : 0;
      const bPin = pinnedSet.has(b.id) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
    }
    if (shelfFilter === 'recent-viewed') {
      const aV = itemMeta[a.id]?.lastViewedAt ? Date.parse(itemMeta[a.id].lastViewedAt!) : 0;
      const bV = itemMeta[b.id]?.lastViewedAt ? Date.parse(itemMeta[b.id].lastViewedAt!) : 0;
      if (aV !== bV) return bV - aV;
    }
    if (sortBy === 'oldest') {
      return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    }
    if (sortBy === 'most-read') {
      const rDiff = (itemMeta[b.id]?.viewCount || 0) - (itemMeta[a.id]?.viewCount || 0);
      if (rDiff !== 0) return rDiff;
    }
    if (sortBy === 'category' || sortBy === 'author') {
      return arabicCollator.compare(a.caption || 'تصميم خاص', b.caption || 'تصميم خاص');
    }
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

export interface DuplicateGroup {
  id: string;
  kind: 'quote' | 'creation';
  reason: string;
  keepId: string;
  duplicateIds: string[];
  previewText: string;
}

function tokenJaccard(a: string, b: string): number {
  const ta = new Set(a.split(' ').filter((w) => w.length >= 2));
  const tb = new Set(b.split(' ').filter((w) => w.length >= 2));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  ta.forEach((w) => {
    if (tb.has(w)) inter += 1;
  });
  return inter / (ta.size + tb.size - inter);
}

/**
 * Detect exact and near-duplicate saved quotes and custom creations.
 */
export function detectDuplicateFavorites(params: {
  savedQuotes: QuoteItem[];
  customCreations: CustomCreation[];
}): DuplicateGroup[] {
  const { savedQuotes, customCreations } = params;
  const groups: DuplicateGroup[] = [];

  // 1) Quotes by exact/near-identical normalized Arabic text (for non-identical IDs)
  const visitedQuote = new Set<string>();
  const normTexts = new Map<string, string>();
  savedQuotes.forEach((q) => {
    const t = q.src ? normalizeArabic(`${q.title} ${q.src}`) : normalizeArabic(q.text);
    normTexts.set(q.id, t);
  });

  for (let i = 0; i < savedQuotes.length; i++) {
    const base = savedQuotes[i];
    if (visitedQuote.has(base.id)) continue;
    const baseNorm = normTexts.get(base.id) || '';
    if (!baseNorm) continue;

    const dupIds: string[] = [];
    let reason = 'نص متطابق';

    for (let j = i + 1; j < savedQuotes.length; j++) {
      const cand = savedQuotes[j];
      if (visitedQuote.has(cand.id)) continue;
      const candNorm = normTexts.get(cand.id) || '';
      if (!candNorm) continue;

      if (base.id === cand.id) {
        dupIds.push(cand.id);
        reason = 'رسالة مكررة';
        continue;
      }

      if (baseNorm === candNorm) {
        dupIds.push(cand.id);
        reason = 'محتوى متطابق';
      } else if (!base.src && !cand.src && tokenJaccard(baseNorm, candNorm) >= 0.84) {
        dupIds.push(cand.id);
        reason = 'تشابه كبير في النص';
      }
    }

    if (dupIds.length > 0) {
      visitedQuote.add(base.id);
      dupIds.forEach((d) => visitedQuote.add(d));
      groups.push({
        id: `dup-q-${base.id}`,
        kind: 'quote',
        reason,
        keepId: base.id,
        duplicateIds: dupIds,
        previewText: base.text || base.title,
      });
    }
  }

  // 2) Custom creations with identical image fingerprint or identical non-empty caption
  const visitedCreations = new Set<string>();
  for (let i = 0; i < customCreations.length; i++) {
    const base = customCreations[i];
    if (visitedCreations.has(base.id)) continue;
    const baseCap = normalizeArabic(base.caption || '');
    const dupIds: string[] = [];
    let reason = 'تصميم مكرر';

    for (let j = i + 1; j < customCreations.length; j++) {
      const cand = customCreations[j];
      if (visitedCreations.has(cand.id)) continue;
      const candCap = normalizeArabic(cand.caption || '');

      if (base.dataUrl && cand.dataUrl && base.dataUrl === cand.dataUrl) {
        dupIds.push(cand.id);
        reason = 'صورة تصميم متطابقة';
      } else if (baseCap && baseCap.length >= 6 && baseCap === candCap) {
        dupIds.push(cand.id);
        reason = 'عنوان تصميم متطابق';
      }
    }

    if (dupIds.length > 0) {
      visitedCreations.add(base.id);
      dupIds.forEach((d) => visitedCreations.add(d));
      groups.push({
        id: `dup-c-${base.id}`,
        kind: 'creation',
        reason,
        keepId: base.id,
        duplicateIds: dupIds,
        previewText: base.caption || 'تصميم محفوظ',
      });
    }
  }

  return groups;
}

/**
 * Compute ISO timestamp for "ذكّرني بهذه الرسالة" presets.
 */
export function computeReminderTimestamp(
  preset: ReminderSchedulePreset,
  now: Date = new Date(),
  customLocalIso?: string
): string {
  const base = new Date(now.getTime());

  switch (preset) {
    case 'later-today': {
      // +3 hours, or at least 20:00 if earlier than 17:00
      const target = new Date(base.getTime() + 3 * 60 * 60 * 1000);
      target.setSeconds(0, 0);
      return target.toISOString();
    }
    case 'tomorrow': {
      const target = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() + 1,
        9,
        0,
        0,
        0
      );
      return target.toISOString();
    }
    case 'next-week': {
      const target = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() + 7,
        9,
        0,
        0,
        0
      );
      return target.toISOString();
    }
    case 'next-month': {
      const target = new Date(
        base.getFullYear(),
        base.getMonth() + 1,
        base.getDate(),
        9,
        0,
        0,
        0
      );
      return target.toISOString();
    }
    case 'custom': {
      if (customLocalIso) {
        const parsed = new Date(customLocalIso);
        if (!Number.isNaN(parsed.getTime())) {
          return parsed.toISOString();
        }
      }
      return new Date(base.getTime() + 24 * 60 * 60 * 1000).toISOString();
    }
  }
}

export function formatReminderArabic(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ar-EG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatArabicShortDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getDueScheduledReminders(
  reminders: ScheduledMessageReminder[],
  now: Date = new Date()
): ScheduledMessageReminder[] {
  const nowMs = now.getTime();
  return reminders.filter((r) => {
    if (r.dismissed || r.firedAt) return false;
    const t = Date.parse(r.scheduledFor);
    return !Number.isNaN(t) && t <= nowMs;
  });
}

/** Collect sorted unique tags used across visible saved items */
export function collectLibraryTags(
  quotes: QuoteItem[],
  creations: CustomCreation[],
  itemTags: Record<string, string[]>
): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  const bump = (raw: string) => {
    const clean = normalizeTagLabel(raw);
    if (!clean) return;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  };

  quotes.forEach((q) => {
    (itemTags[q.id] || []).forEach(bump);
  });
  creations.forEach((c) => {
    (itemTags[c.id] || []).forEach(bump);
  });

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || arabicCollator.compare(a.tag, b.tag));
}
