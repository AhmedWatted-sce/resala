import { CanvasRatio, StudioLayer } from '../types';

export interface ArtboardSize {
  width: number;
  height: number;
  exportScale: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 3.0;
export const SAFE_MARGIN_PX = 28;
export const MAX_STUDIO_HISTORY = 40;

/**
 * Logical artboard pixel dimensions match the original Studio proportions
 * so all existing saved drafts and templates render identically while
 * exporting at crisp 3× resolution (e.g. 9:16 → 1080×1920).
 */
export function getLogicalArtboardSize(ratio: CanvasRatio): ArtboardSize {
  switch (ratio) {
    case '9/16':
      return { width: 360, height: 640, exportScale: 3 };
    case '4/5':
      return { width: 400, height: 500, exportScale: 3 };
    case '1/1':
      return { width: 440, height: 440, exportScale: 3 };
    case '16/9':
      return { width: 560, height: 315, exportScale: 3 };
  }
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(zoom.toFixed(3))));
}

/** Compute automatic Fit-to-Screen zoom so the entire artboard is visible without scrolling */
export function computeFitZoom(
  viewportWidth: number,
  viewportHeight: number,
  artboardWidth: number,
  artboardHeight: number,
  paddingX = 56,
  paddingY = 56
): number {
  if (viewportWidth <= 0 || viewportHeight <= 0 || artboardWidth <= 0 || artboardHeight <= 0) {
    return 1;
  }
  const availW = Math.max(80, viewportWidth - paddingX);
  const availH = Math.max(80, viewportHeight - paddingY);
  const raw = Math.min(availW / artboardWidth, availH / artboardHeight);
  return clampZoom(Math.min(1.35, raw));
}

export function zoomInStep(current: number): number {
  return clampZoom(current < 0.75 ? current + 0.1 : current + 0.15);
}

export function zoomOutStep(current: number): number {
  return clampZoom(current <= 0.85 ? current - 0.1 : current - 0.15);
}

export function formatZoomPercent(zoom: number): string {
  return `${Math.round(clampZoom(zoom) * 100)}%`;
}

export interface SnapResult {
  x: number;
  y: number;
  guideCenterX: boolean;
  guideCenterY: boolean;
  guideSafeLeft: boolean;
  guideSafeRight: boolean;
  guideSafeTop: boolean;
  guideSafeBottom: boolean;
}

/** Snap an element offset relative to the artboard center and safe margin guides */
export function computeSnapPosition(
  rawX: number,
  rawY: number,
  artboard: ArtboardSize,
  options: {
    threshold?: number;
    snapToSafeMargins?: boolean;
    safeMargin?: number;
  } = {}
): SnapResult {
  const { threshold = 8, snapToSafeMargins = false, safeMargin = SAFE_MARGIN_PX } = options;
  let x = rawX;
  let y = rawY;
  let guideCenterX = false;
  let guideCenterY = false;
  let guideSafeLeft = false;
  let guideSafeRight = false;
  let guideSafeTop = false;
  let guideSafeBottom = false;

  if (Math.abs(rawX) <= threshold) {
    x = 0;
    guideCenterX = true;
  } else if (snapToSafeMargins) {
    const leftEdge = -(artboard.width / 2 - safeMargin);
    const rightEdge = artboard.width / 2 - safeMargin;
    if (Math.abs(rawX - leftEdge) <= threshold) {
      x = leftEdge;
      guideSafeLeft = true;
    } else if (Math.abs(rawX - rightEdge) <= threshold) {
      x = rightEdge;
      guideSafeRight = true;
    }
  }

  if (Math.abs(rawY) <= threshold) {
    y = 0;
    guideCenterY = true;
  } else if (snapToSafeMargins) {
    const topEdge = -(artboard.height / 2 - safeMargin);
    const bottomEdge = artboard.height / 2 - safeMargin;
    if (Math.abs(rawY - topEdge) <= threshold) {
      y = topEdge;
      guideSafeTop = true;
    } else if (Math.abs(rawY - bottomEdge) <= threshold) {
      y = bottomEdge;
      guideSafeBottom = true;
    }
  }

  return {
    x,
    y,
    guideCenterX,
    guideCenterY,
    guideSafeLeft,
    guideSafeRight,
    guideSafeTop,
    guideSafeBottom,
  };
}

