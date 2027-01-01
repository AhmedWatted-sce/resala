import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayKey, QUOTES_DATA } from '../data/quotes';
import {
  AppBackupPayload,
  CustomCreation,
  FavoriteItemMeta,
  FolderTone,
  JournalEntry,
  QuoteCategory,
  RecommendationSettings,
  RecommendationSignals,
  ReflectionNote,
  ReminderRule,
  ReminderSchedulePreset,
  SavedFolder,
  ScheduledMessageReminder,
  SentLetterRecord,
  StudioDraft,
  TimeCapsule,
  UndoFavoritesSnapshot,
} from '../types';
import {
  ITEM_META_KEY,
  ITEM_TAGS_KEY,
  normalizeTagLabel,
  PINNED_IDS_KEY,
  SCHEDULED_REMINDERS_KEY,
} from '../utils/favoritesEngine';
import { HIDDEN_MEMORIES_KEY } from '../utils/journalEngine';
import { idbGet, idbSet } from '../utils/idbStorage';
import {
  DEFAULT_RECOMMENDATION_SETTINGS,
  EMPTY_RECOMMENDATION_SIGNALS,
  incrementCategoryVisit,
  parseRecommendationSettings,
  parseRecommendationSignals,
  prependUniqueId,
  RECOMMENDATION_SETTINGS_KEY,
  RECOMMENDATION_SIGNALS_KEY,
} from '../utils/recommendationEngine';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota safety; heavy records live in IndexedDB
  }
}

const DEFAULT_FOLDERS: SavedFolder[] = [
  {
    id: 'folder-morning',
    name: 'صباحياتي',
    tone: 'brass',
    createdAt: new Date(2025, 0, 1).toISOString(),
  },
  {
    id: 'folder-calm',
    name: 'لأوقات السكينة',
    tone: 'sage',
    createdAt: new Date(2025, 0, 2).toISOString(),
  },
];

function buildInitialReminders(): ReminderRule[] {
  const existing = readJson<ReminderRule[] | null>('risala_reminder_rules', null);
  if (existing) return existing;
  const legacyEnabled = localStorage.getItem('dailyReminderEnabled') === 'true';
  const legacyTime = localStorage.getItem('dailyReminderTime') || '08:00';
  return [
    {
      id: 'rem-morning',
      label: 'رسالة الصباح',
      time: legacyTime,
      category: 'الكل',
      enabled: legacyEnabled,
    },
  ];
}

function migrateLegacyReflections(): JournalEntry[] {
  const legacy = readJson<Record<string, ReflectionNote>>('risala_reflections', {});
  return Object.values(legacy)
    .filter((n) => n && n.text && n.text.trim())
    .map((n) => {
      const q = QUOTES_DATA.find((item) => item.id === n.quoteId);
      const updated = n.updatedAt || new Date().toISOString();
      return {
        id: `ref-${n.quoteId}`,
        title: q?.title || '',
        body: n.text.trim(),
        linkedQuoteId: n.quoteId,
        mediaDataUrls: [],
        entryDateKey: updated.slice(0, 10),
        createdAt: updated,
        updatedAt: updated,
      };
    });
}

