import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const ALLOWED_ENVELOPE_DESIGNS = [
  'ivory-brass',
  'obsidian-gold',
  'olive-botanical',
  'midnight-star',
  'parchment-ink',
  'rose-linen',
] as const;

export const ALLOWED_LETTER_DESIGNS = [
  'classic-framed',
  'editorial-minimal',
  'manuscript-ornate',
  'velvet-night',
  'botanical-calm',
] as const;

export const ALLOWED_BACKGROUNDS = [
  'alabaster',
  'warm-parchment',
  'sage-mist',
  'midnight-silk',
  'rose-dawn',
  'obsidian-velvet',
] as const;

export const ALLOWED_FONTS = [
  'amiri',
  'naskh',
  'scheherazade',
  'markazi',
  'tajawal',
  'aref-ruqaa',
] as const;

export type EnvelopeDesignId = (typeof ALLOWED_ENVELOPE_DESIGNS)[number];
export type LetterPaperDesignId = (typeof ALLOWED_LETTER_DESIGNS)[number];
export type LetterBackgroundId = (typeof ALLOWED_BACKGROUNDS)[number];
export type LetterFontId = (typeof ALLOWED_FONTS)[number];

export interface CreateLetterPayload {
  recipientName: string;
  senderName?: string;
  message: string;
  envelopeDesign: EnvelopeDesignId;
  letterDesign: LetterPaperDesignId;
  backgroundId: LetterBackgroundId;
  fontId: LetterFontId;
  signature?: string;
  imageDataUrl?: string;
  openingAt?: string;
  expiresAt?: string;
  accessCode?: string;
}

export interface SharedEnvelopePublic {
  shareToken: string;
  recipientName: string;
  senderName: string;
  envelopeDesign: EnvelopeDesignId;
  openingAt: string | null;
  expiresAt: string | null;
  requiresPasscode: boolean;
  isLockedByDate: boolean;
  createdAt: string;
}

export interface SharedLetterContent {
  recipientName: string;
  senderName: string;
  message: string;
  envelopeDesign: EnvelopeDesignId;
  letterDesign: LetterPaperDesignId;
  backgroundId: LetterBackgroundId;
  fontId: LetterFontId;
  signature: string;
  imageDataUrl: string | null;
  openingAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export type LetterReadResponse =
  | { status: 'not_found' }
  | { status: 'revoked'; revokedAt: string }
  | { status: 'expired'; expiresAt: string }
  | { status: 'scheduled'; envelope: SharedEnvelopePublic }
  | { status: 'passcode_required'; envelope: SharedEnvelopePublic }
  | { status: 'ready'; envelope: SharedEnvelopePublic; letter: SharedLetterContent };

export type UnlockLetterResult =
  | { ok: true; envelope: SharedEnvelopePublic; letter: SharedLetterContent }
  | {
      ok: false;
      code: 'not_found' | 'revoked' | 'expired' | 'scheduled' | 'invalid_passcode' | 'rate_limited';
      message: string;
    };

export type ManageLetterResult =
  | { ok: true; status: 'active' | 'scheduled' | 'revoked' | 'expired'; openingAt: string | null; expiresAt: string | null; revokedAt: string | null }
  | { ok: false; code: 'not_found' | 'unauthorized' | 'invalid_input'; message: string };

interface DbLetterRow {
  id: string;
  share_token: string;
  manage_token_hash: string;
  recipient_name: string;
  sender_name: string;
  message: string;
  envelope_design: string;
  letter_design: string;
  background_id: string;
  font_id: string;
  signature: string;
  image_data_url: string | null;
  opening_at: string | null;
  expires_at: string | null;
  access_code_hash: string | null;
  created_at: string;
  revoked_at: string | null;
}

const IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_DATA_URL_LEN = 2_000_000;
const MAX_PASSCODE_ATTEMPTS = 8;
const PASSCODE_WINDOW_MS = 15 * 60 * 1000;

function isAllowed<T extends readonly string[]>(list: T, val: unknown): val is T[number] {
  return typeof val === 'string' && (list as readonly string[]).includes(val);
}

function parseOptionalIsoDate(raw: unknown, fieldName: string): string | null {
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof raw !== 'string') {
    throw new Error(`صيغة ${fieldName} غير صالحة`);
  }
  const trimmed = raw.trim();
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new Error(`تاريخ ${fieldName} غير صالح`);
  }
  return new Date(parsed).toISOString();
}

function hashManageToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

