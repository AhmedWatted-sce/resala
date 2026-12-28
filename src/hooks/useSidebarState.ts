import { useCallback, useEffect, useState } from 'react';
import {
  resolveInitialSidebarCollapsed,
  SIDEBAR_STORAGE_KEY,
} from '../utils/navigationConfig';

export function useSidebarState() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    } catch {
      saved = null;
    }
    return resolveInitialSidebarCollapsed(saved, window.innerWidth);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
    } catch {
      // ignore storage quota errors
    }
  }, [isCollapsed]);

  const toggleCollapsed = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  return {
    isCollapsed,
    setIsCollapsed,
    toggleCollapsed,
  };
}