export function useAppStorage() {
  const [hydratedIdb, setHydratedIdb] = useState(false);

  const [likedIds, setLikedIds] = useState<string[]>(() => {
    const modern = readJson<string[] | null>('risala_liked_ids', null);
    if (modern) return modern;
    const legacy = readJson<Record<string, boolean>>('likedImages', {});
    return Object.keys(legacy)
      .filter((k) => legacy[k])
      .map((k) => `quote-${Number(k) + 1}`);
  });

  const [folders, setFolders] = useState<SavedFolder[]>(() =>
    readJson<SavedFolder[]>('risala_folders', DEFAULT_FOLDERS)
  );

  const [folderAssignments, setFolderAssignments] = useState<Record<string, string[]>>(() =>
    readJson<Record<string, string[]>>('risala_folder_assignments', {})
  );

  const [seenQuoteIds, setSeenQuoteIds] = useState<string[]>(() =>
    readJson<string[]>('risala_seen_quote_ids', [])
  );

  const [hiddenQuoteIds, setHiddenQuoteIds] = useState<string[]>(() =>
    readJson<string[]>('risala_hidden_quote_ids', [])
  );

  const [customCreations, setCustomCreations] = useState<CustomCreation[]>(() =>
    readJson<CustomCreation[]>('risala_custom_creations', [])
  );

  const [drafts, setDrafts] = useState<StudioDraft[]>(() =>
    readJson<StudioDraft[]>('risala_studio_drafts', [])
  );

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    migrateLegacyReflections()
  );

  const [trashedJournalEntries, setTrashedJournalEntries] = useState<JournalEntry[]>([]);

  const [hiddenMemoryIds, setHiddenMemoryIds] = useState<string[]>(() =>
    readJson<string[]>(HIDDEN_MEMORIES_KEY, [])
  );

  const [timeCapsules, setTimeCapsules] = useState<TimeCapsule[]>([]);

  const [sentLetters, setSentLetters] = useState<SentLetterRecord[]>([]);

  const [signature, setSignature] = useState<string>(() => {
    return localStorage.getItem('userSignatureName') || '';
  });

  const [reminderRules, setReminderRules] = useState<ReminderRule[]>(() =>
    buildInitialReminders()
  );

  const [streakCount, setStreakCount] = useState<number>(1);
  const [visitedDays, setVisitedDays] = useState<string[]>([]);

  const [recommendationSettings, setRecommendationSettings] = useState<RecommendationSettings>(
    () => parseRecommendationSettings(readJson<unknown>(RECOMMENDATION_SETTINGS_KEY, null))
  );

  const [recommendationSignals, setRecommendationSignals] = useState<RecommendationSignals>(() =>
    parseRecommendationSignals(readJson<unknown>(RECOMMENDATION_SIGNALS_KEY, null))
  );

  const [pinnedIds, setPinnedIds] = useState<string[]>(() =>
    readJson<string[]>(PINNED_IDS_KEY, [])
  );

  const [itemTags, setItemTags] = useState<Record<string, string[]>>(() =>
    readJson<Record<string, string[]>>(ITEM_TAGS_KEY, {})
  );

  const [itemMeta, setItemMeta] = useState<Record<string, FavoriteItemMeta>>(() =>
    readJson<Record<string, FavoriteItemMeta>>(ITEM_META_KEY, {})
  );

  const [scheduledReminders, setScheduledReminders] = useState<ScheduledMessageReminder[]>(() =>
    readJson<ScheduledMessageReminder[]>(SCHEDULED_REMINDERS_KEY, [])
  );

  const skipFirstIdbPersist = useRef(true);

  // Hydrate large records from IndexedDB on mount (with seamless migration from localStorage)
  useEffect(() => {
    let active = true;
    (async () => {
      const [
        idbCreations,
        idbDrafts,
        idbJournal,
        idbTrashedJournal,
        idbCapsules,
        idbSentLetters,
      ] = await Promise.all([
        idbGet<CustomCreation[]>('customCreations'),
        idbGet<StudioDraft[]>('drafts'),
        idbGet<JournalEntry[]>('journalEntries'),
        idbGet<JournalEntry[]>('trashedJournalEntries'),
        idbGet<TimeCapsule[]>('timeCapsules'),
        idbGet<SentLetterRecord[]>('sentLetters'),
      ]);
      if (!active) return;

      if (idbCreations && Array.isArray(idbCreations)) {
        setCustomCreations(idbCreations);
      }
      if (idbDrafts && Array.isArray(idbDrafts)) {
        setDrafts(idbDrafts);
      }
      if (idbJournal && Array.isArray(idbJournal)) {
        setJournalEntries(idbJournal);
      } else {
        const migrated = migrateLegacyReflections();
        if (migrated.length > 0) {
          setJournalEntries(migrated);
          await idbSet('journalEntries', migrated);
        }
      }
      if (idbTrashedJournal && Array.isArray(idbTrashedJournal)) {
        setTrashedJournalEntries(idbTrashedJournal);
      }
      if (idbCapsules && Array.isArray(idbCapsules)) {
        setTimeCapsules(idbCapsules);
      }
      if (idbSentLetters && Array.isArray(idbSentLetters)) {
        setSentLetters(idbSentLetters);
      }
      skipFirstIdbPersist.current = false;
      setHydratedIdb(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Update daily streak and full year visit log on mount
  useEffect(() => {
    const todayKey = getTodayKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = getTodayKey(yesterday);

    const storedLastKey = localStorage.getItem('risala_last_visit_key');
    let nextStreak = parseInt(localStorage.getItem('streakCount') || '0', 10);

    if (storedLastKey === todayKey) {
      if (nextStreak < 1) nextStreak = 1;
    } else if (storedLastKey === yesterdayKey) {
      nextStreak = Math.max(1, nextStreak + 1);
    } else {
      nextStreak = 1;
    }

    localStorage.setItem('risala_last_visit_key', todayKey);
    localStorage.setItem('streakCount', String(nextStreak));
    setStreakCount(nextStreak);

    const existingDays = readJson<string[]>('risala_visited_days', []);
    const nextDays = existingDays.includes(todayKey)
      ? existingDays
      : [...existingDays, todayKey].slice(-365);
    writeJsonSafe('risala_visited_days', nextDays);
    setVisitedDays(nextDays);
  }, []);

  // Sync small metadata to localStorage
  useEffect(() => {
    writeJsonSafe('risala_liked_ids', likedIds);
  }, [likedIds]);

  useEffect(() => {
    writeJsonSafe('risala_folders', folders);
  }, [folders]);

  useEffect(() => {
    writeJsonSafe('risala_folder_assignments', folderAssignments);
  }, [folderAssignments]);

  useEffect(() => {
    writeJsonSafe('risala_seen_quote_ids', seenQuoteIds.slice(-500));
  }, [seenQuoteIds]);

  useEffect(() => {
    writeJsonSafe('risala_hidden_quote_ids', hiddenQuoteIds);
  }, [hiddenQuoteIds]);

  useEffect(() => {
    try {
      localStorage.setItem('userSignatureName', signature);
    } catch {
      // ignore
    }
  }, [signature]);

  useEffect(() => {
    writeJsonSafe('risala_reminder_rules', reminderRules);
    const primary = reminderRules[0];
    if (primary) {
      try {
        localStorage.setItem('dailyReminderEnabled', String(primary.enabled));
        localStorage.setItem('dailyReminderTime', primary.time);
      } catch {
        // ignore
      }
    }
  }, [reminderRules]);

  useEffect(() => {
    writeJsonSafe(RECOMMENDATION_SETTINGS_KEY, recommendationSettings);
  }, [recommendationSettings]);

  useEffect(() => {
    writeJsonSafe(RECOMMENDATION_SIGNALS_KEY, recommendationSignals);
  }, [recommendationSignals]);

  useEffect(() => {
    writeJsonSafe(PINNED_IDS_KEY, pinnedIds);
  }, [pinnedIds]);

  useEffect(() => {
    writeJsonSafe(ITEM_TAGS_KEY, itemTags);
  }, [itemTags]);

  useEffect(() => {
    writeJsonSafe(ITEM_META_KEY, itemMeta);
  }, [itemMeta]);

  useEffect(() => {
    writeJsonSafe(SCHEDULED_REMINDERS_KEY, scheduledReminders);
  }, [scheduledReminders]);

  useEffect(() => {
    writeJsonSafe(HIDDEN_MEMORIES_KEY, hiddenMemoryIds);
  }, [hiddenMemoryIds]);

  // Lazily ensure legacy saved items have deterministic savedAt timestamps so sorting works immediately
  useEffect(() => {
    const baseMs = Date.now();
    setItemMeta((prev) => {
      let changed = false;
      const next = { ...prev };
      likedIds.forEach((id, idx) => {
        if (!next[id]) {
          changed = true;
          next[id] = {
            savedAt: new Date(baseMs - idx * 60_000).toISOString(),
            viewCount: 0,
          };
        }
      });
      customCreations.forEach((c) => {
        if (!next[c.id]) {
          changed = true;
          next[c.id] = {
            savedAt: c.createdAt || new Date().toISOString(),
            viewCount: 0,
          };
        }
      });
      return changed ? next : prev;
    });
  }, [likedIds, customCreations]);

  // Sync heavy collections to IndexedDB
  useEffect(() => {
    if (!hydratedIdb || skipFirstIdbPersist.current) return;
    void idbSet('customCreations', customCreations);
  }, [customCreations, hydratedIdb]);

  useEffect(() => {
    if (!hydratedIdb || skipFirstIdbPersist.current) return;
    void idbSet('drafts', drafts);
  }, [drafts, hydratedIdb]);

  useEffect(() => {
    if (!hydratedIdb || skipFirstIdbPersist.current) return;
    void idbSet('journalEntries', journalEntries);
  }, [journalEntries, hydratedIdb]);

  useEffect(() => {
    if (!hydratedIdb || skipFirstIdbPersist.current) return;
    void idbSet('trashedJournalEntries', trashedJournalEntries);
  }, [trashedJournalEntries, hydratedIdb]);

  useEffect(() => {
    if (!hydratedIdb || skipFirstIdbPersist.current) return;
    void idbSet('timeCapsules', timeCapsules);
  }, [timeCapsules, hydratedIdb]);

  useEffect(() => {
    if (!hydratedIdb || skipFirstIdbPersist.current) return;
    void idbSet('sentLetters', sentLetters);
  }, [sentLetters, hydratedIdb]);

  // Compatibility map for quick quote-linked reflection lookups in FeedView
  const reflections = useMemo<Record<string, ReflectionNote>>(() => {
    const map: Record<string, ReflectionNote> = {};
    journalEntries.forEach((entry) => {
      if (!entry.linkedQuoteId) return;
      const existing = map[entry.linkedQuoteId];
      if (!existing || new Date(entry.updatedAt).getTime() > new Date(existing.updatedAt).getTime()) {
        map[entry.linkedQuoteId] = {
          quoteId: entry.linkedQuoteId,
          text: entry.body,
          updatedAt: entry.updatedAt,
        };
      }
    });
    return map;
  }, [journalEntries]);

  // Favorites & Folders
  const toggleLike = useCallback(
    (quoteId: string): boolean => {
      const willAdd = !likedIds.includes(quoteId);
      setLikedIds((prev) =>
        prev.includes(quoteId) ? prev.filter((id) => id !== quoteId) : [quoteId, ...prev]
      );
      if (willAdd) {
        setItemMeta((prev) => ({
          ...prev,
          [quoteId]: {
            savedAt: new Date().toISOString(),
            lastViewedAt: prev[quoteId]?.lastViewedAt,
            viewCount: prev[quoteId]?.viewCount ?? 0,
          },
        }));
      }
      return willAdd;
    },
    [likedIds]
  );

  const ensureLiked = useCallback((quoteId: string) => {
    setLikedIds((prev) => (prev.includes(quoteId) ? prev : [quoteId, ...prev]));
    setItemMeta((prev) =>
      prev[quoteId]
        ? prev
        : {
            ...prev,
            [quoteId]: { savedAt: new Date().toISOString(), viewCount: 0 },
          }
    );
  }, []);

  const createFolder = useCallback(
    (
      name: string,
      tone: FolderTone = 'brass',
      options?: Pick<SavedFolder, 'customColor' | 'coverType' | 'coverValue'>
    ): SavedFolder => {
      const folder: SavedFolder = {
        id: `folder-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        name: name.trim(),
        tone,
        customColor: options?.customColor,
        coverType: options?.coverType || 'tone',
        coverValue: options?.coverValue,
        createdAt: new Date().toISOString(),
      };
      setFolders((prev) => [folder, ...prev]);
      return folder;
    },
    []
  );

  const updateFolder = useCallback(
    (
      folderId: string,
      patch: Partial<Pick<SavedFolder, 'name' | 'tone' | 'customColor' | 'coverType' | 'coverValue'>>
    ) => {
      setFolders((prev) =>
        prev.map((f) => {
          if (f.id !== folderId) return f;
          const nextName = patch.name !== undefined ? patch.name.trim() || f.name : f.name;
          return { ...f, ...patch, name: nextName };
        })
      );
    },
    []
  );

  const renameFolder = useCallback((folderId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setFolders((prev) => prev.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)));
  }, []);

  const deleteFolder = useCallback((folderId: string) => {
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    setFolderAssignments((prev) => {
      const next: Record<string, string[]> = {};
      Object.entries(prev).forEach(([itemId, ids]) => {
        const filtered = ids.filter((id) => id !== folderId);
        if (filtered.length > 0) next[itemId] = filtered;
      });
      return next;
    });
  }, []);

  const toggleItemInFolder = useCallback(
    (itemId: string, folderId: string): boolean => {
      const willAdd = !(folderAssignments[itemId] || []).includes(folderId);
      setFolderAssignments((prev) => {
        const current = prev[itemId] || [];
        if (current.includes(folderId)) {
          const filtered = current.filter((id) => id !== folderId);
          const next = { ...prev };
          if (filtered.length === 0) delete next[itemId];
          else next[itemId] = filtered;
          return next;
        }
        return { ...prev, [itemId]: [...current, folderId] };
      });
      return willAdd;
    },
    [folderAssignments]
  );

  const assignItemToFolder = useCallback(
    (itemId: string, folderId: string): boolean => {
      const willAdd = !(folderAssignments[itemId] || []).includes(folderId);
      if (willAdd) {
        setFolderAssignments((prev) => {
          const current = prev[itemId] || [];
          if (current.includes(folderId)) return prev;
          return { ...prev, [itemId]: [...current, folderId] };
        });
      }
      return willAdd;
    },
    [folderAssignments]
  );

  const bulkAssignToFolder = useCallback(
    (itemIds: string[], folderId: string, mode: 'add' | 'move' = 'add') => {
      if (!itemIds.length) return;
      setFolderAssignments((prev) => {
        const next = { ...prev };
        itemIds.forEach((id) => {
          if (mode === 'move') {
            next[id] = [folderId];
          } else {
            const cur = next[id] || [];
            if (!cur.includes(folderId)) next[id] = [...cur, folderId];
          }
        });
        return next;
      });
    },
    []
  );

  // Personal Library: Pins, Tags, Viewed History, Bulk Remove & Undo, Reorder, Scheduled Reminders
  const togglePinItem = useCallback(
    (itemId: string): boolean => {
      const willPin = !pinnedIds.includes(itemId);
      setPinnedIds((prev) =>
        prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [itemId, ...prev]
      );
      return willPin;
    },
    [pinnedIds]
  );

  const addTagToItem = useCallback(
    (itemId: string, rawTag: string): boolean => {
      const tag = normalizeTagLabel(rawTag);
      if (!tag) return false;
      const willAdd = !(itemTags[itemId] || []).includes(tag);
      if (willAdd) {
        setItemTags((prev) => {
          const current = prev[itemId] || [];
          if (current.includes(tag)) return prev;
          return { ...prev, [itemId]: [...current, tag] };
        });
      }
      return willAdd;
    },
    [itemTags]
  );

  const removeTagFromItem = useCallback((itemId: string, tag: string) => {
    setItemTags((prev) => {
      const current = prev[itemId] || [];
      const nextList = current.filter((t) => t !== tag);
      const next = { ...prev };
      if (nextList.length === 0) delete next[itemId];
      else next[itemId] = nextList;
      return next;
    });
  }, []);

  const recordItemViewed = useCallback((itemId: string) => {
    if (!itemId) return;
    const now = new Date().toISOString();
    setItemMeta((prev) => {
      const existing = prev[itemId];
      return {
        ...prev,
        [itemId]: {
          savedAt: existing?.savedAt || now,
          lastViewedAt: now,
          viewCount: (existing?.viewCount ?? 0) + 1,
        },
      };
    });
  }, []);

  const reorderLikedIds = useCallback((sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setLikedIds((prev) => {
      const fromIdx = prev.indexOf(sourceId);
      const toIdx = prev.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    // Also swap/update savedAt slightly so newest/oldest order reflects custom drag order cleanly
    setItemMeta((prev) => {
      const srcMeta = prev[sourceId];
      const tgtMeta = prev[targetId];
      if (!srcMeta || !tgtMeta) return prev;
      const tgtMs = Date.parse(tgtMeta.savedAt);
      if (Number.isNaN(tgtMs)) return prev;
      return {
        ...prev,
        [sourceId]: {
          ...srcMeta,
          savedAt: new Date(tgtMs + 500).toISOString(),
        },
      };
    });
  }, []);

  const bulkRemoveFavorites = useCallback(
    (quoteIds: string[], creationIds: string[], label?: string): UndoFavoritesSnapshot => {
      const snapshot: UndoFavoritesSnapshot = {
        likedIds: [...likedIds],
        customCreations: [...customCreations],
        folderAssignments: { ...folderAssignments },
        pinnedIds: [...pinnedIds],
        itemTags: { ...itemTags },
        itemMeta: { ...itemMeta },
        label:
          label ||
          `تم حذف ${quoteIds.length + creationIds.length} ${
            quoteIds.length + creationIds.length === 1 ? 'عنصر' : 'عناصر'
          }`,
      };

      const qSet = new Set(quoteIds);
      const cSet = new Set(creationIds);
      const allRemoved = new Set([...quoteIds, ...creationIds]);

      if (quoteIds.length > 0) {
        setLikedIds((prev) => prev.filter((id) => !qSet.has(id)));
      }
      if (creationIds.length > 0) {
        setCustomCreations((prev) => prev.filter((c) => !cSet.has(c.id)));
      }
      setFolderAssignments((prev) => {
        const next = { ...prev };
        allRemoved.forEach((id) => delete next[id]);
        return next;
      });
      setPinnedIds((prev) => prev.filter((id) => !allRemoved.has(id)));
      setItemTags((prev) => {
        const next = { ...prev };
        allRemoved.forEach((id) => delete next[id]);
        return next;
      });

      return snapshot;
    },
    [likedIds, customCreations, folderAssignments, pinnedIds, itemTags, itemMeta]
  );

  const restoreFavoritesSnapshot = useCallback((snapshot: UndoFavoritesSnapshot) => {
    setLikedIds(snapshot.likedIds);
    setCustomCreations(snapshot.customCreations);
    setFolderAssignments(snapshot.folderAssignments);
    setPinnedIds(snapshot.pinnedIds);
    setItemTags(snapshot.itemTags);
    setItemMeta(snapshot.itemMeta);
  }, []);

  const mergeAndDeduplicateGroup = useCallback(
    (
      keepId: string,
      duplicateIds: string[],
      kind: 'quote' | 'creation'
    ): UndoFavoritesSnapshot => {
      const snapshot: UndoFavoritesSnapshot = {
        likedIds: [...likedIds],
        customCreations: [...customCreations],
        folderAssignments: { ...folderAssignments },
        pinnedIds: [...pinnedIds],
        itemTags: { ...itemTags },
        itemMeta: { ...itemMeta },
        label: 'تم دمج العناصر المكررة',
      };

      const dupSet = new Set(duplicateIds);
      // Merge folder assignments onto keepId
      setFolderAssignments((prev) => {
        const merged = new Set(prev[keepId] || []);
        duplicateIds.forEach((d) => (prev[d] || []).forEach((f) => merged.add(f)));
        const next = { ...prev };
        if (merged.size > 0) next[keepId] = Array.from(merged);
        duplicateIds.forEach((d) => delete next[d]);
        return next;
      });

      // Merge tags onto keepId
      setItemTags((prev) => {
        const merged = new Set(prev[keepId] || []);
        duplicateIds.forEach((d) => (prev[d] || []).forEach((t) => merged.add(t)));
        const next = { ...prev };
        if (merged.size > 0) next[keepId] = Array.from(merged);
        duplicateIds.forEach((d) => delete next[d]);
        return next;
      });

      // Keep pinned if any duplicate was pinned
      setPinnedIds((prev) => {
        const anyPinned = prev.includes(keepId) || duplicateIds.some((d) => prev.includes(d));
        const filtered = prev.filter((id) => !dupSet.has(id) && id !== keepId);
        return anyPinned ? [keepId, ...filtered] : filtered;
      });

      if (kind === 'quote') {
        setLikedIds((prev) => prev.filter((id) => !dupSet.has(id)));
      } else {
        setCustomCreations((prev) => prev.filter((c) => !dupSet.has(c.id)));
      }

      return snapshot;
    },
    [likedIds, customCreations, folderAssignments, pinnedIds, itemTags, itemMeta]
  );

  const scheduleMessageReminder = useCallback(
    (input: {
      quoteId?: string;
      creationId?: string;
      title: string;
      snippet: string;
      scheduledFor: string;
      preset: ReminderSchedulePreset;
    }): ScheduledMessageReminder => {
      const rem: ScheduledMessageReminder = {
        id: `mrem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        quoteId: input.quoteId,
        creationId: input.creationId,
        title: input.title,
        snippet: input.snippet,
        scheduledFor: input.scheduledFor,
        preset: input.preset,
        createdAt: new Date().toISOString(),
      };
      setScheduledReminders((prev) => [rem, ...prev]);
      return rem;
    },
    []
  );

  const markScheduledReminderFired = useCallback((id: string) => {
    const now = new Date().toISOString();
    setScheduledReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, firedAt: r.firedAt || now } : r))
    );
  }, []);

  const dismissScheduledReminder = useCallback((id: string) => {
    setScheduledReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, dismissed: true } : r))
    );
  }, []);

  const deleteScheduledReminder = useCallback((id: string) => {
    setScheduledReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Anti-repetition & hidden quotes
  const markQuoteSeen = useCallback((quoteId: string) => {
    setSeenQuoteIds((prev) => (prev.includes(quoteId) ? prev : [...prev, quoteId]));
  }, []);

  const resetSeenCycle = useCallback(() => {
    setSeenQuoteIds([]);
  }, []);

  const hideQuote = useCallback((quoteId: string) => {
    setHiddenQuoteIds((prev) => (prev.includes(quoteId) ? prev : [...prev, quoteId]));
  }, []);

  const unhideQuote = useCallback((quoteId: string) => {
    setHiddenQuoteIds((prev) => prev.filter((id) => id !== quoteId));
  }, []);

  const restoreHiddenQuotes = useCallback(() => {
    setHiddenQuoteIds([]);
  }, []);

  // Local personalized recommendation settings & interaction signals (never reads journal entries)
  const updateRecommendationSettings = useCallback(
    (patch: Partial<RecommendationSettings>) => {
      setRecommendationSettings((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const toggleRecommendationInterest = useCallback((category: QuoteCategory) => {
    setRecommendationSettings((prev) => {
      const exists = prev.selectedInterests.includes(category);
      const next = exists
        ? prev.selectedInterests.filter((c) => c !== category)
        : [...prev.selectedInterests, category];
      return { ...prev, selectedInterests: next };
    });
  }, []);

  const recordCategoryVisit = useCallback((category: QuoteCategory) => {
    setRecommendationSignals((prev) => ({
      ...prev,
      categoryVisits: incrementCategoryVisit(prev.categoryVisits, category),
    }));
  }, []);

  const recordQuoteOpened = useCallback((quoteId: string) => {
    if (!quoteId) return;
    setRecommendationSignals((prev) => ({
      ...prev,
      openedQuoteIds: prependUniqueId(prev.openedQuoteIds, quoteId, 160),
    }));
  }, []);

  const recordQuoteShared = useCallback((quoteId: string) => {
    if (!quoteId) return;
    setRecommendationSignals((prev) => ({
      ...prev,
      sharedQuoteIds: prependUniqueId(prev.sharedQuoteIds, quoteId, 120),
    }));
  }, []);

  const recordQuotesShown = useCallback((quoteIds: string[]) => {
    if (!quoteIds.length) return;
    setRecommendationSignals((prev) => {
      let next = prev.recentShownIds;
      let changed = false;
      for (const id of quoteIds) {
        if (!id) continue;
        if (!next.includes(id)) changed = true;
        next = prependUniqueId(next, id, 40);
      }
      if (!changed && next.length === prev.recentShownIds.length) return prev;
      return { ...prev, recentShownIds: next };
    });
  }, []);

  const clearReadingHistory = useCallback(() => {
    setSeenQuoteIds([]);
    setRecommendationSignals((prev) => ({
      ...prev,
      openedQuoteIds: [],
      recentShownIds: [],
    }));
  }, []);

  const resetRecommendations = useCallback(() => {
    setRecommendationSettings({ ...DEFAULT_RECOMMENDATION_SETTINGS });
    setRecommendationSignals({
      ...EMPTY_RECOMMENDATION_SIGNALS,
      categoryVisits: {},
      sharedQuoteIds: [],
      openedQuoteIds: [],
      recentShownIds: [],
    });
  }, []);

  // Journal CRUD (free standalone entries + quote-linked reflections)
  const addJournalEntry = useCallback(
    (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>): JournalEntry => {
      const now = new Date().toISOString();
      const entry: JournalEntry = {
        ...input,
        id: `entry-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: now,
        updatedAt: now,
      };
      setJournalEntries((prev) => [entry, ...prev]);
      return entry;
    },
    []
  );

  const updateJournalEntry = useCallback(
    (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setJournalEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now } : e))
      );
    },
    []
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      const target = journalEntries.find((e) => e.id === id);
      setJournalEntries((prev) => prev.filter((e) => e.id !== id));
      if (target) {
        const trashed: JournalEntry = { ...target, deletedAt: new Date().toISOString() };
        setTrashedJournalEntries((prev) => [trashed, ...prev.filter((t) => t.id !== id)]);
      }
    },
    [journalEntries]
  );

  const restoreJournalEntry = useCallback(
    (id: string) => {
      const target = trashedJournalEntries.find((e) => e.id === id);
      setTrashedJournalEntries((prev) => prev.filter((e) => e.id !== id));
      if (target) {
        const { deletedAt: _omit, ...restored } = target;
        setJournalEntries((prev) => [restored, ...prev.filter((e) => e.id !== id)]);
      }
    },
    [trashedJournalEntries]
  );

  const permanentlyDeleteJournalEntry = useCallback((id: string) => {
    setTrashedJournalEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const emptyJournalTrash = useCallback(() => {
    setTrashedJournalEntries([]);
  }, []);

  const toggleFavoriteJournalEntry = useCallback(
    (id: string): boolean => {
      const target = journalEntries.find((e) => e.id === id);
      const nextFav = !target?.isFavorite;
      setJournalEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, isFavorite: nextFav } : e))
      );
      return nextFav;
    },
    [journalEntries]
  );

  const hideMemoryFromOnThisDay = useCallback((entryId: string) => {
    setHiddenMemoryIds((prev) => (prev.includes(entryId) ? prev : [...prev, entryId]));
  }, []);

  const restoreHiddenMemories = useCallback(() => {
    setHiddenMemoryIds([]);
  }, []);

  const saveReflection = useCallback((quoteId: string, text: string) => {
    const trimmed = text.trim();
    const now = new Date().toISOString();
    const todayKey = getTodayKey();
    setJournalEntries((prev) => {
      const existing = prev.find((e) => e.linkedQuoteId === quoteId);
      if (!trimmed) {
        return existing ? prev.filter((e) => e.id !== existing.id) : prev;
      }
      if (existing) {
        return prev.map((e) =>
          e.id === existing.id ? { ...e, body: trimmed, updatedAt: now } : e
        );
      }
      const q = QUOTES_DATA.find((item) => item.id === quoteId);
      return [
        {
          id: `ref-${quoteId}-${Date.now()}`,
          title: q?.title || '',
          body: trimmed,
          linkedQuoteId: quoteId,
          mediaDataUrls: [],
          entryDateKey: todayKey,
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ];
    });
  }, []);

  // Time capsules
  const addTimeCapsule = useCallback(
    (input: Omit<TimeCapsule, 'id' | 'createdAt'>): TimeCapsule => {
      const capsule: TimeCapsule = {
        ...input,
        id: `cap-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: new Date().toISOString(),
      };
      setTimeCapsules((prev) => [capsule, ...prev]);
      return capsule;
    },
    []
  );

  const updateTimeCapsule = useCallback(
    (id: string, patch: Partial<Omit<TimeCapsule, 'id' | 'createdAt'>>) => {
      setTimeCapsules((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    },
    []
  );

  const markCapsuleOpened = useCallback((id: string) => {
    const now = new Date().toISOString();
    setTimeCapsules((prev) =>
      prev.map((c) => (c.id === id && !c.openedAt ? { ...c, openedAt: now } : c))
    );
  }, []);

  const markCapsuleReminderNotified = useCallback((id: string) => {
    const now = new Date().toISOString();
    setTimeCapsules((prev) =>
      prev.map((c) => (c.id === id && !c.reminderNotifiedAt ? { ...c, reminderNotifiedAt: now } : c))
    );
  }, []);

  const deleteTimeCapsule = useCallback((id: string) => {
    setTimeCapsules((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // Sent Digital Letters (creator capability metadata for server-hosted shared links)
  const addSentLetter = useCallback((record: SentLetterRecord) => {
    setSentLetters((prev) => [record, ...prev.filter((l) => l.shareToken !== record.shareToken)]);
  }, []);

  const updateSentLetterRecord = useCallback(
    (shareToken: string, patch: Partial<SentLetterRecord>) => {
      setSentLetters((prev) =>
        prev.map((l) => (l.shareToken === shareToken ? { ...l, ...patch } : l))
      );
    },
    []
  );

  const removeSentLetter = useCallback((shareToken: string) => {
    setSentLetters((prev) => prev.filter((l) => l.shareToken !== shareToken));
  }, []);

  // Creations & Drafts (expanded capacity in IndexedDB)
  const addCustomCreation = useCallback((creation: CustomCreation) => {
    setCustomCreations((prev) => [creation, ...prev].slice(0, 120));
  }, []);

  const removeCustomCreation = useCallback((id: string) => {
    setCustomCreations((prev) => prev.filter((c) => c.id !== id));
    setFolderAssignments((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const saveDraft = useCallback((draft: StudioDraft) => {
    setDrafts((prev) => {
      const filtered = prev.filter((d) => d.id !== draft.id);
      return [draft, ...filtered].slice(0, 40);
    });
  }, []);

  const deleteDraft = useCallback((id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // Multiple Scheduled Reminders
  const addReminderRule = useCallback(
    (label: string, time: string, category: 'الكل' | QuoteCategory) => {
      const rule: ReminderRule = {
        id: `rem-${Date.now()}`,
        label: label.trim() || 'تذكير يومي',
        time,
        category,
        enabled: true,
      };
      setReminderRules((prev) => [...prev, rule]);
      return rule;
    },
    []
  );

  const updateReminderRule = useCallback((id: string, patch: Partial<ReminderRule>) => {
    setReminderRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }, []);

  const deleteReminderRule = useCallback((id: string) => {
    setReminderRules((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Convenience primary reminder getters
  const primaryReminder = reminderRules[0] || {
    id: 'rem-morning',
    label: 'رسالة الصباح',
    time: '08:00',
    category: 'الكل' as const,
    enabled: false,
  };

  const setReminderEnabled = useCallback((enabled: boolean) => {
    setReminderRules((prev) => {
      if (prev.length === 0) {
        return [
          {
            id: 'rem-morning',
            label: 'رسالة الصباح',
            time: '08:00',
            category: 'الكل',
            enabled,
          },
        ];
      }
      return prev.map((r, i) => (i === 0 ? { ...r, enabled } : r));
    });
  }, []);

  const setReminderTime = useCallback((time: string) => {
    setReminderRules((prev) => {
      if (prev.length === 0) {
        return [
          {
            id: 'rem-morning',
            label: 'رسالة الصباح',
            time,
            category: 'الكل',
            enabled: true,
          },
        ];
      }
      return prev.map((r, i) => (i === 0 ? { ...r, time } : r));
    });
  }, []);

  // Full JSON backup export/import
  const exportBackupPayload = useCallback((): AppBackupPayload => {
    return {
      version: 5,
      exportedAt: new Date().toISOString(),
      likedIds,
      folderAssignments,
      folders,
      hiddenQuoteIds,
      seenQuoteIds,
      customCreations,
      drafts,
      journalEntries,
      timeCapsules,
      reminderRules,
      signature,
      visitedDays,
      streakCount,
      recommendationSettings,
      recommendationSignals,
      pinnedIds,
      itemTags,
      itemMeta,
      scheduledMessageReminders: scheduledReminders,
      trashedJournalEntries,
      hiddenMemoryIds,
      sentLetters,
    };
  }, [
    likedIds,
    folderAssignments,
    folders,
    hiddenQuoteIds,
    seenQuoteIds,
    customCreations,
    drafts,
    journalEntries,
    timeCapsules,
    reminderRules,
    signature,
    visitedDays,
    streakCount,
    recommendationSettings,
    recommendationSignals,
    pinnedIds,
    itemTags,
    itemMeta,
    scheduledReminders,
    trashedJournalEntries,
    hiddenMemoryIds,
    sentLetters,
  ]);

  const importBackupPayload = useCallback((data: Partial<AppBackupPayload>): boolean => {
    try {
      if (!data || typeof data !== 'object') return false;
      if (Array.isArray(data.likedIds)) setLikedIds(data.likedIds);
      if (Array.isArray(data.folders)) setFolders(data.folders);
      if (data.folderAssignments && typeof data.folderAssignments === 'object') {
        setFolderAssignments(data.folderAssignments);
      }
      if (Array.isArray(data.hiddenQuoteIds)) setHiddenQuoteIds(data.hiddenQuoteIds);
      if (Array.isArray(data.seenQuoteIds)) setSeenQuoteIds(data.seenQuoteIds);
      if (Array.isArray(data.customCreations)) setCustomCreations(data.customCreations);
      if (Array.isArray(data.drafts)) setDrafts(data.drafts);
      if (Array.isArray(data.journalEntries)) setJournalEntries(data.journalEntries);
      if (Array.isArray(data.trashedJournalEntries)) {
        setTrashedJournalEntries(data.trashedJournalEntries);
      }
      if (Array.isArray(data.hiddenMemoryIds)) setHiddenMemoryIds(data.hiddenMemoryIds);
      if (Array.isArray(data.timeCapsules)) setTimeCapsules(data.timeCapsules);
      if (Array.isArray(data.sentLetters)) setSentLetters(data.sentLetters);
      if (Array.isArray(data.reminderRules)) setReminderRules(data.reminderRules);
      if (typeof data.signature === 'string') setSignature(data.signature);
      if (Array.isArray(data.visitedDays)) setVisitedDays(data.visitedDays);
      if (typeof data.streakCount === 'number' && data.streakCount >= 1) {
        setStreakCount(data.streakCount);
        localStorage.setItem('streakCount', String(data.streakCount));
      }
      if (data.recommendationSettings) {
        setRecommendationSettings(parseRecommendationSettings(data.recommendationSettings));
      }
      if (data.recommendationSignals) {
        setRecommendationSignals(parseRecommendationSignals(data.recommendationSignals));
      }
      if (Array.isArray(data.pinnedIds)) setPinnedIds(data.pinnedIds);
      if (data.itemTags && typeof data.itemTags === 'object') setItemTags(data.itemTags);
      if (data.itemMeta && typeof data.itemMeta === 'object') setItemMeta(data.itemMeta);
      if (Array.isArray(data.scheduledMessageReminders)) {
        setScheduledReminders(data.scheduledMessageReminders);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    hydratedIdb,
    likedIds,
    toggleLike,
    ensureLiked,
    folders,
    folderAssignments,
    createFolder,
    updateFolder,
    renameFolder,
    deleteFolder,
    toggleItemInFolder,
    assignItemToFolder,
    bulkAssignToFolder,
    pinnedIds,
    togglePinItem,
    itemTags,
    addTagToItem,
    removeTagFromItem,
    itemMeta,
    recordItemViewed,
    reorderLikedIds,
    bulkRemoveFavorites,
    restoreFavoritesSnapshot,
    mergeAndDeduplicateGroup,
    scheduledReminders,
    scheduleMessageReminder,
    markScheduledReminderFired,
    dismissScheduledReminder,
    deleteScheduledReminder,
    seenQuoteIds,
    markQuoteSeen,
    resetSeenCycle,
    hiddenQuoteIds,
    hideQuote,
    unhideQuote,
    restoreHiddenQuotes,
    customCreations,
    addCustomCreation,
    removeCustomCreation,
    reflections,
    saveReflection,
    journalEntries,
    trashedJournalEntries,
    hiddenMemoryIds,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    restoreJournalEntry,
    permanentlyDeleteJournalEntry,
    emptyJournalTrash,
    toggleFavoriteJournalEntry,
    hideMemoryFromOnThisDay,
    restoreHiddenMemories,
    timeCapsules,
    addTimeCapsule,
    updateTimeCapsule,
    markCapsuleOpened,
    markCapsuleReminderNotified,
    deleteTimeCapsule,
    sentLetters,
    addSentLetter,
    updateSentLetterRecord,
    removeSentLetter,
    drafts,
    saveDraft,
    deleteDraft,
    signature,
    setSignature,
    reminderRules,
    addReminderRule,
    updateReminderRule,
    deleteReminderRule,
    reminderEnabled: primaryReminder.enabled,
    setReminderEnabled,
    reminderTime: primaryReminder.time,
    setReminderTime,
    streakCount,
    visitedDays,
    recommendationSettings,
    recommendationSignals,
    updateRecommendationSettings,
    toggleRecommendationInterest,
    recordCategoryVisit,
    recordQuoteOpened,
    recordQuoteShared,
    recordQuotesShown,
    clearReadingHistory,
    resetRecommendations,
    exportBackupPayload,
    importBackupPayload,
  };
}
