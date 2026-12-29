import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Monitor,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  Wind,
  X,
} from 'lucide-react';
import {
  AppearancePreferences,
  arePreferencesEqual,
  DEFAULT_APPEARANCE,
  FONT_OPTIONS,
  FONT_SCALE_PRESETS,
  getDarkThemes,
  getFontOption,
  getLightThemes,
  getThemeDefinition,
  LINE_HEIGHT_PRESETS,
  QuoteFontId,
  resolveActiveThemeId,
  THEME_DEFINITIONS,
  ThemeDefinition,
  ThemeId,
} from '../utils/themes';

interface AppearanceModalProps {
  open: boolean;
  savedPreferences: AppearancePreferences;
  systemPrefersDark: boolean;
  onLivePreview: (draft: AppearancePreferences) => void;
  onApply: (next: AppearancePreferences) => void;
  onCancel: () => void;
  onToast: (msg: string) => void;
}

const ThemePreviewCard: React.FC<{
  theme: ThemeDefinition;
  selected: boolean;
  isCommitted: boolean;
  onSelect: () => void;
}> = ({ theme, selected, isCommitted, onSelect }) => {
  const { preview } = theme;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      data-theme-option={theme.id}
      className={`group flex flex-col text-right rounded-xl p-2.5 border transition-all duration-150 cursor-pointer ${
        selected
          ? 'bg-canvas border-brass ring-1 ring-brass/45 shadow-[var(--shadow-sm)]'
          : 'bg-canvas/55 border-line hover:border-line-strong hover:bg-canvas'
      }`}
    >
      {/* Miniature real UI mockup in the theme's exact coordinated palette */}
      <div
        style={{
          backgroundColor: preview.canvas,
          borderColor: preview.border,
        }}
        className="relative w-full h-[86px] rounded-lg border overflow-hidden flex p-1.5 gap-1.5"
      >
        {/* Mini Right Sidebar Rail (RTL) */}
        <div
          style={{
            backgroundColor: preview.rail,
            borderColor: preview.border,
          }}
          className="w-[34%] h-full rounded-[5px] border flex flex-col justify-between p-1.5 shrink-0"
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <span
                style={{ backgroundColor: preview.accent }}
                className="w-2 h-2 rounded-full shrink-0"
              />
              <span
                style={{ backgroundColor: preview.ink }}
                className="h-1.5 w-6 rounded-full opacity-80"
              />
            </div>
            <div
              style={{
                backgroundColor: preview.surface,
                borderColor: preview.border,
              }}
              className="h-2.5 w-full rounded-[3px] border flex items-center pr-0.5"
            >
              <span
                style={{ backgroundColor: preview.accent }}
                className="w-[2px] h-1.5 rounded-full"
              />
            </div>
            <span
              style={{ backgroundColor: preview.inkMuted }}
              className="h-1 w-4/5 rounded-full opacity-40"
            />
          </div>
          <span
            style={{ backgroundColor: preview.ctaBg }}
            className="h-2 w-full rounded-[3px] opacity-90"
          />
        </div>

        {/* Mini Main Workspace & Quote Surface */}
        <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
          <div
            style={{
              backgroundColor: preview.surface,
              borderColor: preview.border,
            }}
            className="flex-1 rounded-[5px] border flex flex-col items-center justify-center gap-1 px-1"
          >
            <span
              style={{ backgroundColor: preview.accent }}
              className="w-4 h-[1.5px] rounded-full opacity-75"
            />
            <span
              style={{ color: preview.ink }}
              className="font-display text-[11px] font-bold leading-none whitespace-nowrap"
            >
              رسالة اليوم
            </span>
            <span
              style={{ backgroundColor: preview.inkMuted }}
              className="w-10 h-[1.5px] rounded-full opacity-45"
            />
          </div>

          <div className="flex items-center justify-between gap-1 pt-1 px-0.5">
            <span
              style={{ backgroundColor: preview.border }}
              className="h-1.5 flex-1 rounded-full"
            />
            <span
              style={{ backgroundColor: preview.ctaBg }}
              className="w-4 h-1.5 rounded-full shrink-0"
            />
          </div>
        </div>

        {/* Selected checkmark badge */}
        {selected && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-cta-bg text-cta-fg flex items-center justify-center shadow-sm"
          >
            <Check className="w-3 h-3" strokeWidth={2.75} />
          </span>
        )}
      </div>

      {/* Theme Label & Metadata (clean unboxed text) */}
      <div className="pt-2.5 px-0.5 flex flex-col gap-0.5 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-ui text-xs font-semibold text-ink truncate">
            {theme.name}
          </span>
          <span className="font-ui text-[10px] text-ink-muted shrink-0">
            {theme.polarity === 'dark' ? 'داكن' : 'فاتح'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-ui text-[10.5px] text-ink-soft truncate">
            {theme.subtitle}
          </span>
          {(theme.isDefault || (isCommitted && selected)) && (
            <span className="font-ui text-[10px] font-semibold text-brass-text shrink-0 whitespace-nowrap">
              {isCommitted && selected ? 'مطبّق' : 'افتراضي'}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  open,
  savedPreferences,
  systemPrefersDark,
  onLivePreview,
  onApply,
  onCancel,
  onToast,
}) => {
  const [draft, setDraft] = useState<AppearancePreferences>(savedPreferences);

  useEffect(() => {
    if (open) {
      setDraft(savedPreferences);
    }
  }, [open, savedPreferences]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  const lightThemes = useMemo(() => getLightThemes(), []);
  const darkThemes = useMemo(() => getDarkThemes(), []);

  if (!open) return null;

  const hasChanges = !arePreferencesEqual(draft, savedPreferences);
  const effectiveThemeId = resolveActiveThemeId(draft, systemPrefersDark);
  const effectiveThemeDef = getThemeDefinition(effectiveThemeId);
  const committedThemeId = resolveActiveThemeId(savedPreferences, systemPrefersDark);
  const activeFont = getFontOption(draft.fontFamily);

  const updateDraft = (patch: Partial<AppearancePreferences>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onLivePreview(next);
  };

  const handleSelectThemeCard = (id: ThemeId) => {
    const def = getThemeDefinition(id);
    updateDraft({
      themeId: id,
      syncWithSystem: false,
      preferredLightTheme: def.polarity === 'light' ? id : draft.preferredLightTheme,
      preferredDarkTheme: def.polarity === 'dark' ? id : draft.preferredDarkTheme,
    });
  };

  const handleReset = () => {
    const next = { ...DEFAULT_APPEARANCE };
    setDraft(next);
    onLivePreview(next);
    onToast('تمت معاينة المظهر الافتراضي — اضغط تطبيق للحفظ');
  };

  const handleApply = () => {
    onApply(draft);
    onToast(`تم تطبيق مظهر «${effectiveThemeDef.name}»`);
  };

  const fontScalePercent = Math.round(draft.fontScale * 100);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-scrim/60 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="إعدادات المظهر"
        className="ds-dialog rounded-t-2xl sm:rounded-2xl w-full max-w-[820px] max-h-[90dvh] flex flex-col overflow-hidden animate-view-in"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-line bg-ivory">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-canvas border border-brass/35 text-brass-text flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold text-ink leading-[1.2]">
                المظهر
              </h2>
              <p className="font-ui text-xs text-ink-soft mt-0.5 truncate">
                اختر السمة وخط القراءة وشاهد التغيير مباشرة قبل التطبيق
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق المظهر"
            className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 flex flex-col gap-6 bg-ivory">
          {/* Live Preview Banner when unsaved changes exist */}
          {hasChanges && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-canvas border border-brass/45 text-xs font-ui text-ink"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-brass-text shrink-0" />
                <span className="truncate">
                  معاينة مباشرة: <strong>{effectiveThemeDef.name}</strong> — لم تُحفظ التغييرات بعد
                </span>
              </span>
              <button
                type="button"
                onClick={onCancel}
                className="text-brass-text font-semibold hover:underline cursor-pointer shrink-0"
              >
                تراجع
              </button>
            </div>
          )}

          {/* Section 1: 7 Theme Preview Cards */}
          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-ui text-sm font-semibold text-ink">
                سمات التطبيق ({THEME_DEFINITIONS.length})
              </h3>
              <span className="font-ui text-[11px] text-ink-muted">
                الحالية: {effectiveThemeDef.name}
              </span>
            </div>

            <div className="flex flex-col gap-3.5">
              {/* Balanced 4-card Light row */}
              <div className="flex flex-col gap-2">
                <span className="font-ui text-[11px] font-medium text-ink-muted">
                  سمات فاتحة ({lightThemes.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {lightThemes.map((def) => (
                    <ThemePreviewCard
                      key={def.id}
                      theme={def}
                      selected={effectiveThemeId === def.id}
                      isCommitted={!hasChanges && committedThemeId === def.id}
                      onSelect={() => handleSelectThemeCard(def.id)}
                    />
                  ))}
                </div>
              </div>

              {/* Balanced 3-card Dark row */}
              <div className="flex flex-col gap-2">
                <span className="font-ui text-[11px] font-medium text-ink-muted">
                  سمات داكنة ({darkThemes.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {darkThemes.map((def) => (
                    <ThemePreviewCard
                      key={def.id}
                      theme={def}
                      selected={effectiveThemeId === def.id}
                      isCommitted={!hasChanges && committedThemeId === def.id}
                      onSelect={() => handleSelectThemeCard(def.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: System Appearance Sync */}
          <section className="pt-5 border-t border-line flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Monitor className="w-4 h-4 text-brass-text mt-0.5 shrink-0" strokeWidth={1.85} />
                <div className="min-w-0">
                  <div className="font-ui text-sm font-semibold text-ink">
                    مزامنة مع مظهر النظام
                  </div>
                  <p className="font-ui text-[11.5px] text-ink-muted leading-relaxed mt-0.5">
                    يتبدّل المظهر تلقائياً بين السمة الفاتحة والداكنة حسب إعداد جهازك
                    ({systemPrefersDark ? 'النظام الآن داكن' : 'النظام الآن فاتح'}).
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={draft.syncWithSystem}
                aria-label="مزامنة مع مظهر النظام"
                onClick={() => updateDraft({ syncWithSystem: !draft.syncWithSystem })}
                className={`relative w-11 h-6 rounded-full transition-colors duration-150 shrink-0 cursor-pointer border ${
                  draft.syncWithSystem
                    ? 'bg-cta-bg border-cta-bg'
                    : 'bg-chip-muted border-line-strong'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-[18px] h-[18px] rounded-full transition-transform duration-150 ${
                    draft.syncWithSystem
                      ? 'bg-cta-fg left-0.5'
                      : 'bg-ivory border border-line-strong right-0.5'
                  }`}
                />
              </button>
            </div>

            {draft.syncWithSystem && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1.5">
                  <span className="font-ui text-xs font-medium text-ink-2">
                    السمة عند الوضع الفاتح
                  </span>
                  <select
                    value={draft.preferredLightTheme}
                    onChange={(e) =>
                      updateDraft({ preferredLightTheme: e.target.value as ThemeId })
                    }
                    className="ds-input h-[40px] px-3 text-xs font-medium cursor-pointer"
                  >
                    {lightThemes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-ui text-xs font-medium text-ink-2">
                    السمة عند الوضع الداكن
                  </span>
                  <select
                    value={draft.preferredDarkTheme}
                    onChange={(e) =>
                      updateDraft({ preferredDarkTheme: e.target.value as ThemeId })
                    }
                    className="ds-input h-[40px] px-3 text-xs font-medium cursor-pointer"
                  >
                    {darkThemes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </section>

          {/* Section 3: Typography, Font Size & Reading Line-Height */}
          <section className="pt-5 border-t border-line flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-brass-text shrink-0" strokeWidth={1.85} />
              <h3 className="font-ui text-sm font-semibold text-ink">
                الخط وراحة القراءة
              </h3>
            </div>

            {/* Live Typography Specimen */}
            <div className="rounded-xl bg-canvas border border-line p-4 sm:p-5 text-center flex flex-col items-center gap-2">
              <span className="font-ui text-[11px] font-medium text-brass-text">
                معاينة النص · {activeFont.label} · {fontScalePercent}%
              </span>
              <p
                style={{
                  fontFamily: activeFont.cssFamily,
                  fontSize: `${Math.round(20 * draft.fontScale)}px`,
                  lineHeight: draft.lineHeight,
                }}
                className="text-ink max-w-md py-1 text-balance"
              >
                مهما اشتدّت الخطوب، تبقى في القلب مساحةٌ واسعة للسكينة، وكلمةٌ طيبة تُعيد ترتيب النهار.
              </p>
            </div>

            {/* Font Family Selection */}
            <div className="flex flex-col gap-2">
              <span className="font-ui text-xs font-medium text-ink-2">نوع الخط</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {FONT_OPTIONS.map((font) => {
                  const selected = draft.fontFamily === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateDraft({ fontFamily: font.id as QuoteFontId })}
                      className={`flex flex-col items-start text-right px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-canvas border-brass text-ink shadow-[var(--shadow-xs)]'
                          : 'bg-canvas/45 border-line text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <span
                        style={{ fontFamily: font.cssFamily }}
                        className="text-[16px] leading-snug font-normal text-ink"
                      >
                        {font.label}
                      </span>
                      <span className="font-ui text-[10.5px] text-ink-muted mt-0.5">
                        {font.styleTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders: Font Size & Line-Height */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Font Size */}
              <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-canvas border border-line">
                <div className="flex items-center justify-between font-ui text-xs">
                  <label htmlFor="appearance-font-scale" className="font-semibold text-ink">
                    حجم الخط
                  </label>
                  <span className="text-brass-text font-semibold tabular-nums">
                    {fontScalePercent}%
                  </span>
                </div>
                <input
                  id="appearance-font-scale"
                  type="range"
                  min={0.9}
                  max={1.3}
                  step={0.05}
                  value={draft.fontScale}
                  onChange={(e) => updateDraft({ fontScale: Number(e.target.value) })}
                  className="ds-slider my-1"
                />
                <div className="flex items-center justify-between gap-1">
                  {FONT_SCALE_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => updateDraft({ fontScale: p.value })}
                      className={`px-1.5 py-0.5 rounded text-[10.5px] font-ui transition-colors cursor-pointer ${
                        Math.abs(draft.fontScale - p.value) < 0.03
                          ? 'text-brass-text font-bold bg-ivory border border-brass/35'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Height */}
              <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-canvas border border-line">
                <div className="flex items-center justify-between font-ui text-xs">
                  <label htmlFor="appearance-line-height" className="font-semibold text-ink">
                    تباعد الأسطر
                  </label>
                  <span className="text-brass-text font-semibold tabular-nums">
                    {draft.lineHeight.toFixed(2)}
                  </span>
                </div>
                <input
                  id="appearance-line-height"
                  type="range"
                  min={1.55}
                  max={2.25}
                  step={0.05}
                  value={draft.lineHeight}
                  onChange={(e) => updateDraft({ lineHeight: Number(e.target.value) })}
                  className="ds-slider my-1"
                />
                <div className="flex items-center justify-between gap-1">
                  {LINE_HEIGHT_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => updateDraft({ lineHeight: p.value })}
                      className={`px-1.5 py-0.5 rounded text-[10.5px] font-ui transition-colors cursor-pointer ${
                        Math.abs(draft.lineHeight - p.value) < 0.03
                          ? 'text-brass-text font-bold bg-ivory border border-brass/35'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Section 4: Reduced Motion */}
          <section className="pt-5 border-t border-line flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Wind className="w-4 h-4 text-brass-text mt-0.5 shrink-0" strokeWidth={1.85} />
              <div className="min-w-0">
                <div className="font-ui text-sm font-semibold text-ink">
                  تقليل الحركة
                </div>
                <p className="font-ui text-[11.5px] text-ink-muted leading-relaxed mt-0.5">
                  يخفّض الانتقالات والرسوم المتحركة لتجربة قراءة أهدأ وأكثر ثباتاً.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draft.reducedMotion}
              aria-label="تقليل الحركة"
              onClick={() => updateDraft({ reducedMotion: !draft.reducedMotion })}
              className={`relative w-11 h-6 rounded-full transition-colors duration-150 shrink-0 cursor-pointer border ${
                draft.reducedMotion
                  ? 'bg-cta-bg border-cta-bg'
                  : 'bg-chip-muted border-line-strong'
              }`}
            >
              <span
                className={`absolute top-0.5 w-[18px] h-[18px] rounded-full transition-transform duration-150 ${
                  draft.reducedMotion
                    ? 'bg-cta-fg left-0.5'
                    : 'bg-ivory border border-line-strong right-0.5'
                }`}
              />
            </button>
          </section>
        </div>

        {/* Sticky Footer Bar: Reset | Cancel | Apply */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-line bg-rail pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:pb-3.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 h-[38px] rounded-lg font-ui text-xs font-medium text-ink-2 hover:text-ink hover:bg-ivory border border-transparent hover:border-line transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-brass-text" strokeWidth={1.85} />
            <span>إعادة الضبط للافتراضي</span>
          </button>

          <div className="flex items-center gap-2 mr-auto">
            <button
              type="button"
              onClick={onCancel}
              className="ds-btn-secondary px-4 h-[38px] text-xs cursor-pointer whitespace-nowrap"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="ds-btn-primary inline-flex items-center gap-1.5 px-5 h-[38px] text-xs cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>تطبيق المظهر</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
