/**
 * Signed staff session tokens, built on the Web Crypto API (no libraries).
 *
 * A token is "<expiry time>.<signature>". The signature is an HMAC-SHA256 of the
 * expiry time made with a server-only secret, so the browser can hold the token
 * but cannot change the expiry or make a new token without the secret.
 *
 * Kept free of Next.js imports so that both proxy.ts and the server code can use it.
 */

export const STAFF_COOKIE = "cedarline_staff";
export const SESSION_HOURS = 8;
export const MIN_SECRET_LENGTH = 32;

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

const payload = (expiresAt: number) => encoder.encode(`cedarline-staff:${expiresAt}`);

export async function createSessionToken(secret: string, now = Date.now()): Promise<string> {
  const expiresAt = now + SESSION_HOURS * 60 * 60 * 1000;
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), payload(expiresAt));
  return `${expiresAt}.${toBase64Url(signature)}`;
}

/** True only for an unexpired token signed with this secret. */
export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  now = Date.now(),
): Promise<boolean> {
  if (!token) return false;
  const [expiry, signature, ...rest] = token.split(".");
  if (rest.length > 0 || !/^\d{1,15}$/.test(expiry ?? "") || !signature) return false;

  const expiresAt = Number(expiry);
  if (expiresAt <= now) return false;

  const signatureBytes = fromBase64Url(signature);
  if (!signatureBytes) return false;

  // subtle.verify compares in constant time, so the check doesn't leak how
  // much of a forged signature was right.
  return crypto.subtle.verify("HMAC", await hmacKey(secret), signatureBytes, payload(expiresAt));
}
