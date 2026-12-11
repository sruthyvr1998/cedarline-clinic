// The site's languages. This file imports nothing, so the data files can use these types
// and the booking widget (built separately with Webpack) can still share those data files.

export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Text stored in every language of the site. TypeScript reports any missing translation. */
export type Localized<T = string> = Record<Locale, T>;

/** Arabic is written right to left. */
export function directionOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
