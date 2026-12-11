import "server-only";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Cloudflare Turnstile (a free "are you human?" check): asks Cloudflare whether the token the
 * browser sent is real, unused and less than 5 minutes old.
 *
 * The widget in the browser proves nothing by itself: anyone can send any string as a token.
 * Only this server-side check counts. If Cloudflare can't be reached, the answer is "no"
 * (fail closed), so no email is sent on an unchecked request.
 */
export async function verifyTurnstileToken(token: string | undefined, secret: string): Promise<boolean> {
  // Real tokens are at most 2048 characters (Cloudflare's limit).
  if (!token || token.length > 2048) return false;
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: unknown };
    return result.success === true;
  } catch {
    return false;
  }
}
