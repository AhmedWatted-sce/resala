import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  ChevronsDown,
  ChevronsUp,
  Clipboard,
  ClipboardPaste,
  CopyPlus,
  Crown,
  Download,
  Eye,
  EyeOff,
  Feather,
  FolderOpen,
  Frame,
  Group,
  Hand,
  Heart,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Loader2,
  Lock,
  LocateFixed,
  Maximize2,
  Minimize2,
  Moon,
  MousePointer2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Quote,
  Redo2,
  RotateCw,
  Save,
  Send,
  Shapes,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ARABIC_FONTS,
  QUOTES_DATA,
  STUDIO_COLORS,
  STUDIO_GRADIENTS,
} from '../data/quotes';
import { STUDIO_TEMPLATES } from '../data/studioTemplates';
import {
  CanvasRatio,
  CustomCreation,
  ShapeKind,
  StudioDraft,
  StudioLayer,
  StudioRemixPayload,
  StudioTemplate,
} from '../types';
import { compressImageFile, resolveAssetPath } from '../utils/media';
import {
  alignLayers,
  AlignmentKind,
  clampZoom,
  computeFitZoom,
  computeSnapPosition,
  duplicateLayers,
  expandSelectionWithGroups,
  formatZoomPercent,
  getLayerDisplayLabel,
  getLogicalArtboardSize,
  groupLayers,
  MAX_STUDIO_HISTORY,
  nudgeLayers,
  reorderLayerZIndex,
  SAFE_MARGIN_PX,
  toggleHideLayers,
  toggleLockLayers,
  ungroupLayers,
  zoomInStep,
  zoomOutStep,
} from '../utils/studioEngine';

const STUDIO_ICONS: {
  name: string;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}[] = [
  { name: 'feather', label: 'ريشة', Icon: Feather },
  { name: 'heart', label: 'قلب', Icon: Heart },
  { name: 'moon', label: 'هلال', Icon: Moon },
  { name: 'star', label: 'نجمة', Icon: Star },
  { name: 'sun', label: 'شمس', Icon: Sun },
  { name: 'crown', label: 'تاج', Icon: Crown },
  { name: 'quote', label: 'اقتباس', Icon: Quote },
  { name: 'sparkles', label: 'بريق', Icon: Sparkles },
];

interface StudioViewProps {
  initialRemix: StudioRemixPayload | null;
  onConsumeInitialRemix: () => void;
  signature: string;
  onSignatureChange: (val: string) => void;
  drafts: StudioDraft[];
  onSaveDraft: (draft: StudioDraft) => void;
  onDeleteDraft: (id: string) => void;
  onSaveCreation: (creation: CustomCreation) => void;
  onToast: (msg: string) => void;
}

const DEFAULT_LAYER: StudioLayer = {
  id: 'layer-1',
  type: 'text',
  x: 0,
  y: -24,
  scale: 1,
  rotation: 0,
  zIndex: 5,
  text: 'اكتب رسالتك هنا...',
  fontFamily: 'Amiri',
  fontSize: 28,
  lineHeight: 1.7,
  letterSpacing: 0,
  color: '#1B1917',
  textAlign: 'center',
  textShadow: false,
};

type SaveState = 'idle' | 'dirty' | 'saving' | 'saved';
type DockTab = 'templates' | 'tools' | 'layers' | 'backgrounds' | 'drafts';

