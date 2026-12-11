import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { getServices } from "@/data/services";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Metadata")]);
  return {
    title: t("servicesTitle"),
    description: t("servicesDescription"),
    alternates: alternatesFor(locale, "/services"),
  };
}

export default async function ServicesPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ServicesPage")]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading level={1} eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {getServices(locale).map((service) => (
          <ServiceCard key={service.slug} service={service} />
        ))}
      </div>
    </div>
  );
}
