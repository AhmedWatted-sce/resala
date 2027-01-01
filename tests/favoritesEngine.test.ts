import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CustomCreation,
  FavoriteItemMeta,
  QuoteItem,
  SavedFolder,
  ScheduledMessageReminder,
} from '../src/types';
import {
  collectLibraryTags,
  computeReminderTimestamp,
  DEFAULT_FAVORITES_PREFS,
  detectDuplicateFavorites,
  filterAndSortCreations,
  filterAndSortSavedQuotes,
  getDueScheduledReminders,
  getReadableExcerpt,
  normalizeTagLabel,
  parseFavoritesUiPreferences,
  resolveFolderAccentColor,
  resolveFolderCoverStyle,
} from '../src/utils/favoritesEngine';

const SAMPLE_FOLDERS: SavedFolder[] = [
  {
    id: 'f-morning',
    name: 'صباحياتي',
    tone: 'brass',
    createdAt: '2026-01-01T08:00:00.000Z',
  },
  {
    id: 'f-custom',
    name: 'مختارات مسائية',
    tone: 'sage',
    customColor: '#243B55',
    coverType: 'pattern',
    coverValue: 'cover-night',
    createdAt: '2026-01-02T08:00:00.000Z',
  },
];

const SAMPLE_QUOTES: QuoteItem[] = [
  {
    id: 'q1',
    index: 0,
    category: 'تفاؤل',
    title: 'أمل قريب',
    text: 'إن مع العسر يسراً وبشائر الخير لا تتأخر.',
    author: 'أحمد حسن',
    tags: ['تفاؤل'],
  },
  {
    id: 'q2',
    index: 1,
    category: 'حكمة',
    title: 'قيمة الوقت',
    text: 'الوقت أنفس ما عنيت بحفظه وأراه أسهل ما عليك يضيعُ.',
    author: 'يحيى بن معين',
    tags: ['حكمة'],
  },
  {
    id: 'q3',
    index: 2,
    category: 'صبر',
    title: 'ثبات القلب',
    text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا وَبَشَائِرُ الْخَيْرِ لَا تَتَأَخَّرُ.', // identical normalized Arabic to q1
    author: 'بدر العلي',
    tags: ['صبر'],
  },
];

const SAMPLE_META: Record<string, FavoriteItemMeta> = {
  q1: {
    savedAt: '2026-12-01T10:00:00.000Z',
    lastViewedAt: '2026-12-10T10:00:00.000Z',
    viewCount: 2,
  },
  q2: {
    savedAt: '2026-12-05T10:00:00.000Z',
    lastViewedAt: '2026-12-12T10:00:00.000Z',
    viewCount: 9,
  },
  q3: {
    savedAt: '2026-12-03T10:00:00.000Z',
    viewCount: 1,
  },
};

test('filterAndSortSavedQuotes supports all 5 sort modes and keeps pinned items first', () => {
  const baseParams = {
    quotes: SAMPLE_QUOTES,
    likedOrder: ['q2', 'q3', 'q1'],
    folderAssignments: { q1: ['f-morning'] },
    folders: SAMPLE_FOLDERS,
    pinnedIds: ['q1'],
    itemTags: { q2: ['مهم'] },
    itemMeta: SAMPLE_META,
    scheduledReminders: [],
    searchQuery: '',
    selectedFolderId: null,
    selectedTag: null,
    shelfFilter: 'all' as const,
  };

  // newest with q1 pinned -> q1 first, then q2 (Dec 5), then q3 (Dec 3)
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...baseParams, sortBy: 'newest' }).map((q) => q.id),
    ['q1', 'q2', 'q3']
  );

  // oldest without pins
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...baseParams, pinnedIds: [], sortBy: 'oldest' }).map((q) => q.id),
    ['q1', 'q3', 'q2']
  );

  // most-read without pins -> q2 (9), q1 (2), q3 (1)
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...baseParams, pinnedIds: [], sortBy: 'most-read' }).map((q) => q.id),
    ['q2', 'q1', 'q3']
  );

  // author sort alphabetically (أحمد, بدر, يحيى)
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...baseParams, pinnedIds: [], sortBy: 'author' }).map((q) => q.id),
    ['q1', 'q3', 'q2']
  );

  // category sort alphabetically (تفاؤل, حكمة, صبر)
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...baseParams, pinnedIds: [], sortBy: 'category' }).map((q) => q.id),
    ['q1', 'q2', 'q3']
  );
});

test('filterAndSortSavedQuotes supports shelf filters, folders, tags, and Arabic search', () => {
  const reminders: ScheduledMessageReminder[] = [
    {
      id: 'r1',
      quoteId: 'q3',
      title: 'ثبات القلب',
      snippet: '...',
      scheduledFor: '2027-01-05T09:00:00.000Z',
      preset: 'next-week',
      createdAt: '2027-01-01T08:00:00.000Z',
    },
  ];

  const common = {
    quotes: SAMPLE_QUOTES,
    likedOrder: ['q2', 'q3', 'q1'],
    folderAssignments: { q1: ['f-morning'], q2: ['f-custom'] },
    folders: SAMPLE_FOLDERS,
    pinnedIds: ['q1'],
    itemTags: { q2: ['تأمل ليلي'] },
    itemMeta: SAMPLE_META,
    scheduledReminders: reminders,
    searchQuery: '',
    selectedFolderId: null,
    selectedTag: null,
    sortBy: 'newest' as const,
  };

  assert.deepEqual(
    filterAndSortSavedQuotes({ ...common, shelfFilter: 'pinned' }).map((q) => q.id),
    ['q1']
  );
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...common, shelfFilter: 'recent-viewed' }).map((q) => q.id),
    ['q2', 'q1']
  );
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...common, shelfFilter: 'reminders' }).map((q) => q.id),
    ['q3']
  );
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...common, shelfFilter: 'all', selectedTag: 'تأمل ليلي' }).map(
      (q) => q.id
    ),
    ['q2']
  );
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...common, shelfFilter: 'all', searchQuery: 'يحيي' }).map(
      (q) => q.id
    ),
    ['q2']
  );
  assert.deepEqual(
    filterAndSortSavedQuotes({ ...common, shelfFilter: 'all', selectedFolderId: 'f-morning' }).map(
      (q) => q.id
    ),
    ['q1']
  );
});

