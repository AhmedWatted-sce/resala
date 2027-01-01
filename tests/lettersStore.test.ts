import test from 'node:test';
import assert from 'node:assert/strict';
import { LettersStore, validateCreateLetterInput } from '../server/lettersStore.ts';

function samplePayload(overrides: Record<string, unknown> = {}) {
  return {
    recipientName: 'ليلى',
    senderName: 'سارة',
    message: 'أتمنى لكِ يوماً دافئاً ومليئاً بالسكينة.',
    envelopeDesign: 'ivory-brass',
    letterDesign: 'classic-framed',
    backgroundId: 'alabaster',
    fontId: 'amiri',
    signature: 'محبتك دائماً، سارة',
    ...overrides,
  };
}

test('LettersStore generates unguessable unique tokens and reads open letter', () => {
  const store = new LettersStore(':memory:');
  try {
    const a = store.createLetter(samplePayload());
    const b = store.createLetter(samplePayload({ recipientName: 'عمر' }));

    assert.ok(a.shareToken.length >= 32);
    assert.ok(a.manageToken.length >= 32);
    assert.notEqual(a.shareToken, a.manageToken);
    assert.notEqual(a.shareToken, b.shareToken);

    const read = store.readPublicLetter(a.shareToken);
    assert.equal(read.status, 'ready');
    if (read.status === 'ready') {
      assert.equal(read.envelope.recipientName, 'ليلى');
      assert.equal(read.letter.message, 'أتمنى لكِ يوماً دافئاً ومليئاً بالسكينة.');
      assert.equal(read.letter.signature, 'محبتك دائماً، سارة');
    }

    assert.equal(store.readPublicLetter('non_existent_token_12345').status, 'not_found');
  } finally {
    store.close();
  }
});

test('LettersStore enforces server-side passcode protection, omission when locked, and rate limiting', () => {
  const store = new LettersStore(':memory:');
  try {
    const created = store.createLetter(samplePayload({ accessCode: 'نور-2026' }));

    // Public read MUST NOT leak letter content before passcode unlock
    const locked = store.readPublicLetter(created.shareToken);
    assert.equal(locked.status, 'passcode_required');
    assert.equal('letter' in locked, false);

    // Wrong passcode fails
    const badAttempt = store.unlockLetter(created.shareToken, 'wrong-code');
    assert.equal(badAttempt.ok, false);
    if (!badAttempt.ok) {
      assert.equal(badAttempt.code, 'invalid_passcode');
    }

    // Correct passcode unlocks letter and resets counter
    const unlocked = store.unlockLetter(created.shareToken, 'نور-2026');
    assert.equal(unlocked.ok, true);
    if (unlocked.ok) {
      assert.equal(unlocked.letter.message, 'أتمنى لكِ يوماً دافئاً ومليئاً بالسكينة.');
    }

    // Exceeding 8 wrong attempts triggers rate limit
    const secondLetter = store.createLetter(samplePayload({ accessCode: 'secret-99' }));
    const fixedNow = Date.now();
    for (let i = 0; i < 8; i++) {
      const fail = store.unlockLetter(secondLetter.shareToken, `bad-${i}`, fixedNow + i * 100);
      assert.equal(fail.ok, false);
      if (!fail.ok) assert.equal(fail.code, 'invalid_passcode');
    }
    const ninth = store.unlockLetter(secondLetter.shareToken, 'secret-99', fixedNow + 1000);
    assert.equal(ninth.ok, false);
    if (!ninth.ok) assert.equal(ninth.code, 'rate_limited');
  } finally {
    store.close();
  }
});

test('LettersStore enforces scheduled opening date and expiration date on server', () => {
  const store = new LettersStore(':memory:');
  try {
    const baseMs = Date.UTC(2026, 5, 1, 12, 0, 0);
    const openingAt = new Date(baseMs + 7 * 86400 * 1000).toISOString();
    const expiresAt = new Date(baseMs + 14 * 86400 * 1000).toISOString();

    const created = store.createLetter(samplePayload({ openingAt, expiresAt, accessCode: '9911' }));

    // Before opening date -> scheduled, no letter body leaked even on unlock
    const beforeOpen = store.readPublicLetter(created.shareToken, baseMs);
    assert.equal(beforeOpen.status, 'scheduled');
    assert.equal('letter' in beforeOpen, false);

    const unlockEarly = store.unlockLetter(created.shareToken, '9911', baseMs);
    assert.equal(unlockEarly.ok, false);
    if (!unlockEarly.ok) assert.equal(unlockEarly.code, 'scheduled');

    // Between openingAt and expiresAt -> passcode_required then unlocked
    const midMs = baseMs + 10 * 86400 * 1000;
    const atOpen = store.readPublicLetter(created.shareToken, midMs);
    assert.equal(atOpen.status, 'passcode_required');
    const unlockAtOpen = store.unlockLetter(created.shareToken, '9911', midMs);
    assert.equal(unlockAtOpen.ok, true);

    // After expiresAt -> expired, no content
    const afterExp = store.readPublicLetter(created.shareToken, baseMs + 15 * 86400 * 1000);
    assert.equal(afterExp.status, 'expired');
    assert.equal('letter' in afterExp, false);
  } finally {
    store.close();
  }
});

test('LettersStore validates manageToken before revoking or updating lifecycle', () => {
  const store = new LettersStore(':memory:');
  try {
    const created = store.createLetter(samplePayload());

    const unauthorizedRevoke = store.revokeLetter(created.shareToken, 'forged_manage_token');
    assert.equal(unauthorizedRevoke.ok, false);
    if (!unauthorizedRevoke.ok) assert.equal(unauthorizedRevoke.code, 'unauthorized');

    // Still readable after failed revoke
    assert.equal(store.readPublicLetter(created.shareToken).status, 'ready');

    // Update openingAt with valid manageToken
    const futureIso = new Date(Date.now() + 86400 * 1000).toISOString();
    const updated = store.updateLetterLifecycle(created.shareToken, created.manageToken, {
      openingAt: futureIso,
    });
    assert.equal(updated.ok, true);
    if (updated.ok) assert.equal(updated.status, 'scheduled');
    assert.equal(store.readPublicLetter(created.shareToken).status, 'scheduled');

    // Valid manageToken revokes cleanly
    const revoked = store.revokeLetter(created.shareToken, created.manageToken);
    assert.equal(revoked.ok, true);
    assert.equal(store.readPublicLetter(created.shareToken).status, 'revoked');
    const unlockRevoked = store.unlockLetter(created.shareToken, '');
    assert.equal(unlockRevoked.ok, false);
    if (!unlockRevoked.ok) assert.equal(unlockRevoked.code, 'revoked');

    const status = store.getManageStatus(created.shareToken, created.manageToken);
    assert.equal(status.ok, true);
    if (status.ok) assert.equal(status.status, 'revoked');
  } finally {
    store.close();
  }
});

test('validateCreateLetterInput rejects invalid payloads and untrusted image formats', () => {
  assert.throws(() => validateCreateLetterInput(samplePayload({ recipientName: '   ' })));
  assert.throws(() => validateCreateLetterInput(samplePayload({ message: '' })));
  assert.throws(() =>
    validateCreateLetterInput(
      samplePayload({ imageDataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' })
    )
  );
  assert.throws(() =>
    validateCreateLetterInput(
      samplePayload({
        openingAt: '2026-08-10T00:00:00.000Z',
        expiresAt: '2026-08-01T00:00:00.000Z',
      })
    )
  );
});
