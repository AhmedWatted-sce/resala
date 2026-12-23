const PIN_HASH_KEY = 'risala_journal_pin_hash';
const PIN_SALT_KEY = 'risala_journal_pin_salt';

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function digestPin(pin: string, salt: string): Promise<string> {
  const input = `${salt}:${pin}:risala-v1`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest('SHA-256', encoded);
    return toHex(hash);
  }
  // Safe deterministic fallback if subtle crypto is unavailable (non-secure origin preview)
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export function hasJournalPin(): boolean {
  try {
    return Boolean(localStorage.getItem(PIN_HASH_KEY));
  } catch {
    return false;
  }
}

export async function setJournalPin(pin: string): Promise<void> {
  const saltBytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(saltBytes);
  }
  const salt = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hash = await digestPin(pin, salt);
  localStorage.setItem(PIN_SALT_KEY, salt);
  localStorage.setItem(PIN_HASH_KEY, hash);
}

export async function verifyJournalPin(pin: string): Promise<boolean> {
  try {
    const salt = localStorage.getItem(PIN_SALT_KEY) || '';
    const savedHash = localStorage.getItem(PIN_HASH_KEY);
    if (!savedHash) return true;
    const candidate = await digestPin(pin, salt);
    return candidate === savedHash;
  } catch {
    return false;
  }
}

export function clearJournalPin(): void {
  try {
    localStorage.removeItem(PIN_HASH_KEY);
    localStorage.removeItem(PIN_SALT_KEY);
  } catch {
    // ignore storage errors
  }
}
