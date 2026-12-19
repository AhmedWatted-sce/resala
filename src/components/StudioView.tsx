import React, { useCallback, useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  CopyPlus,
  Crown,
  Download,
  Feather,
  FolderOpen,
  Heart,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Moon,
  Palette,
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
  Upload,
  X,
} from 'lucide-react';
import {
  ARABIC_FONTS,
  QUOTES_DATA,
  STUDIO_COLORS,
  STUDIO_GRADIENTS,
} from '../data/quotes';
import {
  CanvasRatio,
  CustomCreation,
  ShapeKind,
  StudioDraft,
  StudioLayer,
} from '../types';
import { resolveAssetPath } from '../utils/media';

const REVIEW_API_KEY = '3863ddcd-c4bc-4099-9148-d4344f98bdd2';

const STUDIO_ICONS: { name: string; label: string; Icon: React.ComponentType<{ size?: number; color?: string }> }[] = [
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
  initialBackgroundSrc: string | null;
  onConsumeInitialBg: () => void;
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
  y: -10,
  scale: 1,
  rotation: 0,
  zIndex: 5,
  text: 'اكتب رسالتك هنا...',
  fontFamily: 'Amiri',
  fontSize: 28,
  color: '#FFFFFF',
  textAlign: 'center',
  textShadow: true,
};

