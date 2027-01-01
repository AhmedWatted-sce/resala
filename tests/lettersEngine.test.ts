import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENVELOPE_DESIGNS,
  FUTURE_OPENING_OPTIONS,
  LETTER_BACKGROUNDS,
  LETTER_FONTS,
  LETTER_PAPER_DESIGNS,
  computeFutureOpeningDateKey,
  computeNextBirthdayDateKey,
  getCountdownBreakdown,
  isFutureCapsuleReady,
  parseShareTokenFromLocation,
} from '../src/utils/lettersEngine';

test('letter customization catalogs provide rich distinct Arabic options', () => {
  assert.equal(ENVELOPE_DESIGNS.length, 6);
  assert.equal(LETTER_PAPER_DESIGNS.length, 5);
  assert.equal(LETTER_BACKGROUNDS.length, 6);
  assert.equal(LETTER_FONTS.length, 6);
  assert.deepEqual(
    FUTURE_OPENING_OPTIONS.map((o) => o.label),
    [
      'بعد أسبوع',
      'بعد شهر',
      'بعد ثلاثة أشهر',
      'بعد ستة أشهر',
      'بعد سنة',
      'يوم ميلادي',
      'يوم تخرجي',
      'تاريخ مخصص',
    ]
  );
});

test('computeFutureOpeningDateKey supports all 8 opening presets accurately', () => {
  const now = new Date(2026, 2, 15, 10, 0, 0); // 2026-03-15
  assert.equal(computeFutureOpeningDateKey('1-week', now), '2026-03-22');
  assert.equal(computeFutureOpeningDateKey('1-month', now), '2026-04-15');
  assert.equal(computeFutureOpeningDateKey('3-months', now), '2026-06-15');
  assert.equal(computeFutureOpeningDateKey('6-months', now), '2026-09-15');
  assert.equal(computeFutureOpeningDateKey('1-year', now), '2027-03-15');

  // Birthday upcoming this year vs already passed this year
  assert.equal(
    computeFutureOpeningDateKey('birthday', now, { birthdayDate: '2000-08-20' }),
    '2026-08-20'
  );
  assert.equal(
    computeFutureOpeningDateKey('birthday', now, { birthdayDate: '2000-01-10' }),
    '2027-01-10'
  );

  // Leap-day birthday safely clamps to Feb 28 in non-leap year
  assert.equal(computeNextBirthdayDateKey('2000-02-29', now), '2027-02-28');

  // Graduation and custom dates
  assert.equal(
    computeFutureOpeningDateKey('graduation', now, { graduationDate: '2026-06-25' }),
    '2026-06-25'
  );
  assert.equal(
    computeFutureOpeningDateKey('custom', now, { customDate: '2027-11-01' }),
    '2027-11-01'
  );
});

test('isFutureCapsuleReady and getCountdownBreakdown reflect exact timestamps', () => {
  const now = new Date(2026, 4, 10, 12, 0, 0);
  assert.equal(isFutureCapsuleReady({ unlockAt: '2026-05-10' }, now), true);
  assert.equal(isFutureCapsuleReady({ unlockAt: '2026-05-11' }, now), false);

  const ready = getCountdownBreakdown('2026-05-10', now);
  assert.equal(ready.isReady, true);
  assert.equal(ready.days, 0);
  assert.equal(ready.formattedShort, 'جاهزة للفتح الآن');

  const futureIso = new Date(now.getTime() + (2 * 86400 + 3 * 3600 + 15 * 60 + 5) * 1000).toISOString();
  const countdown = getCountdownBreakdown(futureIso, now);
  assert.equal(countdown.isReady, false);
  assert.equal(countdown.days, 2);
  assert.equal(countdown.hours, 3);
  assert.equal(countdown.minutes, 15);
  assert.equal(countdown.seconds, 5);
});

test('parseShareTokenFromLocation extracts valid /l/:token and ?letter= tokens cleanly', () => {
  assert.equal(
    parseShareTokenFromLocation('/l/AbCdEf123456_xyz-7890', ''),
    'AbCdEf123456_xyz-7890'
  );
  assert.equal(
    parseShareTokenFromLocation('/l/AbCdEf123456_xyz-7890/', ''),
    'AbCdEf123456_xyz-7890'
  );
  assert.equal(
    parseShareTokenFromLocation('/', '?letter=TokenValue_1234567890'),
    'TokenValue_1234567890'
  );
  assert.equal(parseShareTokenFromLocation('/', ''), null);
  assert.equal(parseShareTokenFromLocation('/l/short', ''), null);
});
