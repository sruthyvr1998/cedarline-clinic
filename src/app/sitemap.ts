import type { MetadataRoute } from "next";
import { clinic } from "@/data/clinic";
import { serviceSlugs } from "@/data/services";
import { defaultLocale, locales } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";

const pages = ["/", "/services", ...serviceSlugs.map((slug) => `/services/${slug}`), "/doctors", "/book", "/contact", "/partners"];

function absoluteUrl(locale: (typeof locales)[number], href: string): string {
  return new URL(getPathname({ locale, href }), clinic.url).toString();
}

/**
 * /sitemap.xml: every public page once, with its English and Arabic addresses
 * (hreflang alternates), so search engines find both versions and link them together.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((href) => ({
    url: absoluteUrl(defaultLocale, href),
    alternates: {
      languages: Object.fromEntries(locales.map((locale) => [locale, absoluteUrl(locale, href)])),
    },
  }));
}
