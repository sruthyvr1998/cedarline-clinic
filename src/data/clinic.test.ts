/** @jest-environment node */
import { siteUrl } from "./clinic";

it("uses the live Vercel domain when Vercel builds the site", () => {
  expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "cedarline-clinic.vercel.app" })).toBe(
    "https://cedarline-clinic.vercel.app",
  );
});

it("prefers a domain set by hand, without a trailing slash", () => {
  expect(
    siteUrl({ NEXT_PUBLIC_SITE_URL: "https://www.example.com/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" }),
  ).toBe("https://www.example.com");
});

it("falls back to a placeholder on a laptop and in GitHub Actions", () => {
  expect(siteUrl({})).toBe("https://cedarline.example");
});
