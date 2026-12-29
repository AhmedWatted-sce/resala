import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ARABIC_FONTS } from '../src/data/quotes';
import {
  ELEGANT_PATTERNS,
  PAPER_TEXTURES,
  STUDIO_ORNAMENTS,
} from '../src/data/studioAssets';
import { STUDIO_TEMPLATES } from '../src/data/studioTemplates';
import {
  filterStudioTemplates,
  getPrimaryTextLayer,
  instantiateTemplateLayers,
  parseIdListStorage,
  pushRecentTemplateId,
  TEMPLATE_CATEGORIES,
} from '../src/utils/templateEngine';

const VALID_ORNAMENT_IDS = new Set(STUDIO_ORNAMENTS.map((o) => o.id));
const VALID_TEXTURE_IDS = new Set(PAPER_TEXTURES.map((t) => t.id));
const VALID_PATTERN_IDS = new Set(ELEGANT_PATTERNS.map((p) => p.id));
const VALID_FONTS = new Set(ARABIC_FONTS.map((f) => f.value));
const VALID_ICONS = new Set([
  'feather',
  'heart',
  'moon',
  'star',
  'sun',
  'crown',
  'quote',
  'sparkles',
]);

test('library contains at least 50 templates with unique IDs and unique Arabic names', () => {
  assert.ok(STUDIO_TEMPLATES.length >= 50, `Expected >= 50 templates, got ${STUDIO_TEMPLATES.length}`);

  const ids = new Set<string>();
  const names = new Set<string>();
  for (const tpl of STUDIO_TEMPLATES) {
    assert.ok(!ids.has(tpl.id), `Duplicate template id: ${tpl.id}`);
    assert.ok(!names.has(tpl.name), `Duplicate template name: ${tpl.name}`);
    ids.add(tpl.id);
    names.add(tpl.name);
  }
});

test('all 25 requested template categories are represented with at least 2 templates each', () => {
  assert.equal(TEMPLATE_CATEGORIES.length, 25);
  const counts = new Map<string, number>();
  for (const tpl of STUDIO_TEMPLATES) {
    assert.ok(tpl.category, `Template ${tpl.id} missing category`);
    counts.set(tpl.category, (counts.get(tpl.category) || 0) + 1);
  }
  for (const cat of TEMPLATE_CATEGORIES) {
    const n = counts.get(cat.id) || 0;
    assert.ok(n >= 2, `Category "${cat.id}" (${cat.label}) has only ${n} template(s), expected >= 2`);
  }
});

test('all referenced ornaments, textures, patterns, fonts, icons, and local images exist', () => {
  for (const tpl of STUDIO_TEMPLATES) {
    if (tpl.backdropType === 'texture') {
      assert.ok(VALID_TEXTURE_IDS.has(tpl.backdropValue), `Invalid texture "${tpl.backdropValue}" in ${tpl.id}`);
    }
    if (tpl.backdropType === 'pattern') {
      assert.ok(VALID_PATTERN_IDS.has(tpl.backdropValue), `Invalid pattern "${tpl.backdropValue}" in ${tpl.id}`);
    }
    if (tpl.backdropType === 'image') {
      const cleanRel = tpl.backdropValue.replace(/^\/+/, '');
      const absPath = path.resolve('public', cleanRel);
      assert.ok(fs.existsSync(absPath), `Missing image asset "${absPath}" referenced by ${tpl.id}`);
    }

    const primary = getPrimaryTextLayer(tpl.layers);
    assert.ok(primary, `Template ${tpl.id} must have a primary text layer`);
    assert.equal(primary.name, 'النص الرئيسي', `Template ${tpl.id} primary layer should be named "النص الرئيسي"`);

    for (const layer of tpl.layers) {
      if (layer.type === 'ornament') {
        assert.ok(
          layer.ornamentId && VALID_ORNAMENT_IDS.has(layer.ornamentId),
          `Invalid ornamentId "${layer.ornamentId}" in ${tpl.id}`
        );
      }
      if (layer.type === 'icon') {
        assert.ok(
          layer.iconName && VALID_ICONS.has(layer.iconName),
          `Invalid iconName "${layer.iconName}" in ${tpl.id}`
        );
      }
      if (layer.type === 'text') {
        assert.equal(layer.letterSpacing, 0, `Template ${tpl.id} text layer ${layer.id} must keep letterSpacing 0 for Arabic`);
        assert.ok(
          layer.fontFamily && VALID_FONTS.has(layer.fontFamily),
          `Unknown Arabic font "${layer.fontFamily}" in ${tpl.id}`
        );
      }
    }
  }
});

