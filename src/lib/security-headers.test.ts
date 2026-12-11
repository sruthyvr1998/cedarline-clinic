import nextConfig from "../../next.config";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

it("only allows this site's own scripts, and blocks frames, plugins and outside form posts", () => {
  const csp = contentSecurityPolicy(false);
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("form-action 'self'");
  expect(csp).not.toMatch(/https?:/); // no other domains anywhere in the policy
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
