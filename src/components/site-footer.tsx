import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { clinic } from "@/data/clinic";
import { services } from "@/data/services";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-slate-900">{clinic.name}</p>
          <p className="mt-2 text-slate-600">{clinic.tagline}</p>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li className="flex gap-2">
              <MapPin className="size-4 shrink-0 translate-y-0.5" aria-hidden="true" /> {clinic.address}
            </li>
            <li className="flex gap-2">
              <Phone className="size-4 shrink-0 translate-y-0.5" aria-hidden="true" /> {clinic.phone}
            </li>
            <li className="flex gap-2">
              <Mail className="size-4 shrink-0 translate-y-0.5" aria-hidden="true" /> {clinic.email}
            </li>
          </ul>
          <Link href="/partners" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:text-brand-800">
            Booking widget for partners
          </Link>
        </div>

        <div>
          <p className="font-semibold text-slate-900">Services</p>
          <ul className="mt-3 space-y-2 text-sm">
            {services.map((service) => (
              <li key={service.slug}>
                <Link href={`/services/${service.slug}`} className="text-slate-600 hover:text-brand-700">
                  {service.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="flex items-center gap-2 font-semibold text-slate-900">
            <Clock className="size-4" aria-hidden="true" /> Opening hours
          </p>
          <dl className="mt-3 space-y-2 text-sm text-slate-600">
            {clinic.hours.map((row) => (
              <div key={row.days}>
                <dt className="font-medium text-slate-800">{row.days}</dt>
                <dd>{row.time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <p className="border-t border-slate-200 px-4 py-4 text-center text-sm text-slate-600">
        Demo project: {clinic.name} is not a real clinic, and booking requests are not saved or sent to anyone.
      </p>
    </footer>
  );
}
