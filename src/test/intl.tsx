import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import type { Locale } from "@/i18n/locales";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";

export const messages = { en, ar };

/** Renders a Client Component inside next-intl, the way app/[locale]/layout.tsx does on the real site. */
export function renderWithIntl(ui: ReactElement, { locale = "en", ...options }: RenderOptions & { locale?: Locale } = {}) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="Asia/Dubai">
      {ui}
    </NextIntlClientProvider>,
    options,
  );
}
