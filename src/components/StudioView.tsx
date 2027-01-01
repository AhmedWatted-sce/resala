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
  SocialPlatform,
  StudioBackdropType,
  StudioDraft,
  StudioLayer,
  StudioRemixPayload,
  StudioTemplate,
} from '../types';
import { ELEGANT_PATTERNS, PAPER_TEXTURES } from '../data/studioAssets';
import { compressImageFile, resolveAssetPath } from '../utils/media';
import { generateQrDataUrl } from '../utils/qr';
import {
  buildBackdropCssFilter,
  buildNoiseOverlayDataUrl,
  buildTextShadowCss,
  extractPaletteFromImage,
  hasArabicDiacritics,
  removeImageBackground,
} from '../utils/studioAdvanced';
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
import {
  getPrimaryTextLayer,
  instantiateTemplateLayers,
  parseIdListStorage,
  pushRecentTemplateId,
} from '../utils/templateEngine';
import {
  BackdropControlsState,
  STUDIO_ICONS,
  StudioDockTab,
  StudioInspectorPanel,
} from './StudioInspectorPanel';
import { StudioOrnamentSvg } from './StudioOrnamentSvg';
import { StudioPlatformIcon } from './StudioPlatformIcon';
import { StudioTemplateGalleryModal } from './StudioTemplateGalleryModal';
import { AutoDesignModal } from './AutoDesignModal';
import { StudioExportModal } from './StudioExportModal';

