import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CalendarCheck, Clock, Languages, Phone, ShieldCheck } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { PhoneLink } from "@/components/phone-link";
import { JsonLd } from "@/components/json-ld";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { getClinic } from "@/data/clinic";
import { getDoctors } from "@/data/doctors";
import { getServices } from "@/data/services";
import { Link } from "@/i18n/navigation";
import { getOpeningHours } from "@/lib/opening-hours";
import { alternatesFor } from "@/lib/seo";
import { clinicJsonLd } from "@/lib/structured-data";

const highlights = [
  { icon: CalendarCheck, key: "sameWeek" },
  { icon: Languages, key: "languages" },
  { icon: ShieldCheck, key: "insurance" },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: alternatesFor(await getLocale(), "/") };
}

// Home page: a Server Component. It has no interactivity of its own,
// so it is rendered to static HTML at build time, once per language (fast to load and good for SEO).
export default async function HomePage() {
  const [locale, t, tCommon, hours] = await Promise.all([
    getLocale(),
    getTranslations("Home"),
    getTranslations("Common"),
    getOpeningHours(),
  ]);
  const clinic = getClinic(locale);

  return (
    <>
      <JsonLd data={clinicJsonLd(locale)} />

      {/* Hero */}
      <section className="bg-brand-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700 rtl:tracking-normal">
              {clinic.tagline}
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl rtl:tracking-normal">
              {t("heroTitle")}
            </h1>
            <p className="mt-5 text-lg text-slate-600">{t("heroText")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/book"
                className="rounded-full bg-brand-700 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-800"
              >
                {tCommon("bookAppointment")}
              </Link>
              <Link
                href="/services"
                className="rounded-full border border-brand-600 px-6 py-3 font-semibold text-brand-700 transition hover:bg-white"
              >
                {t("viewServices")}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-lg sm:p-8">
            <p className="flex items-center gap-2 font-semibold text-slate-900">
              <Clock className="size-5 text-brand-600" aria-hidden="true" /> {tCommon("openingHours")}
            </p>
            <dl className="mt-4 divide-y divide-slate-100">
              {hours.map((row) => (
                <div key={row.days} className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">{row.days}</dt>
                  <dd className="font-medium text-slate-900">{row.time}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-center gap-2 text-slate-700">
              <Phone className="size-5 text-brand-600" aria-hidden="true" />
              <PhoneLink phone={clinic.phone} className="font-medium hover:text-brand-700" />
            </p>
          </div>
        </div>
      </section>

      {/* Why Cedarline */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <ul className="grid gap-6 md:grid-cols-3">
          {highlights.map(({ icon: Icon, key }) => (
            <li key={key} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">{t(`highlights.${key}.title`)}</h2>
                <p className="mt-1 text-slate-600">{t(`highlights.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Services */}
      <section className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <SectionHeading eyebrow={t("servicesEyebrow")} title={t("servicesTitle")} intro={t("servicesIntro")} />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {getServices(locale).map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </div>
        </div>
      </section>

      {/* Doctors */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={t("teamEyebrow")} title={t("teamTitle")} />
          <Link href="/doctors" className="inline-flex items-center gap-1 font-semibold text-brand-700">
            {t("seeAllDoctors")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {getDoctors(locale)
            .slice(0, 3)
            .map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-brand-700">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">{t("ctaTitle")}</h2>
            <p className="mt-1 text-brand-100">{t("ctaText")}</p>
          </div>
          <Link
            href="/book"
            className="rounded-full bg-white px-6 py-3 font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            {tCommon("bookAppointment")}
          </Link>
        </div>
      </section>
    </>
  );
}
