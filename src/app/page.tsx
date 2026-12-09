import Link from "next/link";
import { ArrowRight, CalendarCheck, Clock, Languages, Phone, ShieldCheck } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { JsonLd } from "@/components/json-ld";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { clinic } from "@/data/clinic";
import { doctors } from "@/data/doctors";
import { services } from "@/data/services";
import { clinicJsonLd } from "@/lib/structured-data";

const highlights = [
  {
    icon: CalendarCheck,
    title: "Same-week appointments",
    text: "Book online in a minute and see a doctor within the week.",
  },
  {
    icon: Languages,
    title: "Doctors who speak your language",
    text: "Our team speaks English, Arabic, Hindi, Malayalam and more.",
  },
  {
    icon: ShieldCheck,
    title: "Insurance-friendly",
    text: "Direct billing with major health insurance networks in the UAE.",
  },
];

// Home page: a Server Component. It has no interactivity of its own,
// so it is rendered to static HTML at build time (fast to load and good for SEO).
export default function HomePage() {
  return (
    <>
      <JsonLd data={clinicJsonLd()} />

      {/* Hero */}
      <section className="bg-brand-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{clinic.tagline}</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Caring for your family, close to home
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              From everyday check-ups to specialist care, Cedarline Clinic brings experienced doctors together under one
              roof in Jumeirah, Dubai.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/book"
                className="rounded-full bg-brand-700 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-800"
              >
                Book an appointment
              </Link>
              <Link
                href="/services"
                className="rounded-full border border-brand-600 px-6 py-3 font-semibold text-brand-700 transition hover:bg-white"
              >
                View our services
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-lg sm:p-8">
            <p className="flex items-center gap-2 font-semibold text-slate-900">
              <Clock className="size-5 text-brand-600" aria-hidden="true" /> Opening hours
            </p>
            <dl className="mt-4 divide-y divide-slate-100">
              {clinic.hours.map((row) => (
                <div key={row.days} className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">{row.days}</dt>
                  <dd className="font-medium text-slate-900">{row.time}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-center gap-2 text-slate-700">
              <Phone className="size-5 text-brand-600" aria-hidden="true" /> {clinic.phone}
            </p>
          </div>
        </div>
      </section>

      {/* Why Cedarline */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <ul className="grid gap-6 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">{title}</h2>
                <p className="mt-1 text-slate-600">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Services */}
      <section className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <SectionHeading
            eyebrow="Our services"
            title="Care for every stage of life"
            intro="Choose a service to see what's included, who you'll see and how long the visit takes."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </div>
        </div>
      </section>

      {/* Doctors */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Our team" title="Meet some of our doctors" />
          <Link href="/doctors" className="inline-flex items-center gap-1 font-semibold text-brand-700">
            See all doctors <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.slice(0, 3).map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-brand-700">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">Ready to see a doctor?</h2>
            <p className="mt-1 text-brand-100">Request an appointment online and our team will confirm it by phone.</p>
          </div>
          <Link
            href="/book"
            className="rounded-full bg-white px-6 py-3 font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            Book an appointment
          </Link>
        </div>
      </section>
    </>
  );
}
