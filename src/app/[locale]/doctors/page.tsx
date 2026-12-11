import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DoctorCard } from "@/components/doctor-card";
import { SectionHeading } from "@/components/section-heading";
import { getDoctors } from "@/data/doctors";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Metadata")]);
  return {
    title: t("doctorsTitle"),
    description: t("doctorsDescription"),
    alternates: alternatesFor(locale, "/doctors"),
  };
}

export default async function DoctorsPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("DoctorsPage")]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading level={1} eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {getDoctors(locale).map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} />
        ))}
      </div>
    </div>
  );
}
