import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarCheck, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { PhoneLink } from "@/components/phone-link";
import { SectionHeading } from "@/components/section-heading";
import { clinic, getClinic } from "@/data/clinic";
import { Link } from "@/i18n/navigation";
import { directionsUrl, emailHref, largerMapUrl, mapEmbedUrl, whatsappHref } from "@/lib/contact-links";
import { getOpeningHours } from "@/lib/opening-hours";
import { alternatesFor } from "@/lib/seo";
import { clinicJsonLd } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Metadata")]);
  return {
    title: t("contactTitle"),
    description: t("contactDescription"),
    alternates: alternatesFor(locale, "/contact"),
  };
}

const actionClass = "text-lg font-semibold text-brand-700 hover:text-brand-800";

function ContactCard({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint: string; children: ReactNode }) {
  return (
    <li className="rounded-2xl border border-slate-200 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <Icon className="size-5 text-brand-600" aria-hidden="true" /> {title}
      </h2>
      <div className="mt-2">{children}</div>
      <p className="mt-1 text-sm text-slate-600">{hint}</p>
    </li>
  );
}

/**
 * Every way to reach the clinic: call (one tap on a phone), WhatsApp, email, directions and a map.
 * The map is OpenStreetMap's free embed: no API key, and it loads only when it's near the screen.
 */
export default async function ContactPage() {
  const [locale, t, tCommon, tWhatsApp, hours] = await Promise.all([
    getLocale(),
    getTranslations("Contact"),
    getTranslations("Common"),
    getTranslations("WhatsApp"),
    getOpeningHours(),
  ]);
  const details = getClinic(locale);
  const newTab = <span className="sr-only"> {tCommon("newTab")}</span>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <JsonLd data={clinicJsonLd(locale)} />
      <SectionHeading level={1} eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} />

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div className="space-y-8">
          <ul className="grid gap-4 sm:grid-cols-2">
            <ContactCard icon={Phone} title={t("call")} hint={t("callHint")}>
              <PhoneLink phone={clinic.phone} className={actionClass} />
            </ContactCard>
            <ContactCard icon={MessageCircle} title={t("whatsapp")} hint={t("whatsappHint")}>
              <a
                href={whatsappHref(clinic.whatsapp, tWhatsApp("message", { clinic: details.name }))}
                target="_blank"
                rel="noopener noreferrer"
                className={actionClass}
              >
                {t("whatsappLink")}
                {newTab}
              </a>
            </ContactCard>
            <ContactCard icon={Mail} title={t("email")} hint={t("emailHint")}>
              <a href={emailHref(clinic.email)} dir="ltr" className={`${actionClass} break-all`}>
                {clinic.email}
              </a>
            </ContactCard>
            <ContactCard icon={MapPin} title={t("visit")} hint={details.address}>
              <a href={directionsUrl(clinic.location)} target="_blank" rel="noopener noreferrer" className={actionClass}>
                {t("directions")}
                {newTab}
              </a>
            </ContactCard>
          </ul>

          <div className="rounded-2xl bg-slate-50 p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Clock className="size-5 text-brand-600" aria-hidden="true" /> {tCommon("openingHours")}
            </h2>
            <dl className="mt-3 divide-y divide-slate-200">
              {hours.map((row) => (
                <div key={row.days} className="flex justify-between gap-4 py-2">
                  <dt className="text-slate-600">{row.days}</dt>
                  <dd className="font-medium text-slate-900">{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {t.rich("emergency", {
              phone: (chunks) => (
                <a href="tel:998" className="font-bold underline">
                  {chunks}
                </a>
              ),
            })}
          </p>

          <p className="flex flex-wrap items-center gap-3 text-slate-700">
            {t("bookOnline")}
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white transition hover:bg-brand-800"
            >
              <CalendarCheck className="size-4" aria-hidden="true" /> {tCommon("bookAppointment")}
            </Link>
          </p>
        </div>

        <div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {/* sandbox: the map may run its own scripts and open links in a new tab, nothing more. */}
            <iframe
              title={t("mapTitle", { clinic: details.name })}
              src={mapEmbedUrl(clinic.location)}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              className="aspect-[4/3] w-full lg:aspect-auto lg:h-[520px]"
            />
          </div>
          <a
            href={largerMapUrl(clinic.location)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            {t("largerMap")}
            {newTab}
          </a>
        </div>
      </div>
    </div>
  );
}
