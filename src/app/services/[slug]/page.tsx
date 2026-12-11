import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarCheck, CircleCheck, Clock, Wallet } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { JsonLd } from "@/components/json-ld";
import { ServiceIcon } from "@/components/service-icon";
import { getDoctorsForService } from "@/data/doctors";
import { getService, services } from "@/data/services";
import { serviceBreadcrumbJsonLd, serviceJsonLd } from "@/lib/structured-data";

// Static Site Generation (SSG): Next.js builds one HTML page per service at build time.
export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

// Each service page gets its own title and description for search engines.
export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return { title: "Service not found" };
  return { title: service.name, description: service.summary };
}

/**
 * All six services are prerendered in full at build time (generateStaticParams).
 * params is still awaited inside <Suspense>, as Next.js recommends with Partial
 * Prefetching: Next.js also builds one generic "App Shell" for this route,
 * where the slug isn't known yet. That shell shows the skeleton below, and the
 * shell can be rebuilt at runtime when cached data changes (for example the
 * clinic notice).
 */
export default function ServicePage({ params }: PageProps<"/services/[slug]">) {
  return (
    <Suspense fallback={<ServiceSkeleton />}>
      <ServiceDetails params={params} />
    </Suspense>
  );
}

function ServiceSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto max-w-6xl animate-pulse px-4 py-12 sm:px-6">
      <p className="sr-only">Loading…</p>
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

async function ServiceDetails({ params }: Pick<PageProps<"/services/[slug]">, "params">) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound(); // unknown slug -> 404 page

  const serviceDoctors = getDoctorsForService(service.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <JsonLd data={serviceJsonLd(service)} />
      <JsonLd data={serviceBreadcrumbJsonLd(service)} />

      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/services" className="hover:text-brand-700">
          Services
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
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900">{service.name}</h1>
          <p className="mt-4 text-lg text-slate-600">{service.description}</p>

          <h2 className="mt-10 text-xl font-semibold text-slate-900">What&apos;s included</h2>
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
              <dt className="sr-only">Visit length</dt>
              <dd className="text-slate-700">About {service.durationMinutes} minutes</dd>
            </div>
            <div className="flex items-center gap-3">
              <Wallet className="size-5 text-brand-600" aria-hidden="true" />
              <dt className="sr-only">Price</dt>
              <dd className="text-slate-700">From AED {service.priceFrom}</dd>
            </div>
          </dl>
          <Link
            href={`/book?service=${service.slug}`}
            className="mt-6 flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 font-semibold text-white transition hover:bg-brand-800"
          >
            <CalendarCheck className="size-5" aria-hidden="true" /> Book this service
          </Link>
        </aside>
      </div>

      {serviceDoctors.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold text-slate-900">Who you&apos;ll see</h2>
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
