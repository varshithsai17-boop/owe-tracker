// PIN hashing (SHA-256 of `${SESSION_SECRET}:${pin}`) via Web Crypto.
// Deterministic so we can verify by recomputing. Adequate for a personal
// app-unlock PIN; the hash + secret live server-side only.
const enc = new TextEncoder();

export async function hashPin(secret, pin) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${secret || ''}:${pin}`));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isValidPinFormat(pin) {
  return /^\d{4,12}$/.test(String(pin || ''));
}
