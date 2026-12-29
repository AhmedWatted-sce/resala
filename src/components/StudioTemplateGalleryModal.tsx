import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Heart, Search, Sparkles, X } from 'lucide-react';
import { STUDIO_TEMPLATES } from '../data/studioTemplates';
import { CanvasRatio, StudioTemplate, TemplateCategory } from '../types';
import {
  filterStudioTemplates,
  getTemplateCategoryLabel,
  isMeaningfulUserText,
  TEMPLATE_CATEGORIES,
  TemplateFilterMode,
} from '../utils/templateEngine';
import { StudioTemplatePreview } from './StudioTemplatePreview';

interface StudioTemplateGalleryModalProps {
  open: boolean;
  onClose: () => void;
  onApplyTemplate: (tpl: StudioTemplate) => void;
  favoriteIds: string[];
  recentIds: string[];
  onToggleFavorite: (id: string) => void;
  livePreviewEnabled: boolean;
  onToggleLivePreview: () => void;
  preserveText: boolean;
  onTogglePreserveText: () => void;
  currentMessageText: string;
}

const RATIO_OPTIONS: { id: 'all' | CanvasRatio; label: string }[] = [
  { id: 'all', label: 'كل الأبعاد' },
  { id: '9/16', label: '9:16' },
  { id: '4/5', label: '4:5' },
  { id: '1/1', label: '1:1' },
  { id: '16/9', label: '16:9' },
];