const TEMPLATE_FAVS_KEY = 'risala_studio_template_favs_v1';
const TEMPLATE_RECENT_KEY = 'risala_studio_template_recent_v1';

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
  const [backdropType, setBackdropType] = useState<StudioBackdropType>('image');
  const [backdropValue, setBackdropValue] = useState<string>(() =>
    resolveAssetPath('images/template.jpg')
  );
  const [backdropBaseColor, setBackdropBaseColor] = useState<string>('#FCFBF8');
  const [bgPosX, setBgPosX] = useState<number>(50);
  const [bgPosY, setBgPosY] = useState<number>(50);
  const [bgDim, setBgDim] = useState<number>(8);
  const [bgBlur, setBgBlur] = useState<number>(0);
  const [bgBrightness, setBgBrightness] = useState<number>(100);
  const [bgContrast, setBgContrast] = useState<number>(100);
  const [bgSaturation, setBgSaturation] = useState<number>(100);
  const [bgOverlayColor, setBgOverlayColor] = useState<string>('#08080A');
  const [bgOverlayOpacity, setBgOverlayOpacity] = useState<number>(8);
  const [bgNoise, setBgNoise] = useState<number>(0);
  const [bgVignette, setBgVignette] = useState<number>(0);
  const [extractedPalette, setExtractedPalette] = useState<string[]>([]);
  const [isExtractingPalette, setIsExtractingPalette] = useState<boolean>(false);
  const [bgRemovingId, setBgRemovingId] = useState<string | null>(null);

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

  const [activeDock, setActiveDock] = useState<StudioDockTab>('templates');
  const [templateGalleryOpen, setTemplateGalleryOpen] = useState<boolean>(false);
  const [livePreviewTemplates, setLivePreviewTemplates] = useState<boolean>(false);
  const [preserveTemplateText, setPreserveTemplateText] = useState<boolean>(true);
  const [favoriteTemplateIds, setFavoriteTemplateIds] = useState<string[]>(() => {
    try {
      return parseIdListStorage(window.localStorage.getItem(TEMPLATE_FAVS_KEY));
    } catch {
      return [];
    }
  });
  const [recentTemplateIds, setRecentTemplateIds] = useState<string[]>(() => {
    try {
      return parseIdListStorage(window.localStorage.getItem(TEMPLATE_RECENT_KEY));
    } catch {
      return [];
    }
  });
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [autoDesignOpen, setAutoDesignOpen] = useState<boolean>(false);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportTemplateOverride, setExportTemplateOverride] = useState<StudioTemplate | null>(null);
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
      setActiveDock('text');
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
        backdropBaseColor,
        bgPosX,
        bgPosY,
        bgDim,
        bgBlur,
        bgBrightness,
        bgContrast,
        bgSaturation,
        bgOverlayColor,
        bgOverlayOpacity,
        bgNoise,
        bgVignette,
        extractedPalette,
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
      backdropBaseColor,
      bgPosX,
      bgPosY,
      bgDim,
      bgBlur,
      bgBrightness,
      bgContrast,
      bgSaturation,
      bgOverlayColor,
      bgOverlayOpacity,
      bgNoise,
      bgVignette,
      extractedPalette,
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
    backdropBaseColor,
    bgPosX,
    bgPosY,
    bgDim,
    bgBlur,
    bgBrightness,
    bgContrast,
    bgSaturation,
    bgOverlayColor,
    bgOverlayOpacity,
    bgNoise,
    bgVignette,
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

  const addTextLayer = (presetText = 'اكتب رسالتك هنا...', presetFontSize = 28) => {
    const newId = `layer-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const isDarkBg =
      backdropType === 'image' ||
      (backdropType === 'solid' && ['#141210', '#0B0A09', '#1D2939', '#2F2620', '#242322', '#3E4C3E'].includes(backdropValue));
    const created: StudioLayer = {
      id: newId,
      type: 'text',
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      text: presetText,
      fontFamily: 'Amiri',
      fontSize: presetFontSize,
      fontWeight: 700,
      lineHeight: hasArabicDiacritics(presetText) ? 1.85 : 1.65,
      letterSpacing: 0,
      color: isDarkBg ? '#F5EFE4' : '#1B1917',
      textAlign: 'center',
      textShadow: backdropType === 'image',
      textShadowEnabled: backdropType === 'image',
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
    if (presetText === 'اكتب رسالتك هنا...') setEditingTextId(newId);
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
      color: '#C9AE86',
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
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
      color: '#C9AE86',
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
  };

  const addOrnamentLayer = (ornamentId: string, label: string) => {
    const newId = `orn-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const isHorizontalRule = ornamentId.startsWith('lin-') || ornamentId.includes('flourish');
    const created: StudioLayer = {
      id: newId,
      type: 'ornament',
      name: label,
      ornamentId,
      x: 0,
      y: isHorizontalRule ? 64 : 0,
      scale: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      color: '#9A7B4F',
      opacity: ornamentId.startsWith('ovl-') ? 0.9 : 1,
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
  };

  const addQrLayer = async (value: string, color: string, bgColor: string) => {
    try {
      const dataUrl = await generateQrDataUrl(value, { color, bgColor });
      const newId = `qr-${Date.now()}`;
      const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
      const created: StudioLayer = {
        id: newId,
        type: 'qr',
        qrValue: value.trim() || 'https://risala.app',
        qrBgColor: bgColor,
        imageSrc: dataUrl,
        color,
        x: 0,
        y: 120,
        scale: 1,
        rotation: 0,
        zIndex: maxZ + 1,
      };
      commitHistory([...layers, created]);
      setSelectedIds([newId]);
      onToast('تم إضافة رمز QR قابل للمسح');
    } catch {
      onToast('تعذر إنشاء رمز QR');
    }
  };

  const updateQrLayer = async (id: string, value: string, color: string, bgColor: string) => {
    updateLayer(id, { qrValue: value, color, qrBgColor: bgColor }, false);
    try {
      const dataUrl = await generateQrDataUrl(value, { color, bgColor });
      setLayers((prev) =>
        prev.map((l) => (l.id === id ? { ...l, imageSrc: dataUrl, qrValue: value, color, qrBgColor: bgColor } : l))
      );
      hasUserEditedRef.current = true;
    } catch {
      // Keep previous QR image while typing invalid intermediate value
    }
  };

  const addHandleLayer = (platform: SocialPlatform, text: string) => {
    const newId = `hdl-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const created: StudioLayer = {
      id: newId,
      type: 'handle',
      handlePlatform: platform,
      handleText: text,
      handleBgColor: 'rgba(24, 21, 18, 0.72)',
      handleRadius: 999,
      color: '#F5EFE4',
      x: 0,
      y: Math.round(artboard.height / 2 - 58),
      scale: 1,
      rotation: 0,
      zIndex: maxZ + 1,
    };
    commitHistory([...layers, created]);
    setSelectedIds([newId]);
    onToast('تم إضافة معرّف الحساب');
  };

  const handleRemoveLayerBg = async (
    id: string,
    mode: 'auto-corners' | 'color',
    tolerance: number,
    targetHex?: string
  ) => {
    const target = layers.find((l) => l.id === id);
    if (!target || target.type !== 'image' || !target.imageSrc) return;
    const baseSrc = target.imageOriginalSrc || target.imageSrc;
    setBgRemovingId(id);
    try {
      const cleaned = await removeImageBackground(baseSrc, {
        mode,
        tolerance,
        feather: 16,
        targetHex,
      });
      const next = layers.map((l) =>
        l.id === id
          ? {
              ...l,
              imageOriginalSrc: baseSrc,
              imageSrc: cleaned,
              imageBgRemoved: true,
            }
          : l
      );
      commitHistory(next);
      onToast('تمت إزالة خلفية الصورة');
    } catch {
      onToast('تعذر معالجة الصورة — تأكد من رفعها محلياً');
    } finally {
      setBgRemovingId(null);
    }
  };

  const handleRestoreLayerBg = (id: string) => {
    const target = layers.find((l) => l.id === id);
    if (!target?.imageOriginalSrc) return;
    updateLayer(id, {
      imageSrc: target.imageOriginalSrc,
      imageBgRemoved: false,
    });
    onToast('تمت استعادة الصورة الأصلية');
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
        imageOriginalSrc: compressed,
        imageRadius: 8,
      };
      commitHistory([...layers, created]);
      setSelectedIds([newId]);
      onToast('تمت إضافة الصورة إلى اللوحة');
    } catch {
      onToast('تعذر تحميل الصورة');
    }
    e.target.value = '';
  };

  const handleExtractBackdropPalette = async () => {
    if (backdropType !== 'image' || !backdropValue) return;
    setIsExtractingPalette(true);
    try {
      const pal = await extractPaletteFromImage(resolveAssetPath(backdropValue), 5);
      if (pal.length > 0) {
        hasUserEditedRef.current = true;
        setExtractedPalette(pal);
        onToast('تم استخراج لوحة ألوان متناسقة من الصورة');
      } else {
        onToast('تعذر استخراج الألوان من هذه الصورة');
      }
    } finally {
      setIsExtractingPalette(false);
    }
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
      extractPaletteFromImage(compressed, 5).then((pal) => {
        if (pal.length > 0) setExtractedPalette(pal);
      });
    } catch {
      onToast('تعذر قراءة الصورة');
    }
    e.target.value = '';
  };

  const toggleFavoriteTemplate = useCallback(
    (id: string) => {
      setFavoriteTemplateIds((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
        try {
          window.localStorage.setItem(TEMPLATE_FAVS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  const currentMessageText = useMemo(() => {
    const primary = getPrimaryTextLayer(layers);
    return primary?.text || '';
  }, [layers]);

  const applyTemplate = (tpl: StudioTemplate) => {
    hasUserEditedRef.current = true;
    setRatio(tpl.ratio);
    setBackdropType(tpl.backdropType);
    setBackdropValue(tpl.backdropValue);
    setBackdropBaseColor(tpl.backdropBaseColor || '#FCFBF8');
    setBgPosX(50);
    setBgPosY(50);
    setBgDim(tpl.bgDim);
    setBgOverlayColor(tpl.bgOverlayColor || '#08080A');
    setBgOverlayOpacity(tpl.bgOverlayOpacity ?? tpl.bgDim ?? 0);
    setBgBlur(tpl.bgBlur);
    setBgBrightness(100);
    setBgContrast(100);
    setBgSaturation(100);
    setBgNoise(tpl.bgNoise ?? 0);
    setBgVignette(tpl.bgVignette ?? 0);

    const { layers: nextLayers, primaryId } = instantiateTemplateLayers(tpl, {
      preserveText: preserveTemplateText,
      currentText: currentMessageText,
    });
    commitHistory(nextLayers);
    setSelectedIds(primaryId ? [primaryId] : nextLayers[0] ? [nextLayers[0].id] : []);
    setActiveDock('text');

    setRecentTemplateIds((prev) => {
      const next = pushRecentTemplateId(prev, tpl.id);
      try {
        window.localStorage.setItem(TEMPLATE_RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });

    onToast(`تم تطبيق قالب "${tpl.name}"`);
    requestAnimationFrame(() => fitCanvasToScreen());
  };

  const handleEditAutoDesignVariation = (tpl: StudioTemplate) => {
    hasUserEditedRef.current = true;
    setRatio(tpl.ratio);
    setBackdropType(tpl.backdropType);
    setBackdropValue(tpl.backdropValue);
    setBackdropBaseColor(tpl.backdropBaseColor || '#FCFBF8');
    setBgPosX(50);
    setBgPosY(50);
    setBgDim(tpl.bgDim);
    setBgOverlayColor(tpl.bgOverlayColor || '#08080A');
    setBgOverlayOpacity(tpl.bgOverlayOpacity ?? tpl.bgDim ?? 0);
    setBgBlur(tpl.bgBlur);
    setBgBrightness(100);
    setBgContrast(100);
    setBgSaturation(100);
    setBgNoise(tpl.bgNoise ?? 0);
    setBgVignette(tpl.bgVignette ?? 0);

    const clonedLayers = tpl.layers.map((l, idx) => ({
      ...l,
      id: `${l.id}-${Date.now()}-${idx}`,
    }));
    commitHistory(clonedLayers);
    const primary = getPrimaryTextLayer(clonedLayers);
    setSelectedIds(primary ? [primary.id] : clonedLayers[0] ? [clonedLayers[0].id] : []);
    setActiveDock('text');
    onToast(`تم فتح التصميم "${tpl.name}" للتعديل`);
    requestAnimationFrame(() => fitCanvasToScreen());
  };

  const handleSaveAutoDesignVariation = (tpl: StudioTemplate) => {
    const id = `draft-auto-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const primary = getPrimaryTextLayer(tpl.layers);
    const cleanText = (primary?.text || tpl.name || 'تصميم تلقائي').replace(/\s+/g, ' ').trim();
    onSaveDraft({
      id,
      name: cleanText.slice(0, 26) || tpl.name,
      updatedAt: new Date().toISOString(),
      ratio: tpl.ratio,
      backdropType: tpl.backdropType,
      backdropValue: tpl.backdropValue,
      backdropBaseColor: tpl.backdropBaseColor,
      bgPosX: 50,
      bgPosY: 50,
      bgDim: tpl.bgDim,
      bgBlur: tpl.bgBlur,
      bgBrightness: 100,
      bgContrast: 100,
      bgSaturation: 100,
      bgOverlayColor: tpl.bgOverlayColor || '#08080A',
      bgOverlayOpacity: tpl.bgOverlayOpacity ?? tpl.bgDim ?? 0,
      bgNoise: tpl.bgNoise ?? 0,
      bgVignette: tpl.bgVignette ?? 0,
      layers: tpl.layers.map((l, idx) => ({ ...l, id: `${l.id}-s-${idx}` })),
      signature,
      showSignature,
    });
    onToast('تم حفظ التصميم في مسوداتك');
  };

  const handleExportAutoDesignVariation = (tpl: StudioTemplate) => {
    setExportTemplateOverride(tpl);
    setExportModalOpen(true);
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
        if (exportModalOpen) {
          setExportModalOpen(false);
        } else if (autoDesignOpen) {
          setAutoDesignOpen(false);
        } else if (templateGalleryOpen) {
          setTemplateGalleryOpen(false);
        } else if (editingTextId) {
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
    templateGalleryOpen,
    autoDesignOpen,
    exportModalOpen,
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
    setBackdropBaseColor(draft.backdropBaseColor || '#FCFBF8');
    setBgPosX(draft.bgPosX);
    setBgPosY(draft.bgPosY);
    setBgDim(draft.bgDim);
    setBgBlur(draft.bgBlur);
    setBgBrightness(draft.bgBrightness ?? 100);
    setBgContrast(draft.bgContrast ?? 100);
    setBgSaturation(draft.bgSaturation ?? 100);
    setBgOverlayColor(draft.bgOverlayColor || '#08080A');
    setBgOverlayOpacity(draft.bgOverlayOpacity ?? draft.bgDim ?? 0);
    setBgNoise(draft.bgNoise ?? 0);
    setBgVignette(draft.bgVignette ?? 0);
    setExtractedPalette(draft.extractedPalette || []);
    onSignatureChange(draft.signature);
    setShowSignature(draft.showSignature);
    setLayers(draft.layers);
    setHistory([draft.layers]);
    setHistoryIdx(0);
    historyIdxRef.current = 0;
    setSelectedIds(draft.layers[0] ? [draft.layers[0].id] : []);
    setActiveDock('text');
    setSaveState('saved');
    onToast('تم استعادة المشروع بكامل عناصره القابلة للتعديل');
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

  const activeTexturePreset = useMemo(() => {
    if (backdropType === 'texture') return PAPER_TEXTURES.find((t) => t.id === backdropValue) || null;
    if (backdropType === 'pattern') return ELEGANT_PATTERNS.find((p) => p.id === backdropValue) || null;
    return null;
  }, [backdropType, backdropValue]);

  const backdropCssFilter = useMemo(
    () =>
      buildBackdropCssFilter({
        blur: bgBlur,
        brightness: bgBrightness,
        contrast: bgContrast,
        saturation: bgSaturation,
      }),
    [bgBlur, bgBrightness, bgContrast, bgSaturation]
  );

  const noiseOverlayUrl = useMemo(
    () => (bgNoise > 0 ? buildNoiseOverlayDataUrl(bgNoise / 100) : null),
    [bgNoise]
  );

  const backdropControlsState: BackdropControlsState = {
    type: backdropType,
    value: backdropValue,
    baseColor: backdropBaseColor,
    dim: bgDim,
    blur: bgBlur,
    brightness: bgBrightness,
    contrast: bgContrast,
    saturation: bgSaturation,
    overlayColor: bgOverlayColor,
    overlayOpacity: bgOverlayOpacity,
    noise: bgNoise,
    vignette: bgVignette,
    extractedPalette,
  };

  const handleUpdateBackdrop = (patch: Partial<BackdropControlsState>) => {
    hasUserEditedRef.current = true;
    if (patch.type !== undefined) setBackdropType(patch.type);
    if (patch.value !== undefined) setBackdropValue(patch.value);
    if (patch.baseColor !== undefined) setBackdropBaseColor(patch.baseColor);
    if (patch.dim !== undefined) setBgDim(patch.dim);
    if (patch.blur !== undefined) setBgBlur(patch.blur);
    if (patch.brightness !== undefined) setBgBrightness(patch.brightness);
    if (patch.contrast !== undefined) setBgContrast(patch.contrast);
    if (patch.saturation !== undefined) setBgSaturation(patch.saturation);
    if (patch.overlayColor !== undefined) setBgOverlayColor(patch.overlayColor);
    if (patch.overlayOpacity !== undefined) setBgOverlayOpacity(patch.overlayOpacity);
    if (patch.noise !== undefined) setBgNoise(patch.noise);
    if (patch.vignette !== undefined) setBgVignette(patch.vignette);
    if (patch.extractedPalette !== undefined) setExtractedPalette(patch.extractedPalette);
  };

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
            onClick={() => setAutoDesignOpen(true)}
            title="صمّم لي — توليد 6 تصاميم من رسالتك"
            aria-label="صمّم لي"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 h-7 sm:h-8 rounded-lg bg-ivory border border-brass/70 hover:bg-canvas text-[11px] sm:text-xs font-bold text-brass-text cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>صمّم لي</span>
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

          <div ref={exportMenuRef} className="relative flex items-center">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => {
                setExportTemplateOverride(null);
                setExportMenuOpen(false);
                setExportModalOpen(true);
              }}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 h-7 sm:h-8 rounded-r-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'جاري التصدير...' : 'تصدير'}</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              aria-label="خيارات التصدير والمشاركة"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center w-6 sm:w-7 h-7 sm:h-8 rounded-l-lg bg-cta-bg hover:bg-cta-hover text-cta-fg border-r border-ivory/20 text-[10px] cursor-pointer disabled:opacity-50"
            >
              ▾
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-[calc(100%+6px)] z-50 w-60 rounded-xl bg-ivory border border-line shadow-[var(--shadow-dialog)] p-1.5 flex flex-col gap-0.5"
              >
                <div className="px-2.5 py-1 text-[10px] font-ui text-ink-muted tabular-nums">
                  اللوحة الحالية: {artboard.width * artboard.exportScale} ×{' '}
                  {artboard.height * artboard.exportScale}px
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setExportTemplateOverride(null);
                    setExportModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-canvas/70 hover:bg-canvas text-xs font-bold text-ink cursor-pointer text-right"
                >
                  <Download className="w-3.5 h-3.5 text-brass-text" />
                  <span>تصدير متقدم (PNG / JPG / PDF / شفاف)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDesign}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-canvas text-xs font-medium text-ink cursor-pointer text-right"
                >
                  <Download className="w-3.5 h-3.5 text-ink-muted" />
                  <span>تنزيل سريع PNG</span>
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
                backgroundColor:
                  backdropType === 'solid'
                    ? backdropValue
                    : activeTexturePreset
                    ? backdropBaseColor || activeTexturePreset.baseColor
                    : '#08080A',
                backgroundImage:
                  backdropType === 'gradient' || backdropType === 'radial'
                    ? backdropValue
                    : activeTexturePreset
                    ? activeTexturePreset.cssBackgroundImage
                    : undefined,
                backgroundSize: activeTexturePreset?.backgroundSize,
                border: '1px solid rgba(165, 138, 93, 0.28)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.18)',
                touchAction: 'none',
                userSelect: 'none',
              }}
            >
              {backdropType === 'image' && (
                <img
                  data-backdrop-layer="true"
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
                    filter: backdropCssFilter === 'none' ? undefined : backdropCssFilter,
                    transform: bgBlur > 0 ? 'scale(1.06)' : undefined,
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Backdrop Color Overlay / Dimmer */}
              {bgOverlayOpacity > 0 && (
                <div
                  data-backdrop-layer="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: bgOverlayColor,
                    opacity: bgOverlayOpacity / 100,
                    pointerEvents: 'none',
                    zIndex: 1,
                  }}
                />
              )}

              {/* Optional Noise Grain Texture Overlay */}
              {noiseOverlayUrl && (
                <div
                  data-backdrop-layer="true"
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage: `url("${noiseOverlayUrl}")`,
                    backgroundSize: '180px 180px',
                    pointerEvents: 'none',
                    zIndex: 2,
                  }}
                />
              )}

              {/* Optional Soft Vignette */}
              {bgVignette > 0 && (
                <div
                  data-backdrop-layer="true"
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: `radial-gradient(ellipse at center, transparent 42%, rgba(8, 8, 10, ${(bgVignette / 100).toFixed(2)}) 100%)`,
                    pointerEvents: 'none',
                    zIndex: 2,
                  }}
                />
              )}

              {/* Optional Safe Margins Guide (editor-only, hidden on export) */}
              {showSafeMargins && (
                <div
                  data-editor-only="true"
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
                  data-editor-only="true"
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
                  data-editor-only="true"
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
                  data-editor-only="true"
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
                  data-editor-only="true"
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
                        opacity: layer.opacity ?? 1,
                        transform: `translate(calc(-50% + ${layer.x}px), calc(-50% + ${layer.y}px)) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                        padding: '8px',
                        width:
                          layer.type === 'text' ||
                          layer.type === 'ornament' ||
                          layer.type === 'shape' ||
                          layer.type === 'icon'
                            ? 'max-content'
                            : undefined,
                        maxWidth:
                          layer.type === 'text' ? `${Math.max(240, artboard.width - 40)}px` : undefined,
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
                          dir="rtl"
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
                            fontWeight: layer.fontWeight ?? 700,
                            textAlign: layer.textAlign || 'center',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'keep-all',
                            overflowWrap: 'break-word',
                            textWrap: layer.smartWrap ? 'balance' : undefined,
                            minWidth: '120px',
                            maxWidth: `${Math.max(220, artboard.width - 58)}px`,
                            width: '100%',
                            lineHeight: layer.diacriticSafe
                              ? Math.max(1.9, layer.lineHeight ?? 1.9)
                              : layer.lineHeight ?? 1.65,
                            // Always keep 0px letter-spacing on Arabic to preserve connected letterforms
                            letterSpacing: '0px',
                            outline: 'none',
                            textShadow: buildTextShadowCss(layer),
                            WebkitTextStroke:
                              (layer.textOutlineWidth ?? 0) > 0
                                ? `${layer.textOutlineWidth}px ${layer.textOutlineColor || '#9A7B4F'}`
                                : undefined,
                            paintOrder:
                              (layer.textOutlineWidth ?? 0) > 0 ? 'stroke fill' : undefined,
                            backgroundColor: isEditing
                              ? 'rgba(249, 247, 242, 0.55)'
                              : layer.textBgColor && layer.textBgColor !== 'transparent'
                              ? layer.textBgColor
                              : 'transparent',
                            borderRadius:
                              layer.textBgColor && layer.textBgColor !== 'transparent'
                                ? `${layer.textBgRadius ?? 12}px`
                                : '6px',
                            padding:
                              isEditing
                                ? '6px 10px'
                                : layer.textBgColor && layer.textBgColor !== 'transparent'
                                ? `${layer.textBgPaddingY ?? 10}px ${layer.textBgPaddingX ?? 16}px`
                                : layer.diacriticSafe
                                ? '6px 4px'
                                : '0',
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
                            filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))',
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

                      {layer.type === 'ornament' && layer.ornamentId && (
                        <div style={{ pointerEvents: 'none' }}>
                          <StudioOrnamentSvg
                            ornamentId={layer.ornamentId}
                            color={layer.color || '#9A7B4F'}
                          />
                        </div>
                      )}

                      {layer.type === 'qr' && layer.imageSrc && (
                        <div
                          style={{
                            backgroundColor: layer.qrBgColor || '#FCFBF8',
                            padding: '6px',
                            borderRadius: '10px',
                            border: '1px solid rgba(165, 138, 93, 0.35)',
                            boxShadow: '0 8px 20px rgba(0,0,0,0.16)',
                            pointerEvents: 'none',
                          }}
                        >
                          <img
                            src={layer.imageSrc}
                            alt="رمز QR"
                            draggable={false}
                            style={{ width: '96px', height: '96px', display: 'block' }}
                          />
                        </div>
                      )}

                      {layer.type === 'handle' && (
                        <div
                          dir="ltr"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: layer.handleBgColor || 'rgba(24, 21, 18, 0.72)',
                            color: layer.color || '#F5EFE4',
                            border: '1px solid rgba(201, 174, 134, 0.4)',
                            borderRadius: `${layer.handleRadius ?? 999}px`,
                            padding: '5px 12px',
                            fontFamily: 'IBM Plex Sans Arabic, Tajawal, sans-serif',
                            fontSize: '12px',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                          }}
                        >
                          <StudioPlatformIcon
                            platform={layer.handlePlatform || 'instagram'}
                            size={13}
                            color={layer.color || '#F5EFE4'}
                          />
                          <span>{layer.handleText || '@risala'}</span>
                        </div>
                      )}

                      {layer.type === 'image' && layer.imageSrc && (
                        <img
                          src={layer.imageSrc}
                          alt="عنصر مضاف"
                          draggable={false}
                          style={{
                            maxWidth: '160px',
                            maxHeight: '160px',
                            borderRadius: `${layer.imageRadius ?? 8}px`,
                            display: 'block',
                            pointerEvents: 'none',
                          }}
                        />
                      )}

                      {/* Transform Handles (scale-compensated so handles stay crisp at any zoom) */}
                      {isSingleSelected && !isEditing && !layer.locked && (
                        <>
                          <button
                            data-editor-only="true"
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
                            data-editor-only="true"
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

        {/* RESPONSIVE 10-TAB STUDIO INSPECTOR */}
        {inspectorOpen && (
          <StudioInspectorPanel
            activeDock={activeDock}
            onChangeDock={(tab) => {
              setExportMenuOpen(false);
              setActiveDock(tab);
            }}
            ratio={ratio}
            onChangeRatio={(r) => {
              hasUserEditedRef.current = true;
              setRatio(r);
            }}
            artboardWidth={artboard.width}
            artboardHeight={artboard.height}
            backdrop={backdropControlsState}
            onUpdateBackdrop={handleUpdateBackdrop}
            onOpenBgModal={() => setBgModalOpen(true)}
            onUploadBackdrop={handleUploadBackdrop}
            onExtractPalette={handleExtractBackdropPalette}
            isExtractingPalette={isExtractingPalette}
            layers={layers}
            selectedIds={selectedIds}
            selectedLayer={selectedLayer}
            canUngroup={canUngroup}
            onSelectIds={(ids) => setSelectedIds(expandSelectionWithGroups(layers, ids))}
            onUpdateLayer={updateLayer}
            onAlign={handleAlign}
            onReorder={handleReorder}
            onToggleLock={handleToggleLock}
            onToggleHide={handleToggleHide}
            onGroup={handleGroupSelected}
            onUngroup={handleUngroupSelected}
            onDuplicate={handleDuplicateSelected}
            onDelete={handleDeleteSelected}
            onAddTextLayer={addTextLayer}
            onAddIconLayer={addIconLayer}
            onAddShapeLayer={addShapeLayer}
            onAddOrnamentLayer={addOrnamentLayer}
            onAddQrLayer={addQrLayer}
            onAddHandleLayer={addHandleLayer}
            onUpdateQrLayer={updateQrLayer}
            onUploadImageLayer={handleUploadImageLayer}
            onRemoveLayerBg={handleRemoveLayerBg}
            onRestoreLayerBg={handleRestoreLayerBg}
            bgRemovingId={bgRemovingId}
            signature={signature}
            showSignature={showSignature}
            onSignatureChange={(val) => {
              hasUserEditedRef.current = true;
              onSignatureChange(val);
              if (val.trim()) setShowSignature(true);
            }}
            onToggleSignature={() => {
              hasUserEditedRef.current = true;
              setShowSignature((v) => !v);
            }}
            drafts={drafts}
            activeDraftId={activeDraftId}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={onDeleteDraft}
            onSaveDraftClick={handleSaveDraftClick}
            onApplyTemplate={applyTemplate}
            favoriteTemplateIds={favoriteTemplateIds}
            recentTemplateIds={recentTemplateIds}
            onToggleFavoriteTemplate={toggleFavoriteTemplate}
            livePreviewTemplates={livePreviewTemplates}
            onToggleLivePreviewTemplates={() => setLivePreviewTemplates((v) => !v)}
            preserveTemplateText={preserveTemplateText}
            onTogglePreserveTemplateText={() => setPreserveTemplateText((v) => !v)}
            currentMessageText={currentMessageText}
            onOpenTemplateGallery={() => setTemplateGalleryOpen(true)}
            onOpenAutoDesign={() => setAutoDesignOpen(true)}
            onToast={onToast}
          />
        )}
      </div>

      {/* Full-Screen 52-Template Library Gallery Modal */}
      <StudioTemplateGalleryModal
        open={templateGalleryOpen}
        onClose={() => setTemplateGalleryOpen(false)}
        onApplyTemplate={applyTemplate}
        favoriteIds={favoriteTemplateIds}
        recentIds={recentTemplateIds}
        onToggleFavorite={toggleFavoriteTemplate}
        livePreviewEnabled={livePreviewTemplates}
        onToggleLivePreview={() => setLivePreviewTemplates((v) => !v)}
        preserveText={preserveTemplateText}
        onTogglePreserveText={() => setPreserveTemplateText((v) => !v)}
        currentMessageText={currentMessageText}
      />

      {/* Flagship «صمّم لي» 6-Variation Generator Modal */}
      <AutoDesignModal
        open={autoDesignOpen}
        initialText={currentMessageText}
        initialRatio={ratio}
        onClose={() => setAutoDesignOpen(false)}
        onEditVariation={handleEditAutoDesignVariation}
        onSaveVariation={handleSaveAutoDesignVariation}
        onExportVariation={handleExportAutoDesignVariation}
      />

      {/* Upgraded High-Resolution Export Modal (PNG / JPG / PDF / Transparent PNG) */}
      <StudioExportModal
        open={exportModalOpen}
        onClose={() => {
          setExportModalOpen(false);
          setExportTemplateOverride(null);
        }}
        currentRatio={ratio}
        baseName={
          exportTemplateOverride
            ? getPrimaryTextLayer(exportTemplateOverride.layers)?.text || exportTemplateOverride.name
            : currentMessageText || 'رسالتي'
        }
        templateOverride={exportTemplateOverride}
        getLiveCanvasTarget={() => ({
          element: captureAreaRef.current,
          width: artboard.width,
          height: artboard.height,
          fallbackBg:
            backdropType === 'solid'
              ? backdropValue
              : activeTexturePreset?.baseColor || backdropBaseColor || '#F7F5EF',
        })}
        onSaveCreationDataUrl={(dataUrl, caption) =>
          onSaveCreation({
            id: `creation-${Date.now()}`,
            dataUrl,
            caption: caption || 'تصميمي الخاص',
            createdAt: new Date().toISOString(),
          })
        }
        onToast={onToast}
      />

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