test('templates have genuinely distinct structural compositions (not color-swap clones)', () => {
  const signatures = new Set<string>();
  for (const tpl of STUDIO_TEMPLATES) {
    const struct = tpl.layers
      .map((l) => {
        if (l.type === 'text') return `T:${l.fontFamily}:${l.textAlign || 'center'}:${Math.round(l.y / 20)}:${l.textBgColor ? 'box' : 'raw'}`;
        if (l.type === 'ornament') return `O:${l.ornamentId}:${l.rotation}`;
        if (l.type === 'shape') return `S:${l.shapeKind}:${l.rotation}`;
        if (l.type === 'icon') return `I:${l.iconName}`;
        return l.type;
      })
      .join('|');
    const sig = `${tpl.ratio}::${tpl.backdropType}::${struct}`;
    assert.ok(!signatures.has(sig), `Template ${tpl.id} duplicates structural signature of another template: ${sig}`);
    signatures.add(sig);
  }
});

test('search, category, ratio, favorites, and recents filtering work accurately', () => {
  const ramadan = filterStudioTemplates(STUDIO_TEMPLATES, { category: 'ramadan' });
  assert.ok(ramadan.length >= 2);

  // Diacritic-insensitive Arabic search
  const friday = filterStudioTemplates(STUDIO_TEMPLATES, { query: 'جُمُعَة' });
  assert.ok(friday.some((t) => t.category === 'friday'));

  const wide = filterStudioTemplates(STUDIO_TEMPLATES, { ratio: '16/9' });
  assert.ok(wide.length >= 6);

  const favIds = [STUDIO_TEMPLATES[3].id, STUDIO_TEMPLATES[10].id];
  const favs = filterStudioTemplates(STUDIO_TEMPLATES, { mode: 'favorites', favoriteIds: favIds });
  assert.equal(favs.length, 2);

  const recIds = pushRecentTemplateId(pushRecentTemplateId([], 'tpl-sage-calm'), 'tpl-espresso-gold');
  const recents = filterStudioTemplates(STUDIO_TEMPLATES, { mode: 'recent', recentIds: recIds });
  assert.deepEqual(
    recents.map((r) => r.id),
    ['tpl-espresso-gold', 'tpl-sage-calm']
  );

  assert.deepEqual(parseIdListStorage('invalid-json'), []);
  assert.deepEqual(parseIdListStorage('["a", 123, "b"]'), ['a', 'b']);
});

test('instantiateTemplateLayers preserves user message text with diacritic-safe auto-fit', () => {
  const tpl = STUDIO_TEMPLATES.find((t) => t.id === 'tpl-wide-wallpaper')!;
  const userMsg = 'وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ عَلَيْهِ تَوَكَّلْتُ وَإِلَيْهِ أُنِيبُ';

  const { layers, primaryId } = instantiateTemplateLayers(tpl, {
    preserveText: true,
    currentText: userMsg,
    seed: 12345,
  });

  const primary = layers.find((l) => l.id === primaryId)!;
  assert.equal(primary.text, userMsg);
  assert.equal(primary.letterSpacing, 0);
  assert.equal(primary.diacriticSafe, true);
  assert.ok((primary.lineHeight ?? 0) >= 1.85);
  assert.ok((primary.fontSize ?? 0) >= 15 && (primary.fontSize ?? 0) <= 36);
  // Fresh IDs avoid React key collisions
  assert.ok(primary.id.includes('12345'));

  // When preserveText is false, template sample copy stays intact
  const fresh = instantiateTemplateLayers(tpl, { preserveText: false, currentText: userMsg });
  assert.notEqual(fresh.layers.find((l) => l.id === fresh.primaryId)!.text, userMsg);
});
