export const RECOVERY_KEY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const RECOVERY_KEY_LENGTH = 16;

// Crockford base32 drops I, L, O and U; readers still type them, so fold the
// look-alikes onto the digits they meant instead of rejecting the key.
const LOOK_ALIKES: Record<string, string> = { I: "1", L: "1", O: "0" };

export function normalizeRecoveryKey(input: string): string | null {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleaned.length !== RECOVERY_KEY_LENGTH) return null;

  let normalized = "";
  for (const character of cleaned) {
    const mapped = LOOK_ALIKES[character] ?? character;
    if (!RECOVERY_KEY_ALPHABET.includes(mapped)) return null;
    normalized += mapped;
  }
  return normalized;
}

export function formatRecoveryKey(key: string): string {
  return key.match(/.{1,4}/g)?.join("-") ?? key;
}