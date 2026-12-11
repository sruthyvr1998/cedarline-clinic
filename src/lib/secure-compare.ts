import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Compares two secrets in constant time. A normal `===` stops at the first
 * wrong character, so response times could reveal how much of a guess was
 * right. Hashing first gives both sides the same length, which
 * timingSafeEqual needs.
 */
export function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}
