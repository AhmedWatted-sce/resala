import assert from 'node:assert/strict';
import test from 'node:test';
import {
  arePreferencesEqual,
  contrastRatio,
  DEFAULT_APPEARANCE,
  FONT_OPTIONS,
  getDarkThemes,
  getLightThemes,
  getThemeDefinition,
  parseAppearancePreferences,
  resolveActiveThemeId,
  THEME_DEFINITIONS,
} from '../src/utils/themes';

test('defines all 7 requested Arabic visual themes with classic-ivory as default', () => {
  assert.equal(THEME_DEFINITIONS.length, 7);
  const names = THEME_DEFINITIONS.map((t) => t.name);
  assert.deepEqual(names, [
    'العاجي الكلاسيكي',
    'الأسود والذهبي',
    'الأخضر الزيتوني',
    'الأزرق الليلي',
    'الأبيض البسيط',
    'البني الورقي',
    'الرمادي الليلي',
  ]);
  assert.equal(DEFAULT_APPEARANCE.themeId, 'classic-ivory');
  assert.equal(getThemeDefinition('classic-ivory').isDefault, true);
  assert.equal(getLightThemes().length, 4);
  assert.equal(getDarkThemes().length, 3);
});

test('every theme satisfies WCAG AA contrast for primary text, muted text, and CTA buttons', () => {
  for (const theme of THEME_DEFINITIONS) {
    const { canvas, surface, ink, inkMuted, ctaBg, ctaFg } = theme.preview;
    const inkOnCanvas = contrastRatio(ink, canvas);
    const inkOnSurface = contrastRatio(ink, surface);
    const mutedOnSurface = contrastRatio(inkMuted, surface);
    const ctaContrast = contrastRatio(ctaFg, ctaBg);

    assert.ok(
      inkOnCanvas >= 7,
      `${theme.id}: primary ink on canvas contrast ${inkOnCanvas.toFixed(2)} < 7`
    );
    assert.ok(
      inkOnSurface >= 7,
      `${theme.id}: primary ink on surface contrast ${inkOnSurface.toFixed(2)} < 7`
    );
    assert.ok(
      mutedOnSurface >= 4.5,
      `${theme.id}: muted text on surface contrast ${mutedOnSurface.toFixed(2)} < 4.5`
    );
    assert.ok(
      ctaContrast >= 4.5,
      `${theme.id}: CTA button contrast ${ctaContrast.toFixed(2)} < 4.5`
    );
  }
});

test('parseAppearancePreferences migrates legacy theme values and clamps invalid numeric fields', () => {
  assert.equal(parseAppearancePreferences(null, 'dark').themeId, 'obsidian-gold');
  assert.equal(parseAppearancePreferences(null, 'light').themeId, 'classic-ivory');
  assert.equal(parseAppearancePreferences('not-json', null).themeId, 'classic-ivory');

  const parsed = parseAppearancePreferences(
    JSON.stringify({
      themeId: 'olive-green',
      syncWithSystem: true,
      preferredLightTheme: 'midnight-blue', // wrong polarity — must fall back!
      preferredDarkTheme: 'night-gray',
      fontFamily: 'naskh',
      fontScale: 9,
      lineHeight: 0.2,
      reducedMotion: true,
    })
  );

  assert.equal(parsed.themeId, 'olive-green');
  assert.equal(parsed.syncWithSystem, true);
  assert.equal(parsed.preferredLightTheme, 'classic-ivory');
  assert.equal(parsed.preferredDarkTheme, 'night-gray');
  assert.equal(parsed.fontFamily, 'naskh');
  assert.equal(parsed.fontScale, 1.3);
  assert.equal(parsed.lineHeight, 1.55);
  assert.equal(parsed.reducedMotion, true);
});

test('resolveActiveThemeId follows OS polarity when syncWithSystem is enabled', () => {
  const prefs = {
    themeId: 'warm-paper-brown' as const,
    syncWithSystem: true,
    preferredLightTheme: 'minimal-white' as const,
    preferredDarkTheme: 'midnight-blue' as const,
  };
  assert.equal(resolveActiveThemeId(prefs, false), 'minimal-white');
  assert.equal(resolveActiveThemeId(prefs, true), 'midnight-blue');
  assert.equal(
    resolveActiveThemeId({ ...prefs, syncWithSystem: false }, true),
    'warm-paper-brown'
  );
});

test('arePreferencesEqual detects changes accurately and FONT_OPTIONS includes classic and modern faces', () => {
  assert.equal(arePreferencesEqual(DEFAULT_APPEARANCE, { ...DEFAULT_APPEARANCE }), true);
  assert.equal(
    arePreferencesEqual(DEFAULT_APPEARANCE, { ...DEFAULT_APPEARANCE, themeId: 'night-gray' }),
    false
  );
  assert.ok(FONT_OPTIONS.length >= 5);
  assert.equal(FONT_OPTIONS[0].id, 'amiri');
});
