import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeArabicMessage,
  AUTO_DESIGN_STYLES,
  generateDesignVariations,
} from '../src/utils/autoDesignEngine';
import {
  buildExportFilename,
  clampExportDimension,
  computeDrawRect,
  estimateExportSizeLabel,
  EXPORT_FORMATS,
  EXPORT_PRESETS,
  getExportExtension,
  mapCanvasRatioToPresetId,
  resolveExportMimeType,
} from '../src/utils/exportEngine';

test('analyzeArabicMessage classifies short, medium, long, very-long, and vocalized texts', () => {
  const short = analyzeArabicMessage('كن لطيفا دائما');
  assert.equal(short.tier, 'short');
  assert.equal(short.hasDiacritics, false);
  assert.ok(short.wordCount >= 3);

  const vocalized = analyzeArabicMessage('مَا تُفْسِدُهُ الْحَيَاةُ تُصْلِحُهُ لَحْظَةُ صِدْقٍ مَعَ اللَّهِ.');
  assert.equal(vocalized.hasDiacritics, true);
  assert.ok(vocalized.recommendedLineHeight >= 1.9);

  const longText = analyzeArabicMessage(
    'لا تستعجل قطف الثمار قبل أوانها، فإن لكل زهرة موسماً تتفتح فيه بهدوء، ولكل قلب موعداً يطمئن فيه بعد طول انتظار وصبر جميل.'
  );
  assert.ok(longText.tier === 'long' || longText.tier === 'very-long');
  assert.ok(longText.recommendedLineChars >= 28);

  const veryLong = analyzeArabicMessage(
    'تعلّمت أن السكينة ليست في خلوّ الأيام من العواصف، بل في ثبات القلب وسطها. حين نثق بتدبير الله ونترك ما لا نملك إلى من يملك كل شيء، تصبح الخطوات أخف، ويصير الانتظار رحلة نضجٍ لا عبئاً، وتُشرق التفاصيل الصغيرة بالرضا والامتنان.'
  );
  assert.equal(veryLong.tier, 'very-long');
});

test('generateDesignVariations always yields 6 genuinely distinct variations in auto mode', () => {
  const variations = generateDesignVariations({
    text: 'ما تفسده الحياة تصلحه لحظة صدقٍ مع الله.',
    sourceLabel: 'رسالة اليوم',
    ratio: '4/5',
    styleId: 'auto',
    seed: 1,
  });

  assert.equal(variations.length, 6);

  const ids = new Set(variations.map((v) => v.id));
  const layouts = new Set(variations.map((v) => v.layoutKind));
  const fonts = new Set(variations.map((v) => v.primaryFont));
  const styleGroups = new Set(variations.map((v) => v.styleGroup));
  const palettes = new Set(variations.map((v) => v.palette.join('|')));

  assert.equal(ids.size, 6, 'all 6 variations must have unique IDs');
  assert.equal(layouts.size, 6, 'all 6 variations must use distinct layouts');
  assert.ok(fonts.size >= 4, 'variations should combine diverse Arabic fonts');
  assert.equal(styleGroups.size, 6, 'auto mode should cover all 6 style families');
  assert.equal(palettes.size, 6, 'each variation should have a distinct color palette');

  for (const v of variations) {
    assert.equal(v.template.ratio, '4/5');
    const textLayers = v.template.layers.filter((l) => l.type === 'text');
    assert.ok(textLayers.length >= 1, 'variation must contain a primary text layer');
    assert.ok(
      textLayers.some((l) => (l.text || '').includes('رسالة اليوم')),
      'optional sourceLabel must be rendered as a text layer'
    );
  }
});