test('detectDuplicateFavorites detects identical Arabic text ignoring tashkeel and duplicate creations', () => {
  const creations: CustomCreation[] = [
    { id: 'c1', dataUrl: 'data:image/png;base64,AAA', caption: 'بطاقة الصباح', createdAt: '2026-01-01' },
    { id: 'c2', dataUrl: 'data:image/png;base64,AAA', caption: 'نسخة ثانية', createdAt: '2026-01-02' },
  ];

  const groups = detectDuplicateFavorites({ savedQuotes: SAMPLE_QUOTES, customCreations: creations });
  assert.equal(groups.length, 2);
  assert.equal(groups[0].kind, 'quote');
  assert.deepEqual(groups[0].duplicateIds, ['q3']);
  assert.equal(groups[1].kind, 'creation');
  assert.deepEqual(groups[1].duplicateIds, ['c2']);
});

test('reminder scheduling computes accurate timestamps and due reminders filter', () => {
  const now = new Date(2027, 0, 1, 10, 0, 0); // Jan 1, 2027 10:00 local

  const laterToday = new Date(computeReminderTimestamp('later-today', now));
  assert.equal(laterToday.getHours(), 13);

  const tomorrow = new Date(computeReminderTimestamp('tomorrow', now));
  assert.equal(tomorrow.getDate(), 2);
  assert.equal(tomorrow.getHours(), 9);

  const nextWeek = new Date(computeReminderTimestamp('next-week', now));
  assert.equal(nextWeek.getDate(), 8);

  const nextMonth = new Date(computeReminderTimestamp('next-month', now));
  assert.equal(nextMonth.getMonth(), 1);

  const dueList = getDueScheduledReminders(
    [
      {
        id: 'due1',
        quoteId: 'q1',
        title: 'مستحق',
        snippet: '...',
        scheduledFor: new Date(2027, 0, 1, 9, 30, 0).toISOString(),
        preset: 'custom',
        createdAt: now.toISOString(),
      },
      {
        id: 'fired1',
        quoteId: 'q2',
        title: 'تم',
        snippet: '...',
        scheduledFor: new Date(2027, 0, 1, 9, 0, 0).toISOString(),
        preset: 'custom',
        createdAt: now.toISOString(),
        firedAt: now.toISOString(),
      },
      {
        id: 'future1',
        quoteId: 'q3',
        title: 'مستقبل',
        snippet: '...',
        scheduledFor: new Date(2027, 0, 2, 9, 0, 0).toISOString(),
        preset: 'tomorrow',
        createdAt: now.toISOString(),
      },
    ],
    now
  );
  assert.deepEqual(dueList.map((r) => r.id), ['due1']);
});

test('folder styling, excerpts, tags, creations filter, and UI prefs validation work cleanly', () => {
  assert.equal(resolveFolderAccentColor(SAMPLE_FOLDERS[0]), '#9A7B4F');
  assert.equal(resolveFolderAccentColor(SAMPLE_FOLDERS[1]), '#243B55');
  const darkCover = resolveFolderCoverStyle(SAMPLE_FOLDERS[1]);
  assert.equal(darkCover.isDarkSurface, true);

  const longQuote =
    'هذه رسالة عربية طويلة جداً تتحدث عن السكينة والامتنان والرضا في كل تفاصيل الحياة اليومية ومعاني الأمل المتجدد في النفوس المطمئنة دائماً.';
  const shortRes = getReadableExcerpt('كلمة قصيرة', 100);
  assert.equal(shortRes.isTruncated, false);
  const longRes = getReadableExcerpt(longQuote, 60);
  assert.equal(longRes.isTruncated, true);
  assert.ok(longRes.excerpt.endsWith('…'));

  assert.equal(normalizeTagLabel('##صباحيات   جديدة'), 'صباحيات جديدة');
  assert.deepEqual(parseFavoritesUiPreferences({ viewMode: 'bad', cardSize: 'lg', sortBy: 'author' }), {
    viewMode: DEFAULT_FAVORITES_PREFS.viewMode,
    cardSize: 'lg',
    sortBy: 'author',
  });

  const tagCounts = collectLibraryTags(SAMPLE_QUOTES, [], { q1: ['صباح'], q2: ['صباح', 'حكمة'] });
  assert.equal(tagCounts[0].tag, 'صباح');
  assert.equal(tagCounts[0].count, 2);

  const creationsFiltered = filterAndSortCreations({
    creations: [
      { id: 'c1', dataUrl: 'a', caption: 'دعاء الفجر', createdAt: '2026-01-01T10:00:00.000Z' },
      { id: 'c2', dataUrl: 'b', caption: 'حكمة المساء', createdAt: '2026-01-05T10:00:00.000Z' },
    ],
    folderAssignments: {},
    folders: SAMPLE_FOLDERS,
    pinnedIds: ['c1'],
    itemTags: {},
    itemMeta: {},
    scheduledReminders: [],
    searchQuery: '',
    selectedFolderId: null,
    selectedTag: null,
    shelfFilter: 'all',
    sortBy: 'newest',
  });
  assert.deepEqual(creationsFiltered.map((c) => c.id), ['c1', 'c2']);
});
