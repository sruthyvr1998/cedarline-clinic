/**
 * @jest-environment node
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { theme } from "./theme";

// The website's design tokens (Tailwind @theme in globals.css). The widget must look the same,
// so these tests fail if someone changes a brand colour in one place but not the other.
const siteCss = readFileSync(path.join(__dirname, "../../src/app/globals.css"), "utf8");

it("uses the same brand colours as the website", () => {
  const siteBrand = Object.fromEntries(
    [...siteCss.matchAll(/--color-brand-(\d+):\s*(#[0-9a-f]{6})/gi)].map(([, shade, hex]) => [shade, hex.toLowerCase()]),
  );
  expect(Object.keys(siteBrand).length).toBeGreaterThan(0);
  expect(theme.colors.brand).toEqual(siteBrand);
});

it("uses the same body text colour as the website", () => {
  expect(siteCss).toMatch(new RegExp(`body\\s*{[^}]*color:\\s*${theme.colors.text};`, "i"));
});
