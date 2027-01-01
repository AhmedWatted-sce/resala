export type QuoteCategory =
  | 'تفاؤل'
  | 'طمأنينة'
  | 'نجاح'
  | 'صبر'
  | 'حياة'
  | 'حب'
  | 'حكمة'
  | 'أدعية';

export type ActiveTab = 'today' | 'explore' | 'studio' | 'favorites' | 'journal' | 'capsules';

export type FeedViewMode = 'focus' | 'reflect' | 'grid';

export type AppLocale = 'ar';

export type PreferredMessageLength = 'any' | 'short' | 'medium' | 'deep';

export interface RecommendationSettings {
  enabled: boolean;
  selectedInterests: QuoteCategory[];
  preferredLength: PreferredMessageLength;
  randomDiscoveryMode: boolean;
}

export interface RecommendationSignals {
  categoryVisits: Partial<Record<QuoteCategory, number>>;
  sharedQuoteIds: string[];
  openedQuoteIds: string[];
  recentShownIds: string[];
}

export interface QuoteItem {
  id: string;
  index: number;
  src?: string;
  category: QuoteCategory;
  title: string;
  text: string;
  author?: string;
  sourceRef?: string;
  tags: string[];
  backdropStyle?: string;
  textColor?: string;
  accentColor?: string;
  isCuratedPrint?: boolean;
}

export interface CustomCreation {
  id: string;
  dataUrl: string;
  caption: string;
  createdAt: string;
}

export interface ReflectionNote {
  quoteId: string;
  text: string;
  updatedAt: string;
}

export type FolderTone = 'brass' | 'obsidian' | 'sage' | 'crimson' | 'stone';

export type FolderCoverType = 'tone' | 'pattern' | 'image';

export interface SavedFolder {
  id: string;
  name: string;
  tone: FolderTone;
  customColor?: string;
  coverType?: FolderCoverType;
  coverValue?: string;
  createdAt: string;
}

export type FavoritesViewMode = 'grid' | 'list' | 'compact';
export type FavoritesCardSize = 'sm' | 'md' | 'lg';
export type FavoritesSortOption =
  | 'newest'
  | 'oldest'
  | 'most-read'
  | 'category'
  | 'author';
export type FavoritesShelfFilter =
  | 'all'
  | 'pinned'
  | 'recent-saved'
  | 'recent-viewed'
  | 'reminders';

export interface FavoriteItemMeta {
  savedAt: string;
  lastViewedAt?: string;
  viewCount: number;
}

export type ReminderSchedulePreset =
  | 'later-today'
  | 'tomorrow'
  | 'next-week'
  | 'next-month'
  | 'custom';

export interface ScheduledMessageReminder {
  id: string;
  quoteId?: string;
  creationId?: string;
  title: string;
  snippet: string;
  scheduledFor: string; // ISO datetime
  preset: ReminderSchedulePreset;
  createdAt: string;
  firedAt?: string;
  dismissed?: boolean;
}

export interface UndoFavoritesSnapshot {
  likedIds: string[];
  customCreations: CustomCreation[];
  folderAssignments: Record<string, string[]>;
  pinnedIds: string[];
  itemTags: Record<string, string[]>;
  itemMeta: Record<string, FavoriteItemMeta>;
  label: string;
}

