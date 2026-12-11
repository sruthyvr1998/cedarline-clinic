import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { Clock, MessageCircle, Phone } from "lucide-react";
import { BookingForm } from "@/components/booking-form";
import { PhoneLink } from "@/components/phone-link";
import { getClinic } from "@/data/clinic";
import { getServices } from "@/data/services";
import type { Locale } from "@/i18n/locales";
import { bookingDefaultsFromUrl } from "@/lib/booking";
import { confirmationEmailSettings } from "@/lib/confirmation-email";
import { whatsappHref } from "@/lib/contact-links";
import { getOpeningHours } from "@/lib/opening-hours";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Metadata")]);
  return {
    title: t("bookTitle"),
    description: t("bookDescription"),
    alternates: alternatesFor(locale, "/book"),
  };
}

const steps = ["send", "call", "visit"] as const;

export default async function BookPage({ searchParams }: PageProps<"/[locale]/book">) {
  const [locale, t, tCommon, tWhatsApp, hours] = await Promise.all([
    getLocale(),
    getTranslations("BookPage"),
    getTranslations("Common"),
    getTranslations("WhatsApp"),
    getOpeningHours(),
  ]);
  const clinic = getClinic(locale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight text-slate-900 rtl:tracking-normal">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">{t("intro")}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* The form needs ?service=, ?date= and ?time= from the URL, which are only known when the
              page is requested, so it sits inside Suspense while the rest of the page stays static. */}
          <Suspense fallback={<FormSkeleton />}>
            <BookingFormFromUrl searchParams={searchParams} locale={locale} clinicName={clinic.name} />
          </Suspense>
        </div>

        <aside className="h-fit space-y-6 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <div>
            <h2 className="font-semibold text-slate-900">{t("nextTitle")}</h2>
            <ol className="mt-3 list-decimal space-y-2 ps-5 text-slate-600">
              {steps.map((step) => (
                <li key={step}>{t(`steps.${step}`)}</li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Clock className="size-4" aria-hidden="true" /> {tCommon("openingHours")}
            </h2>
            <dl className="mt-2 space-y-1 text-sm text-slate-600">
              {hours.map((row) => (
                <div key={row.days} className="flex justify-between gap-4">
                  <dt>{row.days}</dt>
                  <dd className="font-medium text-slate-800">{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="space-y-2 text-slate-700">
            <p className="flex flex-wrap items-center gap-2">
              <Phone className="size-4" aria-hidden="true" /> {t("preferToCall")}
              <PhoneLink phone={clinic.phone} className="font-medium text-brand-700 hover:text-brand-800" />
            </p>
            <p className="flex items-center gap-2">
              <MessageCircle className="size-4" aria-hidden="true" />
              <a
                href={whatsappHref(clinic.whatsapp, tWhatsApp("message", { clinic: clinic.name }))}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-700 hover:text-brand-800"
              >
                {t("orWhatsApp")}
                <span className="sr-only"> {tCommon("newTab")}</span>
              </a>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/**
 * Reads ?service=dental-care (from the "Book this service" button) and ?date= and ?time=
 * (from the booking widget on partner websites) on the server. The form is then sent as HTML
 * with the page. Reading them with useSearchParams in the browser meant the form only appeared
 * after all the JavaScript had loaded.
 */
async function BookingFormFromUrl({
  searchParams,
  locale,
  clinicName,
}: Pick<PageProps<"/[locale]/book">, "searchParams"> & { locale: Locale; clinicName: string }) {
  // Checking ?date= needs today's date, which differs per request. connection()
  // makes sure the date is only read for a real visitor, never while Next.js
  // prerenders or prefetches the page.
  await connection();
  const defaults = bookingDefaultsFromUrl(await searchParams);
  const services = getServices(locale).map(({ slug, name }) => ({ slug, name }));
  return (
    <BookingForm
      services={services}
      clinicName={clinicName}
      // Only the public site key goes to the browser; the secret key stays on the server.
      turnstileSiteKey={confirmationEmailSettings()?.turnstileSiteKey}
      initialService={defaults.service}
      initialDate={defaults.date}
      initialTime={defaults.time}
    />
  );
}

/** Placeholder with the same shape as the form, so nothing jumps when it loads. */
function FormSkeleton() {
  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8" aria-hidden="true">
      <FieldSkeleton />
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldSkeleton hasHint />
        <FieldSkeleton />
      </div>
      <FieldSkeleton />
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldSkeleton hasHint />
        <FieldSkeleton hasHint />
      </div>
      <FieldSkeleton hasHint inputHeight="h-[94px]" />
      <div className="h-10 animate-pulse rounded bg-slate-100 md:h-5 lg:h-10 xl:h-5" />
      <div className="h-12 animate-pulse rounded-full bg-slate-200" />
    </div>
  );
}

function FieldSkeleton({ hasHint = false, inputHeight = "h-[46px]" }: { hasHint?: boolean; inputHeight?: string }) {
  return (
    <div>
      <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
      <div className={`mt-1 animate-pulse rounded-lg bg-slate-100 ${inputHeight}`} />
      {hasHint && <div className="mt-1 h-4 w-40 animate-pulse rounded bg-slate-100" />}
    </div>
  );
}
