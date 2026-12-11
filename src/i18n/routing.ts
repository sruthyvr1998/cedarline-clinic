import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

/**
 * How languages appear in the address:
 * English keeps the short addresses it always had (/book, /services/dental-care),
 * and Arabic gets a prefix (/ar/book, /ar/services/dental-care).
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
});
