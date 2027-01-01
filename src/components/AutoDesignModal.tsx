import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Edit3,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { QUOTES_DATA } from '../data/quotes';
import { CanvasRatio, StudioTemplate } from '../types';
import {
  analyzeArabicMessage,
  AUTO_DESIGN_STYLES,
  AutoDesignStyleId,
  DesignVariation,
  generateDesignVariations,
} from '../utils/autoDesignEngine';
import { normalizeArabic } from '../utils/quoteEngine';
import { StudioTemplatePreview } from './StudioTemplatePreview';

interface AutoDesignModalProps {
  open: boolean;
  initialText?: string;
  initialSource?: string;
  initialRatio?: CanvasRatio;
  onClose: () => void;
  onEditVariation: (tpl: StudioTemplate) => void;
  onSaveVariation: (tpl: StudioTemplate) => void;
  onExportVariation: (tpl: StudioTemplate) => void;
}

const RATIO_CHOICES: { id: CanvasRatio; label: string; hint: string }[] = [
  { id: '9/16', label: '9:16', hint: 'قصة / حالة' },
  { id: '4/5', label: '4:5', hint: 'منشور' },
  { id: '1/1', label: '1:1', hint: 'مربع' },
  { id: '16/9', label: '16:9', hint: 'خلفية حاسوب' },
];