export const StudioTemplateGalleryModal: React.FC<StudioTemplateGalleryModalProps> = ({
  open,
  onClose,
  onApplyTemplate,
  favoriteIds,
  recentIds,
  onToggleFavorite,
  livePreviewEnabled,
  onToggleLivePreview,
  preserveText,
  onTogglePreserveText,
  currentMessageText,
}) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<TemplateFilterMode>('all');
  const [category, setCategory] = useState<'all' | TemplateCategory>('all');
  const [ratio, setRatio] = useState<'all' | CanvasRatio>('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const favSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const hasUserMsg = isMeaningfulUserText(currentMessageText);

  const filtered = useMemo(
    () =>
      filterStudioTemplates(STUDIO_TEMPLATES, {
        query,
        category,
        ratio,
        mode,
        favoriteIds,
        recentIds,
      }),
    [query, category, ratio, mode, favoriteIds, recentIds]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مكتبة القوالب العربية"
      className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-2xl w-full max-w-6xl h-[92dvh] flex flex-col shadow-[var(--shadow-dialog)] overflow-hidden">
        {/* Header */}
        <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-line bg-ivory">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-tight truncate">
              مكتبة القوالب ({STUDIO_TEMPLATES.length})
            </h2>
            <p className="text-[11px] sm:text-xs text-ink-soft mt-0.5 truncate">
              تصاميم عربية متنوّعة في التكوين والخطوط والزخارف عبر 25 فئة
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLivePreview}
              aria-pressed={livePreviewEnabled}
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                livePreviewEnabled
                  ? 'bg-cta-bg text-cta-fg border-cta-bg'
                  : 'bg-canvas text-ink border-line hover:border-brass/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>معاينة برسالتي</span>
            </button>
            <button
              type="button"
              onClick={onTogglePreserveText}
              aria-pressed={preserveText}
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                preserveText
                  ? 'bg-canvas text-brass-text border-brass/70'
                  : 'bg-canvas text-ink-muted border-line hover:border-brass/60'
              }`}
            >
              <span>حفظ نصّي الحالي: {preserveText ? 'مفعّل' : 'متوقف'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المعرض"
              className="w-9 h-9 rounded-full bg-canvas border border-line hover:border-brass/60 text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Controls Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-line bg-canvas/55 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالاسم، الفئة، الخط أو الأسلوب..."
                dir="rtl"
                className="ds-input w-full h-9 pr-9 pl-3 text-xs"
              />
            </div>

            {/* Mode tabs */}
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-ivory border border-line">
              {(
                [
                  { id: 'all', label: `الكل (${STUDIO_TEMPLATES.length})` },
                  { id: 'favorites', label: `المفضلة (${favoriteIds.length})`, Icon: Heart },
                  { id: 'recent', label: `الأخيرة (${recentIds.length})`, Icon: Clock },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    mode === m.id
                      ? 'bg-cta-bg text-cta-fg'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {'Icon' in m && m.Icon && <m.Icon className="w-3 h-3" />}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {/* Ratio filter */}
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-ivory border border-line overflow-x-auto max-w-full no-scrollbar">
              {RATIO_OPTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRatio(r.id)}
                  className={`h-8 px-2 rounded-md text-[10px] font-bold tabular-nums cursor-pointer whitespace-nowrap ${
                    ratio === r.id ? 'bg-brass text-ivory' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile toggles */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              type="button"
              onClick={onToggleLivePreview}
              aria-pressed={livePreviewEnabled}
              className={`flex-1 inline-flex items-center justify-center gap-1 h-8 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                livePreviewEnabled
                  ? 'bg-cta-bg text-cta-fg border-cta-bg'
                  : 'bg-ivory text-ink border-line'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>معاينة برسالتي</span>
            </button>
            <button
              type="button"
              onClick={onTogglePreserveText}
              aria-pressed={preserveText}
              className={`flex-1 h-8 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                preserveText
                  ? 'bg-ivory text-brass-text border-brass/70'
                  : 'bg-ivory text-ink-muted border-line'
              }`}
            >
              حفظ النص: {preserveText ? 'مفعّل' : 'متوقف'}
            </button>
          </div>

          {/* Category filter chips (all 25 categories) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`shrink-0 h-7 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                category === 'all'
                  ? 'bg-cta-bg text-cta-fg border-cta-bg'
                  : 'bg-ivory text-ink-2 border-line hover:border-brass/60'
              }`}
            >
              جميع الفئات (25)
            </button>
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`shrink-0 h-7 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  category === cat.id
                    ? 'bg-cta-bg text-cta-fg border-cta-bg'
                    : 'bg-ivory text-ink-2 border-line hover:border-brass/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          {filtered.length === 0 ? (
            <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center gap-2 text-ink-muted">
              <p className="text-sm font-semibold text-ink">لا توجد قوالب مطابقة</p>
              <p className="text-xs">جرّب مسح البحث أو اختيار فئة أخرى.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setMode('all');
                  setCategory('all');
                  setRatio('all');
                }}
                className="mt-2 h-8 px-4 rounded-lg bg-cta-bg text-cta-fg text-xs font-semibold cursor-pointer"
              >
                عرض جميع القوالب
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {filtered.map((tpl) => {
                const isFav = favSet.has(tpl.id);
                return (
                  <div
                    key={tpl.id}
                    className="group rounded-xl overflow-hidden border border-line hover:border-brass bg-canvas flex flex-col transition-all"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyTemplate(tpl);
                          onClose();
                        }}
                        aria-label={`تطبيق قالب ${tpl.name}`}
                        className="absolute inset-0 w-full h-full cursor-pointer text-right"
                      >
                        <StudioTemplatePreview
                          template={tpl}
                          previewText={
                            livePreviewEnabled && hasUserMsg ? currentMessageText : undefined
                          }
                          fitMode="native"
                        />
                      </button>

                      {/* Ratio badge */}
                      <span className="pointer-events-none absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#1B1917]/78 text-[#FCFBF8] text-[9px] font-bold tabular-nums backdrop-blur-xs shadow-xs">
                        {tpl.ratio.replace('/', ':')}
                      </span>

                      {/* Favorite toggle */}
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(tpl.id)}
                        aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                        aria-pressed={isFav}
                        className={`absolute top-2 left-2 w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer transition-colors backdrop-blur-xs shadow-xs ${
                          isFav
                            ? 'bg-[#FCFBF8] border-[#A58A5D] text-[#8B6B3E]'
                            : 'bg-[#1B1917]/72 border-[#FCFBF8]/35 text-[#FCFBF8] hover:bg-[#1B1917]/90'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onApplyTemplate(tpl);
                        onClose();
                      }}
                      className="p-2.5 bg-ivory border-t border-line text-right cursor-pointer flex-1 flex flex-col justify-between gap-1"
                    >
                      <div>
                        <div className="text-xs font-bold text-ink truncate group-hover:text-brass-text transition-colors">
                          {tpl.name}
                        </div>
                        <div className="text-[10px] text-ink-muted truncate mt-0.5">
                          {getTemplateCategoryLabel(tpl.category)} · {tpl.primaryFont || 'Amiri'}
                        </div>
                      </div>
                      {tpl.palette && tpl.palette.length > 0 && (
                        <div className="flex items-center gap-1 pt-1">
                          {tpl.palette.slice(0, 4).map((hex) => (
                            <span
                              key={hex}
                              style={{ backgroundColor: hex }}
                              className="w-3 h-3 rounded-full border border-line-strong/60"
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
