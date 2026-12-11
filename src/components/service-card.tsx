import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/data/services";
import { Link } from "@/i18n/navigation";
import { ServiceIcon } from "./service-icon";

export async function ServiceCard({ service }: { service: Service }) {
  const t = await getTranslations("ServiceCard");
  return (
    <Link
      href={`/services/${service.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        <ServiceIcon name={service.icon} className="size-6" />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{service.name}</h3>
      <p className="mt-2 flex-1 text-slate-600">{service.summary}</p>
      <p className="mt-4 text-sm text-slate-500">
        {t("priceAndLength", { price: service.priceFrom, minutes: service.durationMinutes })}
      </p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        {t("learnMore")}
        {/* In Arabic the arrow is mirrored to point left, the reading direction. */}
        <ArrowRight
          className="size-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}
