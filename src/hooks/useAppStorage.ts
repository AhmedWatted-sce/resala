import { useCallback, useEffect, useState } from 'react';
import { getTodayKey } from '../data/quotes';
import { CustomCreation, ReflectionNote, StudioDraft } from '../types';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function useAppStorage() {
  // Migrate legacy likedImages { "0": true } -> string[] ["quote-1"]
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    const modern = readJson<string[] | null>('risala_liked_ids', null);
    if (modern) return modern;
    const legacy = readJson<Record<string, boolean>>('likedImages', {});
    return Object.keys(legacy)
      .filter((k) => legacy[k])
      .map((k) => `quote-${Number(k) + 1}`);
  });

  const [customCreations, setCustomCreations] = useState<CustomCreation[]>(() =>
    readJson<CustomCreation[]>('risala_custom_creations', [])
  );

  const [reflections, setReflections] = useState<Record<string, ReflectionNote>>(() =>
    readJson<Record<string, ReflectionNote>>('risala_reflections', {})
  );

  const [drafts, setDrafts] = useState<StudioDraft[]>(() =>
    readJson<StudioDraft[]>('risala_studio_drafts', [])
  );

  const [signature, setSignature] = useState<string>(() => {
    return localStorage.getItem('userSignatureName') || '';
  });

  const [reminderEnabled, setReminderEnabled] = useState<boolean>(() => {
    return localStorage.getItem('dailyReminderEnabled') === 'true';
  });

  const [reminderTime, setReminderTime] = useState<string>(() => {
    return localStorage.getItem('dailyReminderTime') || '08:00';
  });

  const [streakCount, setStreakCount] = useState<number>(1);
  const [visitedDays, setVisitedDays] = useState<string[]>([]);

  // Update daily streak and 7-day visit log on mount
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
      : [...existingDays, todayKey].slice(-30);
    localStorage.setItem('risala_visited_days', JSON.stringify(nextDays));
    setVisitedDays(nextDays);
  }, []);

  useEffect(() => {
    localStorage.setItem('risala_liked_ids', JSON.stringify(likedIds));
  }, [likedIds]);

  useEffect(() => {
    localStorage.setItem('risala_custom_creations', JSON.stringify(customCreations));
  }, [customCreations]);

  useEffect(() => {
    localStorage.setItem('risala_reflections', JSON.stringify(reflections));
  }, [reflections]);

  useEffect(() => {
    localStorage.setItem('risala_studio_drafts', JSON.stringify(drafts));
  }, [drafts]);

  useEffect(() => {
    localStorage.setItem('userSignatureName', signature);
  }, [signature]);

  useEffect(() => {
    localStorage.setItem('dailyReminderEnabled', String(reminderEnabled));
    localStorage.setItem('dailyReminderTime', reminderTime);
  }, [reminderEnabled, reminderTime]);

  const toggleLike = useCallback((quoteId: string): boolean => {
    let added = false;
    setLikedIds((prev) => {
      if (prev.includes(quoteId)) {
        added = false;
        return prev.filter((id) => id !== quoteId);
      }
      added = true;
      return [quoteId, ...prev];
    });
    return added;
  }, []);

  const ensureLiked = useCallback((quoteId: string) => {
    setLikedIds((prev) => (prev.includes(quoteId) ? prev : [quoteId, ...prev]));
  }, []);

  const saveReflection = useCallback((quoteId: string, text: string) => {
    const trimmed = text.trim();
    setReflections((prev) => {
      const next = { ...prev };
      if (!trimmed) {
        delete next[quoteId];
      } else {
        next[quoteId] = {
          quoteId,
          text: trimmed,
          updatedAt: new Date().toISOString(),
        };
      }
      return next;
    });
  }, []);

  const addCustomCreation = useCallback((creation: CustomCreation) => {
    setCustomCreations((prev) => [creation, ...prev].slice(0, 24));
  }, []);

  const removeCustomCreation = useCallback((id: string) => {
    setCustomCreations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const saveDraft = useCallback((draft: StudioDraft) => {
    setDrafts((prev) => {
      const filtered = prev.filter((d) => d.id !== draft.id);
      return [draft, ...filtered].slice(0, 12);
    });
  }, []);

  const deleteDraft = useCallback((id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  return {
    likedIds,
    toggleLike,
    ensureLiked,
    customCreations,
    addCustomCreation,
    removeCustomCreation,
    reflections,
    saveReflection,
    drafts,
    saveDraft,
    deleteDraft,
    signature,
    setSignature,
    reminderEnabled,
    setReminderEnabled,
    reminderTime,
    setReminderTime,
    streakCount,
    visitedDays,
  };
}
