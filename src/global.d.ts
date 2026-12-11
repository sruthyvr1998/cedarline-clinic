import type { Locale } from "@/i18n/locales";
import type messages from "../messages/en.json";

// Makes next-intl type-safe: t("BookingForm.fullName") is checked against the English
// messages, so a typo in a key is a TypeScript error instead of missing text on the page.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