export type AlignmentKind = 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom';

/** Align selected unlocked layers relative to the logical artboard (respecting safe margins) */
export function alignLayers(
  layers: StudioLayer[],
  selectedIds: string[],
  kind: AlignmentKind,
  artboard: ArtboardSize,
  safeMargin = SAFE_MARGIN_PX
): StudioLayer[] {
  const targetSet = new Set(selectedIds);
  const edgeX = Math.max(0, artboard.width / 2 - safeMargin - 52);
  const edgeY = Math.max(0, artboard.height / 2 - safeMargin - 36);

  return layers.map((layer) => {
    if (!targetSet.has(layer.id) || layer.locked) return layer;
    switch (kind) {
      case 'center-x':
        return { ...layer, x: 0 };
      case 'left':
        return { ...layer, x: -edgeX };
      case 'right':
        return { ...layer, x: edgeX };
      case 'center-y':
        return { ...layer, y: 0 };
      case 'top':
        return { ...layer, y: -edgeY };
      case 'bottom':
        return { ...layer, y: edgeY };
    }
  });
}

/** Expand a selection list to include every sibling sharing a groupId */
export function expandSelectionWithGroups(
  layers: StudioLayer[],
  ids: string[]
): string[] {
  const initialSet = new Set(ids);
  const groupIds = new Set<string>();
  for (const l of layers) {
    if (initialSet.has(l.id) && l.groupId) {
      groupIds.add(l.groupId);
    }
  }
  if (groupIds.size === 0) return Array.from(initialSet);

  const expanded: string[] = [];
  for (const l of layers) {
    if (initialSet.has(l.id) || (l.groupId && groupIds.has(l.groupId))) {
      expanded.push(l.id);
    }
  }
  return expanded;
}

/** Group >=2 selected layers under a shared groupId */
export function groupLayers(
  layers: StudioLayer[],
  selectedIds: string[],
  newGroupId = `grp-${Date.now()}`
): { layers: StudioLayer[]; groupId: string | null } {
  const unique = Array.from(new Set(selectedIds));
  if (unique.length < 2) return { layers, groupId: null };
  const targetSet = new Set(unique);
  const next = layers.map((l) => (targetSet.has(l.id) ? { ...l, groupId: newGroupId } : l));
  return { layers: next, groupId: newGroupId };
}

/** Remove groupId from selected layers (and any siblings belonging to the same groups) */
export function ungroupLayers(layers: StudioLayer[], selectedIds: string[]): StudioLayer[] {
  const groupIds = new Set<string>();
  const targetSet = new Set(selectedIds);
  for (const l of layers) {
    if (targetSet.has(l.id) && l.groupId) groupIds.add(l.groupId);
  }
  if (groupIds.size === 0) return layers;
  return layers.map((l) =>
    l.groupId && groupIds.has(l.groupId) ? { ...l, groupId: undefined } : l
  );
}