export const AutoDesignModal: React.FC<AutoDesignModalProps> = ({
  open,
  initialText = '',
  initialSource = '',
  initialRatio = '4/5',
  onClose,
  onEditVariation,
  onSaveVariation,
  onExportVariation,
}) => {
  const [text, setText] = useState(
    initialText && initialText !== 'اكتب رسالتك هنا...'
      ? initialText
      : 'ما تفسده الحياة تصلحه لحظة صدقٍ مع الله.'
  );
  const [sourceLabel, setSourceLabel] = useState(initialSource || '');
  const [ratio, setRatio] = useState<CanvasRatio>(initialRatio);
  const [styleId, setStyleId] = useState<AutoDesignStyleId>('auto');
  const [seed, setSeed] = useState<number>(1);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerQuery, setPickerQuery] = useState<string>('');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    if (initialText && initialText !== 'اكتب رسالتك هنا...') {
      setText(initialText);
    }
    if (initialSource) setSourceLabel(initialSource);
    setRatio(initialRatio);
  }, [open, initialText, initialSource, initialRatio]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (pickerOpen) setPickerOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, pickerOpen, onClose]);

  const analysis = useMemo(() => analyzeArabicMessage(text), [text]);

  const variations: DesignVariation[] = useMemo(
    () =>
      generateDesignVariations({
        text,
        sourceLabel,
        ratio,
        styleId,
        seed,
      }),
    [text, sourceLabel, ratio, styleId, seed]
  );

  const filteredQuotes = useMemo(() => {
    const q = normalizeArabic(pickerQuery.trim());
    if (!q) return QUOTES_DATA.slice(0, 24);
    return QUOTES_DATA.filter((item) =>
      normalizeArabic(`${item.text} ${item.title} ${item.category} ${item.author || ''} ${item.sourceRef || ''}`).includes(q)
    ).slice(0, 24);
  }, [pickerQuery]);

  if (!open) return null;

  const handleSave = (v: DesignVariation) => {
    onSaveVariation(v.template);
    setSavedIds((prev) => new Set(prev).add(v.id));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="صمّم لي — توليد ستة تصاميم جاهزة"
      className="fixed inset-0 z-[82] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-ivory border border-line rounded-2xl w-full max-w-6xl h-[93dvh] flex flex-col shadow-[var(--shadow-dialog)] overflow-hidden">
        {/* Header */}
        <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-line bg-ivory flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-cta-bg text-brass-light flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-tight truncate">
                صمّم لي
              </h2>
              <p className="text-[11px] sm:text-xs text-ink-soft truncate">
                أدخل رسالتك لنولّد 6 تصاميم متمايزة في التخطيط والخطوط والألوان والزخارف فوراً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">توليد 6 تصاميم جديدة</span>
              <span className="sm:hidden">توليد جديد</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق صمّم لي"
              className="w-9 h-9 rounded-full bg-canvas border border-line hover:border-brass/60 text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body: Right Controls + Left 6-Variation Grid */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Controls Column */}
          <aside className="shrink-0 w-full lg:w-[340px] border-b lg:border-b-0 lg:border-l border-line bg-canvas/55 p-4 flex flex-col gap-3.5 lg:overflow-y-auto">
            {/* Message input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="autoDesignText" className="text-xs font-bold text-ink">
                  نص الرسالة
                </label>
                <button
                  type="button"
                  onClick={() => setPickerOpen((v) => !v)}
                  className="text-[11px] font-semibold text-brass-text hover:underline cursor-pointer"
                >
                  {pickerOpen ? 'إغلاق القائمة' : 'اختر من رسائل رسالة'}
                </button>
              </div>
              <textarea
                id="autoDesignText"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                dir="rtl"
                placeholder="اكتب حكمتك أو رسالتك أو دعاءك هنا..."
                className="ds-input w-full p-3 text-sm leading-relaxed resize-none"
              />
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                dir="rtl"
                placeholder="المصدر أو القائل (اختياري)..."
                className="ds-input w-full h-9 px-3 text-xs"
              />
            </div>

            {/* Live Arabic message analysis */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-ink-2">
              <span className="px-2 py-1 rounded-md bg-ivory border border-line tabular-nums">
                {analysis.wordCount} كلمة · {analysis.baseChars} حرف
              </span>
              <span className="px-2 py-1 rounded-md bg-ivory border border-line">
                {analysis.tierLabel}
              </span>
              {analysis.hasDiacritics && (
                <span className="px-2 py-1 rounded-md bg-ivory border border-brass/50 text-brass-text">
                  حماية التشكيل مفعّلة
                </span>
              )}
            </div>

            {/* Existing Quote Picker */}
            {pickerOpen && (
              <div className="rounded-xl bg-ivory border border-line p-2.5 flex flex-col gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="ابحث في رسائل رسالة..."
                    dir="rtl"
                    className="ds-input w-full h-8 pr-8 pl-2.5 text-xs"
                  />
                </div>
                <div className="max-h-44 overflow-y-auto flex flex-col gap-1">
                  {filteredQuotes.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setText(q.text);
                        setSourceLabel(q.sourceRef || q.author || '');
                        setPickerOpen(false);
                      }}
                      className="text-right p-2 rounded-lg hover:bg-canvas border border-transparent hover:border-line transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-ink line-clamp-2 leading-snug">
                        {q.text}
                      </div>
                      <div className="text-[9px] text-ink-muted mt-0.5 truncate">
                        {q.category} {q.sourceRef ? `· ${q.sourceRef}` : ''}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ratio Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-ink">أبعاد التصميم</span>
              <div className="grid grid-cols-4 gap-1.5">
                {RATIO_CHOICES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRatio(r.id)}
                    className={`py-2 px-1 rounded-lg border text-center cursor-pointer transition-colors ${
                      ratio === r.id
                        ? 'bg-cta-bg text-cta-fg border-cta-bg'
                        : 'bg-ivory text-ink border-line hover:border-brass/60'
                    }`}
                  >
                    <div className="text-xs font-bold tabular-nums">{r.label}</div>
                    <div
                      className={`text-[9px] mt-0.5 truncate ${
                        ratio === r.id ? 'text-cta-fg/80' : 'text-ink-muted'
                      }`}
                    >
                      {r.hint}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Design Style Selection */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-ink">الطابع الفني</span>
              <div className="grid grid-cols-2 gap-1.5">
                {AUTO_DESIGN_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStyleId(st.id)}
                    className={`text-right px-2.5 py-2 rounded-lg border cursor-pointer transition-colors ${
                      styleId === st.id
                        ? 'bg-ivory border-brass ring-1 ring-brass/40 text-ink'
                        : 'bg-ivory/70 border-line hover:border-brass/50 text-ink-2'
                    }`}
                  >
                    <div className="text-[11px] font-bold truncate">{st.label}</div>
                    <div className="text-[9px] text-ink-muted truncate">{st.description}</div>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* 6 Variations Gallery Grid */}
          <div className="flex-1 min-w-0 lg:overflow-y-auto p-4 sm:p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {variations.map((v, idx) => {
                const isSaved = savedIds.has(v.id);
                return (
                  <div
                    key={v.id}
                    className="rounded-2xl overflow-hidden border border-line hover:border-brass bg-ivory flex flex-col transition-all shadow-[var(--shadow-sm)]"
                  >
                    {/* Preview */}
                    <div className="relative aspect-[4/5] w-full overflow-hidden">
                      <StudioTemplatePreview template={v.template} fitMode="native" />
                      <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#1B1917]/80 text-[#FCFBF8] text-[10px] font-bold tabular-nums backdrop-blur-xs">
                        #{idx + 1} · {v.styleTag}
                      </span>
                    </div>

                    {/* Meta + Actions */}
                    <div className="p-3 border-t border-line flex flex-col gap-2.5 bg-ivory">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink truncate">{v.name}</div>
                          <div className="text-[10px] text-ink-muted truncate">
                            {v.primaryFont} · {ratio.replace('/', ':')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {v.palette.map((hex) => (
                            <span
                              key={hex}
                              style={{ backgroundColor: hex }}
                              className="w-3.5 h-3.5 rounded-full border border-line-strong/60"
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onEditVariation(v.template);
                            onClose();
                          }}
                          className="h-8 px-1.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave(v)}
                          className={`h-8 px-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                            isSaved
                              ? 'bg-canvas border-brass text-brass-text'
                              : 'bg-canvas border-line hover:border-brass/60 text-ink'
                          }`}
                        >
                          <BookmarkPlus className="w-3 h-3" />
                          <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportVariation(v.template)}
                          className="h-8 px-1.5 rounded-lg bg-canvas border border-line hover:border-brass/60 text-ink text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3 h-3 text-brass-text" />
                          <span>تصدير</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
