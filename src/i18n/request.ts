import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { isLocale } from "./locales";

/**
 * next-intl calls this on the server to learn the language and load its messages.
 *
 * The language comes from the [locale] folder through next/root-params (Next.js 16.3+).
 * Unlike reading request headers, that keeps every page fully prerendered, and it works
 * inside "use cache" functions. Server Actions can't read root params, so they pass the
 * language explicitly, which arrives here as `locale`.
 */
export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const segment = await rootParams.locale();
    if (!isLocale(segment)) notFound();
    locale = segment;
  }
  if (!isLocale(locale)) notFound();

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    // The clinic's time zone, so the server and every visitor's browser format times the same way.
    timeZone: "Asia/Dubai",
  };
});
