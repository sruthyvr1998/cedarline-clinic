import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { MIN_SECRET_LENGTH, STAFF_COOKIE, verifySessionToken } from "@/lib/staff-session";

/**
 * Proxy (called Middleware before Next.js 16): runs before pages are served. It has two jobs.
 *
 * 1. Languages (public pages), handled by next-intl:
 *    - /book is served from app/[locale]/book as English (a rewrite, so the address stays /book);
 *    - /ar/book is served as Arabic;
 *    - /en/book redirects to /book, so each page has one English address;
 *    - on the home page, a visitor whose browser prefers Arabic, or who chose Arabic
 *      before (NEXT_LOCALE cookie), is sent to /ar.
 *
 * 2. The staff area: a quick, early check that sends signed-out visitors to the sign-in
 *    page before any page code runs. It's not the only lock: the staff page and every
 *    staff Server Action check the session again on the server, because a matcher
 *    change could silently stop this file from running.
 */
const handleLanguages = createMiddleware(routing);

function isStaffPath(pathname: string) {
  return pathname === "/staff" || pathname.startsWith("/staff/");
}

async function guardStaffArea(request: NextRequest) {
  const secret = process.env.STAFF_SESSION_SECRET;
  const signedIn =
    !!secret &&
    secret.length >= MIN_SECRET_LENGTH &&
    (await verifySessionToken(request.cookies.get(STAFF_COOKIE)?.value, secret));

  const onSignInPage = request.nextUrl.pathname === "/staff/login";

  if (!signedIn && !onSignInPage) {
    return NextResponse.redirect(new URL("/staff/login", request.url));
  }
  if (signedIn && onSignInPage) {
    return NextResponse.redirect(new URL("/staff", request.url));
  }
  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  if (isStaffPath(request.nextUrl.pathname)) return guardStaffArea(request);
  return handleLanguages(request);
}

// Pages only: not the API, Next.js's own files, or files with a dot in the name
// (images, the widget script, sitemap.xml, robots.txt).
export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