function verifyManageToken(token: string, expectedHex: string): boolean {
  if (!token || !expectedHex) return false;
  const candidateHex = hashManageToken(token);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function hashAccessCode(code: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(code.trim(), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyAccessCode(code: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(code.trim(), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function generateUnguessableToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function validateCreateLetterInput(raw: unknown): CreateLetterPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('بيانات الرسالة غير مكتملة');
  }
  const obj = raw as Record<string, unknown>;

  const recipientName = typeof obj.recipientName === 'string' ? obj.recipientName.trim() : '';
  if (!recipientName || recipientName.length > 80) {
    throw new Error('يرجى كتابة اسم المستلم (بحد أقصى 80 حرفاً)');
  }

  const senderName = typeof obj.senderName === 'string' ? obj.senderName.trim() : '';
  if (senderName.length > 80) {
    throw new Error('اسم المرسل يجب ألا يتجاوز 80 حرفاً');
  }

  const message = typeof obj.message === 'string' ? obj.message.trim() : '';
  if (!message || message.length > 6000) {
    throw new Error('يرجى كتابة نص الرسالة (بحد أقصى 6000 حرف)');
  }

  const signature = typeof obj.signature === 'string' ? obj.signature.trim() : '';
  if (signature.length > 80) {
    throw new Error('التوقيع يجب ألا يتجاوز 80 حرفاً');
  }

  const envelopeDesign: EnvelopeDesignId = isAllowed(ALLOWED_ENVELOPE_DESIGNS, obj.envelopeDesign)
    ? obj.envelopeDesign
    : 'ivory-brass';
  const letterDesign: LetterPaperDesignId = isAllowed(ALLOWED_LETTER_DESIGNS, obj.letterDesign)
    ? obj.letterDesign
    : 'classic-framed';
  const backgroundId: LetterBackgroundId = isAllowed(ALLOWED_BACKGROUNDS, obj.backgroundId)
    ? obj.backgroundId
    : 'alabaster';
  const fontId: LetterFontId = isAllowed(ALLOWED_FONTS, obj.fontId)
    ? obj.fontId
    : 'amiri';

  let imageDataUrl: string | undefined;
  if (typeof obj.imageDataUrl === 'string' && obj.imageDataUrl.trim()) {
    const img = obj.imageDataUrl.trim();
    if (img.length > MAX_IMAGE_DATA_URL_LEN || !IMAGE_DATA_URL_RE.test(img)) {
      throw new Error('الصورة المرفقة غير صالحة أو يتجاوز حجمها الحد المسموح');
    }
    imageDataUrl = img;
  }

  const openingAt = parseOptionalIsoDate(obj.openingAt, 'موعد الفتح') ?? undefined;
  const expiresAt = parseOptionalIsoDate(obj.expiresAt, 'انتهاء الصلاحية') ?? undefined;

  if (openingAt && expiresAt && Date.parse(expiresAt) <= Date.parse(openingAt)) {
    throw new Error('يجب أن يكون تاريخ انتهاء الصلاحية بعد موعد فتح الرسالة');
  }

  let accessCode: string | undefined;
  if (typeof obj.accessCode === 'string' && obj.accessCode.trim()) {
    const code = obj.accessCode.trim();
    if (code.length < 2 || code.length > 32) {
      throw new Error('رمز الوصول يجب أن يكون بين حرفين و32 حرفاً');
    }
    accessCode = code;
  }

  return {
    recipientName,
    senderName,
    message,
    envelopeDesign,
    letterDesign,
    backgroundId,
    fontId,
    signature,
    imageDataUrl,
    openingAt,
    expiresAt,
    accessCode,
  };
}

export class LettersStore {
  private readonly db: DatabaseSync;
  private readonly unlockAttempts = new Map<string, { count: number; resetAt: number }>();

  constructor(dbPath?: string) {
    const resolved =
      dbPath ||
      path.resolve(process.env.RISALA_DATA_DIR || path.join(process.cwd(), '.data'), 'risala_letters.db');
    if (resolved !== ':memory:') {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }
    this.db = new DatabaseSync(resolved);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS shared_letters (
        id TEXT PRIMARY KEY,
        share_token TEXT NOT NULL UNIQUE,
        manage_token_hash TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        message TEXT NOT NULL,
        envelope_design TEXT NOT NULL,
        letter_design TEXT NOT NULL,
        background_id TEXT NOT NULL,
        font_id TEXT NOT NULL,
        signature TEXT NOT NULL,
        image_data_url TEXT,
        opening_at TEXT,
        expires_at TEXT,
        access_code_hash TEXT,
        created_at TEXT NOT NULL,
        revoked_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_shared_letters_share_token
        ON shared_letters (share_token);
    `);
  }

  close(): void {
    this.db.close();
  }

  createLetter(rawInput: unknown): {
    id: string;
    shareToken: string;
    manageToken: string;
    envelope: SharedEnvelopePublic;
    createdAt: string;
  } {
    const input = validateCreateLetterInput(rawInput);
    const id = `ltr_${crypto.randomUUID()}`;
    const shareToken = generateUnguessableToken();
    const manageToken = generateUnguessableToken();
    const manageTokenHash = hashManageToken(manageToken);
    const accessCodeHash = input.accessCode ? hashAccessCode(input.accessCode) : null;
    const createdAt = new Date().toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO shared_letters (
        id, share_token, manage_token_hash,
        recipient_name, sender_name, message,
        envelope_design, letter_design, background_id, font_id,
        signature, image_data_url, opening_at, expires_at,
        access_code_hash, created_at, revoked_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
    `);

    stmt.run(
      id,
      shareToken,
      manageTokenHash,
      input.recipientName,
      input.senderName || '',
      input.message,
      input.envelopeDesign,
      input.letterDesign,
      input.backgroundId,
      input.fontId,
      input.signature || '',
      input.imageDataUrl ?? null,
      input.openingAt ?? null,
      input.expiresAt ?? null,
      accessCodeHash,
      createdAt
    );

    const isLockedByDate = Boolean(input.openingAt && Date.now() < Date.parse(input.openingAt));

    return {
      id,
      shareToken,
      manageToken,
      createdAt,
      envelope: {
        shareToken,
        recipientName: input.recipientName,
        senderName: input.senderName || '',
        envelopeDesign: input.envelopeDesign,
        openingAt: input.openingAt ?? null,
        expiresAt: input.expiresAt ?? null,
        requiresPasscode: Boolean(accessCodeHash),
        isLockedByDate,
        createdAt,
      },
    };
  }

  private getRowByToken(shareToken: string): DbLetterRow | undefined {
    if (!shareToken || typeof shareToken !== 'string' || shareToken.length > 128) {
      return undefined;
    }
    const stmt = this.db.prepare(`SELECT * FROM shared_letters WHERE share_token = ? LIMIT 1`);
    return stmt.get(shareToken) as DbLetterRow | undefined;
  }

  private buildEnvelope(row: DbLetterRow, nowMs: number): SharedEnvelopePublic {
    const isLockedByDate = Boolean(row.opening_at && nowMs < Date.parse(row.opening_at));
    return {
      shareToken: row.share_token,
      recipientName: row.recipient_name,
      senderName: row.sender_name,
      envelopeDesign: row.envelope_design as EnvelopeDesignId,
      openingAt: row.opening_at,
      expiresAt: row.expires_at,
      requiresPasscode: Boolean(row.access_code_hash),
      isLockedByDate,
      createdAt: row.created_at,
    };
  }

  private buildLetterContent(row: DbLetterRow): SharedLetterContent {
    return {
      recipientName: row.recipient_name,
      senderName: row.sender_name,
      message: row.message,
      envelopeDesign: row.envelope_design as EnvelopeDesignId,
      letterDesign: row.letter_design as LetterPaperDesignId,
      backgroundId: row.background_id as LetterBackgroundId,
      fontId: row.font_id as LetterFontId,
      signature: row.signature,
      imageDataUrl: row.image_data_url,
      openingAt: row.opening_at,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  }

  readPublicLetter(shareToken: string, nowMs = Date.now()): LetterReadResponse {
    const row = this.getRowByToken(shareToken);
    if (!row) return { status: 'not_found' };
    if (row.revoked_at) return { status: 'revoked', revokedAt: row.revoked_at };
    if (row.expires_at && nowMs > Date.parse(row.expires_at)) {
      return { status: 'expired', expiresAt: row.expires_at };
    }

    const envelope = this.buildEnvelope(row, nowMs);
    if (envelope.isLockedByDate) {
      return { status: 'scheduled', envelope };
    }
    if (envelope.requiresPasscode) {
      return { status: 'passcode_required', envelope };
    }
    return {
      status: 'ready',
      envelope,
      letter: this.buildLetterContent(row),
    };
  }

  unlockLetter(shareToken: string, accessCode: string, nowMs = Date.now()): UnlockLetterResult {
    const row = this.getRowByToken(shareToken);
    if (!row) {
      return { ok: false, code: 'not_found', message: 'لم يُعثر على هذه الرسالة' };
    }
    if (row.revoked_at) {
      return { ok: false, code: 'revoked', message: 'تم إلغاء رابط هذه الرسالة' };
    }
    if (row.expires_at && nowMs > Date.parse(row.expires_at)) {
      return { ok: false, code: 'expired', message: 'انتهت صلاحية هذا الرابط' };
    }

    const envelope = this.buildEnvelope(row, nowMs);
    if (envelope.isLockedByDate) {
      return { ok: false, code: 'scheduled', message: 'لم يحن موعد فتح هذه الرسالة بعد' };
    }

    if (row.access_code_hash) {
      const attemptEntry = this.unlockAttempts.get(shareToken);
      if (attemptEntry && nowMs < attemptEntry.resetAt && attemptEntry.count >= MAX_PASSCODE_ATTEMPTS) {
        return {
          ok: false,
          code: 'rate_limited',
          message: 'تم تجاوز عدد المحاولات المسموح؛ يرجى الانتظار قليلاً ثم المحاولة مجدداً',
        };
      }

      const candidate = typeof accessCode === 'string' ? accessCode : '';
      if (!candidate || !verifyAccessCode(candidate, row.access_code_hash)) {
        const nextCount =
          attemptEntry && nowMs < attemptEntry.resetAt ? attemptEntry.count + 1 : 1;
        this.unlockAttempts.set(shareToken, {
          count: nextCount,
          resetAt:
            attemptEntry && nowMs < attemptEntry.resetAt
              ? attemptEntry.resetAt
              : nowMs + PASSCODE_WINDOW_MS,
        });
        return { ok: false, code: 'invalid_passcode', message: 'رمز الوصول غير صحيح' };
      }

      this.unlockAttempts.delete(shareToken);
    }

    return {
      ok: true,
      envelope,
      letter: this.buildLetterContent(row),
    };
  }

  revokeLetter(shareToken: string, manageToken: string, nowMs = Date.now()): ManageLetterResult {
    const row = this.getRowByToken(shareToken);
    if (!row) {
      return { ok: false, code: 'not_found', message: 'الرسالة غير موجودة' };
    }
    if (!verifyManageToken(manageToken, row.manage_token_hash)) {
      return { ok: false, code: 'unauthorized', message: 'غير مصرح بإدارة هذه الرسالة' };
    }
    const revokedAt = row.revoked_at || new Date(nowMs).toISOString();
    if (!row.revoked_at) {
      this.db
        .prepare(`UPDATE shared_letters SET revoked_at = ? WHERE share_token = ?`)
        .run(revokedAt, shareToken);
    }
    return {
      ok: true,
      status: 'revoked',
      openingAt: row.opening_at,
      expiresAt: row.expires_at,
      revokedAt,
    };
  }

  updateLetterLifecycle(
    shareToken: string,
    manageToken: string,
    patch: { openingAt?: string | null; expiresAt?: string | null },
    nowMs = Date.now()
  ): ManageLetterResult {
    const row = this.getRowByToken(shareToken);
    if (!row) {
      return { ok: false, code: 'not_found', message: 'الرسالة غير موجودة' };
    }
    if (!verifyManageToken(manageToken, row.manage_token_hash)) {
      return { ok: false, code: 'unauthorized', message: 'غير مصرح بإدارة هذه الرسالة' };
    }

    let nextOpening = row.opening_at;
    let nextExpires = row.expires_at;
    try {
      if (patch.openingAt !== undefined) {
        nextOpening = parseOptionalIsoDate(patch.openingAt, 'موعد الفتح');
      }
      if (patch.expiresAt !== undefined) {
        nextExpires = parseOptionalIsoDate(patch.expiresAt, 'انتهاء الصلاحية');
      }
      if (nextOpening && nextExpires && Date.parse(nextExpires) <= Date.parse(nextOpening)) {
        return {
          ok: false,
          code: 'invalid_input',
          message: 'يجب أن يكون تاريخ الانتهاء بعد موعد الفتح',
        };
      }
    } catch (err) {
      return {
        ok: false,
        code: 'invalid_input',
        message: err instanceof Error ? err.message : 'بيانات غير صالحة',
      };
    }

    this.db
      .prepare(`UPDATE shared_letters SET opening_at = ?, expires_at = ? WHERE share_token = ?`)
      .run(nextOpening, nextExpires, shareToken);

    const status = row.revoked_at
      ? 'revoked'
      : nextExpires && nowMs > Date.parse(nextExpires)
        ? 'expired'
        : nextOpening && nowMs < Date.parse(nextOpening)
          ? 'scheduled'
          : 'active';

    return {
      ok: true,
      status,
      openingAt: nextOpening,
      expiresAt: nextExpires,
      revokedAt: row.revoked_at,
    };
  }

  getManageStatus(shareToken: string, manageToken: string, nowMs = Date.now()): ManageLetterResult {
    const row = this.getRowByToken(shareToken);
    if (!row) {
      return { ok: false, code: 'not_found', message: 'الرسالة غير موجودة' };
    }
    if (!verifyManageToken(manageToken, row.manage_token_hash)) {
      return { ok: false, code: 'unauthorized', message: 'غير مصرح بإدارة هذه الرسالة' };
    }
    const status = row.revoked_at
      ? 'revoked'
      : row.expires_at && nowMs > Date.parse(row.expires_at)
        ? 'expired'
        : row.opening_at && nowMs < Date.parse(row.opening_at)
          ? 'scheduled'
          : 'active';

    return {
      ok: true,
      status,
      openingAt: row.opening_at,
      expiresAt: row.expires_at,
      revokedAt: row.revoked_at,
    };
  }
}
