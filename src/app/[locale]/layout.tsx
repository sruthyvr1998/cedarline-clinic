import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Analytics } from "@/components/analytics";
import { ClinicNotice } from "@/components/clinic-notice";
import { LeadSourceTracker } from "@/components/lead-source-tracker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { clinic, getClinic } from "@/data/clinic";
import { directionOf, locales } from "@/i18n/locales";
import { gaMeasurementId } from "@/lib/analytics-config";
import { cairo, geistSans } from "../fonts";
import "../globals.css";

// Both languages are prerendered at build time. With Cache Components, a root param
// like [locale] must list its values here.
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// SEO: every page gets "<page title> | Cedarline Clinic" (or the Arabic version) unless it sets its own.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    metadataBase: new URL(clinic.url),
    title: { default: t("siteTitle"), template: t("titleTemplate") },
    description: t("siteDescription"),
  };
}

/**
 * The root layout for public pages, used for /... (English) and /ar/... (Arabic).
 * lang and dir on <html> switch the whole page to right-to-left for Arabic; the
 * styles use logical classes (ps-5, text-start, start-4) that follow that direction.
 */
export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const [locale, t, messages] = await Promise.all([getLocale(), getTranslations("Common"), getMessages()]);

  const clinicName = getClinic(locale).name;
  const measurementId = gaMeasurementId();

  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className={`${geistSans.variable} ${cairo.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {/* Only the messages that Client Components use are sent to the browser. */}
        <NextIntlClientProvider
          messages={{
            Header: messages.Header,
            BookingForm: messages.BookingForm,
            Error: messages.Error,
            Consent: messages.Consent,
          }}
        >
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
          >
            {t("skipToContent")}
          </a>
          {/* Google Analytics and its cookie banner, only when a measurement ID is set. The banner
              comes early in the page, so screen reader users meet it before the content. */}
          {measurementId && <Analytics measurementId={measurementId} />}
          <LeadSourceTracker />
          <ClinicNotice />
          <SiteHeader clinicName={clinicName} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <WhatsAppButton clinicName={clinicName} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
