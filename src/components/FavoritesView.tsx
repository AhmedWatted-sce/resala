import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  BellRing,
  Bookmark,
  BookOpen,
  Check,
  CheckSquare,
  Compass,
  CopyCheck,
  Download,
  Edit3,
  Folder,
  FolderInput,
  FolderPlus,
  GripVertical,
  LayoutGrid,
  List,
  PenLine,
  Pin,
  Plus,
  Rows3,
  Search,
  Share2,
  Square,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { QUOTES_DATA } from '../data/quotes';
import {
  CustomCreation,
  FavoriteItemMeta,
  FavoritesCardSize,
  FavoritesShelfFilter,
  FavoritesSortOption,
  FavoritesViewMode,
  FolderCoverType,
  FolderTone,
  QuoteItem,
  ReminderSchedulePreset,
  SavedFolder,
  ScheduledMessageReminder,
  StudioRemixPayload,
  UndoFavoritesSnapshot,
} from '../types';
import {
  collectLibraryTags,
  DEFAULT_FAVORITES_PREFS,
  detectDuplicateFavorites,
  DuplicateGroup,
  FAVORITES_PREFS_KEY,
  filterAndSortCreations,
  filterAndSortSavedQuotes,
  formatArabicShortDate,
  formatReminderArabic,
  getReadableExcerpt,
  parseFavoritesUiPreferences,
  resolveFolderAccentColor,
  resolveFolderCoverStyle,
} from '../utils/favoritesEngine';
import { FavoriteReaderModal } from './FavoriteReaderModal';
import { FavoritesFolderModal } from './FavoritesFolderModal';
import { RemindMessageModal } from './RemindMessageModal';

interface FavoritesViewProps {
  likedIds: string[];
  customCreations: CustomCreation[];
  folders: SavedFolder[];
  folderAssignments: Record<string, string[]>;
  pinnedIds: string[];
  itemTags: Record<string, string[]>;
  itemMeta: Record<string, FavoriteItemMeta>;
  scheduledReminders: ScheduledMessageReminder[];
  pendingOpenItemId?: string | null;
  onConsumePendingOpen?: () => void;
  onNavigateTab?: (tab: 'today' | 'explore' | 'studio') => void;
  onCreateFolder: (
    name: string,
    tone: FolderTone,
    options?: Pick<SavedFolder, 'customColor' | 'coverType' | 'coverValue'>
  ) => SavedFolder;
  onUpdateFolder: (
    folderId: string,
    patch: Partial<Pick<SavedFolder, 'name' | 'tone' | 'customColor' | 'coverType' | 'coverValue'>>
  ) => void;
  onDeleteFolder: (folderId: string) => void;
  onOpenFolderAssign: (itemId: string) => void;
  onAssignItemToFolder: (itemId: string, folderId: string) => boolean;
  onBulkAssignToFolder: (itemIds: string[], folderId: string, mode: 'add' | 'move') => void;
  onTogglePin: (itemId: string) => boolean;
  onAddTag: (itemId: string, tag: string) => boolean;
  onRemoveTag: (itemId: string, tag: string) => void;
  onRecordViewed: (itemId: string) => void;
  onReorderItems: (sourceId: string, targetId: string) => void;
  onBulkRemove: (
    quoteIds: string[],
    creationIds: string[],
    label?: string
  ) => UndoFavoritesSnapshot;
  onRestoreSnapshot: (snapshot: UndoFavoritesSnapshot) => void;
  onMergeDuplicateGroup: (
    keepId: string,
    duplicateIds: string[],
    kind: 'quote' | 'creation'
  ) => UndoFavoritesSnapshot;
  onScheduleReminder: (input: {
    quoteId?: string;
    creationId?: string;
    title: string;
    snippet: string;
    scheduledFor: string;
    preset: ReminderSchedulePreset;
  }) => ScheduledMessageReminder;
  onDeleteReminder: (id: string) => void;
  onShareQuote: (quote: QuoteItem) => void;
  onShareCreation: (creation: CustomCreation) => void;
  onDownload: (src: string) => void;
  onRemixInStudio: (payload: StudioRemixPayload) => void;
  onToast: (
    msg: string,
    options?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
  ) => void;
}

const SORT_OPTIONS: { id: FavoritesSortOption; label: string }[] = [
  { id: 'newest', label: 'الأحدث' },
  { id: 'oldest', label: 'الأقدم' },
  { id: 'most-read', label: 'الأكثر قراءة' },
  { id: 'category', label: 'حسب التصنيف' },
  { id: 'author', label: 'حسب اسم الكاتب' },
];

const CARD_SIZE_OPTIONS: { id: FavoritesCardSize; label: string }[] = [
  { id: 'sm', label: 'صغير' },
  { id: 'md', label: 'متوسط' },
  { id: 'lg', label: 'كبير' },
];

const SHELF_FILTERS: { id: FavoritesShelfFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'pinned', label: 'المثبتة' },
  { id: 'recent-saved', label: 'حُفظت حديثاً' },
  { id: 'recent-viewed', label: 'شُوهدت مؤخراً' },
  { id: 'reminders', label: 'تذكيرات مجدولة' },
];

