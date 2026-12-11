import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";

/**
 * A stand-in for "next-intl/server" in tests. The real one needs a running Next.js
 * server to know the page's language; this one uses a fixed language. Use it as:
 *   jest.mock("next-intl/server", () => jest.requireActual("@/test/intl-server").fakeServerIntl("en"));
 */
export function fakeServerIntl(locale: Locale) {
  const messages = { en, ar }[locale];
  return {
    getLocale: async () => locale,
    getTranslations: async (namespace?: string) =>
      createTranslator({ locale, messages, namespace: namespace as never }),
  };
}
