import { NextResponse, type NextRequest } from "next/server";
import { MIN_SECRET_LENGTH, STAFF_COOKIE, verifySessionToken } from "@/lib/staff-session";

/**
 * Proxy (called Middleware before Next.js 16): runs before staff pages are served.
 *
 * It's a quick, early check that sends signed-out visitors to the sign-in page
 * before any page code runs. It's not the only lock: the staff page and every
 * staff Server Action check the session again on the server, because a matcher
 * change could silently stop this file from running.
 */
export async function proxy(request: NextRequest) {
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

// Run only for staff pages. Public pages, images and scripts never go through it.
export const config = {
  matcher: ["/staff/:path*"],
};
