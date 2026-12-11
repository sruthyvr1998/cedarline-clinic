/** @jest-environment node */
// Node.js, because the session code uses the Web Crypto API (crypto.subtle).
import { SESSION_HOURS, createSessionToken, verifySessionToken } from "./staff-session";

const secret = "a-test-secret-that-is-at-least-32-characters";
const now = Date.UTC(2026, 11, 10, 9, 0);
const hour = 60 * 60 * 1000;

it("accepts a token it signed until the session ends", async () => {
  const token = await createSessionToken(secret, now);
  await expect(verifySessionToken(token, secret, now + hour)).resolves.toBe(true);
  await expect(verifySessionToken(token, secret, now + SESSION_HOURS * hour)).resolves.toBe(false);
});

it("rejects a token signed with a different secret", async () => {
  const token = await createSessionToken("another-secret-that-is-at-least-32-chars", now);
  await expect(verifySessionToken(token, secret, now)).resolves.toBe(false);
});

it("rejects a token whose expiry time was changed", async () => {
  const [, signature] = (await createSessionToken(secret, now)).split(".");
  const longerExpiry = now + 1000 * hour;
  await expect(verifySessionToken(`${longerExpiry}.${signature}`, secret, now)).resolves.toBe(false);
});

it("rejects missing and malformed tokens", async () => {
  for (const token of [undefined, "", "abc", "123", "123.", "12.ab.cd", "x1.abc", "999999999999999.$$$"]) {
    await expect(verifySessionToken(token, secret, now)).resolves.toBe(false);
  }
});
