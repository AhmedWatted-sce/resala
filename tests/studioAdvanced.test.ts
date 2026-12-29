import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBackdropCssFilter,
  buildNoiseOverlayDataUrl,
  buildTextShadowCss,
  computeAutoFontSize,
  countBaseCharacters,
  extractPaletteFromPixels,
  hasArabicDiacritics,
  isLightColor,
  removeBackgroundFromPixels,
  smartWrapArabicText,
} from '../src/utils/studioAdvanced';
import { StudioLayer } from '../src/types';

test('detects Arabic diacritics and counts base characters accurately', () => {
  const vocalized = 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا';
  const plain = 'فإن مع العسر يسرا';
  assert.equal(hasArabicDiacritics(vocalized), true);
  assert.equal(hasArabicDiacritics(plain), false);
  assert.equal(countBaseCharacters(vocalized), countBaseCharacters(plain));
});

test('smartWrapArabicText balances multi-line Arabic text without breaking words', () => {
  const text = 'لا تظن أن ما تأخر قد ضاع فالأقدار ترتب لك ما هو أعظم مما تمنيت وفي وقته الذي يليق بك';
  const wrapped = smartWrapArabicText(text, 24);
  const lines = wrapped.split('\n');
  assert.ok(lines.length >= 2, 'should split long Arabic message into balanced lines');
  assert.equal(lines.join(' '), text, 'must preserve every word intact in original order');
});

test('computeAutoFontSize scales down longer Arabic text and accounts for diacritics', () => {
  const shortSize = computeAutoFontSize('طمأنينة', 280, 320, { maxSize: 44, minSize: 15 });
  const longSize = computeAutoFontSize(
    'الطمأنينة ليست أن يخلو يومك من المنغصات بل أن يسكن قلبك يقين بأن الخير فيما اختاره الله وكل ما يأتي يحمل معه لطفه وتدبيره الجميل حتى وإن لم يتضح معناه في اللحظة الأولى من الصبر والرضا',
    260,
    240,
    { maxSize: 44, minSize: 15 }
  );
  assert.ok(shortSize > longSize, `expected short (${shortSize}) > long (${longSize})`);
  assert.ok(longSize >= 15);
});

test('extractPaletteFromPixels returns distinct dominant hex colors', () => {
  // 20 pixels: 12 dark obsidian (#1A1816), 8 warm brass (#9A7B4F)
  const buf = new Uint8ClampedArray(20 * 4);
  for (let i = 0; i < 12; i++) {
    buf[i * 4] = 26;
    buf[i * 4 + 1] = 24;
    buf[i * 4 + 2] = 22;
    buf[i * 4 + 3] = 255;
  }
  for (let i = 12; i < 20; i++) {
    buf[i * 4] = 154;
    buf[i * 4 + 1] = 123;
    buf[i * 4 + 2] = 79;
    buf[i * 4 + 3] = 255;
  }
  const palette = extractPaletteFromPixels(buf, 5, 30);
  assert.equal(palette.length, 2);
  assert.equal(palette[0], '#1A1816');
  assert.equal(palette[1], '#9A7B4F');
});

test('removeBackgroundFromPixels clears connected white corners while preserving interior white', () => {
  // 5x5 image: border is white, ring at (1..3,1..3) is dark ink, center (2,2) is white
  const w = 5;
  const h = 5;
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isInkRing = x >= 1 && x <= 3 && y >= 1 && y <= 3 && !(x === 2 && y === 2);
      buf[idx] = isInkRing ? 20 : 255;
      buf[idx + 1] = isInkRing ? 18 : 255;
      buf[idx + 2] = isInkRing ? 16 : 255;
      buf[idx + 3] = 255;
    }
  }
  const out = removeBackgroundFromPixels(buf, w, h, {
    mode: 'auto-corners',
    tolerance: 30,
    feather: 8,
  });
  // Corner cleared
  assert.equal(out[3], 0);
  // Ink ring preserved
  assert.equal(out[(1 * w + 1) * 4 + 3], 255);
  // Enclosed interior white center preserved!
  assert.equal(out[(2 * w + 2) * 4 + 3], 255);
});

test('buildTextShadowCss, buildBackdropCssFilter, isLightColor, and noise helper produce valid values', () => {
  const layer: StudioLayer = {
    id: 't1',
    type: 'text',
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    zIndex: 5,
    textShadowEnabled: true,
    textShadowColor: '#120F0B',
    textShadowBlur: 10,
    textShadowX: 1,
    textShadowY: 3,
  };
  assert.equal(buildTextShadowCss(layer), '1px 3px 10px #120F0B');
  assert.equal(buildTextShadowCss({ ...layer, textShadowEnabled: false, textShadow: false }), 'none');
  assert.equal(
    buildBackdropCssFilter({ blur: 4, brightness: 110, contrast: 95, saturation: 120 }),
    'blur(4px) brightness(110%) contrast(95%) saturate(120%)'
  );
  assert.equal(isLightColor('#FCFBF8'), true);
  assert.equal(isLightColor('#141210'), false);
  assert.ok(buildNoiseOverlayDataUrl(0.12).startsWith('data:image/svg+xml'));
});