export interface JournalAudioNote {
  id: string;
  dataUrl: string;
  mimeType: string;
  durationSec: number;
  createdAt: string;
  label?: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  body: string;
  bodyHtml?: string;
  tags?: string[];
  isFavorite?: boolean;
  linkedQuoteId?: string;
  memoryRefId?: string;
  mediaDataUrls: string[];
  audioNotes?: JournalAudioNote[];
  entryDateKey: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface JournalDraft {
  mode: 'new' | 'edit';
  entryId?: string;
  title: string;
  body: string;
  bodyHtml: string;
  tags: string[];
  isFavorite: boolean;
  linkedQuoteId?: string;
  memoryRefId?: string;
  mediaDataUrls: string[];
  audioNotes: JournalAudioNote[];
  entryDateKey: string;
  updatedAt: string;
}

export type JournalExportFormat = 'pdf' | 'json' | 'markdown' | 'txt';

export interface TimeCapsule {
  id: string;
  title: string;
  body: string;
  mediaDataUrl?: string;
  unlockAt: string; // YYYY-MM-DD
  openedAt?: string;
  createdAt: string;
}

export interface ReminderRule {
  id: string;
  label: string;
  time: string; // HH:MM
  category: 'الكل' | QuoteCategory;
  enabled: boolean;
}

export type CanvasRatio = '9/16' | '1/1' | '4/5' | '16/9';

export type StudioLayerType =
  | 'text'
  | 'icon'
  | 'shape'
  | 'image'
  | 'ornament'
  | 'qr'
  | 'handle';

export type ShapeKind = 'circle' | 'square' | 'line' | 'ring';

export type SocialPlatform =
  | 'instagram'
  | 'x'
  | 'tiktok'
  | 'youtube'
  | 'telegram'
  | 'snapchat'
  | 'website';

export type StudioBackdropType =
  | 'image'
  | 'gradient'
  | 'solid'
  | 'radial'
  | 'texture'
  | 'pattern';

export interface StudioLayer {
  id: string;
  type: StudioLayerType;
  name?: string;
  locked?: boolean;
  hidden?: boolean;
  groupId?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
  opacity?: number;
  // Text props
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  color?: string;
  textAlign?: 'right' | 'center' | 'left';
  textShadow?: boolean;
  textShadowEnabled?: boolean;
  textShadowColor?: string;
  textShadowBlur?: number;
  textShadowX?: number;
  textShadowY?: number;
  textOutlineWidth?: number;
  textOutlineColor?: string;
  textBgColor?: string;
  textBgPaddingX?: number;
  textBgPaddingY?: number;
  textBgRadius?: number;
  autoFit?: boolean;
  smartWrap?: boolean;
  diacriticSafe?: boolean;
  // Icon props
  iconName?: string;
  // Shape props
  shapeKind?: ShapeKind;
  // Ornament props
  ornamentId?: string;
  ornamentStroke?: number;
  // Image props
  imageSrc?: string;
  imageOriginalSrc?: string;
  imageBgRemoved?: boolean;
  imageRadius?: number;
  imageShadow?: boolean;
  // QR code props
  qrValue?: string;
  qrBgColor?: string;
  // Social media username handle props
  handlePlatform?: SocialPlatform;
  handleText?: string;
  handleBgColor?: string;
  handleRadius?: number;
}

export interface StudioBackdrop {
  id: string;
  label: string;
  type: 'image' | 'gradient';
  value: string;
  recommendedTextColor?: string;
}

export type TemplateCategory =
  | 'minimalist'
  | 'luxury-black-gold'
  | 'ivory-classic'
  | 'modern-arabic'
  | 'islamic-geometric'
  | 'traditional-arabic'
  | 'elegant-typography'
  | 'nature-inspired'
  | 'dark-photography'
  | 'paper-texture'
  | 'vintage'
  | 'floral'
  | 'olive-green'
  | 'desert-colors'
  | 'night-sky'
  | 'modern-editorial'
  | 'ramadan'
  | 'eid'
  | 'friday'
  | 'motivational'
  | 'graduation'
  | 'birthday'
  | 'friendship'
  | 'gratitude'
  | 'personal-letters';

export interface StudioTemplate {
  id: string;
  name: string;
  subtitle: string;
  category?: TemplateCategory;
  ratio: CanvasRatio;
  supportedRatios?: CanvasRatio[];
  tags?: string[];
  primaryFont?: string;
  palette?: string[];
  backdropType: StudioBackdropType;
  backdropValue: string;
  backdropBaseColor?: string;
  bgDim: number;
  bgBlur: number;
  bgOverlayColor?: string;
  bgOverlayOpacity?: number;
  bgNoise?: number;
  bgVignette?: number;
  layers: StudioLayer[];
}

export interface StudioDraft {
  id: string;
  name: string;
  updatedAt: string;
  ratio: CanvasRatio;
  backdropType: StudioBackdropType;
  backdropValue: string;
  backdropBaseColor?: string;
  bgPosX: number;
  bgPosY: number;
  bgDim: number;
  bgBlur: number;
  bgBrightness?: number;
  bgContrast?: number;
  bgSaturation?: number;
  bgOverlayColor?: string;
  bgOverlayOpacity?: number;
  bgNoise?: number;
  bgVignette?: number;
  extractedPalette?: string[];
  signature: string;
  showSignature: boolean;
  layers: StudioLayer[];
}

export interface StudioRemixPayload {
  backgroundSrc?: string;
  quoteText?: string;
  sourceLabel?: string;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  likedIds: string[];
  folderAssignments: Record<string, string[]>;
  folders: SavedFolder[];
  hiddenQuoteIds: string[];
  seenQuoteIds: string[];
  customCreations: CustomCreation[];
  drafts: StudioDraft[];
  journalEntries: JournalEntry[];
  timeCapsules: TimeCapsule[];
  reminderRules: ReminderRule[];
  signature: string;
  visitedDays: string[];
  streakCount: number;
  recommendationSettings?: RecommendationSettings;
  recommendationSignals?: RecommendationSignals;
  pinnedIds?: string[];
  itemTags?: Record<string, string[]>;
  itemMeta?: Record<string, FavoriteItemMeta>;
  scheduledMessageReminders?: ScheduledMessageReminder[];
  trashedJournalEntries?: JournalEntry[];
  hiddenMemoryIds?: string[];
}
