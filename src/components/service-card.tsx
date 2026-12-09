import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/data/services";
import { ServiceIcon } from "./service-icon";

export function ServiceCard({ service }: { service: Service }) {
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
        From AED {service.priceFrom} · {service.durationMinutes} min
      </p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        Learn more <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
