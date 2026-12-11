import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarCheck, CircleCheck, Clock, MessageCircle, Phone, Wallet } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { JsonLd } from "@/components/json-ld";
import { ServiceIcon } from "@/components/service-icon";
import { clinic, getClinic } from "@/data/clinic";
import { getDoctorsForService } from "@/data/doctors";
import { getService, serviceSlugs } from "@/data/services";
import { Link } from "@/i18n/navigation";
import { phoneHref, whatsappHref } from "@/lib/contact-links";
import { alternatesFor } from "@/lib/seo";
import { serviceBreadcrumbJsonLd, serviceJsonLd } from "@/lib/structured-data";

// Static Site Generation (SSG): Next.js builds one HTML page per service at build time,
// for each language (the [locale] values come from the layout's generateStaticParams).
export function generateStaticParams() {
  return serviceSlugs.map((slug) => ({ slug }));
}

// Each service page gets its own title, description and language links for search engines.
export async function generateMetadata({ params }: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const [{ slug }, locale, t] = await Promise.all([params, getLocale(), getTranslations("Metadata")]);
  const service = getService(slug, locale);
  if (!service) return { title: t("serviceNotFound") };
  return {
    title: service.name,
    description: service.summary,
    alternates: alternatesFor(locale, `/services/${slug}`),
  };
}

/**
 * All six services are prerendered in full at build time (generateStaticParams).
 * params is still awaited inside <Suspense>, as Next.js recommends with Partial
 * Prefetching: Next.js also builds one generic "App Shell" for this route,
 * where the slug isn't known yet. That shell shows the skeleton below, and the
 * shell can be rebuilt at runtime when cached data changes (for example the
 * clinic notice).
 */
export default async function ServicePage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const t = await getTranslations("ServicePage");
  return (
    <Suspense fallback={<ServiceSkeleton loadingLabel={t("loading")} />}>
      <ServiceDetails params={params} />
    </Suspense>
  );
}

function ServiceSkeleton({ loadingLabel }: { loadingLabel: string }) {
  return (
    <div aria-busy="true" className="mx-auto max-w-6xl animate-pulse px-4 py-12 sm:px-6">
      <p className="sr-only">{loadingLabel}</p>
      <div className="h-4 w-40 rounded bg-slate-200" />
      <div className="mt-6 grid gap-10 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="size-14 rounded-2xl bg-slate-200" />
          <div className="h-10 w-2/3 rounded bg-slate-200" />
          <div className="h-24 rounded bg-slate-100" />
        </div>
        <div className="h-48 rounded-2xl bg-slate-100" />
      </div>
    </div>
  );
}

async function ServiceDetails({ params }: Pick<PageProps<"/[locale]/services/[slug]">, "params">) {
  const [{ slug }, locale, t, tWhatsApp, tCommon] = await Promise.all([
    params,
    getLocale(),
    getTranslations("ServicePage"),
    getTranslations("WhatsApp"),
    getTranslations("Common"),
  ]);
  const service = getService(slug, locale);
  if (!service) notFound(); // unknown slug -> 404 page

  // The WhatsApp chat opens with a question about this service already typed in.
  const askOnWhatsApp = whatsappHref(
    clinic.whatsapp,
    tWhatsApp("serviceMessage", { clinic: getClinic(locale).name, service: service.name }),
  );

  const serviceDoctors = getDoctorsForService(service.slug, locale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <JsonLd data={serviceJsonLd(service, locale)} />
      <JsonLd data={serviceBreadcrumbJsonLd(service, locale, t("services"))} />

      <nav aria-label={t("breadcrumbLabel")} className="text-sm text-slate-500">
        <Link href="/services" className="hover:text-brand-700">
          {t("services")}
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page" className="text-slate-700">
          {service.name}
        </span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <ServiceIcon name={service.icon} className="size-7" />
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 rtl:tracking-normal">{service.name}</h1>
          <p className="mt-4 text-lg text-slate-600">{service.description}</p>

          <h2 className="mt-10 text-xl font-semibold text-slate-900">{t("included")}</h2>
          <ul className="mt-4 space-y-3">
            {service.includes.map((item) => (
              <li key={item} className="flex gap-3 text-slate-700">
                <CircleCheck className="size-5 shrink-0 text-brand-600" aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <dl className="space-y-4">
            <div className="flex items-center gap-3">
              <Clock className="size-5 text-brand-600" aria-hidden="true" />
              <dt className="sr-only">{t("visitLength")}</dt>
              <dd className="text-slate-700">{t("aboutMinutes", { minutes: service.durationMinutes })}</dd>
            </div>
            <div className="flex items-center gap-3">
              <Wallet className="size-5 text-brand-600" aria-hidden="true" />
              <dt className="sr-only">{t("price")}</dt>
              <dd className="text-slate-700">{t("fromPrice", { price: service.priceFrom })}</dd>
            </div>
          </dl>
          <Link
            href={{ pathname: "/book", query: { service: service.slug } }}
            className="mt-6 flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 font-semibold text-white transition hover:bg-brand-800"
          >
            <CalendarCheck className="size-5" aria-hidden="true" /> {t("bookThis")}
          </Link>
          <p className="mt-6 border-t border-slate-200 pt-4 text-sm font-medium text-slate-700">{t("questions")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-semibold">
            <a
              href={askOnWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-full border border-brand-600 px-3 py-2 text-brand-700 transition hover:bg-white"
            >
              <MessageCircle className="size-4" aria-hidden="true" /> {t("askOnWhatsApp")}
              <span className="sr-only"> {tCommon("newTab")}</span>
            </a>
            <a
              href={phoneHref(clinic.phone)}
              className="flex items-center justify-center gap-2 rounded-full border border-brand-600 px-3 py-2 text-brand-700 transition hover:bg-white"
            >
              <Phone className="size-4" aria-hidden="true" /> {t("call")}
            </a>
          </div>
        </aside>
      </div>

      {serviceDoctors.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold text-slate-900">{t("whoYoullSee")}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {serviceDoctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