/** Duplicate selected layers with fresh IDs and remapped groupIds */
export function duplicateLayers(
  layers: StudioLayer[],
  selectedIds: string[],
  offset = 18,
  seed = Date.now()
): { layers: StudioLayer[]; newIds: string[] } {
  const targetSet = new Set(selectedIds);
  const targets = layers.filter((l) => targetSet.has(l.id));
  if (targets.length === 0) return { layers, newIds: [] };

  let maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
  const groupMap = new Map<string, string>();
  const newIds: string[] = [];

  const clones = targets.map((layer, idx) => {
    const newId = `layer-${seed}-${idx}`;
    newIds.push(newId);
    let nextGroupId: string | undefined;
    if (layer.groupId) {
      if (!groupMap.has(layer.groupId)) {
        groupMap.set(layer.groupId, `grp-${seed}-${groupMap.size}`);
      }
      nextGroupId = groupMap.get(layer.groupId);
    }
    maxZ += 1;
    return {
      ...layer,
      id: newId,
      groupId: nextGroupId,
      x: layer.x + offset,
      y: layer.y + offset,
      zIndex: maxZ,
      locked: false,
    };
  });

  return { layers: [...layers, ...clones], newIds };
}

/** Nudge selected unlocked layers by dx/dy logical pixels */
export function nudgeLayers(
  layers: StudioLayer[],
  selectedIds: string[],
  dx: number,
  dy: number
): StudioLayer[] {
  const targetSet = new Set(selectedIds);
  return layers.map((l) => {
    if (!targetSet.has(l.id) || l.locked) return l;
    return { ...l, x: l.x + dx, y: l.y + dy };
  });
}

/** Toggle lock flag across selected layers (locks all if any is unlocked) */
export function toggleLockLayers(layers: StudioLayer[], selectedIds: string[]): StudioLayer[] {
  const targetSet = new Set(selectedIds);
  const selected = layers.filter((l) => targetSet.has(l.id));
  if (selected.length === 0) return layers;
  const shouldLock = selected.some((l) => !l.locked);
  return layers.map((l) => (targetSet.has(l.id) ? { ...l, locked: shouldLock } : l));
}

/** Toggle visibility flag across selected layers (hides all if any is visible) */
export function toggleHideLayers(layers: StudioLayer[], selectedIds: string[]): StudioLayer[] {
  const targetSet = new Set(selectedIds);
  const selected = layers.filter((l) => targetSet.has(l.id));
  if (selected.length === 0) return layers;
  const shouldHide = selected.some((l) => !l.hidden);
  return layers.map((l) => (targetSet.has(l.id) ? { ...l, hidden: shouldHide } : l));
}

/** Reorder a single layer cleanly while keeping normalized sequential zIndex values */
export function reorderLayerZIndex(
  layers: StudioLayer[],
  layerId: string,
  direction: 'forward' | 'backward' | 'front' | 'back'
): StudioLayer[] {
  const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx < 0) return layers;

  const [item] = sorted.splice(idx, 1);
  if (direction === 'front') sorted.push(item);
  else if (direction === 'back') sorted.unshift(item);
  else if (direction === 'forward') sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
  else sorted.splice(Math.max(0, idx - 1), 0, item);

  const zMap = new Map<string, number>();
  sorted.forEach((l, i) => zMap.set(l.id, 5 + i));
  return layers.map((l) => ({ ...l, zIndex: zMap.get(l.id) ?? l.zIndex }));
}

/** Human-friendly Arabic label for the layers panel */
export function getLayerDisplayLabel(layer: StudioLayer): string {
  if (layer.name && layer.name.trim()) return layer.name.trim();
  if (layer.type === 'text') {
    const clean = (layer.text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return 'نص فارغ';
    return clean.length > 22 ? `${clean.slice(0, 22)}…` : clean;
  }
  if (layer.type === 'icon') return `رمز (${layer.iconName || 'أيقونة'})`;
  if (layer.type === 'shape') {
    const map = { circle: 'دائرة', square: 'مربع', line: 'خط فاصل', ring: 'حلقة' };
    return map[layer.shapeKind || 'circle'] || 'شكل هندسي';
  }
  if (layer.type === 'ornament') return layer.name || 'زخرفة فنية';
  if (layer.type === 'qr') return `رمز QR (${(layer.qrValue || '').slice(0, 14) || 'رابط'})`;
  if (layer.type === 'handle') return layer.handleText || 'حساب تواصل';
  return 'صورة مضافة';
}