export const StudioView: React.FC<StudioViewProps> = ({
  initialRemix,
  onConsumeInitialRemix,
  signature,
  onSignatureChange,
  drafts,
  onSaveDraft,
  onDeleteDraft,
  onSaveCreation,
  onToast,
}) => {
  const [ratio, setRatio] = useState<CanvasRatio>('9/16');
  const [backdropType, setBackdropType] = useState<'image' | 'gradient'>('image');
  const [backdropValue, setBackdropValue] = useState<string>(() =>
    resolveAssetPath('images/template.jpg')
  );
  const [bgPosX, setBgPosX] = useState<number>(50);
  const [bgPosY, setBgPosY] = useState<number>(50);
  const [bgDim, setBgDim] = useState<number>(8);
  const [bgBlur, setBgBlur] = useState<number>(0);
  const [showSignature, setShowSignature] = useState<boolean>(
    () => signature.trim().length > 0
  );
  const [activeDraftId, setActiveDraftId] = useState<string>('autosave-draft');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string>('');

  const [layers, setLayers] = useState<StudioLayer[]>([DEFAULT_LAYER]);
  const [history, setHistory] = useState<StudioLayer[][]>([[DEFAULT_LAYER]]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const [selectedIds, setSelectedIds] = useState<string[]>(['layer-1']);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<StudioLayer[]>([]);

  // Viewport: Fit-to-screen, Zoom, Pan, Safe Margins, Fullscreen
  const [zoom, setZoom] = useState<number>(0.82);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [handMode, setHandMode] = useState<boolean>(false);
  const [spacePressed, setSpacePressed] = useState<boolean>(false);
  const [showSafeMargins, setShowSafeMargins] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);

  const [activeDock, setActiveDock] = useState<DockTab>('templates');
  const [pickerMode, setPickerMode] = useState<'none' | 'icons' | 'shapes' | 'signature'>('none');
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Live alignment snap guides
  const [guides, setGuides] = useState({
    centerX: false,
    centerY: false,
    safeLeft: false,
    safeRight: false,
    safeTop: false,
    safeBottom: false,
  });

  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const scaleWrapperRef = useRef<HTMLDivElement | null>(null);
  const captureAreaRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const hasAutoFittedRef = useRef(false);
  const hasUserEditedRef = useRef(false);

  // Always keep latest refs accessible inside global event listeners without stale closures
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;
  const historyRef = useRef(history);
  historyRef.current = history;
  const historyIdxRef = useRef(historyIdx);
  historyIdxRef.current = historyIdx;

  const artboard = useMemo(() => getLogicalArtboardSize(ratio), [ratio]);
  const primarySelectedId = selectedIds.length === 1 ? selectedIds[0] : selectedIds[0] || null;
  const selectedLayer = useMemo(
    () => (selectedIds.length === 1 ? layers.find((l) => l.id === selectedIds[0]) || null : null),
    [layers, selectedIds]
  );
  const selectedLayers = useMemo(
    () => layers.filter((l) => selectedIds.includes(l.id)),
    [layers, selectedIds]
  );
  const canGroup = selectedIds.length >= 2;
  const canUngroup = selectedLayers.some((l) => Boolean(l.groupId));
  const anySelectedLocked = selectedLayers.some((l) => Boolean(l.locked));
  const anySelectedHidden = selectedLayers.some((l) => Boolean(l.hidden));

  const fitCanvasToScreen = useCallback(() => {
    const vp = stageViewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;
    const nextZoom = computeFitZoom(
      rect.width,
      rect.height,
      artboard.width,
      artboard.height,
      rect.width < 640 ? 28 : 72,
      rect.width < 640 ? 104 : 136
    );
    setZoom(nextZoom);
    setPan({ x: 0, y: 0 });
  }, [artboard.width, artboard.height]);

  // Automatic Fit-to-Screen on mount, ratio change, inspector toggle, fullscreen, and resize
  useEffect(() => {
    const vp = stageViewportRef.current;
    if (!vp) return;
    const raf = requestAnimationFrame(() => {
      fitCanvasToScreen();
      hasAutoFittedRef.current = true;
    });
    const observer = new ResizeObserver(() => {
      if (!hasAutoFittedRef.current) return;
      fitCanvasToScreen();
    });
    observer.observe(vp);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [fitCanvasToScreen, isFullscreen, inspectorOpen]);

  // Close export menu when clicking outside
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [exportMenuOpen]);

  // History management
  const commitHistory = useCallback((nextLayers: StudioLayer[]) => {
    hasUserEditedRef.current = true;
    setLayers(nextLayers);
    setHistory((prev) => {
      const idx = historyIdxRef.current;
      const sliced = prev.slice(0, idx + 1);
      const updated = [...sliced, nextLayers].slice(-MAX_STUDIO_HISTORY);
      historyIdxRef.current = updated.length - 1;
      setHistoryIdx(updated.length - 1);
      return updated;
    });
  }, []);

  const undo = useCallback(() => {
    const idx = historyIdxRef.current;
    if (idx <= 0) return;
    const nextIdx = idx - 1;
    historyIdxRef.current = nextIdx;
    setHistoryIdx(nextIdx);
    setLayers(historyRef.current[nextIdx]);
    setEditingTextId(null);
  }, []);

  const redo = useCallback(() => {
    const idx = historyIdxRef.current;
    const hist = historyRef.current;
    if (idx >= hist.length - 1) return;
    const nextIdx = idx + 1;
    historyIdxRef.current = nextIdx;
    setHistoryIdx(nextIdx);
    setLayers(hist[nextIdx]);
    setEditingTextId(null);
  }, []);

  // Consume remixed background and/or quote text from Feed/Explore/Favorites
  useEffect(() => {
    if (!initialRemix) return;
    if (initialRemix.backgroundSrc) {
      setBackdropType('image');
      setBackdropValue(initialRemix.backgroundSrc);
      setBgPosX(50);
      setBgPosY(50);
      setBgDim(28);
    } else if (initialRemix.quoteText) {
      setBackdropType('gradient');
      setBackdropValue(STUDIO_GRADIENTS[0].value);
      setBgDim(0);
      const stamp = Date.now();
      const nextLayers: StudioLayer[] = [
        {
          id: `remix-line-${stamp}`,
          type: 'shape',
          name: 'خط زخرفي',
          shapeKind: 'line',
          x: 0,
          y: -115,
          scale: 0.65,
          rotation: 0,
          zIndex: 4,
          color: '#9A7B4F',
        },
        {
          id: `remix-text-${stamp}`,
          type: 'text',
          x: 0,
          y: -8,
          scale: 1,
          rotation: 0,
          zIndex: 6,
          text: initialRemix.quoteText,
          fontFamily: 'Amiri',
          fontSize: initialRemix.quoteText.length > 90 ? 22 : 27,
          lineHeight: 1.75,
          letterSpacing: 0,
          color: '#1B1917',
          textAlign: 'center',
          textShadow: false,
        },
      ];
      if (initialRemix.sourceLabel) {
        nextLayers.push({
          id: `remix-src-${stamp}`,
          type: 'text',
          x: 0,
          y: 112,
          scale: 1,
          rotation: 0,
          zIndex: 5,
          text: initialRemix.sourceLabel,
          fontFamily: 'IBM Plex Sans Arabic',
          fontSize: 15,
          lineHeight: 1.4,
          letterSpacing: 0,
          color: '#9A7B4F',
          textAlign: 'center',
          textShadow: false,
        });
      }
      setLayers(nextLayers);
      setHistory([nextLayers]);
      setHistoryIdx(0);
      historyIdxRef.current = 0;
      setSelectedIds([nextLayers[1].id]);
      setActiveDock('tools');
      hasUserEditedRef.current = true;
    }
    onConsumeInitialRemix();
    requestAnimationFrame(() => fitCanvasToScreen());
  }, [initialRemix, onConsumeInitialRemix, fitCanvasToScreen]);

  // Build current draft object helper
  const buildDraftPayload = useCallback(
    (overrideId?: string): StudioDraft => {
      const firstText = layers.find((l) => l.type === 'text')?.text?.trim();
      const name =
        firstText && firstText !== 'اكتب رسالتك هنا...'
          ? firstText.slice(0, 28)
          : `مسودة ${drafts.length + 1}`;
      return {
        id: overrideId || activeDraftId,
        name,
        updatedAt: new Date().toISOString(),
        ratio,
        backdropType,
        backdropValue,
        bgPosX,
        bgPosY,
        bgDim,
        bgBlur,
        signature,
        showSignature,
        layers,
      };
    },
    [
      layers,
      drafts.length,
      activeDraftId,
      ratio,
      backdropType,
      backdropValue,
      bgPosX,
      bgPosY,
      bgDim,
      bgBlur,
      signature,
      showSignature,
    ]
  );

  // Automatic draft saving with visible saving status
  useEffect(() => {
    if (!hasUserEditedRef.current) return;
    setSaveState('dirty');
    const timer = window.setTimeout(() => {
      setSaveState('saving');
      onSaveDraft(buildDraftPayload());
      const hm = new Date().toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastSavedTime(hm);
      setSaveState('saved');
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [
    layers,
    ratio,
    backdropType,
    backdropValue,
    bgPosX,
    bgPosY,
    bgDim,
    bgBlur,
    signature,
    showSignature,
    buildDraftPayload,
    onSaveDraft,
  ]);

  const handleSaveDraftClick = useCallback(() => {
    const id = activeDraftId === 'autosave-draft' ? `draft-${Date.now()}` : activeDraftId;
    setActiveDraftId(id);
    setSaveState('saving');
    onSaveDraft(buildDraftPayload(id));
    const hm = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setLastSavedTime(hm);
    setSaveState('saved');
    hasUserEditedRef.current = true;
    onToast('تم حفظ المسودة للعودة إليها لاحقاً');
  }, [activeDraftId, buildDraftPayload, onSaveDraft, onToast]);

  // Layer actions
  const updateLayer = (id: string, patch: Partial<StudioLayer>, recordHistory = true) => {
    const next = layers.map((l) => (l.id === id ? { ...l, ...patch } : l));
    if (recordHistory) commitHistory(next);
    else {
      hasUserEditedRef.current = true;
      setLayers(next);
    }
  };

  const addTextLayer = () => {
    const newId = `layer-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const created: StudioLayer = {
      id: newId,
      type: 'text',
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      text: 'اكتب رسالتك هنا...',
      fontFamily: 'Amiri',
      fontSize: 28,
      lineHeight: 1.65,
      letterSpacing: 0,
      color: backdropType === 'gradient' ? '#1B1917' : '#FFFFFF',
      textAlign: 'center',
      textShadow: backdropType === 'image',
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
    setEditingTextId(newId);
    setPickerMode('none');
  };

  const addIconLayer = (iconName: string) => {
    const newId = `layer-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const created: StudioLayer = {
      id: newId,
      type: 'icon',
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      iconName,
      color: '#D6C5AE',
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
    setPickerMode('none');
  };

  const addShapeLayer = (shapeKind: ShapeKind) => {
    const newId = `layer-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const created: StudioLayer = {
      id: newId,
      type: 'shape',
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      shapeKind,
      color: '#D6C5AE',
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
    setPickerMode('none');
  };

  const handleUploadImageLayer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1000, 0.85);
      const newId = `layer-${Date.now()}`;
      const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
      const created: StudioLayer = {
        id: newId,
        type: 'image',
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        zIndex: maxZ + 1,
        imageSrc: compressed,
      };
      commitHistory([...layers, created]);
      setSelectedIds([newId]);
    } catch {
      onToast('تعذر تحميل الصورة');
    }
    e.target.value = '';
  };

  const handleUploadBackdrop = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1440, 0.86);
      hasUserEditedRef.current = true;
      setBackdropType('image');
      setBackdropValue(compressed);
      setBgPosX(50);
      setBgPosY(50);
      onToast('تم تعيين الخلفية من جهازك');
    } catch {
      onToast('تعذر قراءة الصورة');
    }
    e.target.value = '';
  };

  const applyTemplate = (tpl: StudioTemplate) => {
    hasUserEditedRef.current = true;
    setRatio(tpl.ratio);
    setBackdropType(tpl.backdropType);
    setBackdropValue(tpl.backdropValue);
    setBgPosX(50);
    setBgPosY(50);
    setBgDim(tpl.bgDim);
    setBgBlur(tpl.bgBlur);
    const cloned = tpl.layers.map((l, idx) => ({ ...l, id: `${tpl.id}-${idx}-${Date.now()}` }));
    commitHistory(cloned);
    const firstText = cloned.find((l) => l.type === 'text');
    setSelectedIds(firstText ? [firstText.id] : cloned[0] ? [cloned[0].id] : []);
    setActiveDock('tools');
    onToast(`تم تطبيق قالب "${tpl.name}"`);
    requestAnimationFrame(() => fitCanvasToScreen());
  };

  const handleDuplicateSelected = useCallback(() => {
    const curIds = selectedIdsRef.current;
    if (curIds.length === 0) return;
    const { layers: next, newIds } = duplicateLayers(layersRef.current, curIds, 18);
    commitHistory(next);
    setSelectedIds(newIds);
    onToast(newIds.length > 1 ? `تم تكرار ${newIds.length} عناصر` : 'تم تكرار العنصر');
  }, [commitHistory, onToast]);

  const handleCopySelected = useCallback(() => {
    const curIds = selectedIdsRef.current;
    if (curIds.length === 0) return;
    const items = layersRef.current.filter((l) => curIds.includes(l.id));
    if (items.length === 0) return;
    setClipboard(items.map((i) => ({ ...i })));
    onToast(items.length > 1 ? `تم نسخ ${items.length} عناصر` : 'تم نسخ العنصر');
  }, [onToast]);

  const handlePasteClipboard = useCallback(() => {
    if (clipboard.length === 0) return;
    const { layers: next, newIds } = duplicateLayers(
      [...layersRef.current, ...clipboard.map((c) => ({ ...c, id: `clip-${c.id}` }))],
      clipboard.map((c) => `clip-${c.id}`),
      20
    );
    // Remove temporary clip-* originals
    const cleanNext = next.filter((l) => !l.id.startsWith('clip-'));
    commitHistory(cleanNext);
    setSelectedIds(newIds);
    onToast(newIds.length > 1 ? `تم لصق ${newIds.length} عناصر` : 'تم لصق العنصر');
  }, [clipboard, commitHistory, onToast]);

  const handleDeleteSelected = useCallback(() => {
    const curIds = selectedIdsRef.current;
    if (curIds.length === 0) return;
    const lockedSet = new Set(layersRef.current.filter((l) => l.locked).map((l) => l.id));
    const deletable = curIds.filter((id) => !lockedSet.has(id));
    if (deletable.length === 0) {
      onToast('العنصر مقفل — فك القفل أولاً للحذف');
      return;
    }
    const delSet = new Set(deletable);
    commitHistory(layersRef.current.filter((l) => !delSet.has(l.id)));
    setSelectedIds([]);
    onToast(deletable.length > 1 ? `تم حذف ${deletable.length} عناصر` : 'تم حذف العنصر');
  }, [commitHistory, onToast]);

  const handleGroupSelected = () => {
    const { layers: next, groupId } = groupLayers(layers, selectedIds);
    if (!groupId) return;
    commitHistory(next);
    onToast('تم تجميع العناصر معاً');
  };

  const handleUngroupSelected = () => {
    const next = ungroupLayers(layers, selectedIds);
    commitHistory(next);
    onToast('تم فك تجميع العناصر');
  };

  const handleToggleLock = (ids?: string[]) => {
    const targetIds = ids || selectedIds;
    if (targetIds.length === 0) return;
    commitHistory(toggleLockLayers(layers, targetIds));
  };

  const handleToggleHide = (ids?: string[]) => {
    const targetIds = ids || selectedIds;
    if (targetIds.length === 0) return;
    commitHistory(toggleHideLayers(layers, targetIds));
  };

  const handleAlign = (kind: AlignmentKind) => {
    if (selectedIds.length === 0) return;
    commitHistory(alignLayers(layers, selectedIds, kind, artboard, SAFE_MARGIN_PX));
  };

  const handleReorder = (
    layerId: string,
    direction: 'forward' | 'backward' | 'front' | 'back'
  ) => {
    commitHistory(reorderLayerZIndex(layers, layerId, direction));
  };

  // Comprehensive Keyboard Shortcuts (safely disabled while editing text inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditingInput =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable) ||
        editingTextId !== null;

      if (e.code === 'Space' && !isEditingInput) {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      if (e.key === 'Escape') {
        if (editingTextId) {
          setEditingTextId(null);
        } else if (exportMenuOpen) {
          setExportMenuOpen(false);
        } else if (bgModalOpen) {
          setBgModalOpen(false);
        } else if (handMode) {
          setHandMode(false);
        } else if (selectedIdsRef.current.length > 0) {
          setSelectedIds([]);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        }
        return;
      }

      if (isEditingInput) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === 'y') {
        e.preventDefault();
        redo();
      } else if (mod && key === 's') {
        e.preventDefault();
        handleSaveDraftClick();
      } else if (mod && key === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (mod && key === 'c') {
        if (selectedIdsRef.current.length > 0) {
          e.preventDefault();
          handleCopySelected();
        }
      } else if (mod && key === 'v') {
        if (clipboard.length > 0) {
          e.preventDefault();
          handlePasteClipboard();
        }
      } else if (mod && key === 'a') {
        e.preventDefault();
        setSelectedIds(
          layersRef.current.filter((l) => !l.hidden && !l.locked).map((l) => l.id)
        );
      } else if (mod && key === '0') {
        e.preventDefault();
        fitCanvasToScreen();
      } else if (mod && (key === '=' || key === '+')) {
        e.preventDefault();
        setZoom((z) => zoomInStep(z));
      } else if (mod && key === '-') {
        e.preventDefault();
        setZoom((z) => zoomOutStep(z));
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIdsRef.current.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (
        selectedIdsRef.current.length > 0 &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        commitHistory(nudgeLayers(layersRef.current, selectedIdsRef.current, dx, dy));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    undo,
    redo,
    handleSaveDraftClick,
    handleDuplicateSelected,
    handleCopySelected,
    handlePasteClipboard,
    handleDeleteSelected,
    fitCanvasToScreen,
    commitHistory,
    clipboard.length,
    editingTextId,
    exportMenuOpen,
    bgModalOpen,
    handMode,
    isFullscreen,
  ]);

  // Unified Pointer & Touch Gesture Engine (Zoom-aware drag, multi-drag, scale, rotate, pan, pinch)
  const gestureRef = useRef<{
    mode: 'drag' | 'scale' | 'rotate' | 'pan' | 'bg' | 'pinch-layer' | 'pinch-stage' | null;
    layerId: string | null;
    startX: number;
    startY: number;
    initialPositions: Record<string, { x: number; y: number }>;
    initialScale: number;
    initialRot: number;
    initialPan: { x: number; y: number };
    initialZoom: number;
    centerX: number;
    centerY: number;
    startRadius: number;
    startAngle: number;
    pinchStartDist: number;
    pinchStartAngle: number;
    moved: boolean;
    lastLayers: StudioLayer[];
  }>({
    mode: null,
    layerId: null,
    startX: 0,
    startY: 0,
    initialPositions: {},
    initialScale: 1,
    initialRot: 0,
    initialPan: { x: 0, y: 0 },
    initialZoom: 1,
    centerX: 0,
    centerY: 0,
    startRadius: 1,
    startAngle: 0,
    pinchStartDist: 1,
    pinchStartAngle: 0,
    moved: false,
    lastLayers: layers,
  });

  const getCoords = (e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e && e.touches.length > 0) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    const me = e as MouseEvent;
    return { x: me.clientX, y: me.clientY };
  };

  const clearGuides = () =>
    setGuides({
      centerX: false,
      centerY: false,
      safeLeft: false,
      safeRight: false,
      safeTop: false,
      safeBottom: false,
    });

  const startStagePan = (e: React.MouseEvent | React.TouchEvent) => {
    const isMiddleBtn = 'button' in e && e.button === 1;
    if ('touches' in e && e.touches.length === 2) {
      const g = gestureRef.current;
      g.mode = 'pinch-stage';
      g.pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      g.initialZoom = zoomRef.current;
      g.moved = false;
      return;
    }

    const clickedEmptyStage = e.target === e.currentTarget;
    if (!clickedEmptyStage && !handMode && !spacePressed && !isMiddleBtn) return;
    if (isMiddleBtn) e.preventDefault();

    setEditingTextId(null);
    if (clickedEmptyStage && !handMode && !spacePressed) {
      setSelectedIds([]);
    }
    const coords = getCoords(e);
    const g = gestureRef.current;
    g.mode = 'pan';
    g.layerId = null;
    g.startX = coords.x;
    g.startY = coords.y;
    g.initialPan = { ...panRef.current };
    g.moved = false;
  };

  const startLayerGesture = (
    e: React.MouseEvent | React.TouchEvent,
    layer: StudioLayer,
    mode: 'drag' | 'scale' | 'rotate'
  ) => {
    if (handMode || spacePressed) {
      startStagePan(e);
      return;
    }
    if (editingTextId === layer.id) return;
    e.stopPropagation();

    const coords = getCoords(e);
    const isShift = 'shiftKey' in e && e.shiftKey;

    let nextSelection: string[];
    if (mode === 'drag' && isShift) {
      const exists = selectedIds.includes(layer.id);
      const base = exists
        ? selectedIds.filter((id) => id !== layer.id)
        : [...selectedIds, layer.id];
      nextSelection = expandSelectionWithGroups(layers, base);
    } else if (selectedIds.includes(layer.id)) {
      nextSelection = expandSelectionWithGroups(layers, selectedIds);
    } else {
      nextSelection = expandSelectionWithGroups(layers, [layer.id]);
    }
    setSelectedIds(nextSelection);

    if (layer.locked) return;

    const g = gestureRef.current;
    g.startX = coords.x;
    g.startY = coords.y;
    g.layerId = layer.id;
    g.moved = false;
    g.lastLayers = layers;

    if ('touches' in e && e.touches.length === 2) {
      g.mode = 'pinch-layer';
      g.pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      g.pinchStartAngle =
        (Math.atan2(
          e.touches[1].clientY - e.touches[0].clientY,
          e.touches[1].clientX - e.touches[0].clientX
        ) *
          180) /
        Math.PI;
      g.initialScale = layer.scale;
      g.initialRot = layer.rotation;
      return;
    }

    if (mode === 'scale' || mode === 'rotate') {
      const targetEl = (e.currentTarget as HTMLElement).closest(
        '[data-studio-layer]'
      ) as HTMLElement | null;
      const rect = targetEl?.getBoundingClientRect();
      if (rect) {
        g.centerX = rect.left + rect.width / 2;
        g.centerY = rect.top + rect.height / 2;
        g.startRadius = Math.max(12, Math.hypot(coords.x - g.centerX, coords.y - g.centerY));
        g.startAngle = (Math.atan2(coords.y - g.centerY, coords.x - g.centerX) * 180) / Math.PI;
      }
      g.mode = mode;
      g.initialScale = layer.scale;
      g.initialRot = layer.rotation;
      return;
    }

    g.mode = 'drag';
    const positions: Record<string, { x: number; y: number }> = {};
    for (const l of layers) {
      if (nextSelection.includes(l.id) && !l.locked) {
        positions[l.id] = { x: l.x, y: l.y };
      }
    }
    g.initialPositions = positions;
  };

  const startCanvasBackdropClick = (e: React.MouseEvent | React.TouchEvent) => {
    if (handMode || spacePressed) {
      startStagePan(e);
      return;
    }
    setSelectedIds([]);
    setEditingTextId(null);
    if (backdropType === 'image') {
      const coords = getCoords(e);
      const g = gestureRef.current;
      g.mode = 'bg';
      g.layerId = null;
      g.startX = coords.x;
      g.startY = coords.y;
      g.moved = false;
    }
  };

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      const g = gestureRef.current;
      if (!g.mode) return;
      if (e instanceof MouseEvent && e.buttons === 0) return;

      const coords = getCoords(e);
      if (Math.hypot(coords.x - g.startX, coords.y - g.startY) > 3) {
        g.moved = true;
      }

      if (g.mode === 'pan') {
        e.preventDefault();
        setPan({
          x: g.initialPan.x + (coords.x - g.startX),
          y: g.initialPan.y + (coords.y - g.startY),
        });
        return;
      }

      if (g.mode === 'pinch-stage' && 'touches' in e && e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        setZoom(clampZoom(g.initialZoom * (dist / Math.max(10, g.pinchStartDist))));
        return;
      }

      if (g.mode === 'bg') {
        const rect = captureAreaRef.current?.getBoundingClientRect();
        if (!rect) return;
        const dx = coords.x - g.startX;
        const dy = coords.y - g.startY;
        hasUserEditedRef.current = true;
        setBgPosX((prev) => Math.max(0, Math.min(100, prev - (dx / rect.width) * 100)));
        setBgPosY((prev) => Math.max(0, Math.min(100, prev - (dy / rect.height) * 100)));
        g.startX = coords.x;
        g.startY = coords.y;
        return;
      }

      if (!g.layerId) return;

      if (g.mode === 'pinch-layer' && 'touches' in e && e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const angle =
          (Math.atan2(
            e.touches[1].clientY - e.touches[0].clientY,
            e.touches[1].clientX - e.touches[0].clientX
          ) *
            180) /
          Math.PI;
        const nextScale = Math.max(
          0.25,
          Math.min(4.5, g.initialScale * (dist / Math.max(10, g.pinchStartDist)))
        );
        const nextRot = Math.round(g.initialRot + (angle - g.pinchStartAngle));
        setLayers((prev) => {
          const updated = prev.map((l) =>
            l.id === g.layerId ? { ...l, scale: nextScale, rotation: nextRot } : l
          );
          g.lastLayers = updated;
          return updated;
        });
        return;
      }

      if (g.mode === 'scale') {
        e.preventDefault();
        const r = Math.hypot(coords.x - g.centerX, coords.y - g.centerY);
        const nextScale = Math.max(0.25, Math.min(4.5, g.initialScale * (r / g.startRadius)));
        setLayers((prev) => {
          const updated = prev.map((l) =>
            l.id === g.layerId ? { ...l, scale: nextScale } : l
          );
          g.lastLayers = updated;
          return updated;
        });
        return;
      }

      if (g.mode === 'rotate') {
        e.preventDefault();
        const a = (Math.atan2(coords.y - g.centerY, coords.x - g.centerX) * 180) / Math.PI;
        let nextRot = Math.round(g.initialRot + (a - g.startAngle));
        if (Math.abs(nextRot % 90) <= 3) nextRot = Math.round(nextRot / 90) * 90;
        setLayers((prev) => {
          const updated = prev.map((l) =>
            l.id === g.layerId ? { ...l, rotation: nextRot } : l
          );
          g.lastLayers = updated;
          return updated;
        });
        return;
      }

      if (g.mode === 'drag' && g.moved) {
        e.preventDefault();
        const z = zoomRef.current || 1;
        const deltaX = (coords.x - g.startX) / z;
        const deltaY = (coords.y - g.startY) / z;

        const leadInit = g.initialPositions[g.layerId];
        if (!leadInit) return;
        const snap = computeSnapPosition(leadInit.x + deltaX, leadInit.y + deltaY, artboard, {
          threshold: 8 / z,
          snapToSafeMargins: showSafeMargins,
        });
        const appliedDx = snap.x - leadInit.x;
        const appliedDy = snap.y - leadInit.y;

        setGuides({
          centerX: snap.guideCenterX,
          centerY: snap.guideCenterY,
          safeLeft: snap.guideSafeLeft,
          safeRight: snap.guideSafeRight,
          safeTop: snap.guideSafeTop,
          safeBottom: snap.guideSafeBottom,
        });

        setLayers((prev) => {
          const updated = prev.map((l) => {
            const init = g.initialPositions[l.id];
            if (!init) return l;
            return { ...l, x: Math.round(init.x + appliedDx), y: Math.round(init.y + appliedDy) };
          });
          g.lastLayers = updated;
          return updated;
        });
      }
    };

    const onEnd = () => {
      const g = gestureRef.current;
      if (!g.mode) return;

      if (g.mode === 'drag' && !g.moved && g.layerId) {
        const tapped = g.lastLayers.find((l) => l.id === g.layerId);
        if (tapped?.type === 'text' && !tapped.locked && selectedIdsRef.current.length === 1) {
          setEditingTextId(tapped.id);
        }
      } else if (
        g.moved &&
        g.mode !== 'pan' &&
        g.mode !== 'pinch-stage' &&
        g.mode !== 'bg'
      ) {
        commitHistory(g.lastLayers);
      }

      g.mode = null;
      g.layerId = null;
      clearGuides();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [artboard, showSafeMargins, commitHistory]);

  // Wheel zooming (Ctrl/Cmd + Wheel) & smooth canvas panning (plain wheel)
  const handleWheelOnViewport = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      setZoom((z) => clampZoom(z * factor));
    } else {
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  };

  // Export at TRUE native artboard resolution regardless of current zoom/pan
  const renderToDataUrl = async (): Promise<string | null> => {
    const el = captureAreaRef.current;
    if (!el) return null;
    const prevSelected = [...selectedIds];
    const prevGuides = showSafeMargins;
    setSelectedIds([]);
    setEditingTextId(null);
    setShowSafeMargins(false);
    clearGuides();

    await document.fonts.ready;
    await new Promise((r) => setTimeout(r, 80));
    try {
      const canvas = await html2canvas(el, {
        scale: artboard.exportScale,
        useCORS: true,
        backgroundColor: '#08080A',
        width: artboard.width,
        height: artboard.height,
        onclone: (doc) => {
          const clonedWrapper = doc.getElementById('studioScaleWrapper');
          if (clonedWrapper) {
            clonedWrapper.style.transform = 'none';
          }
          const clonedCapture = doc.getElementById('captureArea');
          if (clonedCapture) {
            clonedCapture.style.borderRadius = '0px';
            clonedCapture.style.border = 'none';
          }
        },
      });
      return canvas.toDataURL('image/png', 0.96);
    } finally {
      setSelectedIds(prevSelected);
      setShowSafeMargins(prevGuides);
    }
  };

  const handleDownloadDesign = async () => {
    setExportMenuOpen(false);
    setIsExporting(true);
    try {
      const dataUrl = await renderToDataUrl();
      if (!dataUrl) throw new Error('export failed');
      const link = document.createElement('a');
      link.download = `رسالتي_${ratio.replace('/', 'x')}.png`;
      link.href = dataUrl;
      link.click();
      onToast(
        `تم تنزيل الصورة بدقة ${artboard.width * artboard.exportScale}×${artboard.height * artboard.exportScale}`
      );
    } catch {
      onToast('تعذر تجهيز الصورة، حاول مرة أخرى');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToCreations = async () => {
    setExportMenuOpen(false);
    setIsExporting(true);
    try {
      const dataUrl = await renderToDataUrl();
      if (!dataUrl) throw new Error('save failed');
      const firstText = layers.find((l) => l.type === 'text')?.text || 'تصميمي الخاص';
      onSaveCreation({
        id: `creation-${Date.now()}`,
        dataUrl,
        caption: firstText.slice(0, 60),
        createdAt: new Date().toISOString(),
      });
      onToast('تم حفظ التصميم في قسم "تصاميمي" بالمفضلة');
    } catch {
      onToast('تعذر حفظ التصميم');
    } finally {
      setIsExporting(false);
    }
  };

  const handleLoadDraft = (draft: StudioDraft) => {
    hasUserEditedRef.current = false;
    setActiveDraftId(draft.id);
    setRatio(draft.ratio);
    setBackdropType(draft.backdropType);
    setBackdropValue(draft.backdropValue);
    setBgPosX(draft.bgPosX);
    setBgPosY(draft.bgPosY);
    setBgDim(draft.bgDim);
    setBgBlur(draft.bgBlur);
    onSignatureChange(draft.signature);
    setShowSignature(draft.showSignature);
    setLayers(draft.layers);
    setHistory([draft.layers]);
    setHistoryIdx(0);
    historyIdxRef.current = 0;
    setSelectedIds(draft.layers[0] ? [draft.layers[0].id] : []);
    setActiveDock('tools');
    setSaveState('saved');
    onToast('تم استعادة المسودة');
    requestAnimationFrame(() => fitCanvasToScreen());
  };

  const handleSubmitReview = async () => {
    setExportMenuOpen(false);
    const texts = layers
      .filter((l) => l.type === 'text')
      .map((l) => (l.text || '').trim())
      .filter((t) => t && t !== 'اكتب رسالتك هنا...');

    if (texts.length === 0) {
      onToast('اكتب رسالة واضحة أولاً قبل الإرسال');
      return;
    }

    setIsPublishing(true);
    try {
      const id = `submitted-${Date.now()}`;
      onSaveDraft({
        ...buildDraftPayload(id),
        name: `مقترح: ${texts[0].slice(0, 22)}`,
      });
    } finally {
      setIsPublishing(false);
      setReviewModalOpen(true);
    }
  };

  const saveStatusLabel =
    saveState === 'saving'
      ? 'جاري الحفظ...'
      : saveState === 'dirty'
      ? 'تعديلات غير محفوظة'
      : saveState === 'saved'
      ? lastSavedTime
        ? `تم الحفظ ${lastSavedTime}`
        : 'تم الحفظ تلقائياً'
      : 'حفظ تلقائي جاهز';

  const inverseHandleScale = Math.min(2.2, Math.max(0.7, 1 / Math.max(0.35, zoom)));
  const sortedLayersTopDown = useMemo(
    () => [...layers].sort((a, b) => b.zIndex - a.zIndex),
    [layers]
  );

  return (
    <section
      className={`flex flex-col bg-stationery text-ink overflow-hidden ${
        isFullscreen
          ? 'fixed inset-0 z-[75] h-[100dvh] w-full p-0'
          : 'h-[100dvh] pt-[53px] pb-[61px] md:p-0 w-full'
      }`}
    >
      {/* FIXED PROFESSIONAL TOP TOOLBAR */}
      <header className="shrink-0 z-30 bg-ivory border-b border-line px-2.5 sm:px-3 md:px-4 py-2 flex items-center justify-between gap-1.5 sm:gap-2 min-h-[54px]">
        {/* Right: Title + Save Status */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <h1 className="font-display text-base sm:text-lg md:text-xl font-bold text-ink leading-none truncate">
            <span className="sm:hidden">الاستوديو</span>
            <span className="hidden sm:inline">استوديو التصميم</span>
          </h1>
          <span
            data-studio-save-status={saveState}
            className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-ui text-ink-muted whitespace-nowrap px-2 py-0.5 rounded-md bg-canvas border border-line"
          >
            {saveState === 'saving' ? (
              <Loader2 className="w-3 h-3 animate-spin text-brass-text" />
            ) : saveState === 'saved' ? (
              <Check className="w-3 h-3 text-sage" />
            ) : (
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  saveState === 'dirty' ? 'bg-brass' : 'bg-ink-faint'
                }`}
              />
            )}
            <span>{saveStatusLabel}</span>
          </span>
        </div>

        {/* Center: Undo/Redo + Zoom + Center + Safe Margins + Pan */}
        <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            disabled={historyIdx <= 0}
            onClick={undo}
            title="تراجع (Ctrl+Z)"
            aria-label="تراجع"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={historyIdx >= history.length - 1}
            onClick={redo}
            title="إعادة (Ctrl+Shift+Z)"
            aria-label="إعادة"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <span className="h-5 w-px bg-line mx-1 shrink-0 hidden sm:block" />

          <button
            type="button"
            onClick={() => setZoom((z) => zoomOutStep(z))}
            title="تصغير (Ctrl+-)"
            aria-label="تصغير اللوحة"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={fitCanvasToScreen}
            title="ملاءمة للشاشة / إعادة ضبط التكبير (Ctrl+0)"
            aria-label="إعادة ضبط التكبير"
            className="h-7 sm:h-8 px-1.5 sm:px-2 min-w-[42px] sm:min-w-[50px] rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink font-ui text-[10px] sm:text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 cursor-pointer"
          >
            {formatZoomPercent(zoom)}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => zoomInStep(z))}
            title="تكبير (Ctrl++)"
            aria-label="تكبير اللوحة"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={fitCanvasToScreen}
            title="توسيط وملاءمة اللوحة"
            aria-label="توسيط اللوحة"
            className="hidden sm:flex w-8 h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink items-center justify-center shrink-0 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-brass-text" />
          </button>

          <button
            type="button"
            aria-pressed={handMode || spacePressed}
            onClick={() => setHandMode((h) => !h)}
            title="أداة تحريك مساحة العمل (أو اضغط مطوّلاً على Space)"
            aria-label="تحريك مساحة العمل"
            className={`hidden sm:flex w-8 h-8 rounded-lg border items-center justify-center shrink-0 cursor-pointer transition-colors ${
              handMode || spacePressed
                ? 'bg-cta-bg text-cta-fg border-cta-bg'
                : 'bg-canvas text-ink border-line hover:border-brass/60'
            }`}
          >
            {handMode || spacePressed ? (
              <Hand className="w-3.5 h-3.5" />
            ) : (
              <MousePointer2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            aria-pressed={showSafeMargins}
            onClick={() => setShowSafeMargins((v) => !v)}
            title="إظهار / إخفاء هوامش الأمان"
            aria-label="هوامش الأمان"
            className={`hidden sm:flex w-8 h-8 rounded-lg border items-center justify-center shrink-0 cursor-pointer ${
              showSafeMargins
                ? 'bg-canvas text-brass-text border-brass/60'
                : 'bg-canvas text-ink-muted border-line hover:border-brass/60'
            }`}
          >
            <Frame className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? 'إنهاء ملء الشاشة (Esc)' : 'تحرير بملء الشاشة'}
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Left: Save Draft + Inspector Toggle + Primary Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            title={inspectorOpen ? 'إخفاء لوحة الأدوات' : 'إظهار لوحة الأدوات'}
            aria-label={inspectorOpen ? 'إخفاء لوحة الأدوات' : 'إظهار لوحة الأدوات'}
            className="hidden lg:flex w-8 h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink items-center justify-center cursor-pointer"
          >
            {inspectorOpen ? (
              <PanelLeftClose className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveDraftClick}
            title="حفظ مسودة (Ctrl+S)"
            aria-label="حفظ مسودة"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-canvas border border-line hover:border-brass/60 text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-brass-text" />
            <span>حفظ</span>
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 h-7 sm:h-8 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'جاري التصدير...' : 'تصدير'}</span>
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-[calc(100%+6px)] z-50 w-56 rounded-xl bg-ivory border border-line shadow-[var(--shadow-dialog)] p-1.5 flex flex-col gap-0.5"
              >
                <div className="px-2.5 py-1 text-[10px] font-ui text-ink-muted tabular-nums">
                  دقة التصدير: {artboard.width * artboard.exportScale} ×{' '}
                  {artboard.height * artboard.exportScale}px
                </div>
                <button
                  type="button"
                  onClick={handleDownloadDesign}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-canvas text-xs font-semibold text-ink cursor-pointer text-right"
                >
                  <Download className="w-3.5 h-3.5 text-brass-text" />
                  <span>تنزيل PNG عالي الدقة</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveToCreations}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-canvas text-xs font-medium text-ink cursor-pointer text-right"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-brass-text" />
                  <span>حفظ في «تصاميمي»</span>
                </button>
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={handleSubmitReview}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-canvas text-xs font-medium text-ink cursor-pointer text-right border-t border-line mt-0.5 pt-2"
                >
                  <Send className="w-3.5 h-3.5 text-brass-text" />
                  <span>إرسال للمراجعة والنشر</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE: STAGE + RESPONSIVE INSPECTOR */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* STAGE VIEWPORT (Fits entire canvas cleanly without scrolling) */}
        <div
          ref={stageViewportRef}
          onWheel={handleWheelOnViewport}
          onMouseDown={startStagePan}
          onTouchStart={startStagePan}
          className={`relative flex-1 min-h-[260px] lg:min-h-0 overflow-hidden flex items-center justify-center pt-8 pb-12 sm:pt-9 sm:pb-14 px-3 select-none bg-canvas/80 ${
            handMode || spacePressed ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(color-mix(in srgb, var(--ink-faint) 34%, transparent) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            touchAction: 'none',
          }}
        >
          {/* Floating Artboard Dimension Badge */}
          <div className="pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ivory/90 border border-line text-[10px] font-ui text-ink-muted tabular-nums backdrop-blur-xs">
            <span>{ratio.replace('/', ':')}</span>
            <span aria-hidden="true">·</span>
            <span>
              {artboard.width * artboard.exportScale}×{artboard.height * artboard.exportScale}
            </span>
          </div>

          {/* Scaled Viewport Transform Wrapper (Visual Zoom/Pan ONLY — never changes export resolution) */}
          <div
            id="studioScaleWrapper"
            ref={scaleWrapperRef}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
              willChange: 'transform',
            }}
          >
            {/* TRUE LOGICAL ARTBOARD (#captureArea) */}
            <div
              id="captureArea"
              ref={captureAreaRef}
              onMouseDown={startCanvasBackdropClick}
              onTouchStart={startCanvasBackdropClick}
              style={{
                position: 'relative',
                width: `${artboard.width}px`,
                height: `${artboard.height}px`,
                borderRadius: '14px',
                overflow: 'hidden',
                backgroundColor: '#08080A',
                backgroundImage: backdropType === 'gradient' ? backdropValue : undefined,
                border: '1px solid rgba(165, 138, 93, 0.28)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.18)',
                touchAction: 'none',
                userSelect: 'none',
              }}
            >
              {backdropType === 'image' && (
                <img
                  src={resolveAssetPath(backdropValue)}
                  alt="خلفية التصميم"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: `${bgPosX}% ${bgPosY}%`,
                    filter: bgBlur > 0 ? `blur(${bgBlur}px)` : undefined,
                    transform: bgBlur > 0 ? 'scale(1.06)' : undefined,
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Backdrop Dimmer Scrim */}
              {bgDim > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: `rgba(8, 8, 10, ${bgDim / 100})`,
                    pointerEvents: 'none',
                    zIndex: 1,
                  }}
                />
              )}

              {/* Optional Safe Margins Guide (editor-only, hidden on export) */}
              {showSafeMargins && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: `${SAFE_MARGIN_PX}px`,
                    border: '1px dashed rgba(214, 197, 174, 0.42)',
                    borderRadius: '8px',
                    pointerEvents: 'none',
                    zIndex: 88,
                  }}
                />
              )}

              {/* Center & Safe-Margin Alignment Guides */}
              {guides.centerX && (
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: '50%',
                    width: '1px',
                    backgroundColor: 'rgba(214, 197, 174, 0.92)',
                    zIndex: 92,
                    pointerEvents: 'none',
                  }}
                />
              )}
              {guides.centerY && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '50%',
                    height: '1px',
                    backgroundColor: 'rgba(214, 197, 174, 0.92)',
                    zIndex: 92,
                    pointerEvents: 'none',
                  }}
                />
              )}
              {(guides.safeLeft || guides.safeRight) && (
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: guides.safeLeft ? `${SAFE_MARGIN_PX}px` : undefined,
                    right: guides.safeRight ? `${SAFE_MARGIN_PX}px` : undefined,
                    width: '1px',
                    backgroundColor: 'rgba(165, 138, 93, 0.9)',
                    zIndex: 92,
                    pointerEvents: 'none',
                  }}
                />
              )}
              {(guides.safeTop || guides.safeBottom) && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: guides.safeTop ? `${SAFE_MARGIN_PX}px` : undefined,
                    bottom: guides.safeBottom ? `${SAFE_MARGIN_PX}px` : undefined,
                    height: '1px',
                    backgroundColor: 'rgba(165, 138, 93, 0.9)',
                    zIndex: 92,
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Dynamic Layers */}
              {layers
                .filter((l) => !l.hidden)
                .map((layer) => {
                  const isSelected = selectedIds.includes(layer.id);
                  const isSingleSelected = isSelected && selectedIds.length === 1;
                  const isEditing = editingTextId === layer.id;
                  const IconObj =
                    layer.type === 'icon'
                      ? STUDIO_ICONS.find((ic) => ic.name === layer.iconName) || STUDIO_ICONS[0]
                      : null;

                  return (
                    <div
                      key={layer.id}
                      data-studio-layer="true"
                      data-layer-id={layer.id}
                      onMouseDown={(e) => startLayerGesture(e, layer, 'drag')}
                      onTouchStart={(e) => startLayerGesture(e, layer, 'drag')}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (layer.type === 'text' && !layer.locked) setEditingTextId(layer.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        zIndex: layer.zIndex,
                        transform: `translate(calc(-50% + ${layer.x}px), calc(-50% + ${layer.y}px)) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                        padding: '8px',
                        cursor: layer.locked
                          ? 'not-allowed'
                          : isEditing
                          ? 'text'
                          : 'move',
                        outline: isSelected
                          ? layer.locked
                            ? '1.5px dotted rgba(214, 197, 174, 0.8)'
                            : '1.5px dashed #D6C5AE'
                          : 'none',
                        borderRadius: '8px',
                      }}
                    >
                      {layer.type === 'text' && (
                        <div
                          contentEditable={isEditing}
                          suppressContentEditableWarning
                          onBlur={(e) => {
                            setEditingTextId(null);
                            const nextText =
                              e.currentTarget.innerText.trim() || 'اكتب رسالتك هنا...';
                            updateLayer(layer.id, { text: nextText });
                          }}
                          onInput={(e) => {
                            updateLayer(layer.id, { text: e.currentTarget.innerText }, false);
                          }}
                          style={{
                            color: layer.color || '#FFFFFF',
                            fontFamily: layer.fontFamily || 'Amiri',
                            fontSize: `${layer.fontSize || 28}px`,
                            fontWeight: 700,
                            textAlign: layer.textAlign || 'center',
                            whiteSpace: 'pre-wrap',
                            minWidth: '90px',
                            maxWidth: '280px',
                            lineHeight: layer.lineHeight ?? 1.65,
                            letterSpacing: `${layer.letterSpacing ?? 0}px`,
                            outline: 'none',
                            textShadow: layer.textShadow
                              ? '0 2px 12px rgba(0, 0, 0, 0.55)'
                              : 'none',
                            backgroundColor: isEditing
                              ? 'rgba(249, 247, 242, 0.45)'
                              : 'transparent',
                            borderRadius: '6px',
                            padding: isEditing ? '4px 8px' : '0',
                          }}
                        >
                          {layer.text}
                        </div>
                      )}

                      {layer.type === 'icon' && IconObj && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.65))',
                          }}
                        >
                          <IconObj.Icon size={50} color={layer.color || '#D6C5AE'} />
                        </div>
                      )}

                      {layer.type === 'shape' && (
                        <div
                          style={{
                            width: layer.shapeKind === 'line' ? '150px' : '90px',
                            height: layer.shapeKind === 'line' ? '6px' : '90px',
                            borderRadius:
                              layer.shapeKind === 'circle' || layer.shapeKind === 'ring'
                                ? '9999px'
                                : layer.shapeKind === 'line'
                                ? '4px'
                                : '14px',
                            backgroundColor:
                              layer.shapeKind === 'ring'
                                ? 'transparent'
                                : layer.color || '#D6C5AE',
                            border:
                              layer.shapeKind === 'ring'
                                ? `5px solid ${layer.color || '#D6C5AE'}`
                                : 'none',
                          }}
                        />
                      )}

                      {layer.type === 'image' && layer.imageSrc && (
                        <img
                          src={layer.imageSrc}
                          alt="عنصر مضاف"
                          draggable={false}
                          style={{
                            maxWidth: '140px',
                            maxHeight: '140px',
                            borderRadius: '8px',
                            display: 'block',
                            pointerEvents: 'none',
                          }}
                        />
                      )}

                      {/* Transform Handles (scale-compensated so handles stay crisp at any zoom) */}
                      {isSingleSelected && !isEditing && !layer.locked && (
                        <>
                          <button
                            type="button"
                            aria-label="تغيير الحجم"
                            onMouseDown={(e) => startLayerGesture(e, layer, 'scale')}
                            onTouchStart={(e) => startLayerGesture(e, layer, 'scale')}
                            style={{
                              position: 'absolute',
                              bottom: '-12px',
                              left: '-12px',
                              width: '24px',
                              height: '24px',
                              borderRadius: '9999px',
                              backgroundColor: '#D6C5AE',
                              color: '#08080A',
                              border: '2px solid #08080A',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'nwse-resize',
                              transform: `scale(${inverseHandleScale})`,
                            }}
                          >
                            <Maximize2 size={11} />
                          </button>

                          <button
                            type="button"
                            aria-label="تدوير"
                            onMouseDown={(e) => startLayerGesture(e, layer, 'rotate')}
                            onTouchStart={(e) => startLayerGesture(e, layer, 'rotate')}
                            style={{
                              position: 'absolute',
                              top: '-12px',
                              left: '-12px',
                              width: '24px',
                              height: '24px',
                              borderRadius: '9999px',
                              backgroundColor: '#D6C5AE',
                              color: '#08080A',
                              border: '2px solid #08080A',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'grab',
                              transform: `scale(${inverseHandleScale})`,
                            }}
                          >
                            <RotateCw size={11} />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}

              {/* Personal Signature Badge */}
              {showSignature && signature.trim() !== '' && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '16px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: 'rgba(8, 8, 10, 0.65)',
                    border: '1px solid rgba(214, 197, 174, 0.45)',
                    color: '#D6C5AE',
                    padding: '4px 14px',
                    borderRadius: '9999px',
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '12px',
                    fontWeight: 700,
                    zIndex: 80,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  <Feather size={12} />
                  <span>{signature.trim()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Floating Contextual Selection Action Bar */}
          {selectedIds.length > 0 && !editingTextId && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 sm:gap-1 px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-xl bg-ivory/95 border border-line shadow-[var(--shadow-md)] backdrop-blur-xs max-w-[calc(100%-12px)] overflow-x-auto no-scrollbar"
            >
              <span className="px-1 sm:px-1.5 text-[10px] font-ui font-semibold text-brass-text tabular-nums whitespace-nowrap shrink-0">
                {selectedIds.length > 1 ? `${selectedIds.length} محدد` : 'محدد'}
              </span>
              <span className="h-3.5 sm:h-4 w-px bg-line shrink-0" />
              <button
                type="button"
                onClick={handleDuplicateSelected}
                title="تكرار (Ctrl+D)"
                aria-label="تكرار المحدد"
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                <CopyPlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopySelected}
                title="نسخ (Ctrl+C)"
                aria-label="نسخ المحدد"
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Clipboard className="w-3.5 h-3.5" />
              </button>
              {clipboard.length > 0 && (
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  title="لصق (Ctrl+V)"
                  aria-label="لصق"
                  className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                </button>
              )}
              {canGroup && (
                <button
                  type="button"
                  onClick={handleGroupSelected}
                  title="تجميع العناصر"
                  aria-label="تجميع العناصر"
                  className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-brass-text flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Group className="w-3.5 h-3.5" />
                </button>
              )}
              {canUngroup && (
                <button
                  type="button"
                  onClick={handleUngroupSelected}
                  title="فك التجميع"
                  aria-label="فك التجميع"
                  className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-brass-text flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Ungroup className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleToggleLock()}
                title={anySelectedLocked ? 'فك القفل' : 'قفل العنصر'}
                aria-label={anySelectedLocked ? 'فك القفل' : 'قفل العنصر'}
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                {anySelectedLocked ? (
                  <Lock className="w-3.5 h-3.5 text-brass-text" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleToggleHide()}
                title={anySelectedHidden ? 'إظهار' : 'إخفاء'}
                aria-label={anySelectedHidden ? 'إظهار العنصر' : 'إخفاء العنصر'}
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                {anySelectedHidden ? (
                  <Eye className="w-3.5 h-3.5 text-brass-text" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleAlign('center-x')}
                title="توسيط أفقي"
                aria-label="توسيط أفقي"
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                <AlignCenterHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleAlign('center-y')}
                title="توسيط عمودي"
                aria-label="توسيط عمودي"
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-canvas text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                <AlignCenterVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                title="حذف (Delete)"
                aria-label="حذف المحدد"
                className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-md hover:bg-crimson/15 text-crimson flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* RESPONSIVE INSPECTOR DOCK */}
        {inspectorOpen && (
          <aside className="shrink-0 w-full lg:w-[348px] bg-ivory border-t lg:border-t-0 lg:border-r border-line flex flex-col max-h-[38dvh] lg:max-h-none lg:h-full overflow-hidden">
            {/* 5-Tab Dock Switcher */}
            <div className="shrink-0 grid grid-cols-5 gap-1 p-2 border-b border-line bg-ivory">
              {(
                [
                  { id: 'templates', label: 'القوالب', Icon: LayoutTemplate, count: undefined },
                  { id: 'tools', label: 'العناصر', Icon: Sparkles, count: undefined },
                  { id: 'layers', label: 'الطبقات', Icon: Layers, count: layers.length },
                  { id: 'backgrounds', label: 'الخلفية', Icon: Palette, count: undefined },
                  { id: 'drafts', label: 'المسودات', Icon: FolderOpen, count: drafts.length },
                ] as const
              ).map((tab) => {
                const active = activeDock === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      setActiveDock(tab.id);
                    }}
                    className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10px] font-ui font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-cta-bg text-cta-fg'
                        : 'text-ink-2 hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    <span className="relative inline-flex items-center justify-center">
                      <tab.Icon className="w-3.5 h-3.5" />
                      {typeof tab.count === 'number' && tab.count > 0 && (
                        <span
                          className={`absolute -top-1.5 -left-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8px] font-bold tabular-nums flex items-center justify-center ${
                            active
                              ? 'bg-ivory text-ink'
                              : 'bg-brass text-ivory'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </span>
                    <span className="truncate max-w-full">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Inspector Body */}
            <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-3.5">
              {/* TAB 1: TEMPLATES */}
              {activeDock === 'templates' && (
                <div className="flex flex-col gap-3">
                  <p className="text-xs text-ink-soft">
                    اضغط على أي قالب لتطبيقه مع ملاءمة اللوحة تلقائياً:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {STUDIO_TEMPLATES.map((tpl) => {
                      const previewText = tpl.layers.find((l) => l.type === 'text');
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className="group text-right rounded-xl overflow-hidden border border-line hover:border-brass transition-colors bg-canvas cursor-pointer flex flex-col"
                        >
                          <div
                            style={
                              tpl.backdropType === 'gradient'
                                ? { backgroundImage: tpl.backdropValue }
                                : undefined
                            }
                            className="relative h-24 w-full flex items-center justify-center p-2.5 overflow-hidden"
                          >
                            {tpl.backdropType === 'image' && (
                              <img
                                src={tpl.backdropValue}
                                alt={tpl.name}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                            <span
                              style={{
                                color: previewText?.color || '#1B1917',
                                fontFamily: previewText?.fontFamily || 'Amiri',
                              }}
                              className="relative z-10 text-[12px] font-bold line-clamp-2 text-center leading-snug"
                            >
                              {previewText?.text || tpl.name}
                            </span>
                          </div>
                          <div className="p-2 bg-ivory border-t border-line">
                            <div className="text-[11px] font-bold text-ink truncate">
                              {tpl.name}
                            </div>
                            <div className="text-[10px] text-ink-muted truncate">
                              {tpl.ratio.replace('/', ':')} · {tpl.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: ELEMENTS & PROPERTIES */}
              {activeDock === 'tools' && (
                <>
                  {/* Add Elements Row */}
                  <div className="grid grid-cols-5 gap-1.5">
                    <button
                      type="button"
                      onClick={addTextLayer}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg bg-canvas hover:border-brass/60 border border-line text-ink text-[10px] font-semibold cursor-pointer"
                    >
                      <Type className="w-3.5 h-3.5" />
                      <span>نص</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerMode((m) => (m === 'icons' ? 'none' : 'icons'))}
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                        pickerMode === 'icons'
                          ? 'bg-canvas border-brass text-ink'
                          : 'bg-canvas border-line text-ink'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>رمز</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerMode((m) => (m === 'shapes' ? 'none' : 'shapes'))}
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                        pickerMode === 'shapes'
                          ? 'bg-canvas border-brass text-ink'
                          : 'bg-canvas border-line text-ink'
                      }`}
                    >
                      <Shapes className="w-3.5 h-3.5" />
                      <span>شكل</span>
                    </button>
                    <label className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg bg-canvas hover:border-brass/60 border border-line text-ink text-[10px] font-semibold cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadImageLayer}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setPickerMode((m) => (m === 'signature' ? 'none' : 'signature'))
                      }
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                        pickerMode === 'signature'
                          ? 'bg-canvas border-brass text-ink'
                          : 'bg-canvas border-line text-ink'
                      }`}
                    >
                      <Feather className="w-3.5 h-3.5" />
                      <span>توقيع</span>
                    </button>
                  </div>

                  {/* Sub-Pickers */}
                  {pickerMode === 'icons' && (
                    <div className="grid grid-cols-4 gap-1.5 p-2.5 rounded-xl bg-canvas border border-line">
                      {STUDIO_ICONS.map(({ name, label, Icon }) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => addIconLayer(name)}
                          className="flex flex-col items-center gap-1 py-2 rounded-lg bg-ivory hover:border-brass/60 border border-line text-ink text-[10px] font-semibold cursor-pointer"
                        >
                          <Icon size={17} />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerMode === 'shapes' && (
                    <div className="grid grid-cols-4 gap-1.5 p-2.5 rounded-xl bg-canvas border border-line">
                      {(
                        [
                          { kind: 'circle', label: 'دائرة' },
                          { kind: 'square', label: 'مربع' },
                          { kind: 'line', label: 'خط' },
                          { kind: 'ring', label: 'حلقة' },
                        ] as { kind: ShapeKind; label: string }[]
                      ).map((s) => (
                        <button
                          key={s.kind}
                          type="button"
                          onClick={() => addShapeLayer(s.kind)}
                          className="py-2 rounded-lg bg-ivory hover:border-brass/60 border border-line text-ink text-xs font-semibold cursor-pointer"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerMode === 'signature' && (
                    <div className="p-3 rounded-xl bg-canvas border border-line flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">توقيعك أسفل البطاقة</span>
                        <button
                          type="button"
                          onClick={() => {
                            hasUserEditedRef.current = true;
                            setShowSignature((v) => !v);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            showSignature ? 'bg-cta-bg text-cta-fg' : 'bg-ivory border border-line text-ink-2'
                          }`}
                        >
                          {showSignature ? 'ظاهر' : 'مخفي'}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={signature}
                        onChange={(e) => {
                          hasUserEditedRef.current = true;
                          onSignatureChange(e.target.value);
                          if (e.target.value.trim()) setShowSignature(true);
                        }}
                        placeholder="اكتب اسمك أو حسابك..."
                        className="ds-input w-full px-3 py-2 text-xs"
                      />
                    </div>
                  )}

                  {/* Alignment Grid (works on single OR multi-selection!) */}
                  {selectedIds.length > 0 && (
                    <div className="flex flex-col gap-1.5 pt-2.5 border-t border-line">
                      <div className="flex items-center justify-between text-[11px] font-ui text-ink-soft">
                        <span className="font-semibold text-ink">المحاذاة داخل اللوحة</span>
                        {selectedIds.length > 1 && (
                          <span className="tabular-nums">{selectedIds.length} عناصر محددة</span>
                        )}
                      </div>
                      <div className="grid grid-cols-6 gap-1">
                        {(
                          [
                            { kind: 'right', Icon: AlignEndHorizontal, label: 'محاذاة لليمين' },
                            { kind: 'center-x', Icon: AlignCenterHorizontal, label: 'توسيط أفقي' },
                            { kind: 'left', Icon: AlignStartHorizontal, label: 'محاذاة لليسار' },
                            { kind: 'top', Icon: AlignStartVertical, label: 'محاذاة للأعلى' },
                            { kind: 'center-y', Icon: AlignCenterVertical, label: 'توسيط عمودي' },
                            { kind: 'bottom', Icon: AlignEndVertical, label: 'محاذاة للأسفل' },
                          ] as const
                        ).map((al) => (
                          <button
                            key={al.kind}
                            type="button"
                            onClick={() => handleAlign(al.kind)}
                            title={al.label}
                            aria-label={al.label}
                            className="h-8 rounded-lg bg-canvas border border-line hover:border-brass/65 text-ink flex items-center justify-center cursor-pointer"
                          >
                            <al.Icon className="w-3.5 h-3.5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Multi-selection Summary */}
                  {selectedIds.length > 1 && (
                    <div className="p-3 rounded-xl bg-canvas border border-line flex flex-col gap-2">
                      <div className="text-xs font-bold text-ink">
                        تم تحديد {selectedIds.length} عناصر (Shift+Click)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={handleGroupSelected}
                          className="ds-btn-primary px-3 h-8 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Group className="w-3.5 h-3.5" />
                          <span>تجميع</span>
                        </button>
                        {canUngroup && (
                          <button
                            type="button"
                            onClick={handleUngroupSelected}
                            className="ds-btn-secondary px-3 h-8 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Ungroup className="w-3.5 h-3.5" />
                            <span>فك التجميع</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDuplicateSelected}
                          className="ds-btn-secondary px-3 h-8 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CopyPlus className="w-3.5 h-3.5" />
                          <span>تكرار</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Single Layer Inspector */}
                  {selectedLayer ? (
                    <div className="flex flex-col gap-3 pt-2.5 border-t border-line">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink truncate">
                          {getLayerDisplayLabel(selectedLayer)}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleReorder(selectedLayer.id, 'forward')}
                            title="تقديم للأمام"
                            aria-label="تقديم للأمام"
                            className="w-7 h-7 rounded-md bg-canvas hover:border-brass/60 border border-line text-ink flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReorder(selectedLayer.id, 'backward')}
                            title="إرجاع للخلف"
                            aria-label="إرجاع للخلف"
                            className="w-7 h-7 rounded-md bg-canvas hover:border-brass/60 border border-line text-ink flex items-center justify-center cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleLock([selectedLayer.id])}
                            title={selectedLayer.locked ? 'فك القفل' : 'قفل'}
                            aria-label={selectedLayer.locked ? 'فك القفل' : 'قفل'}
                            className="w-7 h-7 rounded-md bg-canvas hover:border-brass/60 border border-line text-ink flex items-center justify-center cursor-pointer"
                          >
                            {selectedLayer.locked ? (
                              <Lock className="w-3.5 h-3.5 text-brass-text" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {selectedLayer.type === 'text' && (
                        <>
                          <textarea
                            rows={2}
                            value={
                              selectedLayer.text === 'اكتب رسالتك هنا...'
                                ? ''
                                : selectedLayer.text || ''
                            }
                            onChange={(e) =>
                              updateLayer(
                                selectedLayer.id,
                                { text: e.target.value || 'اكتب رسالتك هنا...' },
                                false
                              )
                            }
                            placeholder="اكتب رسالتك هنا..."
                            className="ds-input w-full p-2.5 text-xs resize-none"
                          />

                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={selectedLayer.fontFamily || 'Amiri'}
                              onChange={(e) =>
                                updateLayer(selectedLayer.id, { fontFamily: e.target.value })
                              }
                              className="ds-input px-2.5 py-2 text-xs font-semibold"
                            >
                              {ARABIC_FONTS.map((f) => (
                                <option key={f.value} value={f.value}>
                                  {f.label}
                                </option>
                              ))}
                            </select>

                            <div className="flex items-center gap-0.5 bg-canvas border border-line rounded-lg p-0.5">
                              {(
                                [
                                  { val: 'right', Icon: AlignRight, label: 'يمين' },
                                  { val: 'center', Icon: AlignCenter, label: 'وسط' },
                                  { val: 'left', Icon: AlignLeft, label: 'يسار' },
                                ] as const
                              ).map((al) => (
                                <button
                                  key={al.val}
                                  type="button"
                                  aria-label={al.label}
                                  onClick={() =>
                                    updateLayer(selectedLayer.id, { textAlign: al.val })
                                  }
                                  className={`flex-1 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                                    (selectedLayer.textAlign || 'center') === al.val
                                      ? 'bg-cta-bg text-cta-fg'
                                      : 'text-ink-2'
                                  }`}
                                >
                                  <al.Icon className="w-3.5 h-3.5" />
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between text-[11px] text-ink-soft mb-1">
                              <span>حجم الخط</span>
                              <span className="tabular-nums text-ink">
                                {selectedLayer.fontSize || 28}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={16}
                              max={58}
                              value={selectedLayer.fontSize || 28}
                              onChange={(e) =>
                                updateLayer(
                                  selectedLayer.id,
                                  { fontSize: Number(e.target.value) },
                                  false
                                )
                              }
                              className="w-full accent-brass"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <div className="flex items-center justify-between text-[10px] text-ink-2 mb-1">
                                <span>تباعد الأسطر</span>
                                <span className="tabular-nums text-ink font-semibold">
                                  {(selectedLayer.lineHeight ?? 1.65).toFixed(1)}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={1.1}
                                max={2.4}
                                step={0.1}
                                value={selectedLayer.lineHeight ?? 1.65}
                                onChange={(e) =>
                                  updateLayer(
                                    selectedLayer.id,
                                    { lineHeight: Number(e.target.value) },
                                    false
                                  )
                                }
                                className="w-full accent-brass"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-[10px] text-ink-2 mb-1">
                                <span>تباعد الحروف</span>
                                <span className="tabular-nums text-ink font-semibold">
                                  {selectedLayer.letterSpacing ?? 0}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={6}
                                step={0.5}
                                value={selectedLayer.letterSpacing ?? 0}
                                onChange={(e) =>
                                  updateLayer(
                                    selectedLayer.id,
                                    { letterSpacing: Number(e.target.value) },
                                    false
                                  )
                                }
                                className="w-full accent-brass"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-xs text-ink-soft">ظل النص للوضوح</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateLayer(selectedLayer.id, {
                                  textShadow: !selectedLayer.textShadow,
                                })
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                selectedLayer.textShadow
                                  ? 'bg-cta-bg text-cta-fg'
                                  : 'bg-canvas border border-line text-ink-2'
                              }`}
                            >
                              {selectedLayer.textShadow ? 'مفعّل' : 'بدون ظل'}
                            </button>
                          </div>
                        </>
                      )}

                      {/* Scale & Rotation Numeric Sliders */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <div className="flex items-center justify-between text-[10px] text-ink-soft mb-1">
                            <span>المقياس</span>
                            <span className="tabular-nums text-ink">
                              {Math.round(selectedLayer.scale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.3}
                            max={3}
                            step={0.05}
                            value={selectedLayer.scale}
                            onChange={(e) =>
                              updateLayer(
                                selectedLayer.id,
                                { scale: Number(e.target.value) },
                                false
                              )
                            }
                            className="w-full accent-brass"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-[10px] text-ink-soft mb-1">
                            <span>التدوير</span>
                            <span className="tabular-nums text-ink">
                              {selectedLayer.rotation}°
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            step={1}
                            value={selectedLayer.rotation}
                            onChange={(e) =>
                              updateLayer(
                                selectedLayer.id,
                                { rotation: Number(e.target.value) },
                                false
                              )
                            }
                            className="w-full accent-brass"
                          />
                        </div>
                      </div>

                      {/* Color Swatches */}
                      {(selectedLayer.type === 'text' ||
                        selectedLayer.type === 'icon' ||
                        selectedLayer.type === 'shape') && (
                        <div>
                          <div className="text-[11px] text-ink-soft mb-1.5">اللون</div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {STUDIO_COLORS.map((c) => (
                              <button
                                key={c.value}
                                type="button"
                                title={c.label}
                                aria-label={c.label}
                                onClick={() => updateLayer(selectedLayer.id, { color: c.value })}
                                style={{ backgroundColor: c.value }}
                                className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                                  selectedLayer.color === c.value
                                    ? 'border-brass scale-110 ring-1 ring-brass/40'
                                    : 'border-line-strong/40'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : selectedIds.length === 0 ? (
                    <div className="py-5 text-center text-xs text-ink-faint border-t border-line">
                      اضغط على عنصر لتعديله، أو Shift+Click لتحديد عدة عناصر.
                    </div>
                  ) : null}
                </>
              )}

              {/* TAB 3: LAYERS MANAGER */}
              {activeDock === 'layers' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-ui text-ink-muted pb-1 border-b border-line">
                    <span>ترتيب الطبقات ({layers.length})</span>
                    <span>الأعلى في المقدمة</span>
                  </div>
                  {sortedLayersTopDown.length === 0 ? (
                    <div className="py-8 text-center text-xs text-ink-faint">
                      لا توجد طبقات بعد. أضف نصاً أو شكلاً من تبويب «العناصر».
                    </div>
                  ) : (
                    sortedLayersTopDown.map((layer, idx) => {
                      const isSel = selectedIds.includes(layer.id);
                      return (
                        <div
                          key={layer.id}
                          className={`flex items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                            isSel
                              ? 'bg-canvas border-brass ring-1 ring-brass/30'
                              : 'bg-canvas/60 border-line hover:border-brass/40'
                          } ${layer.hidden ? 'opacity-55' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              if (e.shiftKey) {
                                const next = isSel
                                  ? selectedIds.filter((id) => id !== layer.id)
                                  : [...selectedIds, layer.id];
                                setSelectedIds(expandSelectionWithGroups(layers, next));
                              } else {
                                setSelectedIds(expandSelectionWithGroups(layers, [layer.id]));
                              }
                            }}
                            className="flex-1 min-w-0 text-right cursor-pointer"
                          >
                            <div className="text-[11px] font-semibold text-ink truncate">
                              {getLayerDisplayLabel(layer)}
                            </div>
                            <div className="text-[10px] text-ink-muted flex items-center gap-1">
                              <span>
                                {layer.type === 'text'
                                  ? 'نص'
                                  : layer.type === 'icon'
                                  ? 'رمز'
                                  : layer.type === 'shape'
                                  ? 'شكل'
                                  : 'صورة'}
                              </span>
                              {layer.groupId && (
                                <span className="text-brass-text">· مجمّع</span>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleReorder(layer.id, 'front')}
                            title="إحضار للمقدمة"
                            aria-label="إحضار للمقدمة"
                            className="w-6 h-6 rounded hover:bg-ivory text-ink-2 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                          >
                            <ChevronsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sortedLayersTopDown.length - 1}
                            onClick={() => handleReorder(layer.id, 'back')}
                            title="إرسال للخلفية"
                            aria-label="إرسال للخلفية"
                            className="w-6 h-6 rounded hover:bg-ivory text-ink-2 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                          >
                            <ChevronsDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleLock([layer.id])}
                            title={layer.locked ? 'فك القفل' : 'قفل'}
                            aria-label={layer.locked ? 'فك قفل الطبقة' : 'قفل الطبقة'}
                            className="w-6 h-6 rounded hover:bg-ivory text-ink-2 flex items-center justify-center cursor-pointer"
                          >
                            {layer.locked ? (
                              <Lock className="w-3 h-3 text-brass-text" />
                            ) : (
                              <Unlock className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleHide([layer.id])}
                            title={layer.hidden ? 'إظهار' : 'إخفاء'}
                            aria-label={layer.hidden ? 'إظهار الطبقة' : 'إخفاء الطبقة'}
                            className="w-6 h-6 rounded hover:bg-ivory text-ink-2 flex items-center justify-center cursor-pointer"
                          >
                            {layer.hidden ? (
                              <EyeOff className="w-3 h-3 text-brass-text" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 4: BACKGROUNDS & ASPECT RATIO */}
              {activeDock === 'backgrounds' && (
                <div className="flex flex-col gap-3.5">
                  <div>
                    <div className="text-[11px] font-semibold text-ink mb-1.5">أبعاد اللوحة</div>
                    <div className="grid grid-cols-4 gap-1 p-1 bg-canvas rounded-lg border border-line">
                      {(
                        [
                          { value: '9/16', label: '9:16' },
                          { value: '4/5', label: '4:5' },
                          { value: '1/1', label: '1:1' },
                          { value: '16/9', label: '16:9' },
                        ] as { value: CanvasRatio; label: string }[]
                      ).map((r) => (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => {
                            hasUserEditedRef.current = true;
                            setRatio(r.value);
                          }}
                          className={`py-1.5 rounded-md text-xs font-bold tabular-nums cursor-pointer ${
                            ratio === r.value ? 'bg-cta-bg text-cta-fg' : 'text-ink-2 hover:text-ink'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBgModalOpen(true)}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-lg bg-canvas border border-line hover:border-brass/60 text-xs font-medium text-ink cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-brass-text" />
                      <span>معرض الخلفيات</span>
                    </button>
                    <label className="flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-lg bg-canvas border border-line hover:border-brass/60 text-xs font-medium text-ink cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-brass-text" />
                      <span>رفع صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBackdrop}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-ink mb-1.5">
                      خلفيات لونية هادئة
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {STUDIO_GRADIENTS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            hasUserEditedRef.current = true;
                            setBackdropType('gradient');
                            setBackdropValue(g.value);
                            setBgDim(0);
                          }}
                          style={{
                            backgroundImage: g.value,
                            color: g.recommendedTextColor || '#1B1917',
                          }}
                          className={`h-12 rounded-lg border text-[10px] font-bold flex items-end p-1.5 cursor-pointer ${
                            backdropType === 'gradient' && backdropValue === g.value
                              ? 'border-brass ring-1 ring-brass'
                              : 'border-line-strong'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-2.5 border-t border-line">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-ink-soft mb-1">
                        <span>تعتيم الخلفية</span>
                        <span className="tabular-nums text-ink">{bgDim}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={75}
                        value={bgDim}
                        onChange={(e) => {
                          hasUserEditedRef.current = true;
                          setBgDim(Number(e.target.value));
                        }}
                        className="w-full accent-brass"
                      />
                    </div>

                    {backdropType === 'image' && (
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-ink-soft mb-1">
                          <span>ضبابية الخلفية</span>
                          <span className="tabular-nums text-ink">{bgBlur}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={8}
                          value={bgBlur}
                          onChange={(e) => {
                            hasUserEditedRef.current = true;
                            setBgBlur(Number(e.target.value));
                          }}
                          className="w-full accent-brass"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: SAVED DRAFTS */}
              {activeDock === 'drafts' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] text-ink-muted pb-1 border-b border-line">
                    <span>المسودات المحفوظة ({drafts.length})</span>
                    <button
                      type="button"
                      onClick={handleSaveDraftClick}
                      className="text-brass-text font-semibold hover:underline cursor-pointer"
                    >
                      + حفظ الحالية
                    </button>
                  </div>
                  {drafts.length === 0 ? (
                    <div className="py-8 text-center text-xs text-ink-faint">
                      لا توجد مسودات محفوظة بعد. تُحفظ تعديلاتك تلقائياً أو بزر «حفظ».
                    </div>
                  ) : (
                    drafts.map((d) => (
                      <div
                        key={d.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                          activeDraftId === d.id
                            ? 'bg-canvas border-brass/70'
                            : 'bg-canvas/60 border-line'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadDraft(d)}
                          className="flex-1 text-right min-w-0 cursor-pointer"
                        >
                          <div className="text-xs font-bold text-ink truncate">{d.name}</div>
                          <div className="text-[10px] text-ink-muted tabular-nums">
                            {d.ratio.replace('/', ':')} · {d.layers.length} عناصر
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDraft(d.id)}
                          aria-label="حذف المسودة"
                          className="w-8 h-8 rounded-md hover:bg-crimson/15 text-ink-soft hover:text-crimson flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Backgrounds Gallery Modal */}
      {bgModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBgModalOpen(false);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-5 w-full max-w-lg max-h-[82vh] flex flex-col relative shadow-[var(--shadow-dialog)]">
            <button
              type="button"
              onClick={() => setBgModalOpen(false)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 w-9 h-9 rounded-full bg-canvas border border-line text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display text-lg font-bold text-ink mb-4">
              اختر خلفية جاهزة
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => {
                  hasUserEditedRef.current = true;
                  setBackdropType('image');
                  setBackdropValue(resolveAssetPath('images/template.jpg'));
                  setBgPosX(50);
                  setBgPosY(50);
                  setBgModalOpen(false);
                }}
                className="aspect-[9/16] rounded-xl overflow-hidden border border-brass/50 hover:border-brass cursor-pointer"
              >
                <img
                  src={resolveAssetPath('images/template.jpg')}
                  alt="القالب الأساسي"
                  className="w-full h-full object-cover"
                />
              </button>
              {QUOTES_DATA.filter((q): q is typeof q & { src: string } => Boolean(q.src)).map(
                (q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      hasUserEditedRef.current = true;
                      setBackdropType('image');
                      setBackdropValue(q.src);
                      setBgPosX(50);
                      setBgPosY(50);
                      setBgModalOpen(false);
                    }}
                    className="aspect-[9/16] rounded-xl overflow-hidden border border-line hover:border-brass cursor-pointer"
                  >
                    <img
                      src={q.src}
                      alt={q.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review Confirmation Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewModalOpen(false);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-sm text-center relative shadow-[var(--shadow-dialog)]">
            <div className="w-12 h-12 rounded-full bg-canvas border border-brass/50 text-brass-text flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-2">
              حُفظت رسالتك المقترحة
            </h3>
            <p className="text-xs text-ink-2 leading-relaxed mb-5">
              تم حفظ نسختك ضمن مسوداتك بأمان. بعد ربط خادم المراجعة، سيُتاح الإرسال المباشر لفريق التحرير.
            </p>
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="w-full min-h-[42px] py-2 rounded-xl bg-cta-bg text-cta-fg font-bold text-sm cursor-pointer"
            >
              تمام، شكراً
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
