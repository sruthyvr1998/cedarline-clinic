import type { Metadata } from "next";
import { defaultLocale, locales, type Locale } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";

/**
 * The canonical address and the hreflang links for one page. For "/book" on the Arabic site:
 * canonical /ar/book, and en -> /book, ar -> /ar/book, x-default -> /book.
 * Search engines then show each visitor the version in their language, and don't treat
 * the English and Arabic pages as duplicates. Relative URLs are completed with metadataBase.
 */
export function alternatesFor(locale: Locale, href: string): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const language of locales) languages[language] = getPathname({ locale: language, href });
  languages["x-default"] = getPathname({ locale: defaultLocale, href });
  return { canonical: getPathname({ locale, href }), languages };
}
