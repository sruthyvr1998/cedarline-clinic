import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  MIN_SECRET_LENGTH,
  SESSION_HOURS,
  STAFF_COOKIE,
  createSessionToken,
  verifySessionToken,
} from "@/lib/staff-session";

/**
 * Staff sign-in for the notice editor. One shared password, kept only in a
 * server environment variable, is enough for this demo; a real clinic would
 * give each staff member their own account.
 */
export function getStaffConfig(): { password: string; secret: string } | null {
  const password = process.env.STAFF_PASSWORD;
  const secret = process.env.STAFF_SESSION_SECRET;
  if (!password || !secret || secret.length < MIN_SECRET_LENGTH) return null;
  return { password, secret };
}

/** The real session check. proxy.ts only does a quick early redirect. */
export async function isStaffSignedIn(): Promise<boolean> {
  // Read the cookie first, even when sign-in isn't set up. Reading request data
  // is what tells Next.js to render staff pages per request. If we returned
  // early here, a build without the secrets would prerender /staff as a fixed
  // redirect to the sign-in page.
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  const config = getStaffConfig();
  if (!config) return false;
  return verifySessionToken(token, config.secret);
}

/** For staff pages: anyone without a valid session goes to the sign-in page. */
export async function requireStaff(): Promise<void> {
  // The session check compares the expiry with the current time, which differs
  // per request. connection() keeps it out of any prerender or prefetch.
  await connection();
  if (!(await isStaffSignedIn())) redirect("/staff/login");
}

const cookieOptions = {
  httpOnly: true, // page scripts can't read it, so an XSS bug can't steal it
  secure: process.env.NODE_ENV === "production", // HTTPS only on the live site
  sameSite: "strict", // never sent on requests started by other websites (CSRF)
  path: "/staff", // only sent to staff pages, not to every page of the site
} as const;

export async function startStaffSession(secret: string): Promise<void> {
  (await cookies()).set(STAFF_COOKIE, await createSessionToken(secret), {
    ...cookieOptions,
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function endStaffSession(): Promise<void> {
  (await cookies()).delete({ name: STAFF_COOKIE, path: cookieOptions.path });
}