test('generateDesignVariations respects style focus, seeds, diacritic protection, and length scaling', () => {
  const shortVars = generateDesignVariations({
    text: 'الصبر نور',
    ratio: '1/1',
    styleId: 'islamic',
    seed: 1,
  });
  const longVars = generateDesignVariations({
    text: 'إنَّ مَعَ الْعُسْرِ يُسْرًا، فَاصْبِرْ صَبْرًا جَمِيلًا وَاطْمَئِنَّ بِأَنَّ مَا كُتِبَ لَكَ سَيَأْتِيكَ فِي أَجْمَلِ وَقْتٍ وَأَلْطَفِ صُورَةٍ مُمْكِنَةٍ دُونَ عَنَاءٍ أَوْ قَلَقٍ.',
    ratio: '1/1',
    styleId: 'islamic',
    seed: 1,
  });

  assert.equal(shortVars.length, 6);
  assert.equal(longVars.length, 6);
  assert.ok(
    shortVars.filter((v) => v.styleGroup === 'islamic').length === 3,
    'selecting a style should prioritize all 3 recipes from that family'
  );

  const avgShortFont =
    shortVars.reduce((acc, v) => {
      const main = v.template.layers.find((l) => l.id.includes('main'));
      return acc + (main?.fontSize ?? 24);
    }, 0) / shortVars.length;
  const avgLongFont =
    longVars.reduce((acc, v) => {
      const main = v.template.layers.find((l) => l.id.includes('main'));
      return acc + (main?.fontSize ?? 24);
    }, 0) / longVars.length;

  assert.ok(avgShortFont > avgLongFont, 'longer Arabic messages must automatically reduce font size');

  for (const v of longVars) {
    const main = v.template.layers.find((l) => l.id.includes('main'));
    assert.equal(main?.diacriticSafe, true, 'vocalized text must enable diacriticSafe');
    assert.ok((main?.lineHeight ?? 0) >= 1.9, 'vocalized text must have safe line height');
  }

  const seedA = generateDesignVariations({
    text: 'الحمد لله دائماً',
    ratio: '9/16',
    styleId: 'auto',
    seed: 1,
  }).map((v) => v.id);
  const seedB = generateDesignVariations({
    text: 'الحمد لله دائماً',
    ratio: '9/16',
    styleId: 'auto',
    seed: 7,
  }).map((v) => v.id);

  assert.notDeepEqual(seedA, seedB, 'regenerating with a new seed should produce a fresh mix');
  assert.equal(AUTO_DESIGN_STYLES.length, 7);
});

test('exportEngine presets and pure dimension/format helpers match spec', () => {
  const byId = Object.fromEntries(EXPORT_PRESETS.map((p) => [p.id, p]));
  assert.equal(byId['ig-story'].width, 1080);
  assert.equal(byId['ig-story'].height, 1920);
  assert.equal(byId['wa-status'].width, 1080);
  assert.equal(byId['wa-status'].height, 1920);
  assert.equal(byId['ig-post'].width, 1080);
  assert.equal(byId['ig-post'].height, 1350);
  assert.equal(byId['square'].width, 1080);
  assert.equal(byId['square'].height, 1080);
  assert.equal(byId['desktop'].width, 1920);
  assert.equal(byId['desktop'].height, 1080);
  assert.equal(byId['mobile-custom'].allowCustomDimensions, true);
  assert.equal(byId['custom'].allowCustomDimensions, true);

  assert.equal(EXPORT_FORMATS.length, 4);
  assert.equal(clampExportDimension(50), 200);
  assert.equal(clampExportDimension(9999), 4096);
  assert.equal(clampExportDimension(Number.NaN, 1080), 1080);

  assert.equal(resolveExportMimeType('png'), 'image/png');
  assert.equal(resolveExportMimeType('png-transparent'), 'image/png');
  assert.equal(resolveExportMimeType('jpg'), 'image/jpeg');
  assert.equal(resolveExportMimeType('pdf'), 'application/pdf');
  assert.equal(getExportExtension('png-transparent'), 'png');
  assert.equal(getExportExtension('pdf'), 'pdf');

  const name = buildExportFilename('رسالة اليوم!', 1080, 1920, 'png-transparent');
  assert.ok(name.endsWith('_1080x1920_transparent.png'));
  assert.ok(!name.includes('!'));

  const cover = computeDrawRect(400, 500, 1080, 1080, 'cover');
  assert.ok(cover.dw >= 1080 && cover.dh >= 1080);
  const contain = computeDrawRect(400, 500, 1080, 1080, 'contain');
  assert.ok(contain.dw <= 1080 && contain.dh <= 1080);

  assert.ok(estimateExportSizeLabel(1080, 1920, 'png', 92).includes('MB'));
  assert.equal(mapCanvasRatioToPresetId('9/16'), 'ig-story');
  assert.equal(mapCanvasRatioToPresetId('4/5'), 'ig-post');
  assert.equal(mapCanvasRatioToPresetId('1/1'), 'square');
  assert.equal(mapCanvasRatioToPresetId('16/9'), 'desktop');
});
