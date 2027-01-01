import React, { useMemo, useState } from 'react';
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
  AtSign,
  ChevronsDown,
  ChevronsUp,
  Clock,
  CopyPlus,
  Crown,
  Eraser,
  Eye,
  EyeOff,
  Feather,
  FolderOpen,
  Group,
  Heart,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Loader2,
  Lock,
  Moon,
  Palette,
  Pipette,
  QrCode,
  Quote,
  RotateCcw,
  Search,
  Shapes,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  Upload,
  Wand2,
} from 'lucide-react';
import { ARABIC_FONTS, STUDIO_GRADIENTS } from '../data/quotes';
import {
  COLOR_SWATCHES_EXTENDED,
  ELEGANT_PATTERNS,
  ORNAMENT_CATEGORY_LABELS,
  OrnamentCategory,
  PAPER_TEXTURES,
  RADIAL_BACKDROPS,
  SOCIAL_PLATFORMS,
  SOLID_BACKDROPS,
  STUDIO_ORNAMENTS,
  TEXT_EFFECT_PRESETS,
} from '../data/studioAssets';
import { STUDIO_TEMPLATES } from '../data/studioTemplates';
import {
  CanvasRatio,
  ShapeKind,
  SocialPlatform,
  StudioBackdropType,
  StudioDraft,
  StudioLayer,
  StudioTemplate,
  TemplateCategory,
} from '../types';
import {
  computeAutoFontSize,
  hasArabicDiacritics,
  smartWrapArabicText,
} from '../utils/studioAdvanced';
import { AlignmentKind, getLayerDisplayLabel } from '../utils/studioEngine';
import {
  filterStudioTemplates,
  getTemplateCategoryLabel,
  isMeaningfulUserText,
  TEMPLATE_CATEGORIES,
  TemplateFilterMode,
} from '../utils/templateEngine';
import { StudioOrnamentSvg } from './StudioOrnamentSvg';
import { StudioPlatformIcon } from './StudioPlatformIcon';
import { StudioTemplatePreview } from './StudioTemplatePreview';

export type StudioDockTab =
  | 'templates'
  | 'text'
  | 'fonts'
  | 'backgrounds'
  | 'elements'
  | 'images'
  | 'ornaments'
  | 'layers'
  | 'effects'
  | 'drafts';

export const STUDIO_ICONS: {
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

export interface BackdropControlsState {
  type: StudioBackdropType;
  value: string;
  baseColor: string;
  dim: number;
  blur: number;
  brightness: number;
  contrast: number;
  saturation: number;
  overlayColor: string;
  overlayOpacity: number;
  noise: number;
  vignette: number;
  extractedPalette: string[];
}

interface StudioInspectorPanelProps {
  activeDock: StudioDockTab;
  onChangeDock: (tab: StudioDockTab) => void;
  ratio: CanvasRatio;
  onChangeRatio: (ratio: CanvasRatio) => void;
  artboardWidth: number;
  artboardHeight: number;
  backdrop: BackdropControlsState;
  onUpdateBackdrop: (patch: Partial<BackdropControlsState>) => void;
  onOpenBgModal: () => void;
  onUploadBackdrop: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExtractPalette: () => void;
  isExtractingPalette: boolean;
  layers: StudioLayer[];
  selectedIds: string[];
  selectedLayer: StudioLayer | null;
  canUngroup: boolean;
  onSelectIds: (ids: string[]) => void;
  onUpdateLayer: (id: string, patch: Partial<StudioLayer>, recordHistory?: boolean) => void;
  onAlign: (kind: AlignmentKind) => void;
  onReorder: (layerId: string, direction: 'forward' | 'backward' | 'front' | 'back') => void;
  onToggleLock: (ids: string[]) => void;
  onToggleHide: (ids: string[]) => void;
  onGroup: () => void;
  onUngroup: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddTextLayer: (presetText?: string, fontSize?: number) => void;
  onAddIconLayer: (iconName: string) => void;
  onAddShapeLayer: (kind: ShapeKind) => void;
  onAddOrnamentLayer: (ornamentId: string, label: string) => void;
  onAddQrLayer: (value: string, color: string, bgColor: string) => void;
  onAddHandleLayer: (platform: SocialPlatform, text: string) => void;
  onUpdateQrLayer: (id: string, value: string, color: string, bgColor: string) => void;
  onUploadImageLayer: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveLayerBg: (id: string, mode: 'auto-corners' | 'color', tolerance: number, targetHex?: string) => void;
  onRestoreLayerBg: (id: string) => void;
  bgRemovingId: string | null;
  signature: string;
  showSignature: boolean;
  onSignatureChange: (val: string) => void;
  onToggleSignature: () => void;
  drafts: StudioDraft[];
  activeDraftId: string;
  onLoadDraft: (draft: StudioDraft) => void;
  onDeleteDraft: (id: string) => void;
  onSaveDraftClick: () => void;
  onApplyTemplate: (tpl: StudioTemplate) => void;
  favoriteTemplateIds: string[];
  recentTemplateIds: string[];
  onToggleFavoriteTemplate: (id: string) => void;
  livePreviewTemplates: boolean;
  onToggleLivePreviewTemplates: () => void;
  preserveTemplateText: boolean;
  onTogglePreserveTemplateText: () => void;
  currentMessageText: string;
  onOpenTemplateGallery: () => void;
  onOpenAutoDesign?: () => void;
  onToast: (msg: string) => void;
}

const FONT_WEIGHTS = [
  { value: 300, label: 'خفيف' },
  { value: 400, label: 'عادي' },
  { value: 600, label: 'متوسط' },
  { value: 700, label: 'عريض' },
  { value: 800, label: 'ثقيل' },
];

const TEXT_CONTAINER_COLORS = [
  { value: 'transparent', label: 'بدون' },
  { value: 'rgba(252, 251, 248, 0.90)', label: 'عاجي' },
  { value: 'rgba(232, 222, 201, 0.85)', label: 'رملي' },
  { value: 'rgba(218, 226, 214, 0.85)', label: 'زيتوني' },
  { value: 'rgba(24, 21, 18, 0.78)', label: 'فحمي' },
  { value: 'rgba(154, 123, 79, 0.25)', label: 'برونزي' },
];

const TABS: {
  id: StudioDockTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'templates', label: 'القوالب', Icon: LayoutTemplate },
  { id: 'text', label: 'النصوص', Icon: Type },
  { id: 'fonts', label: 'الخطوط', Icon: Feather },
  { id: 'backgrounds', label: 'الخلفيات', Icon: Palette },
  { id: 'elements', label: 'العناصر', Icon: Shapes },
  { id: 'images', label: 'الصور', Icon: ImageIcon },
  { id: 'ornaments', label: 'الزخارف', Icon: Sparkles },
  { id: 'layers', label: 'الطبقات', Icon: Layers },
  { id: 'effects', label: 'التأثيرات', Icon: Wand2 },
  { id: 'drafts', label: 'تصاميمي', Icon: FolderOpen },
];

