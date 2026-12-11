/**
 * HTTP security headers for every response (applied in next.config.ts).
 *
 * Content Security Policy: the browser only runs scripts and loads styles,
 * images, fonts and connections from this site, never from another domain,
 * and other sites can't put our pages in a frame. Two exceptions: the
 * OpenStreetMap map on the contact page (a frame only), and Cloudflare Turnstile,
 * the spam check on the booking form (its script and its frame).
 *
 * Why 'unsafe-inline' for scripts: our pages are prerendered once at build time
 * (static shell / Partial Prerendering), and Next.js puts small inline scripts
 * in that HTML. A stricter nonce-based CSP needs a new nonce on every request,
 * which means rendering every page per request and giving up the static shell.
 * For a public site with no third-party scripts we keep static rendering, and
 * still block scripts from other domains, plugins, <base> tag changes and
 * form posts to other sites.
 */
export function contentSecurityPolicy(isDev: boolean): string {
  return [
    "default-src 'self'",
    // Development only: the dev server's fast refresh needs eval().
    // Cloudflare Turnstile's script, for the spam check on the booking form.
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
    // styled-components (booking widget preview) and next/font add inline <style> tags.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    // The contact page map and the Turnstile check. Each runs in its own frame, so its
    // scripts can't touch our page.
    "frame-src https://www.openstreetmap.org https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function securityHeaders(isDev: boolean) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(isDev) },
    // Browsers must trust our Content-Type and not guess ("sniff") one.
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Other sites see only our domain in the Referer header, not full page URLs.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Older browsers' version of frame-ancestors 'none' (stops clickjacking).
    { key: "X-Frame-Options", value: "DENY" },
    // The site never needs these browser features, so turn them off.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    // Once a browser has visited over HTTPS, it never uses plain HTTP for the site (ignored on localhost).
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ];
}
