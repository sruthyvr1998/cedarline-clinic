import { getLocale, getTranslations } from "next-intl/server";
import { Languages } from "lucide-react";
import type { Doctor } from "@/data/doctors";
import { getService } from "@/data/services";
import { formatList, languageName } from "@/lib/intl";

/** "layla-haddad" -> "LH" (used instead of a photo, in both languages) */
function initials(id: string): string {
  return id
    .split("-")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export async function DoctorCard({ doctor }: { doctor: Doctor }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("DoctorCard")]);
  const service = getService(doctor.serviceSlug, locale);
  const languages = formatList(
    locale,
    doctor.languages.map((code) => languageName(locale, code)),
  );

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-4">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-700 text-lg font-semibold text-white"
          aria-hidden="true"
        >
          {initials(doctor.id)}
        </span>
        <div>
          <h3 className="font-semibold text-slate-900">{doctor.name}</h3>
          <p className="text-sm text-slate-600">{doctor.title}</p>
        </div>
      </div>
      <p className="mt-4 flex-1 text-slate-600">{doctor.bio}</p>
      <dl className="mt-4 space-y-1 text-sm text-slate-600">
        <div className="flex gap-2">
          <dt className="font-medium text-slate-800">{t("service")}</dt>
          <dd>{service?.name}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-medium text-slate-800">{t("experience")}</dt>
          {/* ICU plural rules: English has 2 forms, Arabic has 6 (e.g. 9 -> "9 سنوات", 12 -> "12 سنة"). */}
          <dd>{t("years", { years: doctor.experienceYears })}</dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="flex items-center gap-1 font-medium text-slate-800">
            <Languages className="size-4" aria-hidden="true" /> {t("languages")}
          </dt>
          <dd>{languages}</dd>
        </div>
      </dl>
    </article>
  );
}
