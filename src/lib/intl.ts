import type { Locale } from "@/i18n/locales";

/**
 * Locale codes for the browser's built-in Intl APIs: UAE English (British-style dates with
 * "2:00 PM") and Arabic with Western digits, which most UAE websites use. Fixing the codes
 * here means the server and every browser produce exactly the same text.
 */
const INTL_LOCALE: Record<Locale, string> = { en: "en-AE", ar: "ar-AE-u-nu-latn" };

/** "14:00" -> "2:00 PM" (English) or "2:00 م" (Arabic) */
export function formatTimeOfDay(locale: Locale, time: string): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    new Date(`1970-01-01T${time}:00Z`),
  );
}

/** "2026-11-25" -> "Wednesday, 25 November 2026" (English) or "الأربعاء، 25 نوفمبر 2026" (Arabic) */
export function formatIsoDate(locale: Locale, isoDate: string): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

/** "ml" -> "Malayalam" (English) or "المالايالامية" (Arabic) */
export function languageName(locale: Locale, code: string): string {
  return new Intl.DisplayNames([INTL_LOCALE[locale]], { type: "language" }).of(code) ?? code;
}

/** ["English", "Arabic"] -> "English and Arabic" (English) or "الإنجليزية والعربية" (Arabic) */
export function formatList(locale: Locale, items: string[]): string {
  return new Intl.ListFormat(INTL_LOCALE[locale], { type: "conjunction" }).format(items);
}
