import nextConfig from "../../next.config";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

it("only allows this site's own scripts, and blocks frames, plugins and outside form posts", () => {
  const csp = contentSecurityPolicy(false);
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("form-action 'self'");
  // Only two outside domains, each only where it's needed: the OpenStreetMap map (a frame) and
  // Cloudflare Turnstile, the booking form's spam check (its script and its frame).
  const directives = Object.fromEntries(csp.split("; ").map((part) => [part.split(" ")[0], part]));
  expect(new Set(csp.match(/https?:\/\/[^\s;]+/g))).toEqual(
    new Set(["https://www.openstreetmap.org", "https://challenges.cloudflare.com"]),
  );
  expect(directives["frame-src"]).toBe("frame-src https://www.openstreetmap.org https://challenges.cloudflare.com");
  expect(directives["script-src"]).toBe("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com");
  expect(directives["connect-src"]).toBe("connect-src 'self'");
});

it("allows Google Analytics' domains only when analytics is switched on", () => {
  const directives = (csp: string) => Object.fromEntries(csp.split("; ").map((part) => [part.split(" ")[0], part]));
  const off = directives(contentSecurityPolicy(false));
  const on = directives(contentSecurityPolicy(false, { analytics: true }));

  expect(JSON.stringify(off)).not.toMatch(/google/);
  // Google's own list for GA4 without ads features (developers.google.com/tag-platform/security/guides/csp).
  expect(on["script-src"]).toBe(
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com",
  );
  expect(on["img-src"]).toBe("img-src 'self' blob: data: https://www.googletagmanager.com https://*.google-analytics.com");
  expect(on["connect-src"]).toBe(
    "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com",
  );
  // Nothing else changes: still no frames from Google, and no plugins.
  expect(on["frame-src"]).toBe(off["frame-src"]);
  expect(on["object-src"]).toBe("object-src 'none'");
});

it("allows eval() only in development", () => {
  expect(contentSecurityPolicy(false)).not.toContain("'unsafe-eval'");
  expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
});

it("sends the security headers on every route", async () => {
  const [rule] = (await nextConfig.headers?.()) ?? [];
  expect(rule?.source).toBe("/(.*)");
  const keys = rule?.headers.map((header) => header.key);
  expect(keys).toEqual(securityHeaders(false).map((header) => header.key));
  expect(rule?.headers).toContainEqual({ key: "X-Content-Type-Options", value: "nosniff" });
  expect(nextConfig.poweredByHeader).toBe(false);
});