function readUiPrefs() {
  try {
    const raw = localStorage.getItem(FAVORITES_PREFS_KEY);
    return raw ? parseFavoritesUiPreferences(JSON.parse(raw)) : DEFAULT_FAVORITES_PREFS;
  } catch {
    return DEFAULT_FAVORITES_PREFS;
  }
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  likedIds,
  customCreations,
  folders,
  folderAssignments,
  pinnedIds,
  itemTags,
  itemMeta,
  scheduledReminders,
  pendingOpenItemId,
  onConsumePendingOpen,
  onNavigateTab,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
  onOpenFolderAssign,
  onAssignItemToFolder,
  onBulkAssignToFolder,
  onTogglePin,
  onAddTag,
  onRemoveTag,
  onRecordViewed,
  onReorderItems,
  onBulkRemove,
  onRestoreSnapshot,
  onMergeDuplicateGroup,
  onScheduleReminder,
  onDeleteReminder,
  onShareQuote,
  onShareCreation,
  onDownload,
  onRemixInStudio,
  onToast,
}) => {
  const initialPrefs = useMemo(() => readUiPrefs(), []);

  const [subTab, setSubTab] = useState<'saved' | 'creations' | 'folders' | 'reminders'>('saved');
  const [viewMode, setViewMode] = useState<FavoritesViewMode>(initialPrefs.viewMode);
  const [cardSize, setCardSize] = useState<FavoritesCardSize>(initialPrefs.cardSize);
  const [sortBy, setSortBy] = useState<FavoritesSortOption>(initialPrefs.sortBy);
  const [shelfFilter, setShelfFilter] = useState<FavoritesShelfFilter>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Selection & bulk controls
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [bulkMoveMode, setBulkMoveMode] = useState<'add' | 'move'>('add');
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Modals: Full-Text Reader, Reminder, Folder Create/Edit, Duplicates
  const [readerQuote, setReaderQuote] = useState<QuoteItem | null>(null);
  const [readerCreation, setReaderCreation] = useState<CustomCreation | null>(null);
  const [remindTarget, setRemindTarget] = useState<{
    quoteId?: string;
    creationId?: string;
    title: string;
    snippet: string;
  } | null>(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<SavedFolder | null>(null);
  const [duplicatesModalOpen, setDuplicatesModalOpen] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<SavedFolder | null>(null);

  // Drag & drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const [dropCardId, setDropCardId] = useState<string | null>(null);

  // Persist UI preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        FAVORITES_PREFS_KEY,
        JSON.stringify({ viewMode, cardSize, sortBy })
      );
    } catch {
      // ignore storage quota
    }
  }, [viewMode, cardSize, sortBy]);

  // Saved quotes hydrated from static catalog (preserving saved order)
  const savedQuotes = useMemo(() => {
    return likedIds
      .map((id) => QUOTES_DATA.find((q) => q.id === id))
      .filter((q): q is QuoteItem => Boolean(q));
  }, [likedIds]);

  // Open target quote when triggered from a notification toast
  useEffect(() => {
    if (!pendingOpenItemId) return;
    const q = QUOTES_DATA.find((item) => item.id === pendingOpenItemId);
    if (q) {
      setSubTab('saved');
      setReaderCreation(null);
      setReaderQuote(q);
      onRecordViewed(q.id);
    } else {
      const c = customCreations.find((item) => item.id === pendingOpenItemId);
      if (c) {
        setSubTab('creations');
        setReaderQuote(null);
        setReaderCreation(c);
        onRecordViewed(c.id);
      }
    }
    onConsumePendingOpen?.();
  }, [pendingOpenItemId, customCreations, onConsumePendingOpen, onRecordViewed]);

  const filteredQuotes = useMemo(
    () =>
      filterAndSortSavedQuotes({
        quotes: savedQuotes,
        likedOrder: likedIds,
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
      }),
    [
      savedQuotes,
      likedIds,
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
    ]
  );

  const filteredCreations = useMemo(
    () =>
      filterAndSortCreations({
        creations: customCreations,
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
      }),
    [
      customCreations,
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
    ]
  );

  const availableTags = useMemo(
    () => collectLibraryTags(savedQuotes, customCreations, itemTags),
    [savedQuotes, customCreations, itemTags]
  );

  const duplicateGroups = useMemo(
    () => detectDuplicateFavorites({ savedQuotes, customCreations }),
    [savedQuotes, customCreations]
  );

  const activeReminders = useMemo(
    () =>
      scheduledReminders
        .filter((r) => !r.dismissed)
        .sort((a, b) => Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor)),
    [scheduledReminders]
  );

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const reminderItemIds = useMemo(() => {
    const s = new Set<string>();
    activeReminders.forEach((r) => {
      if (r.quoteId) s.add(r.quoteId);
      if (r.creationId) s.add(r.creationId);
    });
    return s;
  }, [activeReminders]);

  const folderItemCount = (folderId: string) => {
    let count = 0;
    Object.entries(folderAssignments).forEach(([itemId, ids]) => {
      if (!ids.includes(folderId)) return;
      if (likedIds.includes(itemId) || customCreations.some((c) => c.id === itemId)) {
        count += 1;
      }
    });
    return count;
  };

  // Clear selection when switching main content tab
  useEffect(() => {
    setSelectedIds([]);
  }, [subTab]);

  // Reader Prev/Next navigation
  const activeReaderList = subTab === 'creations' ? filteredCreations : filteredQuotes;
  const activeReaderIndex = readerQuote
    ? filteredQuotes.findIndex((q) => q.id === readerQuote.id)
    : readerCreation
    ? filteredCreations.findIndex((c) => c.id === readerCreation.id)
    : -1;

  const openQuoteReader = (quote: QuoteItem) => {
    onRecordViewed(quote.id);
    setReaderCreation(null);
    setReaderQuote(quote);
  };

  const openCreationReader = (creation: CustomCreation) => {
    onRecordViewed(creation.id);
    setReaderQuote(null);
    setReaderCreation(creation);
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleSelectableIds =
    subTab === 'creations'
      ? filteredCreations.map((c) => c.id)
      : filteredQuotes.map((q) => q.id);

  const handleSelectAllVisible = () => {
    if (selectedIds.length === visibleSelectableIds.length && visibleSelectableIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleSelectableIds);
    }
  };

  const triggerUndoableRemove = (qIds: string[], cIds: string[], label?: string) => {
    const snap = onBulkRemove(qIds, cIds, label);
    setSelectedIds([]);
    setSelectionMode(false);
    onToast(snap.label, {
      actionLabel: 'تراجع',
      onAction: () => {
        onRestoreSnapshot(snap);
        onToast('تمت استعادة المحذوفات');
      },
      durationMs: 6500,
    });
  };

  const handleMergeDuplicate = (group: DuplicateGroup) => {
    const snap = onMergeDuplicateGroup(group.keepId, group.duplicateIds, group.kind);
    onToast('تم حذف المكرر ودمج المجلدات والوسوم', {
      actionLabel: 'تراجع',
      onAction: () => {
        onRestoreSnapshot(snap);
        onToast('تم التراجع عن الدمج');
      },
      durationMs: 6500,
    });
  };

  const handleSaveFolderModal = (payload: {
    folderId?: string;
    name: string;
    tone: FolderTone;
    customColor?: string;
    coverType: FolderCoverType;
    coverValue?: string;
  }) => {
    if (payload.folderId) {
      onUpdateFolder(payload.folderId, {
        name: payload.name,
        tone: payload.tone,
        customColor: payload.customColor,
        coverType: payload.coverType,
        coverValue: payload.coverValue,
      });
      onToast(`تم تحديث مجلد «${payload.name}»`);
    } else {
      const created = onCreateFolder(payload.name, payload.tone, {
        customColor: payload.customColor,
        coverType: payload.coverType,
        coverValue: payload.coverValue,
      });
      onToast(`تم إنشاء مجلد «${created.name}»`);
    }
  };

  const handleDropOnFolder = (e: React.DragEvent, folder: SavedFolder) => {
    e.preventDefault();
    setDropFolderId(null);
    const dragged = draggingId || e.dataTransfer.getData('text/plain');
    setDraggingId(null);
    if (!dragged) return;
    const added = onAssignItemToFolder(dragged, folder.id);
    onToast(
      added ? `أُضيفت إلى مجلد «${folder.name}»` : `موجودة بالفعل في «${folder.name}»`
    );
  };

  const handleDropOnCard = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    setDropCardId(null);
    const dragged = draggingId || e.dataTransfer.getData('text/plain');
    setDraggingId(null);
    if (!dragged || dragged === targetId) return;
    onReorderItems(dragged, targetId);
  };

  // Grid columns & typography sizing based on adjustable card size
  const gridColsClass =
    cardSize === 'sm'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5'
      : cardSize === 'lg'
      ? 'grid-cols-1 lg:grid-cols-2 gap-5'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4';

  const cardTextClass =
    cardSize === 'sm'
      ? 'text-[14.5px] leading-[1.82]'
      : cardSize === 'lg'
      ? 'text-[17.5px] sm:text-[18.5px] leading-[1.92]'
      : 'text-[15.5px] sm:text-[16.5px] leading-[1.88]';

  const excerptLimit = cardSize === 'sm' ? 115 : cardSize === 'lg' ? 280 : 175;

  const hasActiveFilters = Boolean(
    searchQuery.trim() || selectedFolderId || selectedTag || shelfFilter !== 'all'
  );

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedFolderId(null);
    setSelectedTag(null);
    setShelfFilter('all');
  };

  const folderNameMap = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

  return (
    <section className="max-w-7xl w-full mx-auto mobile-page-padding md:pt-8 md:pb-16 px-4 md:px-10">
      {/* Editorial Library Header */}
      <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-5 pb-4 border-b border-line">
        <div className="min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-[1.25] text-balance">
            مفضلاتي
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-soft mt-1.5 tabular-nums">
            <span>{savedQuotes.length} رسالة محفوظة</span>
            <span aria-hidden="true">·</span>
            <span>{customCreations.length} تصميم</span>
            <span aria-hidden="true">·</span>
            <span>{folders.length} مجلد</span>
            {pinnedIds.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{pinnedIds.length} مثبتة</span>
              </>
            )}
            {activeReminders.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-brass-text font-semibold">
                  {activeReminders.length} تذكير قادم
                </span>
              </>
            )}
          </div>
        </div>

        {/* Library Actions + Section Tabs */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDuplicatesModalOpen(true)}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                duplicateGroups.length > 0
                  ? 'bg-ivory border-brass text-brass-text hover:bg-canvas'
                  : 'bg-ivory border-line hover:border-brass/60 text-ink-2'
              }`}
            >
              <CopyCheck className="w-3.5 h-3.5" />
              <span>كشف التكرار</span>
              {duplicateGroups.length > 0 && (
                <span className="tabular-nums font-bold">({duplicateGroups.length})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingFolder(null);
                setFolderModalOpen(true);
              }}
              className="h-9 px-3 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>مجلد جديد</span>
            </button>
          </div>
        </div>
      </header>

      {/* Primary Content Tabs */}
      <nav
        aria-label="أقسام المكتبة"
        className="flex items-center gap-5 border-b border-line mb-5 overflow-x-auto no-scrollbar"
      >
        {(
          [
            { id: 'saved', label: `الرسائل (${savedQuotes.length})` },
            { id: 'creations', label: `تصاميمي (${customCreations.length})` },
            { id: 'folders', label: `المجلدات (${folders.length})` },
            { id: 'reminders', label: `التذكيرات (${activeReminders.length})` },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`relative pb-3 text-[13px] transition-colors min-h-[40px] cursor-pointer whitespace-nowrap shrink-0 ${
                active ? 'text-ink font-bold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass rounded-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Library Control Toolbar (for Saved Messages & Creations) */}
      {(subTab === 'saved' || subTab === 'creations') && (
        <div className="flex flex-col gap-3.5 mb-6">
          {/* Row 1: Search, Sort, View Modes, Card Size, Multi-select */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث داخل محفوظاتك بالنص، الكاتب، التصنيف أو الوسم..."
                aria-label="ابحث داخل محفوظاتك"
                className="w-full h-10 bg-ivory border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl pr-10 pl-9 text-sm text-ink placeholder:text-ink-faint outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Right controls cluster: Sort + View Mode + Card Size + Select */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Sort selector */}
              <label className="flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-ivory border border-line text-xs text-ink-2">
                <ArrowUpDown className="w-3.5 h-3.5 text-brass-text shrink-0" />
                <select
                  aria-label="ترتيب المحفوظات"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as FavoritesSortOption)}
                  className="bg-transparent text-xs font-semibold text-ink outline-none cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              {/* View mode segmented buttons */}
              <div
                role="group"
                aria-label="نمط العرض"
                className="inline-flex items-center p-1 rounded-lg bg-canvas border border-line"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="عرض الشبكة"
                  aria-label="عرض الشبكة"
                  aria-pressed={viewMode === 'grid'}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-ivory text-ink shadow-xs font-semibold'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">شبكة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="عرض القائمة"
                  aria-label="عرض القائمة"
                  aria-pressed={viewMode === 'list'}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-ivory text-ink shadow-xs font-semibold'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">قائمة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  title="عرض مضغوط"
                  aria-label="عرض مضغوط"
                  aria-pressed={viewMode === 'compact'}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    viewMode === 'compact'
                      ? 'bg-ivory text-ink shadow-xs font-semibold'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Rows3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">مضغوط</span>
                </button>
              </div>

              {/* Card size adjustment (meaningful in grid/list) */}
              {viewMode !== 'compact' && (
                <div
                  role="group"
                  aria-label="حجم البطاقات"
                  className="inline-flex items-center p-1 rounded-lg bg-canvas border border-line"
                >
                  {CARD_SIZE_OPTIONS.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setCardSize(sz.id)}
                      aria-pressed={cardSize === sz.id}
                      className={`h-7 px-2.5 rounded-md text-xs cursor-pointer transition-colors whitespace-nowrap ${
                        cardSize === sz.id
                          ? 'bg-ivory text-ink shadow-xs font-semibold'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Multi-select toggle */}
              <button
                type="button"
                onClick={() => {
                  setSelectionMode((v) => !v);
                  if (selectionMode) setSelectedIds([]);
                }}
                aria-pressed={selectionMode}
                className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  selectionMode
                    ? 'bg-cta-bg border-cta-bg text-cta-fg'
                    : 'bg-ivory border-line hover:border-brass/60 text-ink'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{selectionMode ? 'إنهاء التحديد' : 'تحديد متعدد'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Shelf Filters + Drag-and-Drop Folder Dropzones + Tags */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {SHELF_FILTERS.map((sf) => {
                const active = shelfFilter === sf.id;
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setShelfFilter(sf.id)}
                    aria-pressed={active}
                    className={`h-8 px-3 rounded-lg text-xs whitespace-nowrap cursor-pointer border transition-colors shrink-0 ${
                      active
                        ? 'bg-cta-bg border-cta-bg text-cta-fg font-semibold'
                        : 'bg-ivory border-line text-ink-2 hover:border-brass/50'
                    }`}
                  >
                    {sf.label}
                  </button>
                );
              })}

              {folders.length > 0 && <span className="w-px h-5 bg-line mx-1 shrink-0" />}

              {/* Folder Filter Chips that ALSO act as HTML5 Drag-and-Drop targets */}
              {folders.map((folder) => {
                const active = selectedFolderId === folder.id;
                const isDropTarget = dropFolderId === folder.id;
                const accent = resolveFolderAccentColor(folder);
                const count = folderItemCount(folder.id);
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => setSelectedFolderId(active ? null : folder.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dropFolderId !== folder.id) setDropFolderId(folder.id);
                    }}
                    onDragLeave={() => {
                      if (dropFolderId === folder.id) setDropFolderId(null);
                    }}
                    onDrop={(e) => handleDropOnFolder(e, folder)}
                    title="انقر للتصفية أو اسحب أي بطاقة وأفلتها هنا"
                    className={`h-8 px-3 rounded-lg text-xs whitespace-nowrap cursor-pointer border transition-all flex items-center gap-1.5 shrink-0 ${
                      isDropTarget
                        ? 'bg-canvas border-brass ring-2 ring-brass/45 scale-[1.03] text-ink font-bold'
                        : active
                        ? 'bg-canvas border-brass text-ink font-semibold'
                        : 'bg-ivory border-line text-ink-2 hover:border-brass/50'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: accent }}
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                    />
                    <span>{folder.name}</span>
                    <span className="text-[11px] text-ink-muted tabular-nums">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Personal Tag Filter Row */}
            {availableTags.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="flex items-center gap-1 text-[11px] text-ink-muted shrink-0 ml-1">
                  <Tag className="w-3 h-3 text-brass-text" />
                  <span>الوسوم:</span>
                </span>
                {selectedTag && (
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className="h-7 px-2.5 rounded-md bg-canvas border border-line text-[11px] text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap shrink-0"
                  >
                    الكل
                  </button>
                )}
                {availableTags.map((item) => {
                  const active = selectedTag === item.tag;
                  return (
                    <button
                      key={item.tag}
                      type="button"
                      onClick={() => setSelectedTag(active ? null : item.tag)}
                      className={`h-7 px-2.5 rounded-md text-[11px] border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-cta-bg border-cta-bg text-cta-fg font-semibold'
                          : 'bg-ivory border-line text-ink-2 hover:border-brass/50'
                      }`}
                    >
                      #{item.tag} ({item.count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk Action Bar (shown in selection mode or when >=1 item checked) */}
      {(selectionMode || selectedIds.length > 0) &&
        (subTab === 'saved' || subTab === 'creations') && (
          <div className="mb-5 p-3 rounded-xl bg-ivory border border-brass/50 shadow-[var(--shadow-sm)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="h-8 px-3 rounded-lg bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
              >
                {selectedIds.length === visibleSelectableIds.length &&
                visibleSelectableIds.length > 0
                  ? 'إلغاء تحديد الكل'
                  : 'تحديد الكل'}
              </button>
              <span className="text-xs font-semibold text-ink tabular-nums">
                تم تحديد {selectedIds.length} عنصر
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setBulkMoveOpen(true)}
                className="h-8 px-3 rounded-lg bg-canvas border border-line hover:border-brass disabled:opacity-40 text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FolderInput className="w-3.5 h-3.5 text-brass-text" />
                <span>نقل إلى مجلد</span>
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setBulkDeleteConfirmOpen(true)}
                className="h-8 px-3 rounded-lg bg-crimson/10 border border-crimson/35 hover:bg-crimson/15 disabled:opacity-40 text-xs font-semibold text-crimson flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف المحدد</span>
              </button>
            </div>
          </div>
        )}

      {/* ==================== TAB: SAVED MESSAGES ==================== */}
      {subTab === 'saved' && (
        filteredQuotes.length === 0 ? (
          <div className="rounded-2xl bg-ivory border border-line p-10 sm:p-14 flex flex-col items-center justify-center text-center">
            <Bookmark className="w-9 h-9 mb-3 text-brass-text/75" strokeWidth={1.5} />
            <h2 className="font-display text-xl font-bold text-ink mb-1.5">
              {savedQuotes.length === 0
                ? 'مكتبتك الشخصية بانتظار أول رسالة'
                : 'لا توجد رسائل مطابقة لاختيارك'}
            </h2>
            <p className="text-xs text-ink-soft max-w-md leading-relaxed mb-5">
              {savedQuotes.length === 0
                ? 'احفظ ما يلامس قلبك من «اليوم» أو «استكشف»، ثم نظّم رسائلك في مجلدات مخصصة ووسوم وتذكيرات.'
                : 'جرّب تعديل كلمات البحث أو مسح الفلاتر لعرض جميع الرسائل المحفوظة.'}
            </p>
            {savedQuotes.length === 0 ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {onNavigateTab && (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('explore')}
                      className="h-10 px-4 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Compass className="w-4 h-4" />
                      <span>استكشف الرسائل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('today')}
                      className="h-10 px-4 rounded-xl bg-canvas border border-line hover:border-brass text-ink text-xs font-semibold cursor-pointer"
                    >
                      رسالة اليوم
                    </button>
                  </>
                )}
              </div>
            ) : (
              hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="h-10 px-4 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold cursor-pointer"
                >
                  مسح كل الفلاتر
                </button>
              )
            )}
          </div>
        ) : viewMode === 'compact' ? (
          /* COMPACT VIEW */
          <div className="rounded-2xl bg-ivory border border-line divide-y divide-line overflow-hidden">
            {filteredQuotes.map((quote) => {
              const isPinned = pinnedSet.has(quote.id);
              const isSelected = selectedSet.has(quote.id);
              const hasRem = reminderItemIds.has(quote.id);
              const qFolders = (folderAssignments[quote.id] || [])
                .map((id) => folderNameMap.get(id))
                .filter((f): f is SavedFolder => Boolean(f));
              const qTags = itemTags[quote.id] || [];
              const meta = itemMeta[quote.id];

              return (
                <div
                  key={quote.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(quote.id);
                    e.dataTransfer.setData('text/plain', quote.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropFolderId(null);
                    setDropCardId(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (draggingId && draggingId !== quote.id) setDropCardId(quote.id);
                  }}
                  onDrop={(e) => handleDropOnCard(e, quote.id)}
                  className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    dropCardId === quote.id
                      ? 'bg-canvas ring-1 ring-inset ring-brass'
                      : isSelected
                      ? 'bg-canvas/90'
                      : 'hover:bg-canvas/55'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {selectionMode ? (
                      <button
                        type="button"
                        onClick={() => toggleSelectItem(quote.id)}
                        aria-label={`تحديد ${quote.title}`}
                        className="text-brass-text shrink-0 cursor-pointer p-1"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-ink-muted" />
                        )}
                      </button>
                    ) : (
                      <GripVertical
                        className="w-4 h-4 text-ink-faint shrink-0 hidden sm:block cursor-grab"
                        aria-hidden="true"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        selectionMode ? toggleSelectItem(quote.id) : openQuoteReader(quote)
                      }
                      className="min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isPinned && (
                          <Pin className="w-3.5 h-3.5 text-brass-text shrink-0" aria-label="مثبتة" />
                        )}
                        <span className="font-quote text-sm sm:text-[15px] text-ink font-medium truncate">
                          {quote.text || quote.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted mt-0.5">
                        <span className="text-brass-text font-medium">{quote.category}</span>
                        {(quote.author || quote.sourceRef) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px]">
                              {quote.author || quote.sourceRef}
                            </span>
                          </>
                        )}
                        {qFolders.map((f) => (
                          <React.Fragment key={f.id}>
                            <span aria-hidden="true">·</span>
                            <span>{f.name}</span>
                          </React.Fragment>
                        ))}
                        {qTags.map((t) => (
                          <React.Fragment key={t}>
                            <span aria-hidden="true">·</span>
                            <span>#{t}</span>
                          </React.Fragment>
                        ))}
                        {(meta?.viewCount ?? 0) > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{meta?.viewCount} قراءة</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openQuoteReader(quote)}
                      title="وضع القراءة الكاملة"
                      aria-label="قراءة النص كاملاً"
                      className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRemindTarget({
                          quoteId: quote.id,
                          title: quote.title || quote.category,
                          snippet: quote.text || quote.title,
                        })
                      }
                      title="ذكّرني بهذه الرسالة"
                      aria-label="ذكّرني بهذه الرسالة"
                      className={`w-8 h-8 rounded-lg hover:bg-canvas flex items-center justify-center cursor-pointer ${
                        hasRem ? 'text-brass-text' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      <BellRing className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const p = onTogglePin(quote.id);
                        onToast(p ? 'تم تثبيت الرسالة' : 'تم إلغاء التثبيت');
                      }}
                      title={isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
                      aria-label={isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
                      className={`w-8 h-8 rounded-lg hover:bg-canvas flex items-center justify-center cursor-pointer ${
                        isPinned ? 'text-brass-text' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerUndoableRemove([quote.id], [], 'تمت إزالة الرسالة')}
                      title="إزالة"
                      aria-label="إزالة من المفضلة"
                      className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === 'list' ? (
          /* LIST VIEW */
          <div className="flex flex-col gap-3">
            {filteredQuotes.map((quote) => {
              const isPinned = pinnedSet.has(quote.id);
              const isSelected = selectedSet.has(quote.id);
              const hasRem = reminderItemIds.has(quote.id);
              const meta = itemMeta[quote.id];
              const qFolders = (folderAssignments[quote.id] || [])
                .map((id) => folderNameMap.get(id))
                .filter((f): f is SavedFolder => Boolean(f));
              const qTags = itemTags[quote.id] || [];
              const { excerpt, isTruncated } = getReadableExcerpt(quote.text, 240);

              return (
                <article
                  key={quote.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(quote.id);
                    e.dataTransfer.setData('text/plain', quote.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropFolderId(null);
                    setDropCardId(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (draggingId && draggingId !== quote.id) setDropCardId(quote.id);
                  }}
                  onDrop={(e) => handleDropOnCard(e, quote.id)}
                  className={`rounded-2xl bg-ivory border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    dropCardId === quote.id
                      ? 'border-brass ring-2 ring-brass/35'
                      : isSelected
                      ? 'border-brass bg-canvas/85'
                      : 'border-line hover:border-brass/65'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {selectionMode ? (
                      <button
                        type="button"
                        onClick={() => toggleSelectItem(quote.id)}
                        aria-label={`تحديد ${quote.title}`}
                        className="mt-1 text-brass-text shrink-0 cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5" />
                        ) : (
                          <Square className="w-5 h-5 text-ink-muted" />
                        )}
                      </button>
                    ) : (
                      quote.src && (
                        <button
                          type="button"
                          onClick={() => openQuoteReader(quote)}
                          className="w-16 h-20 rounded-xl overflow-hidden border border-line bg-canvas shrink-0 cursor-pointer"
                        >
                          <img
                            src={quote.src}
                            alt={quote.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-soft mb-1.5">
                        {isPinned && (
                          <span className="inline-flex items-center gap-1 font-semibold text-brass-text">
                            <Pin className="w-3 h-3" />
                            <span>مثبتة</span>
                          </span>
                        )}
                        {isPinned && <span aria-hidden="true">·</span>}
                        <span className="font-semibold text-brass-text">{quote.category}</span>
                        {(quote.author || quote.sourceRef) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{quote.author || quote.sourceRef}</span>
                          </>
                        )}
                        {meta?.savedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatArabicShortDate(meta.savedAt)}</span>
                          </>
                        )}
                        {qFolders.map((f) => (
                          <React.Fragment key={f.id}>
                            <span aria-hidden="true">·</span>
                            <span className="text-ink font-medium">{f.name}</span>
                          </React.Fragment>
                        ))}
                        {qTags.map((t) => (
                          <React.Fragment key={t}>
                            <span aria-hidden="true">·</span>
                            <span>#{t}</span>
                          </React.Fragment>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          selectionMode ? toggleSelectItem(quote.id) : openQuoteReader(quote)
                        }
                        className="text-right block w-full cursor-pointer"
                      >
                        <p className="font-quote text-base sm:text-[17px] text-ink leading-[1.85] text-balance break-words">
                          {quote.src ? quote.title : excerpt}
                        </p>
                      </button>

                      {isTruncated && !quote.src && (
                        <button
                          type="button"
                          onClick={() => openQuoteReader(quote)}
                          className="mt-1.5 text-xs font-semibold text-brass-text hover:underline cursor-pointer"
                        >
                          اقرأ الرسالة كاملة
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openQuoteReader(quote)}
                      title="فتح القراءة الكاملة"
                      className="h-9 px-3 rounded-lg bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-brass-text" />
                      <span>قراءة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRemindTarget({
                          quoteId: quote.id,
                          title: quote.title || quote.category,
                          snippet: quote.text || quote.title,
                        })
                      }
                      title="ذكّرني بهذه الرسالة"
                      aria-label="ذكّرني بهذه الرسالة"
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                        hasRem
                          ? 'bg-canvas border-brass text-brass-text'
                          : 'bg-canvas border-line hover:border-brass text-ink-2'
                      }`}
                    >
                      <BellRing className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenFolderAssign(quote.id)}
                      title="تعيين مجلد"
                      aria-label="تعيين مجلد"
                      className="w-9 h-9 rounded-lg bg-canvas border border-line hover:border-brass text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <FolderPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onShareQuote(quote)}
                      title="مشاركة"
                      aria-label="مشاركة"
                      className="w-9 h-9 rounded-lg bg-canvas border border-line hover:border-brass text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerUndoableRemove([quote.id], [], 'تمت إزالة الرسالة')}
                      title="إزالة"
                      aria-label="إزالة"
                      className="w-9 h-9 rounded-lg bg-canvas border border-line hover:border-crimson/50 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* RESPONSIVE EDITORIAL GRID VIEW (with adjustable card sizes & readable typography) */
          <div className={`grid ${gridColsClass}`}>
            {filteredQuotes.map((quote) => {
              const isPinned = pinnedSet.has(quote.id);
              const isSelected = selectedSet.has(quote.id);
              const hasRem = reminderItemIds.has(quote.id);
              const meta = itemMeta[quote.id];
              const qFolders = (folderAssignments[quote.id] || [])
                .map((id) => folderNameMap.get(id))
                .filter((f): f is SavedFolder => Boolean(f));
              const qTags = itemTags[quote.id] || [];
              const { excerpt, isTruncated } = getReadableExcerpt(quote.text, excerptLimit);

              return (
                <article
                  key={quote.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(quote.id);
                    e.dataTransfer.setData('text/plain', quote.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropFolderId(null);
                    setDropCardId(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (draggingId && draggingId !== quote.id) setDropCardId(quote.id);
                  }}
                  onDrop={(e) => handleDropOnCard(e, quote.id)}
                  className={`group rounded-2xl bg-ivory border flex flex-col justify-between transition-all shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] ${
                    cardSize === 'lg' ? 'p-6' : cardSize === 'sm' ? 'p-4' : 'p-5'
                  } ${
                    dropCardId === quote.id
                      ? 'border-brass ring-2 ring-brass/40'
                      : isSelected
                      ? 'border-brass ring-1 ring-brass/35 bg-canvas/70'
                      : 'border-line hover:border-brass/70'
                  }`}
                >
                  {/* Card Top Metadata Header (Unboxed, Zero-Pill) */}
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line-subtle">
                      <div className="flex items-center gap-1.5 text-xs text-ink-soft min-w-0 truncate">
                        {selectionMode && (
                          <button
                            type="button"
                            onClick={() => toggleSelectItem(quote.id)}
                            aria-label={`تحديد ${quote.title}`}
                            className="text-brass-text shrink-0 cursor-pointer ml-1"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-ink-muted" />
                            )}
                          </button>
                        )}
                        <span className="font-semibold text-brass-text shrink-0">
                          {quote.category}
                        </span>
                        {(quote.author || quote.sourceRef) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{quote.author || quote.sourceRef}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const p = onTogglePin(quote.id);
                            onToast(p ? 'تم تثبيت الرسالة' : 'تم إلغاء التثبيت');
                          }}
                          title={isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}
                          aria-label={isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}
                          className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer transition-colors ${
                            isPinned
                              ? 'text-brass-text bg-canvas'
                              : 'text-ink-muted hover:text-ink hover:bg-canvas'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRemindTarget({
                              quoteId: quote.id,
                              title: quote.title || quote.category,
                              snippet: quote.text || quote.title,
                            })
                          }
                          title="ذكّرني بهذه الرسالة"
                          aria-label="ذكّرني بهذه الرسالة"
                          className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer transition-colors ${
                            hasRem
                              ? 'text-brass-text bg-canvas'
                              : 'text-ink-muted hover:text-ink hover:bg-canvas'
                          }`}
                        >
                          <BellRing className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Readable Content Preview */}
                    {quote.src ? (
                      <button
                        type="button"
                        onClick={() =>
                          selectionMode ? toggleSelectItem(quote.id) : openQuoteReader(quote)
                        }
                        className="w-full text-right cursor-pointer flex flex-col gap-3"
                      >
                        <div
                          className={`w-full rounded-xl overflow-hidden bg-canvas border border-line ${
                            cardSize === 'sm' ? 'h-44' : cardSize === 'lg' ? 'h-72' : 'h-56'
                          }`}
                        >
                          <img
                            src={quote.src}
                            alt={quote.title}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="text-sm font-semibold text-ink truncate">
                          {quote.title}
                        </div>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          selectionMode ? toggleSelectItem(quote.id) : openQuoteReader(quote)
                        }
                        className="w-full text-right cursor-pointer block"
                      >
                        {quote.title && cardSize !== 'sm' && (
                          <div className="text-xs font-bold text-ink-soft mb-1.5 truncate">
                            {quote.title}
                          </div>
                        )}
                        <p
                          className={`font-quote text-ink text-balance break-words ${cardTextClass}`}
                        >
                          {excerpt}
                        </p>
                      </button>
                    )}

                    {isTruncated && !quote.src && (
                      <button
                        type="button"
                        onClick={() => openQuoteReader(quote)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brass-text hover:underline cursor-pointer"
                      >
                        <span>قراءة النص كاملاً</span>
                      </button>
                    )}
                  </div>

                  {/* Card Footer: Unboxed Folders/Tags + Quick Action Row */}
                  <div className="mt-4 pt-3 border-t border-line-subtle flex flex-col gap-2.5">
                    {(qFolders.length > 0 || qTags.length > 0 || (meta?.viewCount ?? 0) > 0) && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                        {qFolders.map((f, idx) => (
                          <React.Fragment key={f.id}>
                            {idx > 0 && <span aria-hidden="true">·</span>}
                            <span className="inline-flex items-center gap-1 text-ink font-medium">
                              <span
                                style={{ backgroundColor: resolveFolderAccentColor(f) }}
                                className="w-2 h-2 rounded-full"
                              />
                              {f.name}
                            </span>
                          </React.Fragment>
                        ))}
                        {qFolders.length > 0 && qTags.length > 0 && (
                          <span aria-hidden="true">·</span>
                        )}
                        {qTags.map((t, idx) => (
                          <React.Fragment key={t}>
                            {idx > 0 && <span aria-hidden="true">·</span>}
                            <span>#{t}</span>
                          </React.Fragment>
                        ))}
                        {(meta?.viewCount ?? 0) > 0 && (
                          <>
                            {(qFolders.length > 0 || qTags.length > 0) && (
                              <span aria-hidden="true">·</span>
                            )}
                            <span className="tabular-nums">{meta?.viewCount} قراءة</span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => openQuoteReader(quote)}
                        className="h-8 px-2.5 rounded-lg bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-brass-text" />
                        <span>قراءة</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenFolderAssign(quote.id)}
                          title="إضافة لمجلد"
                          aria-label="إضافة لمجلد"
                          className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onRemixInStudio({
                              backgroundSrc: quote.src,
                              quoteText: quote.src ? undefined : quote.text,
                              sourceLabel: quote.author || quote.sourceRef,
                            });
                          }}
                          title="فتح في الاستوديو"
                          aria-label="فتح في الاستوديو"
                          className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                        >
                          <PenLine className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareQuote(quote)}
                          title="مشاركة"
                          aria-label="مشاركة"
                          className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerUndoableRemove([quote.id], [], 'تمت إزالة الرسالة')
                          }
                          title="إزالة"
                          aria-label="إزالة"
                          className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* ==================== TAB: CUSTOM CREATIONS ==================== */}
      {subTab === 'creations' && (
        filteredCreations.length === 0 ? (
          <div className="rounded-2xl bg-ivory border border-line p-10 sm:p-14 flex flex-col items-center justify-center text-center">
            <PenLine className="w-9 h-9 mb-3 text-brass-text/75" strokeWidth={1.5} />
            <h2 className="font-display text-xl font-bold text-ink mb-1.5">
              {customCreations.length === 0
                ? 'لم تحفظ أي تصميم خاص بعد'
                : 'لا توجد تصاميم مطابقة'}
            </h2>
            <p className="text-xs text-ink-soft max-w-md leading-relaxed mb-5">
              {customCreations.length === 0
                ? 'صمّم بطاقاتك في استوديو التصميم أو عبر «صمّم لي» واحفظها هنا لتنظيمها ومشاركتها.'
                : 'جرّب تغيير البحث أو إزالة الفلاتر الحالية.'}
            </p>
            {customCreations.length === 0 && onNavigateTab ? (
              <button
                type="button"
                onClick={() => onNavigateTab('studio')}
                className="h-10 px-4 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PenLine className="w-4 h-4" />
                <span>افتح استوديو التصميم</span>
              </button>
            ) : (
              hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="h-10 px-4 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold cursor-pointer"
                >
                  مسح كل الفلاتر
                </button>
              )
            )}
          </div>
        ) : viewMode === 'compact' || viewMode === 'list' ? (
          <div className="flex flex-col gap-3">
            {filteredCreations.map((item) => {
              const isPinned = pinnedSet.has(item.id);
              const isSelected = selectedSet.has(item.id);
              const cTags = itemTags[item.id] || [];
              return (
                <article
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(item.id);
                    e.dataTransfer.setData('text/plain', item.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropFolderId(null);
                  }}
                  className={`rounded-2xl bg-ivory border p-3.5 flex items-center justify-between gap-3 ${
                    isSelected ? 'border-brass bg-canvas/85' : 'border-line hover:border-brass/65'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {selectionMode && (
                      <button
                        type="button"
                        onClick={() => toggleSelectItem(item.id)}
                        className="text-brass-text shrink-0 cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-ink-muted" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openCreationReader(item)}
                      className="w-14 h-16 rounded-lg overflow-hidden border border-line bg-canvas shrink-0 cursor-pointer"
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.caption || 'تصميم'}
                        className="w-full h-full object-contain"
                      />
                    </button>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openCreationReader(item)}
                        className="text-sm font-semibold text-ink truncate block text-right cursor-pointer"
                      >
                        {item.caption || 'تصميم خاص'}
                      </button>
                      <div className="text-[11px] text-ink-muted mt-0.5 flex flex-wrap items-center gap-1.5">
                        {isPinned && <span className="text-brass-text font-semibold">مثبت</span>}
                        {isPinned && <span aria-hidden="true">·</span>}
                        <span>{formatArabicShortDate(item.createdAt)}</span>
                        {cTags.map((t) => (
                          <React.Fragment key={t}>
                            <span aria-hidden="true">·</span>
                            <span>#{t}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenFolderAssign(item.id)}
                      aria-label="تعيين مجلد"
                      className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <FolderPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onShareCreation(item)}
                      aria-label="مشاركة"
                      className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(item.dataUrl)}
                      aria-label="تحميل"
                      title="تحميل"
                      className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerUndoableRemove([], [item.id], 'تم حذف التصميم')}
                      aria-label="حذف"
                      className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={`grid ${gridColsClass}`}>
            {filteredCreations.map((item) => {
              const isPinned = pinnedSet.has(item.id);
              const isSelected = selectedSet.has(item.id);
              const hasRem = reminderItemIds.has(item.id);
              const cTags = itemTags[item.id] || [];
              return (
                <article
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(item.id);
                    e.dataTransfer.setData('text/plain', item.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropFolderId(null);
                  }}
                  className={`group rounded-2xl bg-ivory border p-4 flex flex-col gap-3 transition-all ${
                    isSelected
                      ? 'border-brass ring-1 ring-brass/35 bg-canvas/75'
                      : 'border-line hover:border-brass/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {selectionMode && (
                        <button
                          type="button"
                          onClick={() => toggleSelectItem(item.id)}
                          className="text-brass-text cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <span className="truncate">{formatArabicShortDate(item.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const p = onTogglePin(item.id);
                          onToast(p ? 'تم تثبيت التصميم' : 'تم إلغاء التثبيت');
                        }}
                        aria-label="تثبيت"
                        className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                          isPinned ? 'text-brass-text bg-canvas' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRemindTarget({
                            creationId: item.id,
                            title: item.caption || 'تصميم خاص',
                            snippet: item.caption || 'تصميم محفوظ في مكتبتك',
                          })
                        }
                        aria-label="ذكّرني"
                        className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                          hasRem ? 'text-brass-text bg-canvas' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        <BellRing className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      selectionMode ? toggleSelectItem(item.id) : openCreationReader(item)
                    }
                    className={`w-full rounded-xl overflow-hidden bg-canvas border border-line cursor-pointer ${
                      cardSize === 'sm' ? 'h-48' : cardSize === 'lg' ? 'h-80' : 'h-60'
                    }`}
                  >
                    <img
                      src={item.dataUrl}
                      alt={item.caption || 'تصميم خاص'}
                      className="w-full h-full object-contain"
                    />
                  </button>

                  <div>
                    <div className="text-sm font-semibold text-ink truncate">
                      {item.caption || 'تصميم خاص'}
                    </div>
                    {cTags.length > 0 && (
                      <div className="text-[11px] text-ink-muted mt-0.5 truncate">
                        {cTags.map((t) => `#${t}`).join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-2 border-t border-line-subtle">
                    <button
                      type="button"
                      onClick={() => openCreationReader(item)}
                      className="h-8 px-2.5 rounded-lg bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink cursor-pointer"
                    >
                      معاينة
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenFolderAssign(item.id)}
                        aria-label="مجلد"
                        className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onShareCreation(item)}
                        aria-label="مشاركة"
                        className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerUndoableRemove([], [item.id], 'تم حذف التصميم')}
                        aria-label="حذف"
                        className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* ==================== TAB: FOLDERS MANAGEMENT (WITH COVERS & COLORS) ==================== */}
      {subTab === 'folders' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-soft">
              صنّف رسائلك وتصاميمك بألوان وأغلفة مخصصة، أو اسحب أي بطاقة وأفلتها فوق المجلد.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingFolder(null);
                setFolderModalOpen(true);
              }}
              className="h-10 px-4 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إنشاء مجلد جديد</span>
            </button>
          </div>

          {folders.length === 0 ? (
            <div className="rounded-2xl bg-ivory border border-line p-12 flex flex-col items-center justify-center text-center">
              <Folder className="w-9 h-9 mb-3 text-brass-text/75" strokeWidth={1.5} />
              <h2 className="font-display text-xl font-bold text-ink mb-1">
                لا توجد مجلدات بعد
              </h2>
              <p className="text-xs text-ink-soft max-w-sm mb-4">
                أنشئ مجلدك الأول واختر له لوناً وغلافاً يناسب طابع رسائلك.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingFolder(null);
                  setFolderModalOpen(true);
                }}
                className="h-10 px-4 rounded-xl bg-cta-bg text-cta-fg text-xs font-bold cursor-pointer"
              >
                إنشاء أول مجلد
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {folders.map((folder) => {
                const count = folderItemCount(folder.id);
                const accent = resolveFolderAccentColor(folder);
                const coverStyle = resolveFolderCoverStyle(folder);
                const isDropTarget = dropFolderId === folder.id;

                return (
                  <div
                    key={folder.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dropFolderId !== folder.id) setDropFolderId(folder.id);
                    }}
                    onDragLeave={() => {
                      if (dropFolderId === folder.id) setDropFolderId(null);
                    }}
                    onDrop={(e) => handleDropOnFolder(e, folder)}
                    className={`rounded-2xl bg-ivory border overflow-hidden flex flex-col transition-all ${
                      isDropTarget
                        ? 'border-brass ring-2 ring-brass/45'
                        : 'border-line hover:border-brass/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFolderId(folder.id);
                        setSubTab('saved');
                      }}
                      style={{
                        backgroundColor: coverStyle.backgroundColor,
                        backgroundImage: coverStyle.backgroundImage,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                      className="h-32 p-4 flex flex-col justify-between text-right cursor-pointer"
                    >
                      <span
                        style={{ backgroundColor: accent }}
                        className="w-9 h-9 rounded-xl text-[#FAF8F4] flex items-center justify-center shadow-xs"
                      >
                        <Folder className="w-4 h-4" />
                      </span>
                      <div className={coverStyle.isDarkSurface ? 'text-[#FAF8F4]' : 'text-ink'}>
                        <div className="font-display text-lg font-bold truncate">
                          {folder.name}
                        </div>
                        <div className="text-xs opacity-85 tabular-nums">
                          {count} عناصر محفوظة
                        </div>
                      </div>
                    </button>

                    <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-t border-line bg-ivory">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFolderId(folder.id);
                          setSubTab('saved');
                        }}
                        className="text-xs font-semibold text-brass-text hover:underline cursor-pointer"
                      >
                        فتح المجلد
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFolder(folder);
                            setFolderModalOpen(true);
                          }}
                          aria-label={`تعديل مجلد ${folder.name}`}
                          className="h-8 px-2.5 rounded-lg hover:bg-canvas text-xs font-semibold text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>تخصيص</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFolderToDelete(folder)}
                          aria-label={`حذف مجلد ${folder.name}`}
                          className="w-8 h-8 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB: SCHEDULED MESSAGE REMINDERS ==================== */}
      {subTab === 'reminders' && (
        <div className="max-w-3xl flex flex-col gap-4">
          {activeReminders.length === 0 ? (
            <div className="rounded-2xl bg-ivory border border-line p-12 flex flex-col items-center justify-center text-center">
              <Bell className="w-9 h-9 mb-3 text-brass-text/75" strokeWidth={1.5} />
              <h2 className="font-display text-xl font-bold text-ink mb-1">
                لا توجد تذكيرات مجدولة لرسائل معينة
              </h2>
              <p className="text-xs text-ink-soft max-w-md mb-4">
                من أي بطاقة أو من وضع القراءة اختر «ذكّرني بهذه الرسالة» لتعود لقراءتها لاحقاً اليوم أو غداً أو في أي وقت تختاره.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('saved')}
                className="h-10 px-4 rounded-xl bg-cta-bg text-cta-fg text-xs font-bold cursor-pointer"
              >
                عرض رسائلي المحفوظة
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-ivory border border-line divide-y divide-line overflow-hidden">
              {activeReminders.map((rem) => {
                const quote = rem.quoteId
                  ? QUOTES_DATA.find((q) => q.id === rem.quoteId)
                  : undefined;
                const creation = rem.creationId
                  ? customCreations.find((c) => c.id === rem.creationId)
                  : undefined;
                const fired = Boolean(rem.firedAt);

                return (
                  <div
                    key={rem.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-ink-soft mb-1">
                        <BellRing className="w-3.5 h-3.5 text-brass-text shrink-0" />
                        <span className="font-semibold text-ink tabular-nums">
                          {formatReminderArabic(rem.scheduledFor)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={fired ? 'text-sage font-semibold' : 'text-brass-text'}>
                          {fired ? 'تم الإرسال' : 'مجدول'}
                        </span>
                      </div>
                      <div className="font-quote text-base text-ink leading-relaxed line-clamp-2">
                        {rem.snippet || rem.title}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {(quote || creation) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (quote) openQuoteReader(quote);
                            else if (creation) openCreationReader(creation);
                          }}
                          className="h-9 px-3 rounded-lg bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink cursor-pointer"
                        >
                          فتح الرسالة
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteReminder(rem.id);
                          onToast('تم حذف التذكير');
                        }}
                        aria-label="حذف التذكير"
                        className="w-9 h-9 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODALS ==================== */}
      <FavoriteReaderModal
        quote={readerQuote}
        creation={readerCreation}
        itemMeta={
          readerQuote
            ? itemMeta[readerQuote.id]
            : readerCreation
            ? itemMeta[readerCreation.id]
            : undefined
        }
        isPinned={
          readerQuote
            ? pinnedSet.has(readerQuote.id)
            : readerCreation
            ? pinnedSet.has(readerCreation.id)
            : false
        }
        tags={
          readerQuote
            ? itemTags[readerQuote.id] || []
            : readerCreation
            ? itemTags[readerCreation.id] || []
            : []
        }
        assignedFolders={(readerQuote
          ? folderAssignments[readerQuote.id] || []
          : readerCreation
          ? folderAssignments[readerCreation.id] || []
          : []
        )
          .map((id) => folderNameMap.get(id))
          .filter((f): f is SavedFolder => Boolean(f))}
        hasReminder={
          readerQuote
            ? reminderItemIds.has(readerQuote.id)
            : readerCreation
            ? reminderItemIds.has(readerCreation.id)
            : false
        }
        hasPrev={activeReaderIndex > 0}
        hasNext={activeReaderIndex >= 0 && activeReaderIndex < activeReaderList.length - 1}
        onPrev={() => {
          if (activeReaderIndex <= 0) return;
          if (readerQuote) openQuoteReader(filteredQuotes[activeReaderIndex - 1]);
          else if (readerCreation) openCreationReader(filteredCreations[activeReaderIndex - 1]);
        }}
        onNext={() => {
          if (activeReaderIndex < 0 || activeReaderIndex >= activeReaderList.length - 1) return;
          if (readerQuote) openQuoteReader(filteredQuotes[activeReaderIndex + 1]);
          else if (readerCreation) openCreationReader(filteredCreations[activeReaderIndex + 1]);
        }}
        onClose={() => {
          setReaderQuote(null);
          setReaderCreation(null);
        }}
        onTogglePin={(id) => {
          const p = onTogglePin(id);
          onToast(p ? 'تم تثبيت الرسالة' : 'تم إلغاء التثبيت');
        }}
        onAddTag={(id, tag) => {
          if (onAddTag(id, tag)) onToast(`أُضيف الوسم #${tag}`);
        }}
        onRemoveTag={onRemoveTag}
        onOpenFolderAssign={onOpenFolderAssign}
        onOpenRemind={() => {
          if (readerQuote) {
            setRemindTarget({
              quoteId: readerQuote.id,
              title: readerQuote.title || readerQuote.category,
              snippet: readerQuote.text || readerQuote.title,
            });
          } else if (readerCreation) {
            setRemindTarget({
              creationId: readerCreation.id,
              title: readerCreation.caption || 'تصميم خاص',
              snippet: readerCreation.caption || 'تصميم محفوظ',
            });
          }
        }}
        onShare={() => {
          if (readerQuote) onShareQuote(readerQuote);
          else if (readerCreation) onShareCreation(readerCreation);
        }}
        onDownload={onDownload}
        onRemixInStudio={onRemixInStudio}
        onRemove={() => {
          if (readerQuote) {
            triggerUndoableRemove([readerQuote.id], [], 'تمت إزالة الرسالة');
          } else if (readerCreation) {
            triggerUndoableRemove([], [readerCreation.id], 'تم حذف التصميم');
          }
        }}
        onToast={onToast}
      />

      <RemindMessageModal
        open={Boolean(remindTarget)}
        target={remindTarget}
        existingReminders={scheduledReminders}
        onSchedule={onScheduleReminder}
        onDeleteReminder={onDeleteReminder}
        onClose={() => setRemindTarget(null)}
        onToast={onToast}
      />

      <FavoritesFolderModal
        open={folderModalOpen}
        editingFolder={editingFolder}
        onSave={handleSaveFolderModal}
        onClose={() => {
          setFolderModalOpen(false);
          setEditingFolder(null);
        }}
        onToast={onToast}
      />

      {/* Bulk Move Modal */}
      {bulkMoveOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="نقل العناصر المحددة إلى مجلد"
          className="fixed inset-0 z-[84] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBulkMoveOpen(false);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-5 w-full max-w-sm shadow-[var(--shadow-dialog)] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-ink">
                تنظيم {selectedIds.length} عناصر في مجلد
              </h3>
              <button
                type="button"
                onClick={() => setBulkMoveOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-canvas border border-line">
              <button
                type="button"
                onClick={() => setBulkMoveMode('add')}
                className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  bulkMoveMode === 'add' ? 'bg-ivory text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                إضافة إلى المجلد
              </button>
              <button
                type="button"
                onClick={() => setBulkMoveMode('move')}
                className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  bulkMoveMode === 'move' ? 'bg-ivory text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                نقل حصراً للمجلد
              </button>
            </div>

            <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto">
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    onBulkAssignToFolder(selectedIds, folder.id, bulkMoveMode);
                    setBulkMoveOpen(false);
                    setSelectedIds([]);
                    setSelectionMode(false);
                    onToast(
                      bulkMoveMode === 'move'
                        ? `تم نقل العناصر إلى «${folder.name}»`
                        : `أُضيفت العناصر إلى «${folder.name}»`
                    );
                  }}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-line hover:border-brass bg-canvas/50 text-xs font-semibold text-ink cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span
                      style={{ backgroundColor: resolveFolderAccentColor(folder) }}
                      className="w-2.5 h-2.5 rounded-full"
                    />
                    <span>{folder.name}</span>
                  </span>
                  <Check className="w-3.5 h-3.5 text-brass-text opacity-60" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف العناصر المحددة"
          className="fixed inset-0 z-[84] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBulkDeleteConfirmOpen(false);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-sm shadow-[var(--shadow-dialog)] flex flex-col gap-4">
            <h3 className="font-display text-xl font-bold text-ink">
              تأكيد إزالة المحفوظات
            </h3>
            <p className="text-xs text-ink-soft leading-relaxed">
              هل تريد إزالة <strong className="text-ink tabular-nums">{selectedIds.length}</strong>{' '}
              من مفضلاتك؟ يمكنك التراجع مباشرة بعد الحذف عبر إشعار التراجع.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const qIds =
                    subTab === 'creations'
                      ? []
                      : selectedIds.filter((id) => likedIds.includes(id));
                  const cIds =
                    subTab === 'creations'
                      ? selectedIds
                      : selectedIds.filter((id) => customCreations.some((c) => c.id === id));
                  setBulkDeleteConfirmOpen(false);
                  triggerUndoableRemove(qIds, cIds);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-crimson text-white text-xs font-bold cursor-pointer"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setBulkDeleteConfirmOpen(false)}
                className="min-h-[42px] px-4 rounded-xl bg-canvas border border-line text-ink text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Folder Delete Confirmation Modal */}
      {folderToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف المجلد"
          className="fixed inset-0 z-[84] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFolderToDelete(null);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-sm shadow-[var(--shadow-dialog)] flex flex-col gap-4">
            <h3 className="font-display text-xl font-bold text-ink">
              حذف مجلد «{folderToDelete.name}»
            </h3>
            <p className="text-xs text-ink-soft leading-relaxed">
              سيُحذف المجلد فقط وتبقى جميع الرسائل والتصاميم محفوظة في مفضلاتك.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteFolder(folderToDelete.id);
                  if (selectedFolderId === folderToDelete.id) setSelectedFolderId(null);
                  setFolderToDelete(null);
                  onToast('تم حذف المجلد مع الإبقاء على محفوظاتك');
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-crimson text-white text-xs font-bold cursor-pointer"
              >
                حذف المجلد
              </button>
              <button
                type="button"
                onClick={() => setFolderToDelete(null)}
                className="min-h-[42px] px-4 rounded-xl bg-canvas border border-line text-ink text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Detection Modal */}
      {duplicatesModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="كشف التكرار في مفضلاتي"
          className="fixed inset-0 z-[84] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDuplicatesModalOpen(false);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-5 sm:p-6 w-full max-w-lg max-h-[88dvh] flex flex-col gap-4 shadow-[var(--shadow-dialog)] overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
              <div className="flex items-center gap-2">
                <CopyCheck className="w-5 h-5 text-brass-text" />
                <h3 className="font-display text-xl font-bold text-ink">
                  كشف التكرار في المكتبة
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDuplicatesModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3">
              {duplicateGroups.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-2">
                  <Check className="w-8 h-8 text-sage" />
                  <div className="text-sm font-bold text-ink">
                    مكتبتك نظيفة ومنظّمة
                  </div>
                  <p className="text-xs text-ink-soft max-w-xs">
                    لم يتم العثور على رسائل متطابقة أو متشابهة أو تصاميم مكررة.
                  </p>
                </div>
              ) : (
                duplicateGroups.map((group) => (
                  <div
                    key={group.id}
                    className="p-4 rounded-xl bg-canvas border border-line flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-brass-text">{group.reason}</span>
                      <span className="text-ink-muted tabular-nums">
                        {group.duplicateIds.length + 1} نسخ متكررة
                      </span>
                    </div>
                    <p className="font-quote text-sm text-ink leading-relaxed line-clamp-2">
                      {group.previewText}
                    </p>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleMergeDuplicate(group)}
                        className="h-8 px-3 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-semibold cursor-pointer"
                      >
                        دمج المجلدات وحذف المكرر
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