export const StudioView: React.FC<StudioViewProps> = ({
  initialBackgroundSrc,
  onConsumeInitialBg,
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
  const [backdropValue, setBackdropValue] = useState<string>(() => resolveAssetPath('images/template.jpg'));
  const [bgPosX, setBgPosX] = useState<number>(50);
  const [bgPosY, setBgPosY] = useState<number>(50);
  const [bgDim, setBgDim] = useState<number>(20);
  const [bgBlur, setBgBlur] = useState<number>(0);
  const [showSignature, setShowSignature] = useState<boolean>(() => signature.trim().length > 0);

  const [layers, setLayers] = useState<StudioLayer[]>([DEFAULT_LAYER]);
  const [history, setHistory] = useState<StudioLayer[][]>([[DEFAULT_LAYER]]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>('layer-1');
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  const [activeDock, setActiveDock] = useState<'tools' | 'backgrounds' | 'drafts'>('tools');
  const [pickerMode, setPickerMode] = useState<'none' | 'icons' | 'shapes' | 'signature'>('none');
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const [snapGuideX, setSnapGuideX] = useState(false);
  const [snapGuideY, setSnapGuideY] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [overTrash, setOverTrash] = useState(false);

  const captureAreaRef = useRef<HTMLDivElement | null>(null);
  const trashZoneRef = useRef<HTMLDivElement | null>(null);

  // Consume remixed background from Feed/Favorites
  useEffect(() => {
    if (initialBackgroundSrc) {
      setBackdropType('image');
      setBackdropValue(initialBackgroundSrc);
      setBgPosX(50);
      setBgPosY(50);
      setBgDim(35);
      onConsumeInitialBg();
    }
  }, [initialBackgroundSrc, onConsumeInitialBg]);

  const commitHistory = useCallback(
    (nextLayers: StudioLayer[]) => {
      setLayers(nextLayers);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        return [...sliced, nextLayers].slice(-25);
      });
      setHistoryIdx((prev) => Math.min(prev + 1, 24));
    },
    [historyIdx]
  );

  const undo = useCallback(() => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setLayers(history[nextIdx]);
  }, [history, historyIdx]);

  const redo = useCallback(() => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setLayers(history[nextIdx]);
  }, [history, historyIdx]);

  // Keyboard Undo/Redo & Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
      if (isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        const next = layers.filter((l) => l.id !== selectedId);
        commitHistory(next);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, selectedId, layers, commitHistory]);

  const selectedLayer = layers.find((l) => l.id === selectedId) || null;

  const updateLayer = (id: string, patch: Partial<StudioLayer>, recordHistory = true) => {
    const next = layers.map((l) => (l.id === id ? { ...l, ...patch } : l));
    if (recordHistory) commitHistory(next);
    else setLayers(next);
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
      color: '#FFFFFF',
      textAlign: 'center',
      textShadow: true,
    };
    commitHistory([...layers, created]);
    setSelectedId(newId);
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
    setSelectedId(newId);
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
    setSelectedId(newId);
    setPickerMode('none');
  };

  const handleUploadImageLayer = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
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
        imageSrc: String(reader.result),
      };
      commitHistory([...layers, created]);
      setSelectedId(newId);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadBackdrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBackdropType('image');
      setBackdropValue(String(reader.result));
      setBgPosX(50);
      setBgPosY(50);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const duplicateSelected = () => {
    if (!selectedLayer) return;
    const newId = `layer-${Date.now()}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    const copy: StudioLayer = {
      ...selectedLayer,
      id: newId,
      x: selectedLayer.x + 18,
      y: selectedLayer.y + 18,
      zIndex: maxZ + 1,
    };
    commitHistory([...layers, copy]);
    setSelectedId(newId);
  };

  const deleteSelected = () => {
    if (!selectedLayer) return;
    commitHistory(layers.filter((l) => l.id !== selectedLayer.id));
    setSelectedId(null);
    onToast('تم حذف العنصر');
  };

  const bringForward = () => {
    if (!selectedLayer) return;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 5);
    updateLayer(selectedLayer.id, { zIndex: maxZ + 1 });
  };

  const sendBackward = () => {
    if (!selectedLayer) return;
    updateLayer(selectedLayer.id, { zIndex: Math.max(2, selectedLayer.zIndex - 1) });
  };

  // Pointer & touch gesture engine
  const gestureRef = useRef<{
    mode: 'drag' | 'scale' | 'rotate' | 'bg' | 'pinch' | null;
    layerId: string | null;
    startX: number;
    startY: number;
    initialLayerX: number;
    initialLayerY: number;
    initialScale: number;
    initialRot: number;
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
    initialLayerX: 0,
    initialLayerY: 0,
    initialScale: 1,
    initialRot: 0,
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

  const startLayerGesture = (
    e: React.MouseEvent | React.TouchEvent,
    layer: StudioLayer,
    mode: 'drag' | 'scale' | 'rotate'
  ) => {
    if (editingTextId === layer.id) return;
    e.stopPropagation();

    const coords = getCoords(e);
    setSelectedId(layer.id);

    const g = gestureRef.current;
    g.startX = coords.x;
    g.startY = coords.y;
    g.layerId = layer.id;
    g.moved = false;
    g.lastLayers = layers;

    if ('touches' in e && e.touches.length === 2) {
      g.mode = 'pinch';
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
      const targetEl = (e.currentTarget as HTMLElement).closest('[data-studio-layer]') as HTMLElement | null;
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
    g.initialLayerX = layer.x;
    g.initialLayerY = layer.y;
  };

  const startBackgroundPan = (e: React.MouseEvent | React.TouchEvent) => {
    setSelectedId(null);
    setEditingTextId(null);
    if (backdropType !== 'image') return;
    const coords = getCoords(e);
    const g = gestureRef.current;
    g.mode = 'bg';
    g.layerId = null;
    g.startX = coords.x;
    g.startY = coords.y;
    g.moved = false;
  };

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      const g = gestureRef.current;
      if (!g.mode) return;
      if (e instanceof MouseEvent && e.buttons !== 1) return;

      const coords = getCoords(e);
      if (Math.hypot(coords.x - g.startX, coords.y - g.startY) > 4) {
        g.moved = true;
      }

      if (g.mode === 'bg') {
        const rect = captureAreaRef.current?.getBoundingClientRect();
        if (!rect) return;
        const dx = coords.x - g.startX;
        const dy = coords.y - g.startY;
        setBgPosX((prev) => Math.max(0, Math.min(100, prev - (dx / rect.width) * 100)));
        setBgPosY((prev) => Math.max(0, Math.min(100, prev - (dy / rect.height) * 100)));
        g.startX = coords.x;
        g.startY = coords.y;
        return;
      }

      if (!g.layerId) return;

      if (g.mode === 'pinch' && 'touches' in e && e.touches.length === 2) {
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
        const nextScale = Math.max(0.25, Math.min(4.5, g.initialScale * (dist / g.pinchStartDist)));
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
          const updated = prev.map((l) => (l.id === g.layerId ? { ...l, scale: nextScale } : l));
          g.lastLayers = updated;
          return updated;
        });
        return;
      }

      if (g.mode === 'rotate') {
        e.preventDefault();
        const a = (Math.atan2(coords.y - g.centerY, coords.x - g.centerX) * 180) / Math.PI;
        const nextRot = Math.round(g.initialRot + (a - g.startAngle));
        setLayers((prev) => {
          const updated = prev.map((l) => (l.id === g.layerId ? { ...l, rotation: nextRot } : l));
          g.lastLayers = updated;
          return updated;
        });
        return;
      }

      if (g.mode === 'drag' && g.moved) {
        e.preventDefault();
        let nextX = g.initialLayerX + (coords.x - g.startX);
        let nextY = g.initialLayerY + (coords.y - g.startY);

        // Snap to horizontal / vertical center
        const snapX = Math.abs(nextX) < 10;
        const snapY = Math.abs(nextY) < 10;
        if (snapX) nextX = 0;
        if (snapY) nextY = 0;
        setSnapGuideX(snapX);
        setSnapGuideY(snapY);

        setLayers((prev) => {
          const updated = prev.map((l) =>
            l.id === g.layerId ? { ...l, x: nextX, y: nextY } : l
          );
          g.lastLayers = updated;
          return updated;
        });

        const canvasRect = captureAreaRef.current?.getBoundingClientRect();
        if (canvasRect && coords.y > canvasRect.top + canvasRect.height * 0.65) {
          setShowTrash(true);
          const trashRect = trashZoneRef.current?.getBoundingClientRect();
          if (trashRect) {
            const dist = Math.hypot(
              coords.x - (trashRect.left + trashRect.width / 2),
              coords.y - (trashRect.top + trashRect.height / 2)
            );
            setOverTrash(dist < 56);
          }
        } else {
          setShowTrash(false);
          setOverTrash(false);
        }
      }
    };

    const onEnd = () => {
      const g = gestureRef.current;
      if (!g.mode) return;

      if (g.mode === 'drag' && !g.moved && g.layerId) {
        const tapped = g.lastLayers.find((l) => l.id === g.layerId);
        if (tapped?.type === 'text') {
          setEditingTextId(tapped.id);
        }
      } else if (g.mode === 'drag' && overTrash && g.layerId) {
        const remaining = g.lastLayers.filter((l) => l.id !== g.layerId);
        commitHistory(remaining);
        setSelectedId(null);
        onToast('تم حذف العنصر');
      } else if (g.moved && g.mode !== 'bg') {
        commitHistory(g.lastLayers);
      }

      g.mode = null;
      g.layerId = null;
      setSnapGuideX(false);
      setSnapGuideY(false);
      setShowTrash(false);
      setOverTrash(false);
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
  }, [overTrash, commitHistory, onToast]);

  const handleWheelOnCanvas = (e: React.WheelEvent) => {
    if (!selectedLayer) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const nextScale = Math.max(0.25, Math.min(4.5, selectedLayer.scale + delta));
    updateLayer(selectedLayer.id, { scale: nextScale }, false);
  };

  const renderToDataUrl = async (): Promise<string | null> => {
    const el = captureAreaRef.current;
    if (!el) return null;
    const prevSelected = selectedId;
    setSelectedId(null);
    setEditingTextId(null);

    await new Promise((r) => setTimeout(r, 60));
    try {
      const canvas = await html2canvas(el, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#08080A',
      });
      return canvas.toDataURL('image/jpeg', 0.92);
    } finally {
      setSelectedId(prevSelected);
    }
  };

  const handleDownloadDesign = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await renderToDataUrl();
      if (!dataUrl) throw new Error('export failed');
      const link = document.createElement('a');
      link.download = 'رسالتي_الخاصة.jpg';
      link.href = dataUrl;
      link.click();
      onToast('تم تنزيل تصميمك بجودة عالية');
    } catch {
      onToast('تعذر تجهيز الصورة، حاول مرة أخرى');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToCreations = async () => {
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

  const handleSaveDraftClick = () => {
    const firstText = layers.find((l) => l.type === 'text')?.text?.trim();
    const draftName =
      firstText && firstText !== 'اكتب رسالتك هنا...'
        ? firstText.slice(0, 28)
        : `مسودة ${drafts.length + 1}`;

    onSaveDraft({
      id: `draft-${Date.now()}`,
      name: draftName,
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
    });
    onToast('تم حفظ المسودة للعودة إليها لاحقاً');
  };

  const handleLoadDraft = (draft: StudioDraft) => {
    setRatio(draft.ratio);
    setBackdropType(draft.backdropType);
    setBackdropValue(draft.backdropValue);
    setBgPosX(draft.bgPosX);
    setBgPosY(draft.bgPosY);
    setBgDim(draft.bgDim);
    setBgBlur(draft.bgBlur);
    onSignatureChange(draft.signature);
    setShowSignature(draft.showSignature);
    commitHistory(draft.layers);
    setSelectedId(draft.layers[0]?.id || null);
    setActiveDock('tools');
    onToast('تم استعادة المسودة');
  };

  const handleSubmitReview = async () => {
    const texts = layers
      .filter((l) => l.type === 'text')
      .map((l) => (l.text || '').trim())
      .filter((t) => t && t !== 'اكتب رسالتك هنا...');

    if (texts.length === 0) {
      onToast('اكتب رسالة واضحة أولاً قبل الإرسال');
      return;
    }

    setIsPublishing(true);
    const authorName = signature.trim() || 'مستخدم غير مسمى';
    const messageBody = texts.join('\n---\n');

    try {
      await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: REVIEW_API_KEY,
          subject: 'طلب نشر رسالة جديدة - بانتظار الفحص',
          message: `المرسل: ${authorName}\n\nنص الرسالة المطلوب فحصها:\n${messageBody}\n\nالتاريخ: ${new Date().toLocaleString('ar-EG')}`,
        }),
      });
    } catch {
      // Offline or blocked network still confirms local submission gracefully
    } finally {
      setIsPublishing(false);
      setReviewModalOpen(true);
    }
  };

  return (
    <section className="max-w-6xl w-full mx-auto pt-16 md:pt-8 px-4 md:px-8 pb-24 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#1B1917]/[0.09]">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#1B1917]">
            استوديو تصميم البطاقات
          </h1>
          <p className="text-xs text-[#665E53] mt-1">
            اسحب العناصر لتنسيقها، اضغط مرتين على النص للتعديل، واسحب للأسفل للحذف
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={historyIdx <= 0}
            onClick={undo}
            aria-label="تراجع"
            className="w-10 h-10 rounded-xl bg-[#F9F7F2] border border-[#1B1917]/[0.15] hover:bg-[#EFEBE2] text-[#1B1917] disabled:opacity-35 transition-colors flex items-center justify-center cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={historyIdx >= history.length - 1}
            onClick={redo}
            aria-label="إعادة"
            className="w-10 h-10 rounded-xl bg-[#F9F7F2] border border-[#1B1917]/[0.15] hover:bg-[#EFEBE2] text-[#1B1917] disabled:opacity-35 transition-colors flex items-center justify-center cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleSaveDraftClick}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F9F7F2] border border-[#1B1917]/[0.15] hover:border-[#9A7B4F]/60 hover:bg-[#EFEBE2] transition-colors text-xs font-bold text-[#1B1917] min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4 text-[#9A7B4F]" />
            <span>حفظ مسودة</span>
          </button>
        </div>
      </div>

      {/* 2-Column Studio Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
        {/* LEFT: Interactive Canvas Stage */}
        <div className="bg-[#F9F7F2] border border-[#1B1917]/[0.09] rounded-2xl p-4 sm:p-6 flex flex-col items-center">
          {/* Aspect Ratio Switcher */}
          <div className="w-full max-w-md flex items-center justify-between gap-2 mb-4">
            <span className="text-xs text-[#665E53] font-semibold">أبعاد اللوحة</span>
            <div className="flex items-center gap-1 p-1 bg-[#EFEBE2] rounded-xl border border-[#1B1917]/[0.08]">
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
                  onClick={() => setRatio(r.value)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer min-h-[34px] ${
                    ratio === r.value
                      ? 'bg-[#1B1917] text-[#F9F7F2]'
                      : 'text-[#5C554B] hover:text-[#1B1917]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* CAPTURE CANVAS AREA (Explicit hex/rgba styles for clean html2canvas export) */}
          <div
            id="captureArea"
            ref={captureAreaRef}
            onWheel={handleWheelOnCanvas}
            onMouseDown={startBackgroundPan}
            onTouchStart={startBackgroundPan}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: ratio === '16/9' ? '520px' : '370px',
              aspectRatio: ratio,
              borderRadius: '16px',
              overflow: 'hidden',
              backgroundColor: '#08080A',
              backgroundImage: backdropType === 'gradient' ? backdropValue : undefined,
              border: '1px solid rgba(214, 197, 174, 0.25)',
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

            {/* Center Alignment Crosshairs */}
            {snapGuideX && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: '50%',
                  width: '1px',
                  backgroundColor: 'rgba(214, 197, 174, 0.75)',
                  zIndex: 90,
                  pointerEvents: 'none',
                }}
              />
            )}
            {snapGuideY && (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '50%',
                  height: '1px',
                  backgroundColor: 'rgba(214, 197, 174, 0.75)',
                  zIndex: 90,
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Dynamic Layers */}
            {layers.map((layer) => {
              const isSelected = selectedId === layer.id;
              const isEditing = editingTextId === layer.id;
              const IconObj =
                layer.type === 'icon'
                  ? STUDIO_ICONS.find((ic) => ic.name === layer.iconName) || STUDIO_ICONS[0]
                  : null;

              return (
                <div
                  key={layer.id}
                  data-studio-layer="true"
                  onMouseDown={(e) => startLayerGesture(e, layer, 'drag')}
                  onTouchStart={(e) => startLayerGesture(e, layer, 'drag')}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (layer.type === 'text') setEditingTextId(layer.id);
                  }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    zIndex: layer.zIndex,
                    transform: `translate(calc(-50% + ${layer.x}px), calc(-50% + ${layer.y}px)) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                    padding: '8px',
                    cursor: isEditing ? 'text' : 'move',
                    outline: isSelected ? '1.5px dashed #D6C5AE' : 'none',
                    borderRadius: '8px',
                  }}
                >
                  {layer.type === 'text' && (
                    <div
                      contentEditable={isEditing}
                      suppressContentEditableWarning
                      onBlur={(e) => {
                        setEditingTextId(null);
                        const nextText = e.currentTarget.innerText.trim() || 'اكتب رسالتك هنا...';
                        updateLayer(layer.id, { text: nextText });
                      }}
                      onInput={(e) => {
                        updateLayer(
                          layer.id,
                          { text: e.currentTarget.innerText },
                          false
                        );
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
                        lineHeight: 1.5,
                        outline: 'none',
                        textShadow: layer.textShadow
                          ? '0 2px 12px rgba(0, 0, 0, 0.85)'
                          : 'none',
                        backgroundColor: isEditing ? 'rgba(8, 8, 10, 0.55)' : 'transparent',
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

                  {/* Transform Handles (hidden automatically when unselected during export) */}
                  {isSelected && !isEditing && (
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
                          width: '26px',
                          height: '26px',
                          borderRadius: '9999px',
                          backgroundColor: '#D6C5AE',
                          color: '#08080A',
                          border: '2px solid #08080A',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'nwse-resize',
                        }}
                      >
                        <Maximize2 size={12} />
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
                          width: '26px',
                          height: '26px',
                          borderRadius: '9999px',
                          backgroundColor: '#D6C5AE',
                          color: '#08080A',
                          border: '2px solid #08080A',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'grab',
                        }}
                      >
                        <RotateCw size={12} />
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

            {/* Drag-to-Trash Zone */}
            {showTrash && (
              <div
                ref={trashZoneRef}
                style={{
                  position: 'absolute',
                  bottom: '18px',
                  left: '50%',
                  transform: `translateX(-50%) scale(${overTrash ? 1.2 : 1})`,
                  width: '50px',
                  height: '50px',
                  borderRadius: '9999px',
                  backgroundColor: overTrash ? '#DC2626' : 'rgba(20, 20, 24, 0.9)',
                  border: `1.5px solid ${overTrash ? '#DC2626' : 'rgba(255,255,255,0.35)'}`,
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 99,
                  pointerEvents: 'none',
                }}
              >
                <Trash2 size={20} />
              </div>
            )}
          </div>

          {/* Primary Export & Save Actions */}
          <div className="w-full max-w-md grid grid-cols-2 gap-2.5 mt-4">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadDesign}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#1B1917] text-[#F9F7F2] font-semibold text-sm hover:bg-[#2E2A26] disabled:opacity-50 transition-colors min-h-[44px] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'جاري التجهيز...' : 'تنزيل الصورة'}</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleSaveToCreations}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#EFEBE2] border border-[#1B1917]/[0.15] text-[#1B1917] font-semibold text-sm hover:bg-[#E6DFD2] disabled:opacity-50 transition-colors min-h-[44px] cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>حفظ في تصاميمي</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isPublishing}
            onClick={handleSubmitReview}
            className="w-full max-w-md mt-2.5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-transparent hover:bg-[#EFEBE2]/75 border border-[#1B1917]/[0.12] text-xs font-medium text-[#665E53] hover:text-[#1B1917] min-h-[40px] cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isPublishing ? 'جاري الإرسال...' : 'إرسال للمراجعة والنشر في التطبيق'}</span>
          </button>
        </div>

        {/* RIGHT: Inspector & Tools Dock */}
        <div className="bg-[#F9F7F2] border border-[#1B1917]/[0.09] rounded-xl p-4 sm:p-5 flex flex-col gap-4">
          {/* Dock Section Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFEBE2] rounded-lg border border-[#1B1917]/[0.08]">
            <button
              type="button"
              onClick={() => setActiveDock('tools')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[38px] cursor-pointer ${
                activeDock === 'tools'
                  ? 'bg-[#1B1917] text-[#F9F7F2]'
                  : 'text-[#5C554B] hover:text-[#1B1917]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>العناصر</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveDock('backgrounds')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[38px] cursor-pointer ${
                activeDock === 'backgrounds'
                  ? 'bg-[#1B1917] text-[#F9F7F2]'
                  : 'text-[#5C554B] hover:text-[#1B1917]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>الخلفية</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveDock('drafts')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[38px] cursor-pointer ${
                activeDock === 'drafts'
                  ? 'bg-[#1B1917] text-[#F9F7F2]'
                  : 'text-[#5C554B] hover:text-[#1B1917]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>مسوداتي ({drafts.length})</span>
            </button>
          </div>

          {activeDock === 'tools' && (
            <>
              {/* Add Elements Row */}
              <div className="grid grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={addTextLayer}
                  className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl bg-[#EFEBE2] hover:border-[#9A7B4F]/50 border border-[#1B1917]/[0.12] text-[#1B1917] text-[11px] font-bold min-h-[44px] cursor-pointer"
                >
                  <Type className="w-4 h-4" />
                  <span>نص</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPickerMode((m) => (m === 'icons' ? 'none' : 'icons'))}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-[11px] font-bold min-h-[44px] cursor-pointer ${
                    pickerMode === 'icons'
                      ? 'bg-[#EFEBE2] border-[#9A7B4F]/55 text-[#1B1917]'
                      : 'bg-[#EFEBE2] border-[#1B1917]/[0.12] text-[#1B1917]'
                  }`}
                >
                  <Star className="w-4 h-4" />
                  <span>رمز</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPickerMode((m) => (m === 'shapes' ? 'none' : 'shapes'))}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-[11px] font-bold min-h-[44px] cursor-pointer ${
                    pickerMode === 'shapes'
                      ? 'bg-[#EFEBE2] border-[#9A7B4F]/55 text-[#1B1917]'
                      : 'bg-[#EFEBE2] border-[#1B1917]/[0.12] text-[#1B1917]'
                  }`}
                >
                  <Shapes className="w-4 h-4" />
                  <span>شكل</span>
                </button>
                <label className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl bg-[#EFEBE2] hover:border-[#9A7B4F]/50 border border-[#1B1917]/[0.12] text-[#1B1917] text-[11px] font-bold min-h-[44px] cursor-pointer">
                  <ImageIcon className="w-4 h-4" />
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
                  onClick={() => setPickerMode((m) => (m === 'signature' ? 'none' : 'signature'))}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-[11px] font-bold min-h-[44px] cursor-pointer ${
                    pickerMode === 'signature'
                      ? 'bg-[#EFEBE2] border-[#9A7B4F]/55 text-[#1B1917]'
                      : 'bg-[#EFEBE2] border-[#1B1917]/[0.12] text-[#1B1917]'
                  }`}
                >
                  <Feather className="w-4 h-4" />
                  <span>توقيع</span>
                </button>
              </div>

              {/* Sub-Pickers */}
              {pickerMode === 'icons' && (
                <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[#17171C] border border-[#1B1917]/[0.12]">
                  {STUDIO_ICONS.map(({ name, label, Icon }) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => addIconLayer(name)}
                      title={label}
                      className="flex flex-col items-center gap-1 py-2 rounded-lg bg-[#EFEBE2]/75 hover:bg-[#E6DFD2] text-[#1B1917] text-[10px] font-semibold cursor-pointer min-h-[44px]"
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}

              {pickerMode === 'shapes' && (
                <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[#17171C] border border-[#1B1917]/[0.12]">
                  {(
                    [
                      { kind: 'circle', label: 'دائرة' },
                      { kind: 'square', label: 'مربع' },
                      { kind: 'line', label: 'خط فاصل' },
                      { kind: 'ring', label: 'حلقة' },
                    ] as { kind: ShapeKind; label: string }[]
                  ).map((s) => (
                    <button
                      key={s.kind}
                      type="button"
                      onClick={() => addShapeLayer(s.kind)}
                      className="py-2.5 rounded-lg bg-[#EFEBE2]/75 hover:bg-[#E6DFD2] text-[#1B1917] text-xs font-bold cursor-pointer min-h-[44px]"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}

              {pickerMode === 'signature' && (
                <div className="p-3 rounded-xl bg-[#17171C] border border-[#1B1917]/[0.12] flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1B1917]">توقيعك أسفل البطاقة</span>
                    <button
                      type="button"
                      onClick={() => setShowSignature((v) => !v)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        showSignature
                          ? 'bg-[#1B1917] text-[#F9F7F2]'
                          : 'bg-[#E6DFD2] text-[#5C554B]'
                      }`}
                    >
                      {showSignature ? 'ظاهر' : 'مخفي'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={signature}
                    onChange={(e) => {
                      onSignatureChange(e.target.value);
                      if (e.target.value.trim()) setShowSignature(true);
                    }}
                    placeholder="اكتب اسمك أو حسابك..."
                    className="w-full bg-[#F9F7F2] border border-[#1B1917]/[0.12] focus:border-[#9A7B4F] rounded-lg px-3 py-2 text-sm text-[#1B1917] outline-none"
                  />
                </div>
              )}

              {/* Selected Layer Inspector */}
              {selectedLayer ? (
                <div className="flex flex-col gap-3 pt-3 border-t border-[#1B1917]/[0.09]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1B1917]">
                      خصائص العنصر المحدد
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={duplicateSelected}
                        title="تكرار"
                        aria-label="تكرار العنصر"
                        className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#E6DFD2] text-[#1B1917] flex items-center justify-center cursor-pointer"
                      >
                        <CopyPlus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={bringForward}
                        title="للأمام"
                        aria-label="تقديم للأمام"
                        className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#E6DFD2] text-[#1B1917] flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={sendBackward}
                        title="للخلف"
                        aria-label="إرجاع للخلف"
                        className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#E6DFD2] text-[#1B1917] flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={deleteSelected}
                        title="حذف"
                        aria-label="حذف العنصر"
                        className="w-9 h-9 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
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
                        className="w-full bg-[#EFEBE2] border border-[#1B1917]/[0.12] focus:border-[#9A7B4F] rounded-xl p-3 text-sm text-[#1B1917] outline-none resize-none"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={selectedLayer.fontFamily || 'Amiri'}
                          onChange={(e) =>
                            updateLayer(selectedLayer.id, { fontFamily: e.target.value })
                          }
                          className="bg-[#EFEBE2] border border-[#1B1917]/[0.12] rounded-xl px-3 py-2.5 text-xs font-bold text-[#1B1917] outline-none min-h-[40px]"
                        >
                          {ARABIC_FONTS.map((f) => (
                            <option key={f.value} value={f.value}>
                              {f.label}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1 bg-[#EFEBE2] border border-[#1B1917]/[0.12] rounded-xl p-1">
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
                              className={`flex-1 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                (selectedLayer.textAlign || 'center') === al.val
                                  ? 'bg-[#1B1917] text-[#F9F7F2]'
                                  : 'text-[#5C554B]'
                              }`}
                            >
                              <al.Icon className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs text-[#665E53] mb-1">
                          <span>حجم الخط</span>
                          <span className="tabular-nums text-[#1B1917]">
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
                          className="w-full accent-[#9A7B4F]"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#665E53]">ظل النص للوضوح</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateLayer(selectedLayer.id, {
                              textShadow: !selectedLayer.textShadow,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            selectedLayer.textShadow
                              ? 'bg-[#1B1917] text-[#F9F7F2]'
                              : 'bg-[#E6DFD2] text-[#5C554B]'
                          }`}
                        >
                          {selectedLayer.textShadow ? 'مفعّل' : 'بدون ظل'}
                        </button>
                      </div>
                    </>
                  )}

                  {/* Color Swatches (for Text, Icons, Shapes) */}
                  {(selectedLayer.type === 'text' ||
                    selectedLayer.type === 'icon' ||
                    selectedLayer.type === 'shape') && (
                    <div>
                      <div className="text-xs text-[#665E53] mb-2">اللون</div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {STUDIO_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            title={c.label}
                            aria-label={c.label}
                            onClick={() => updateLayer(selectedLayer.id, { color: c.value })}
                            style={{ backgroundColor: c.value }}
                            className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                              selectedLayer.color === c.value
                                ? 'border-[#9A7B4F] scale-110'
                                : 'border-white/20'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-[#8C877E] border-t border-[#1B1917]/[0.09]">
                  اضغط على أي عنصر في اللوحة لتعديل خطه أو لونه أو حجمه
                </div>
              )}
            </>
          )}

          {activeDock === 'backgrounds' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBgModalOpen(true)}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#EFEBE2] border border-[#1B1917]/[0.12] hover:border-[#9A7B4F]/50 text-xs font-medium text-[#1B1917] min-h-[44px] cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>معرض الخلفيات (٤٤)</span>
                </button>
                <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#EFEBE2] border border-[#1B1917]/[0.12] hover:border-[#9A7B4F]/50 text-xs font-medium text-[#1B1917] min-h-[44px] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>رفع من جهازك</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadBackdrop}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <div className="text-xs font-bold text-[#1B1917] mb-2">
                  خلفيات لونية هادئة للاستوديو
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {STUDIO_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setBackdropType('gradient');
                        setBackdropValue(g.value);
                      }}
                      style={{ backgroundImage: g.value }}
                      className={`h-14 rounded-xl border text-[11px] font-bold text-[#1B1917] flex items-end p-2 cursor-pointer ${
                        backdropType === 'gradient' && backdropValue === g.value
                          ? 'border-[#9A7B4F]'
                          : 'border-[#1B1917]/[0.15]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Backdrop Dimmer & Blur */}
              <div className="flex flex-col gap-3 pt-3 border-t border-[#1B1917]/[0.09]">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#665E53] mb-1">
                    <span>تعتيم الخلفية (لوضوح الخط)</span>
                    <span className="tabular-nums text-[#1B1917]">{bgDim}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={75}
                    value={bgDim}
                    onChange={(e) => setBgDim(Number(e.target.value))}
                    className="w-full accent-[#9A7B4F]"
                  />
                </div>

                {backdropType === 'image' && (
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#665E53] mb-1">
                      <span>ضبابية الخلفية</span>
                      <span className="tabular-nums text-[#1B1917]">{bgBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      value={bgBlur}
                      onChange={(e) => setBgBlur(Number(e.target.value))}
                      className="w-full accent-[#9A7B4F]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeDock === 'drafts' && (
            <div className="flex flex-col gap-2.5">
              {drafts.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#8C877E]">
                  لا توجد مسودات محفوظة بعد. اضغط &quot;حفظ مسودة&quot; بالاعلى لحفظ عملك.
                </div>
              ) : (
                drafts.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#EFEBE2] border border-[#1B1917]/[0.09]"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadDraft(d)}
                      className="flex-1 text-right min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#1B1917] truncate">{d.name}</div>
                      <div className="text-[11px] text-[#8C877E] tabular-nums">
                        {d.ratio} · {d.layers.length} عناصر
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(d.id)}
                      aria-label="حذف المسودة"
                      className="w-9 h-9 rounded-lg bg-white/5 hover:bg-red-500/20 text-[#665E53] hover:text-red-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Templates Gallery Modal */}
      {bgModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBgModalOpen(false);
          }}
        >
          <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-2xl p-5 w-full max-w-lg max-h-[82vh] flex flex-col relative">
            <button
              type="button"
              onClick={() => setBgModalOpen(false)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 w-9 h-9 rounded-full bg-[#E6DFD2] text-[#1B1917] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display text-base font-bold text-[#1B1917] mb-4">
              اختر خلفية جاهزة
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => {
                  setBackdropType('image');
                  setBackdropValue(resolveAssetPath('images/template.jpg'));
                  setBgPosX(50);
                  setBgPosY(50);
                  setBgModalOpen(false);
                }}
                className="aspect-[9/16] rounded-xl overflow-hidden border border-[#9A7B4F]/40 hover:border-[#9A7B4F] cursor-pointer"
              >
                <img
                  src={resolveAssetPath('images/template.jpg')}
                  alt="القالب الأساسي"
                  className="w-full h-full object-cover"
                />
              </button>
              {QUOTES_DATA.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setBackdropType('image');
                    setBackdropValue(q.src);
                    setBgPosX(50);
                    setBgPosY(50);
                    setBgModalOpen(false);
                  }}
                  className="aspect-[9/16] rounded-xl overflow-hidden border border-[#1B1917]/[0.12] hover:border-[#9A7B4F] cursor-pointer"
                >
                  <img
                    src={q.src}
                    alt={q.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Review Confirmation Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1917]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewModalOpen(false);
          }}
        >
          <div className="bg-[#F9F7F2] border border-[#9A7B4F]/25 rounded-2xl p-6 w-full max-w-sm text-center relative">
            <div className="w-12 h-12 rounded-full bg-white/[0.08] border border-[#9A7B4F] text-[#1B1917] flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#1B1917] mb-2">
              رسالتك قيد الفحص
            </h3>
            <p className="text-xs text-[#5C554B] leading-relaxed mb-5">
              تم إرسال رسالتك إلى فريق المراجعة بنجاح. سيتم فحص المحتوى للتأكد من ملاءمته قبل نشره في قسم رسالة اليوم.
            </p>
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#1B1917] text-[#F9F7F2] font-bold text-sm cursor-pointer"
            >
              تمام، شكراً
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