export const StudioInspectorPanel: React.FC<StudioInspectorPanelProps> = ({
  activeDock,
  onChangeDock,
  ratio,
  onChangeRatio,
  artboardWidth,
  artboardHeight,
  backdrop,
  onUpdateBackdrop,
  onOpenBgModal,
  onUploadBackdrop,
  onExtractPalette,
  isExtractingPalette,
  layers,
  selectedIds,
  selectedLayer,
  canUngroup,
  onSelectIds,
  onUpdateLayer,
  onAlign,
  onReorder,
  onToggleLock,
  onToggleHide,
  onGroup,
  onUngroup,
  onDuplicate,
  onDelete,
  onAddTextLayer,
  onAddIconLayer,
  onAddShapeLayer,
  onAddOrnamentLayer,
  onAddQrLayer,
  onAddHandleLayer,
  onUpdateQrLayer,
  onUploadImageLayer,
  onRemoveLayerBg,
  onRestoreLayerBg,
  bgRemovingId,
  signature,
  showSignature,
  onSignatureChange,
  onToggleSignature,
  drafts,
  activeDraftId,
  onLoadDraft,
  onDeleteDraft,
  onSaveDraftClick,
  onApplyTemplate,
  favoriteTemplateIds,
  recentTemplateIds,
  onToggleFavoriteTemplate,
  livePreviewTemplates,
  onToggleLivePreviewTemplates,
  preserveTemplateText,
  onTogglePreserveTemplateText,
  currentMessageText,
  onOpenTemplateGallery,
  onOpenAutoDesign,
  onToast,
}) => {
  const [bgSection, setBgSection] = useState<'solid' | 'linear' | 'radial' | 'texture' | 'pattern' | 'photo'>('solid');
  const [ornamentCat, setOrnamentCat] = useState<'all' | OrnamentCategory>('all');
  const [qrInput, setQrInput] = useState('https://risala.app');
  const [handlePlatform, setHandlePlatform] = useState<SocialPlatform>('instagram');
  const [handleInput, setHandleInput] = useState('@risala.app');
  const [bgRemoveTolerance, setBgRemoveTolerance] = useState(42);
  const [bgRemoveMode, setBgRemoveMode] = useState<'auto-corners' | 'color'>('auto-corners');
  const [bgRemoveHex, setBgRemoveHex] = useState('#FFFFFF');
  const [tplQuery, setTplQuery] = useState('');
  const [tplMode, setTplMode] = useState<TemplateFilterMode>('all');
  const [tplCategory, setTplCategory] = useState<'all' | TemplateCategory>('all');

  const favTemplateSet = useMemo(() => new Set(favoriteTemplateIds), [favoriteTemplateIds]);
  const hasUserPreviewText = isMeaningfulUserText(currentMessageText);
  const filteredTemplates = useMemo(
    () =>
      filterStudioTemplates(STUDIO_TEMPLATES, {
        query: tplQuery,
        category: tplCategory,
        mode: tplMode,
        favoriteIds: favoriteTemplateIds,
        recentIds: recentTemplateIds,
      }),
    [tplQuery, tplCategory, tplMode, favoriteTemplateIds, recentTemplateIds]
  );

  const sortedLayersTopDown = useMemo(
    () => [...layers].sort((a, b) => b.zIndex - a.zIndex),
    [layers]
  );

  const combinedSwatches = useMemo(() => {
    const ext = backdrop.extractedPalette
      .filter(Boolean)
      .map((c, idx) => ({ value: c, label: `مستخرج ${idx + 1}` }));
    return { extracted: ext, base: COLOR_SWATCHES_EXTENDED };
  }, [backdrop.extractedPalette]);

  const filteredOrnaments = useMemo(
    () =>
      ornamentCat === 'all'
        ? STUDIO_ORNAMENTS
        : STUDIO_ORNAMENTS.filter((o) => o.category === ornamentCat),
    [ornamentCat]
  );

  const applyColorToActive = (hex: string) => {
    if (!selectedLayer) {
      onToast('اختر عنصراً من اللوحة لتلوينه');
      return;
    }
    if (selectedLayer.type === 'qr') {
      onUpdateQrLayer(
        selectedLayer.id,
        selectedLayer.qrValue || 'https://risala.app',
        hex,
        selectedLayer.qrBgColor || '#FCFBF8'
      );
    } else {
      onUpdateLayer(selectedLayer.id, { color: hex });
    }
  };

  const handleAutoFitText = () => {
    if (!selectedLayer || selectedLayer.type !== 'text') return;
    const text = selectedLayer.text || '';
    const lineHeight = selectedLayer.lineHeight ?? 1.7;
    const fitted = computeAutoFontSize(
      text,
      Math.max(180, artboardWidth - 78),
      Math.min(250, Math.round(artboardHeight * 0.44)),
      { lineHeight, minSize: 16, maxSize: 36 }
    );
    onUpdateLayer(selectedLayer.id, {
      fontSize: fitted,
      autoFit: true,
      ...(hasArabicDiacritics(text) && lineHeight < 1.85 ? { lineHeight: 1.85, diacriticSafe: true } : {}),
    });
    onToast(`تمت ملاءمة حجم الخط تلقائياً (${fitted}px)`);
  };

  const handleSmartWrapText = () => {
    if (!selectedLayer || selectedLayer.type !== 'text') return;
    const wrapped = smartWrapArabicText(selectedLayer.text || '', 26);
    onUpdateLayer(selectedLayer.id, { text: wrapped, smartWrap: true });
    onToast('تم توزيع السطور العربية بتوازن');
  };

  const renderSwatchStrip = (onPick: (hex: string) => void, activeColor?: string) => (
    <div className="flex flex-col gap-1.5">
      {combinedSwatches.extracted.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[9px] text-brass-text font-semibold">من الخلفية:</span>
          {combinedSwatches.extracted.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.value}
              aria-label={c.label}
              onClick={() => onPick(c.value)}
              style={{ backgroundColor: c.value }}
              className={`w-5 h-5 rounded-full border cursor-pointer ${
                activeColor === c.value ? 'border-brass scale-110 ring-1 ring-brass' : 'border-line-strong/50'
              }`}
            />
          ))}
        </div>
      )}
      <div className="flex items-center gap-1.5 flex-wrap">
        {combinedSwatches.base.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            aria-label={c.label}
            onClick={() => onPick(c.value)}
            style={{ backgroundColor: c.value }}
            className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
              activeColor === c.value
                ? 'border-brass scale-110 ring-1 ring-brass/40'
                : 'border-line-strong/40'
            }`}
          />
        ))}
        <label
          title="اختيار لون مخصص"
          className="w-6 h-6 rounded-full border border-dashed border-brass/70 bg-canvas flex items-center justify-center cursor-pointer overflow-hidden"
        >
          <Pipette className="w-3 h-3 text-brass-text" />
          <input
            type="color"
            value={activeColor && activeColor.startsWith('#') ? activeColor : '#9A7B4F'}
            onChange={(e) => onPick(e.target.value)}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );

  return (
    <aside className="shrink-0 w-full lg:w-[376px] bg-ivory border-t lg:border-t-0 lg:border-r border-line flex flex-col lg:flex-row max-h-[39dvh] lg:max-h-none lg:h-full overflow-hidden">
      {/* 10-Tab Tool Rail (Vertical on Desktop, Horizontal Scroll on Mobile) */}
      <nav
        aria-label="أدوات الاستوديو"
        className="shrink-0 flex flex-row lg:flex-col gap-0.5 p-1.5 bg-canvas/75 border-b lg:border-b-0 lg:border-l border-line overflow-x-auto lg:overflow-y-auto no-scrollbar lg:w-[74px]"
      >
        {TABS.map((tab) => {
          const active = activeDock === tab.id;
          const badge =
            tab.id === 'layers' && layers.length > 0
              ? layers.length
              : tab.id === 'drafts' && drafts.length > 0
              ? drafts.length
              : undefined;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeDock(tab.id)}
              aria-current={active ? 'true' : undefined}
              className={`relative shrink-0 min-w-[58px] lg:min-w-0 lg:w-full flex flex-col items-center justify-center gap-0.5 py-1.5 lg:py-2 px-1 rounded-lg text-[10px] font-ui font-semibold cursor-pointer transition-colors ${
                active
                  ? 'bg-cta-bg text-cta-fg'
                  : 'text-ink-2 hover:bg-ivory hover:text-ink'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <tab.Icon className="w-4 h-4" />
                {typeof badge === 'number' && (
                  <span
                    className={`absolute -top-1.5 -left-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8px] font-bold tabular-nums flex items-center justify-center ${
                      active ? 'bg-ivory text-ink' : 'bg-brass text-ivory'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Tool Drawer Content */}
      <div className="flex-1 min-w-0 overflow-y-auto p-3.5 flex flex-col gap-3.5">
        {/* 1. القوالب */}
        {activeDock === 'templates' && (
          <div className="flex flex-col gap-2.5">
            {onOpenAutoDesign && (
              <button
                type="button"
                onClick={onOpenAutoDesign}
                className="w-full h-9 rounded-lg bg-ivory hover:bg-canvas border border-brass/70 text-brass-text text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>صمّم لي — توليد 6 تصاميم</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTemplateGallery}
              className="w-full h-9 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>تصفح المعرض الكامل ({STUDIO_TEMPLATES.length})</span>
            </button>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={tplQuery}
                onChange={(e) => setTplQuery(e.target.value)}
                placeholder="ابحث عن قالب أو فئة..."
                dir="rtl"
                className="ds-input w-full h-8 pr-8 pl-2.5 text-[11px]"
              />
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-canvas rounded-lg border border-line">
              {(
                [
                  { id: 'all', label: `الكل (${STUDIO_TEMPLATES.length})` },
                  { id: 'favorites', label: `المفضلة (${favoriteTemplateIds.length})` },
                  { id: 'recent', label: `الأخيرة (${recentTemplateIds.length})` },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTplMode(m.id)}
                  className={`h-7 rounded-md text-[10px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    tplMode === m.id ? 'bg-cta-bg text-cta-fg' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {m.id === 'recent' ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {m.label}
                    </span>
                  ) : (
                    m.label
                  )}
                </button>
              ))}
            </div>

            {/* Category dropdown (all 25 categories) */}
            <select
              aria-label="تصفية حسب الفئة"
              value={tplCategory}
              onChange={(e) => setTplCategory(e.target.value as 'all' | TemplateCategory)}
              className="ds-input w-full h-8 px-2.5 text-[11px] font-medium cursor-pointer"
              dir="rtl"
            >
              <option value="all">جميع الفئات (25)</option>
              {TEMPLATE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>

            {/* Live Preview & Preserve Text Toggles */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={livePreviewTemplates}
                onClick={onToggleLivePreviewTemplates}
                className={`h-7 px-2 rounded-lg border text-[10px] font-semibold cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                  livePreviewTemplates
                    ? 'bg-canvas text-brass-text border-brass/70'
                    : 'bg-canvas text-ink-muted border-line hover:border-brass/50'
                }`}
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>معاينة برسالتي</span>
              </button>
              <button
                type="button"
                aria-pressed={preserveTemplateText}
                onClick={onTogglePreserveTemplateText}
                className={`h-7 px-2 rounded-lg border text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                  preserveTemplateText
                    ? 'bg-canvas text-brass-text border-brass/70'
                    : 'bg-canvas text-ink-muted border-line hover:border-brass/50'
                }`}
              >
                حفظ نصّي: {preserveTemplateText ? 'نعم' : 'لا'}
              </button>
            </div>

            {/* Filtered Grid */}
            {filteredTemplates.length === 0 ? (
              <div className="py-6 text-center text-[11px] text-ink-muted border border-dashed border-line rounded-xl flex flex-col items-center gap-1.5">
                <span>لا توجد قوالب مطابقة لبحثك.</span>
                <button
                  type="button"
                  onClick={() => {
                    setTplQuery('');
                    setTplMode('all');
                    setTplCategory('all');
                  }}
                  className="text-brass-text font-semibold underline cursor-pointer"
                >
                  عرض جميع القوالب
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredTemplates.slice(0, 24).map((tpl) => {
                  const isFav = favTemplateSet.has(tpl.id);
                  return (
                    <div
                      key={tpl.id}
                      className="group rounded-xl overflow-hidden border border-line hover:border-brass transition-colors bg-canvas flex flex-col"
                    >
                      <div className="relative h-28 w-full overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onApplyTemplate(tpl)}
                          aria-label={`تطبيق قالب ${tpl.name}`}
                          className="absolute inset-0 w-full h-full cursor-pointer"
                        >
                          <StudioTemplatePreview
                            template={tpl}
                            previewText={
                              livePreviewTemplates && hasUserPreviewText
                                ? currentMessageText
                                : undefined
                            }
                            fitMode="cover-frame"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavoriteTemplate(tpl.id)}
                          aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                          aria-pressed={isFav}
                          className={`absolute top-1.5 left-1.5 w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer backdrop-blur-xs shadow-xs ${
                            isFav
                              ? 'bg-[#FCFBF8] border-[#A58A5D] text-[#8B6B3E]'
                              : 'bg-[#1B1917]/72 border-[#FCFBF8]/35 text-[#FCFBF8]'
                          }`}
                        >
                          <Heart className="w-3 h-3" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                        <span className="pointer-events-none absolute top-1.5 right-1.5 px-1 py-0.5 rounded bg-[#1B1917]/78 text-[#FCFBF8] text-[8px] font-bold tabular-nums">
                          {tpl.ratio.replace('/', ':')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApplyTemplate(tpl)}
                        className="p-2 bg-ivory border-t border-line text-right cursor-pointer"
                      >
                        <div className="text-[10px] font-bold text-ink truncate">
                          {tpl.name}
                        </div>
                        <div className="text-[9px] text-ink-muted truncate">
                          {getTemplateCategoryLabel(tpl.category)}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {filteredTemplates.length > 24 && (
              <button
                type="button"
                onClick={onOpenTemplateGallery}
                className="w-full py-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-[11px] font-semibold text-brass-text cursor-pointer"
              >
                عرض الكل ({filteredTemplates.length} قالب)
              </button>
            )}
          </div>
        )}

        {/* 2. النصوص */}
        {activeDock === 'text' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onAddTextLayer('عنوان رئيسي', 34)}
                className="py-2 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer"
              >
                + عنوان
              </button>
              <button
                type="button"
                onClick={() => onAddTextLayer('اكتب رسالتك هنا...', 24)}
                className="py-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink text-[11px] font-semibold cursor-pointer"
              >
                + نص
              </button>
              <button
                type="button"
                onClick={() => onAddTextLayer('المصدر · رسالة اليوم', 15)}
                className="py-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink text-[11px] font-semibold cursor-pointer"
              >
                + مصدر
              </button>
            </div>

            {selectedLayer?.type === 'text' ? (
              <>
                <textarea
                  rows={3}
                  value={
                    selectedLayer.text === 'اكتب رسالتك هنا...' ? '' : selectedLayer.text || ''
                  }
                  onChange={(e) =>
                    onUpdateLayer(
                      selectedLayer.id,
                      { text: e.target.value || 'اكتب رسالتك هنا...' },
                      false
                    )
                  }
                  placeholder="اكتب رسالتك العربية مع التشكيل..."
                  className="ds-input w-full p-2.5 text-xs leading-relaxed resize-none"
                  dir="rtl"
                />

                {/* Smart Arabic Helpers */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleAutoFitText}
                    className="py-1.5 px-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    ملاءمة الحجم تلقائياً
                  </button>
                  <button
                    type="button"
                    onClick={handleSmartWrapText}
                    className="py-1.5 px-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-[10px] font-semibold text-ink cursor-pointer"
                  >
                    توزيع سطور ذكي
                  </button>
                </div>

                {/* Alignment + Diacritics */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-0.5 bg-canvas border border-line rounded-lg p-0.5">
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
                        onClick={() => onUpdateLayer(selectedLayer.id, { textAlign: al.val })}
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
                  <button
                    type="button"
                    onClick={() => {
                      const next = !(selectedLayer.diacriticSafe ?? false);
                      onUpdateLayer(selectedLayer.id, {
                        diacriticSafe: next,
                        lineHeight: next ? Math.max(1.9, selectedLayer.lineHeight ?? 1.7) : 1.65,
                        letterSpacing: 0,
                      });
                    }}
                    className={`h-8 px-2.5 rounded-lg border text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                      selectedLayer.diacriticSafe
                        ? 'bg-cta-bg text-cta-fg border-cta-bg'
                        : 'bg-canvas text-ink border-line hover:border-brass/60'
                    }`}
                  >
                    حماية التشكيل
                  </button>
                </div>

                {/* Sliders: size, line height, opacity, rotation */}
                <div className="flex flex-col gap-2.5 pt-2 border-t border-line">
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>حجم الخط</span>
                      <span className="tabular-nums font-semibold text-ink">
                        {selectedLayer.fontSize || 28}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={64}
                      value={selectedLayer.fontSize || 28}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)
                      }
                      className="w-full accent-brass"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                        <span>تباعد الأسطر</span>
                        <span className="tabular-nums font-semibold text-ink">
                          {(selectedLayer.lineHeight ?? 1.65).toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1.1}
                        max={2.6}
                        step={0.1}
                        value={selectedLayer.lineHeight ?? 1.65}
                        onChange={(e) =>
                          onUpdateLayer(
                            selectedLayer.id,
                            { lineHeight: Number(e.target.value) },
                            false
                          )
                        }
                        className="w-full accent-brass"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                        <span>الشفافية</span>
                        <span className="tabular-nums font-semibold text-ink">
                          {Math.round((selectedLayer.opacity ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                        onChange={(e) =>
                          onUpdateLayer(
                            selectedLayer.id,
                            { opacity: Number(e.target.value) / 100 },
                            false
                          )
                        }
                        className="w-full accent-brass"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>تدوير النص</span>
                      <span className="tabular-nums font-semibold text-ink">
                        {selectedLayer.rotation}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedLayer.rotation}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { rotation: Number(e.target.value) }, false)
                      }
                      className="w-full accent-brass"
                    />
                  </div>
                </div>

                {/* Color */}
                <div className="pt-2 border-t border-line">
                  <div className="text-[11px] font-semibold text-ink mb-1.5">لون النص</div>
                  {renderSwatchStrip(
                    (hex) => onUpdateLayer(selectedLayer.id, { color: hex }),
                    selectedLayer.color
                  )}
                </div>

                {/* Text container background */}
                <div className="pt-2 border-t border-line flex flex-col gap-2">
                  <div className="text-[11px] font-semibold text-ink">خلفية وحاوية النص</div>
                  <div className="grid grid-cols-6 gap-1">
                    {TEXT_CONTAINER_COLORS.map((tc) => (
                      <button
                        key={tc.value}
                        type="button"
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, {
                            textBgColor: tc.value,
                            textBgPaddingX: selectedLayer.textBgPaddingX ?? 14,
                            textBgPaddingY: selectedLayer.textBgPaddingY ?? 10,
                            textBgRadius: selectedLayer.textBgRadius ?? 12,
                          })
                        }
                        className={`py-1.5 rounded-md border text-[9px] font-semibold cursor-pointer ${
                          (selectedLayer.textBgColor || 'transparent') === tc.value
                            ? 'bg-cta-bg text-cta-fg border-cta-bg'
                            : 'bg-canvas text-ink-2 border-line'
                        }`}
                      >
                        {tc.label}
                      </button>
                    ))}
                  </div>
                  {selectedLayer.textBgColor && selectedLayer.textBgColor !== 'transparent' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                          <span>استدارة الزوايا</span>
                          <span className="tabular-nums text-ink">
                            {selectedLayer.textBgRadius ?? 12}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={36}
                          value={selectedLayer.textBgRadius ?? 12}
                          onChange={(e) =>
                            onUpdateLayer(
                              selectedLayer.id,
                              { textBgRadius: Number(e.target.value) },
                              false
                            )
                          }
                          className="w-full accent-brass"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                          <span>الهوامش الداخلية</span>
                          <span className="tabular-nums text-ink">
                            {selectedLayer.textBgPaddingX ?? 14}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={32}
                          value={selectedLayer.textBgPaddingX ?? 14}
                          onChange={(e) =>
                            onUpdateLayer(
                              selectedLayer.id,
                              {
                                textBgPaddingX: Number(e.target.value),
                                textBgPaddingY: Math.round(Number(e.target.value) * 0.72),
                              },
                              false
                            )
                          }
                          className="w-full accent-brass"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Align inside canvas */}
                <div className="pt-2 border-t border-line">
                  <div className="text-[11px] font-semibold text-ink mb-1.5">المحاذاة داخل اللوحة</div>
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
                        onClick={() => onAlign(al.kind)}
                        title={al.label}
                        aria-label={al.label}
                        className="h-7 rounded-md bg-canvas border border-line hover:border-brass/65 text-ink flex items-center justify-center cursor-pointer"
                      >
                        <al.Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-xs text-ink-faint border border-dashed border-line rounded-xl">
                اختر عنصر نص من اللوحة أو أضف نصاً جديداً من الأزرار أعلاه.
              </div>
            )}
          </div>
        )}

        {/* 3. الخطوط */}
        {activeDock === 'fonts' && (
          <div className="flex flex-col gap-3">
            <div className="text-[11px] text-ink-soft leading-relaxed">
              تُحفظ تباعدات الحروف عند <strong className="text-ink">0px</strong> لضمان بقاء الحروف العربية متّصلة وسليمة مع التشكيل.
            </div>

            {selectedLayer?.type === 'text' && (
              <div>
                <div className="text-[11px] font-semibold text-ink mb-1.5">وزن الخط</div>
                <div className="grid grid-cols-5 gap-1">
                  {FONT_WEIGHTS.map((w) => (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => onUpdateLayer(selectedLayer.id, { fontWeight: w.value })}
                      className={`py-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                        (selectedLayer.fontWeight ?? 700) === w.value
                          ? 'bg-cta-bg text-cta-fg border-cta-bg'
                          : 'bg-canvas text-ink-2 border-line hover:border-brass/50'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              {ARABIC_FONTS.map((f) => {
                const active = selectedLayer?.type === 'text' && selectedLayer.fontFamily === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => {
                      if (selectedLayer?.type === 'text') {
                        onUpdateLayer(selectedLayer.id, { fontFamily: f.value, letterSpacing: 0 });
                      } else {
                        const firstText = layers.find((l) => l.type === 'text');
                        if (firstText) {
                          onSelectIds([firstText.id]);
                          onUpdateLayer(firstText.id, { fontFamily: f.value, letterSpacing: 0 });
                        } else {
                          onToast('أضف نصاً أولاً لتطبيق الخط');
                        }
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-right cursor-pointer transition-colors ${
                      active
                        ? 'bg-canvas border-brass ring-1 ring-brass/30'
                        : 'bg-canvas/55 border-line hover:border-brass/50'
                    }`}
                  >
                    <span
                      style={{ fontFamily: f.value }}
                      className="text-base font-bold text-ink truncate"
                    >
                      رسالةٌ طيبة
                    </span>
                    <span className="text-[10px] text-ink-muted shrink-0">{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. الخلفيات */}
        {activeDock === 'backgrounds' && (
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-[11px] font-semibold text-ink mb-1.5">أبعاد اللوحة</div>
              <div className="grid grid-cols-4 gap-1 p-1 bg-canvas rounded-lg border border-line">
                {(['9/16', '4/5', '1/1', '16/9'] as CanvasRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onChangeRatio(r)}
                    className={`py-1 rounded-md text-[11px] font-bold tabular-nums cursor-pointer ${
                      ratio === r ? 'bg-cta-bg text-cta-fg' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {r.replace('/', ':')}
                  </button>
                ))}
              </div>
            </div>

            {/* Category sub-switcher */}
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'solid', label: 'لون موحّد' },
                  { id: 'linear', label: 'تدرّج خطي' },
                  { id: 'radial', label: 'تدرّج دائري' },
                  { id: 'texture', label: 'ملمس ورق' },
                  { id: 'pattern', label: 'أنماط' },
                  { id: 'photo', label: 'صور ورفع' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setBgSection(s.id)}
                  className={`py-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                    bgSection === s.id
                      ? 'bg-cta-bg text-cta-fg border-cta-bg'
                      : 'bg-canvas text-ink-2 border-line hover:border-brass/50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {bgSection === 'solid' && (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {SOLID_BACKDROPS.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() =>
                        onUpdateBackdrop({
                          type: 'solid',
                          value: s.value,
                          baseColor: s.value,
                          dim: 0,
                          overlayOpacity: 0,
                        })
                      }
                      style={{ backgroundColor: s.value }}
                      title={s.label}
                      className={`h-10 rounded-lg border cursor-pointer ${
                        backdrop.type === 'solid' && backdrop.value === s.value
                          ? 'border-brass ring-2 ring-brass/40'
                          : 'border-line-strong/60'
                      }`}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-canvas border border-line text-[11px] font-semibold text-ink cursor-pointer">
                  <span>لون خلفية مخصص</span>
                  <input
                    type="color"
                    value={backdrop.baseColor || '#FCFBF8'}
                    onChange={(e) =>
                      onUpdateBackdrop({
                        type: 'solid',
                        value: e.target.value,
                        baseColor: e.target.value,
                        dim: 0,
                      })
                    }
                    className="w-7 h-6 rounded border-0 cursor-pointer"
                  />
                </label>
              </div>
            )}

            {bgSection === 'linear' && (
              <div className="grid grid-cols-2 gap-1.5">
                {STUDIO_GRADIENTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      onUpdateBackdrop({
                        type: 'gradient',
                        value: g.value,
                        dim: 0,
                        overlayOpacity: 0,
                      })
                    }
                    style={{
                      backgroundImage: g.value,
                      color: g.recommendedTextColor || '#1B1917',
                    }}
                    className={`h-12 rounded-lg border text-[10px] font-bold flex items-end p-1.5 cursor-pointer ${
                      backdrop.type === 'gradient' && backdrop.value === g.value
                        ? 'border-brass ring-1 ring-brass'
                        : 'border-line-strong'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}

            {bgSection === 'radial' && (
              <div className="grid grid-cols-2 gap-1.5">
                {RADIAL_BACKDROPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      onUpdateBackdrop({
                        type: 'radial',
                        value: g.value,
                        dim: 0,
                        overlayOpacity: 0,
                      })
                    }
                    style={{
                      backgroundImage: g.value,
                      color: g.recommendedTextColor,
                    }}
                    className={`h-12 rounded-lg border text-[10px] font-bold flex items-end p-1.5 cursor-pointer ${
                      backdrop.type === 'radial' && backdrop.value === g.value
                        ? 'border-brass ring-1 ring-brass'
                        : 'border-line-strong'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}

            {bgSection === 'texture' && (
              <div className="grid grid-cols-2 gap-1.5">
                {PAPER_TEXTURES.map((tex) => (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() =>
                      onUpdateBackdrop({
                        type: 'texture',
                        value: tex.id,
                        baseColor: tex.baseColor,
                        dim: 0,
                        overlayOpacity: 0,
                      })
                    }
                    style={{
                      backgroundColor: tex.baseColor,
                      backgroundImage: tex.cssBackgroundImage,
                      backgroundSize: tex.backgroundSize,
                      color: tex.recommendedTextColor,
                    }}
                    className={`h-14 rounded-lg border text-[10px] font-bold flex items-end p-1.5 cursor-pointer ${
                      backdrop.type === 'texture' && backdrop.value === tex.id
                        ? 'border-brass ring-1 ring-brass'
                        : 'border-line-strong'
                    }`}
                  >
                    {tex.label}
                  </button>
                ))}
              </div>
            )}

            {bgSection === 'pattern' && (
              <div className="grid grid-cols-2 gap-1.5">
                {ELEGANT_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() =>
                      onUpdateBackdrop({
                        type: 'pattern',
                        value: pat.id,
                        baseColor: pat.baseColor,
                        dim: 0,
                        overlayOpacity: 0,
                      })
                    }
                    style={{
                      backgroundColor: pat.baseColor,
                      backgroundImage: pat.cssBackgroundImage,
                      backgroundSize: pat.backgroundSize,
                      color: pat.recommendedTextColor,
                    }}
                    className={`h-14 rounded-lg border text-[10px] font-bold flex items-end p-1.5 cursor-pointer ${
                      backdrop.type === 'pattern' && backdrop.value === pat.id
                        ? 'border-brass ring-1 ring-brass'
                        : 'border-line-strong'
                    }`}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>
            )}

            {bgSection === 'photo' && (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onOpenBgModal}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-canvas border border-line hover:border-brass/60 text-xs font-medium text-ink cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-brass-text" />
                    <span>معرض الخلفيات</span>
                  </button>
                  <label className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-canvas border border-line hover:border-brass/60 text-xs font-medium text-ink cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-brass-text" />
                    <span>رفع صورة</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={onUploadBackdrop}
                      className="hidden"
                    />
                  </label>
                </div>
                {backdrop.type === 'image' && (
                  <button
                    type="button"
                    disabled={isExtractingPalette}
                    onClick={onExtractPalette}
                    className="w-full py-2 px-3 rounded-lg bg-canvas border border-brass/50 text-xs font-semibold text-brass-text flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isExtractingPalette ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Pipette className="w-3.5 h-3.5" />
                    )}
                    <span>استخراج ألوان تلقائي من الصورة</span>
                  </button>
                )}
              </div>
            )}

            {backdrop.extractedPalette.length > 0 && (
              <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold text-ink">
                  الألوان المستخرجة (اضغط لتطبيقها على العنصر المحدد)
                </span>
                <div className="flex items-center gap-1.5">
                  {backdrop.extractedPalette.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => applyColorToActive(hex)}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      className="flex-1 h-7 rounded-md border border-line-strong/40 cursor-pointer"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Live Backdrop Image Adjustments & Overlay */}
            <div className="flex flex-col gap-2 pt-2.5 border-t border-line">
              <div className="text-[11px] font-semibold text-ink">تعديلات وطبقة تلوين الخلفية</div>
              <div>
                <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                  <span>تعتيم / تلوين طبقة علوية</span>
                  <span className="tabular-nums text-ink">{backdrop.overlayOpacity}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={backdrop.overlayOpacity}
                    onChange={(e) =>
                      onUpdateBackdrop({
                        overlayOpacity: Number(e.target.value),
                        dim: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-brass"
                  />
                  <input
                    type="color"
                    value={backdrop.overlayColor}
                    onChange={(e) => onUpdateBackdrop({ overlayColor: e.target.value })}
                    title="لون الطبقة العلوية"
                    className="w-6 h-5 rounded border border-line cursor-pointer"
                  />
                </div>
              </div>

              {backdrop.type === 'image' && (
                <>
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>ضبابية الخلفية</span>
                      <span className="tabular-nums text-ink">{backdrop.blur}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={backdrop.blur}
                      onChange={(e) => onUpdateBackdrop({ blur: Number(e.target.value) })}
                      className="w-full accent-brass"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <div className="flex justify-between text-[9px] text-ink-2 mb-0.5">
                        <span>سطوع</span>
                        <span className="tabular-nums">{backdrop.brightness}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={backdrop.brightness}
                        onChange={(e) => onUpdateBackdrop({ brightness: Number(e.target.value) })}
                        className="w-full accent-brass"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[9px] text-ink-2 mb-0.5">
                        <span>تباين</span>
                        <span className="tabular-nums">{backdrop.contrast}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={backdrop.contrast}
                        onChange={(e) => onUpdateBackdrop({ contrast: Number(e.target.value) })}
                        className="w-full accent-brass"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[9px] text-ink-2 mb-0.5">
                        <span>تشبّع</span>
                        <span className="tabular-nums">{backdrop.saturation}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        value={backdrop.saturation}
                        onChange={(e) => onUpdateBackdrop({ saturation: Number(e.target.value) })}
                        className="w-full accent-brass"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                  <span>نسيج حبيبي (Noise)</span>
                  <span className="tabular-nums text-ink">{backdrop.noise}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  value={backdrop.noise}
                  onChange={(e) => onUpdateBackdrop({ noise: Number(e.target.value) })}
                  className="w-full accent-brass"
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. العناصر */}
        {activeDock === 'elements' && (
          <div className="flex flex-col gap-3">
            {/* Shapes */}
            <div>
              <div className="text-[11px] font-semibold text-ink mb-1.5">أشكال هندسية</div>
              <div className="grid grid-cols-4 gap-1.5">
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
                    onClick={() => onAddShapeLayer(s.kind)}
                    className="py-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-[11px] font-semibold text-ink cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Minimal icons */}
            <div>
              <div className="text-[11px] font-semibold text-ink mb-1.5">أيقونات هادئة</div>
              <div className="grid grid-cols-4 gap-1.5">
                {STUDIO_ICONS.map(({ name, label, Icon }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onAddIconLayer(name)}
                    className="flex flex-col items-center gap-1 py-2 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink text-[10px] font-semibold cursor-pointer"
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Personal signature */}
            <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-ink">توقيعك الشخصي</span>
                <button
                  type="button"
                  onClick={onToggleSignature}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                    showSignature ? 'bg-cta-bg text-cta-fg' : 'bg-ivory border border-line text-ink-2'
                  }`}
                >
                  {showSignature ? 'ظاهر' : 'مخفي'}
                </button>
              </div>
              <input
                type="text"
                value={signature}
                onChange={(e) => onSignatureChange(e.target.value)}
                placeholder="اكتب اسمك أو شعارك..."
                className="ds-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            {/* Social media handle badge */}
            <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                <AtSign className="w-3.5 h-3.5 text-brass-text" />
                <span>معرّف حساب تواصل اجتماعي</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {SOCIAL_PLATFORMS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setHandlePlatform(p.id)}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-md border text-[9px] font-semibold cursor-pointer ${
                      handlePlatform === p.id
                        ? 'bg-cta-bg text-cta-fg border-cta-bg'
                        : 'bg-ivory text-ink-2 border-line'
                    }`}
                  >
                    <StudioPlatformIcon platform={p.id} size={11} />
                    <span className="truncate">{p.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  dir="ltr"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="@username"
                  className="ds-input flex-1 px-2.5 py-1.5 text-xs text-left"
                />
                <button
                  type="button"
                  onClick={() => onAddHandleLayer(handlePlatform, handleInput.trim() || '@risala')}
                  className="px-3 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer shrink-0"
                >
                  إضافة
                </button>
              </div>
            </div>

            {/* Real Scannable QR Code */}
            <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                <QrCode className="w-3.5 h-3.5 text-brass-text" />
                <span>رمز QR حقيقي قابل للمسح</span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  dir="ltr"
                  value={selectedLayer?.type === 'qr' ? selectedLayer.qrValue || '' : qrInput}
                  onChange={(e) => {
                    if (selectedLayer?.type === 'qr') {
                      onUpdateQrLayer(
                        selectedLayer.id,
                        e.target.value,
                        selectedLayer.color || '#1B1917',
                        selectedLayer.qrBgColor || '#FCFBF8'
                      );
                    } else {
                      setQrInput(e.target.value);
                    }
                  }}
                  placeholder="https://..."
                  className="ds-input flex-1 px-2.5 py-1.5 text-xs text-left"
                />
                {selectedLayer?.type !== 'qr' && (
                  <button
                    type="button"
                    onClick={() => onAddQrLayer(qrInput, '#1B1917', '#FCFBF8')}
                    className="px-3 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold cursor-pointer shrink-0"
                  >
                    توليد
                  </button>
                )}
              </div>
            </div>

            {/* Color for selected shape/icon/handle/qr */}
            {selectedLayer && selectedLayer.type !== 'image' && selectedLayer.type !== 'text' && (
              <div className="pt-2 border-t border-line">
                <div className="text-[11px] font-semibold text-ink mb-1.5">لون العنصر المحدد</div>
                {renderSwatchStrip(applyColorToActive, selectedLayer.color)}
              </div>
            )}
          </div>
        )}

        {/* 6. الصور */}
        {activeDock === 'images' && (
          <div className="flex flex-col gap-3">
            <label className="w-full py-5 px-3 rounded-xl border-2 border-dashed border-brass/50 bg-canvas hover:border-brass flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors">
              <Upload className="w-5 h-5 text-brass-text" />
              <span className="text-xs font-bold text-ink">رفع صورة كعنصر داخل التصميم</span>
              <span className="text-[10px] text-ink-muted">PNG أو JPG أو WebP · تُحفظ داخل مشروعك</span>
              <input
                type="file"
                accept="image/*"
                onChange={onUploadImageLayer}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={onOpenBgModal}
              className="w-full py-2.5 rounded-xl bg-canvas border border-line hover:border-brass/60 text-xs font-semibold text-ink cursor-pointer"
            >
              تصفّح معرض الخلفيات الجاهزة (44 صورة)
            </button>

            {selectedLayer?.type === 'image' ? (
              <div className="p-3 rounded-xl bg-canvas border border-line flex flex-col gap-2.5">
                <div className="text-xs font-bold text-ink">تحرير الصورة المحددة</div>

                {/* Real Client-Side Background Removal */}
                <div className="flex flex-col gap-2 pt-2 border-t border-line">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                    <Eraser className="w-3.5 h-3.5 text-brass-text" />
                    <span>إزالة الخلفية محلياً</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setBgRemoveMode('auto-corners')}
                      className={`py-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                        bgRemoveMode === 'auto-corners'
                          ? 'bg-cta-bg text-cta-fg border-cta-bg'
                          : 'bg-ivory text-ink-2 border-line'
                      }`}
                    >
                      تلقائي من الحواف
                    </button>
                    <button
                      type="button"
                      onClick={() => setBgRemoveMode('color')}
                      className={`py-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                        bgRemoveMode === 'color'
                          ? 'bg-cta-bg text-cta-fg border-cta-bg'
                          : 'bg-ivory text-ink-2 border-line'
                      }`}
                    >
                      لون محدد
                    </button>
                  </div>
                  {bgRemoveMode === 'color' && (
                    <label className="flex items-center justify-between text-[10px] text-ink-2">
                      <span>اللون المراد إزالته</span>
                      <input
                        type="color"
                        value={bgRemoveHex}
                        onChange={(e) => setBgRemoveHex(e.target.value)}
                        className="w-7 h-5 rounded border border-line cursor-pointer"
                      />
                    </label>
                  )}
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>حساسية الإزالة</span>
                      <span className="tabular-nums text-ink">{bgRemoveTolerance}</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={120}
                      value={bgRemoveTolerance}
                      onChange={(e) => setBgRemoveTolerance(Number(e.target.value))}
                      className="w-full accent-brass"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={bgRemovingId === selectedLayer.id}
                      onClick={() =>
                        onRemoveLayerBg(
                          selectedLayer.id,
                          bgRemoveMode,
                          bgRemoveTolerance,
                          bgRemoveHex
                        )
                      }
                      className="flex-1 py-2 rounded-lg bg-cta-bg text-cta-fg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {bgRemovingId === selectedLayer.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Eraser className="w-3.5 h-3.5" />
                      )}
                      <span>إزالة الخلفية</span>
                    </button>
                    {selectedLayer.imageOriginalSrc && (
                      <button
                        type="button"
                        onClick={() => onRestoreLayerBg(selectedLayer.id)}
                        title="استعادة الصورة الأصلية"
                        className="px-2.5 rounded-lg bg-ivory border border-line text-ink text-[11px] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[9px] text-ink-muted leading-relaxed">
                    مناسبة للصور والشعارات ذات الخلفية السادة أو الواضحة، وتعمل مباشرة على جهازك.
                  </p>
                </div>

                {/* Corner radius & opacity */}
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-line">
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>استدارة الحواف</span>
                      <span className="tabular-nums text-ink">{selectedLayer.imageRadius ?? 8}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={70}
                      value={selectedLayer.imageRadius ?? 8}
                      onChange={(e) =>
                        onUpdateLayer(
                          selectedLayer.id,
                          { imageRadius: Number(e.target.value) },
                          false
                        )
                      }
                      className="w-full accent-brass"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>الشفافية</span>
                      <span className="tabular-nums text-ink">
                        {Math.round((selectedLayer.opacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        onUpdateLayer(
                          selectedLayer.id,
                          { opacity: Number(e.target.value) / 100 },
                          false
                        )
                      }
                      className="w-full accent-brass"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-4 text-center text-[11px] text-ink-faint">
                بعد رفع صورة وتحديدها، ستظهر هنا أدوات إزالة الخلفية وتدوير الحواف.
              </div>
            )}
          </div>
        )}

        {/* 7. الزخارف */}
        {activeDock === 'ornaments' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setOrnamentCat('all')}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                  ornamentCat === 'all' ? 'bg-cta-bg text-cta-fg' : 'bg-canvas text-ink-2 border border-line'
                }`}
              >
                الكل
              </button>
              {(Object.keys(ORNAMENT_CATEGORY_LABELS) as OrnamentCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setOrnamentCat(cat)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                    ornamentCat === cat ? 'bg-cta-bg text-cta-fg' : 'bg-canvas text-ink-2 border border-line'
                  }`}
                >
                  {ORNAMENT_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {filteredOrnaments.map((orn) => (
                <button
                  key={orn.id}
                  type="button"
                  onClick={() => onAddOrnamentLayer(orn.id, orn.label)}
                  className="p-2.5 rounded-xl bg-canvas border border-line hover:border-brass/70 flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <div className="h-12 w-full flex items-center justify-center text-brass-text">
                    <StudioOrnamentSvg
                      ornamentId={orn.id}
                      color="currentColor"
                      maxWidth={96}
                      maxHeight={46}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-ink truncate max-w-full">
                    {orn.label}
                  </span>
                </button>
              ))}
            </div>

            {selectedLayer?.type === 'ornament' && (
              <div className="pt-2 border-t border-line flex flex-col gap-2">
                <div className="text-[11px] font-semibold text-ink">لون وشفافية الزخرفة</div>
                {renderSwatchStrip(
                  (hex) => onUpdateLayer(selectedLayer.id, { color: hex }),
                  selectedLayer.color
                )}
                <div>
                  <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                    <span>الشفافية</span>
                    <span className="tabular-nums text-ink">
                      {Math.round((selectedLayer.opacity ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                    onChange={(e) =>
                      onUpdateLayer(
                        selectedLayer.id,
                        { opacity: Number(e.target.value) / 100 },
                        false
                      )
                    }
                    className="w-full accent-brass"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 8. الطبقات */}
        {activeDock === 'layers' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-ui text-ink-muted pb-1 border-b border-line">
              <span>الطبقات ({layers.length})</span>
              <span>الأعلى في المقدمة</span>
            </div>

            {selectedIds.length >= 2 && (
              <div className="flex flex-wrap gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={onGroup}
                  className="px-2.5 h-7 rounded-md bg-cta-bg text-cta-fg text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Group className="w-3 h-3" />
                  <span>تجميع</span>
                </button>
                {canUngroup && (
                  <button
                    type="button"
                    onClick={onUngroup}
                    className="px-2.5 h-7 rounded-md bg-canvas border border-line text-ink text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ungroup className="w-3 h-3" />
                    <span>فك التجميع</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDuplicate}
                  className="px-2.5 h-7 rounded-md bg-canvas border border-line text-ink text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CopyPlus className="w-3 h-3" />
                  <span>تكرار</span>
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="px-2.5 h-7 rounded-md bg-crimson/10 text-crimson text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>حذف</span>
                </button>
              </div>
            )}

            {sortedLayersTopDown.length === 0 ? (
              <div className="py-8 text-center text-xs text-ink-faint">
                لا توجد طبقات بعد. أضف نصاً أو زخرفة من الشريط الجانبي.
              </div>
            ) : (
              sortedLayersTopDown.map((layer, idx) => {
                const isSel = selectedIds.includes(layer.id);
                const typeLabel: Record<StudioLayer['type'], string> = {
                  text: 'نص',
                  icon: 'أيقونة',
                  shape: 'شكل',
                  image: 'صورة',
                  ornament: 'زخرفة',
                  qr: 'QR',
                  handle: 'حساب',
                };
                return (
                  <div
                    key={layer.id}
                    className={`flex items-center gap-1 p-2 rounded-lg border transition-colors ${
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
                          onSelectIds(next);
                        } else {
                          onSelectIds([layer.id]);
                        }
                      }}
                      className="flex-1 min-w-0 text-right cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-ink truncate">
                        {getLayerDisplayLabel(layer)}
                      </div>
                      <div className="text-[9px] text-ink-muted flex items-center gap-1">
                        <span>{typeLabel[layer.type]}</span>
                        {layer.groupId && <span className="text-brass-text">· مجمّع</span>}
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onReorder(layer.id, 'front')}
                      title="إحضار للمقدمة"
                      aria-label="إحضار للمقدمة"
                      className="w-6 h-6 rounded hover:bg-ivory text-ink-2 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedLayersTopDown.length - 1}
                      onClick={() => onReorder(layer.id, 'back')}
                      title="إرسال للخلفية"
                      aria-label="إرسال للخلفية"
                      className="w-6 h-6 rounded hover:bg-ivory text-ink-2 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronsDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(layer.id, 'forward')}
                      title="طبقة للأمام"
                      aria-label="طبقة للأمام"
                      className="w-5 h-6 rounded hover:bg-ivory text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(layer.id, 'backward')}
                      title="طبقة للخلف"
                      aria-label="طبقة للخلف"
                      className="w-5 h-6 rounded hover:bg-ivory text-ink-2 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLock([layer.id])}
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
                      onClick={() => onToggleHide([layer.id])}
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

        {/* 9. التأثيرات */}
        {activeDock === 'effects' && (
          <div className="flex flex-col gap-3">
            {selectedLayer?.type === 'text' && (
              <>
                <div>
                  <div className="text-[11px] font-semibold text-ink mb-1.5">
                    أنماط تأثيرات جاهزة للنص
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TEXT_EFFECT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, preset.patch)}
                        className="py-2 px-2 rounded-lg bg-canvas border border-line hover:border-brass/70 text-[10px] font-semibold text-ink cursor-pointer text-center"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Shadow */}
                <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-ink">ظل النص</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, {
                          textShadowEnabled: !(selectedLayer.textShadowEnabled ?? selectedLayer.textShadow),
                          textShadow: !(selectedLayer.textShadowEnabled ?? selectedLayer.textShadow),
                        })
                      }
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        selectedLayer.textShadowEnabled ?? selectedLayer.textShadow
                          ? 'bg-cta-bg text-cta-fg'
                          : 'bg-ivory border border-line text-ink-2'
                      }`}
                    >
                      {selectedLayer.textShadowEnabled ?? selectedLayer.textShadow ? 'مفعّل' : 'متوقف'}
                    </button>
                  </div>
                  {(selectedLayer.textShadowEnabled ?? selectedLayer.textShadow) && (
                    <>
                      <div>
                        <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                          <span>نعومة الظل</span>
                          <span className="tabular-nums">{selectedLayer.textShadowBlur ?? 12}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={32}
                          value={selectedLayer.textShadowBlur ?? 12}
                          onChange={(e) =>
                            onUpdateLayer(
                              selectedLayer.id,
                              { textShadowBlur: Number(e.target.value) },
                              false
                            )
                          }
                          className="w-full accent-brass"
                        />
                      </div>
                      <label className="flex items-center justify-between text-[10px] text-ink-2">
                        <span>لون الظل</span>
                        <input
                          type="color"
                          value={
                            selectedLayer.textShadowColor?.startsWith('#')
                              ? selectedLayer.textShadowColor
                              : '#120F0B'
                          }
                          onChange={(e) =>
                            onUpdateLayer(selectedLayer.id, { textShadowColor: e.target.value })
                          }
                          className="w-7 h-5 rounded border border-line cursor-pointer"
                        />
                      </label>
                    </>
                  )}
                </div>

                {/* Outline */}
                <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-ink">
                    <span>حدّ خارجي للنص</span>
                    <span className="tabular-nums text-[10px] text-ink-2">
                      {(selectedLayer.textOutlineWidth ?? 0).toFixed(1)}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.5}
                    value={selectedLayer.textOutlineWidth ?? 0}
                    onChange={(e) =>
                      onUpdateLayer(
                        selectedLayer.id,
                        { textOutlineWidth: Number(e.target.value) },
                        false
                      )
                    }
                    className="w-full accent-brass"
                  />
                  {(selectedLayer.textOutlineWidth ?? 0) > 0 && (
                    <label className="flex items-center justify-between text-[10px] text-ink-2">
                      <span>لون الحدّ</span>
                      <input
                        type="color"
                        value={selectedLayer.textOutlineColor || '#9A7B4F'}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, { textOutlineColor: e.target.value })
                        }
                        className="w-7 h-5 rounded border border-line cursor-pointer"
                      />
                    </label>
                  )}
                </div>
              </>
            )}

            {/* Global layer opacity + scale + vignette */}
            {selectedLayer && (
              <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
                <div className="text-[11px] font-bold text-ink">
                  خصائص العنصر ({getLayerDisplayLabel(selectedLayer)})
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>الشفافية</span>
                      <span className="tabular-nums">
                        {Math.round((selectedLayer.opacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        onUpdateLayer(
                          selectedLayer.id,
                          { opacity: Number(e.target.value) / 100 },
                          false
                        )
                      }
                      className="w-full accent-brass"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                      <span>المقياس</span>
                      <span className="tabular-nums">{Math.round(selectedLayer.scale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={3}
                      step={0.05}
                      value={selectedLayer.scale}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { scale: Number(e.target.value) }, false)
                      }
                      className="w-full accent-brass"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Artboard Vignette & Grain */}
            <div className="p-2.5 rounded-xl bg-canvas border border-line flex flex-col gap-2">
              <div className="text-[11px] font-bold text-ink">تأثيرات اللوحة الكاملة</div>
              <div>
                <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                  <span>تظليل الأطراف (Vignette)</span>
                  <span className="tabular-nums">{backdrop.vignette}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={backdrop.vignette}
                  onChange={(e) => onUpdateBackdrop({ vignette: Number(e.target.value) })}
                  className="w-full accent-brass"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-ink-2 mb-0.5">
                  <span>حبيبات ورقية (Noise)</span>
                  <span className="tabular-nums">{backdrop.noise}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  value={backdrop.noise}
                  onChange={(e) => onUpdateBackdrop({ noise: Number(e.target.value) })}
                  className="w-full accent-brass"
                />
              </div>
            </div>
          </div>
        )}

        {/* 10. تصاميمي */}
        {activeDock === 'drafts' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] text-ink-muted pb-1 border-b border-line">
              <span>تصاميمي المحفوظة ({drafts.length})</span>
              <button
                type="button"
                onClick={onSaveDraftClick}
                className="text-brass-text font-semibold hover:underline cursor-pointer"
              >
                + حفظ المشروع
              </button>
            </div>
            {drafts.length === 0 ? (
              <div className="py-8 text-center text-xs text-ink-faint leading-relaxed">
                لا توجد مشاريع محفوظة بعد. تُحفظ تعديلاتك وعناصر التصميم كاملة لتعود إليها لاحقاً.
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
                    onClick={() => onLoadDraft(d)}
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
                    aria-label="حذف المشروع"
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
  );
};
