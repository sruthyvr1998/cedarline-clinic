"use client";

import { useTranslations } from "next-intl";
import { COOKIE_SETTINGS_BUTTON_ID, openConsentSettings } from "@/lib/analytics";

/** "Cookie settings" in the footer: lets visitors change their analytics choice at any time. */
export function CookieSettingsButton() {
  const t = useTranslations("Consent");
  return (
    <button
      id={COOKIE_SETTINGS_BUTTON_ID}
      type="button"
      onClick={openConsentSettings}
      className="text-brand-700 hover:text-brand-800"
    >
      {t("settings")}
    </button>
  );
}
