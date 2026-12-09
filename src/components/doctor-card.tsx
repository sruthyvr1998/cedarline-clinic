import { Languages } from "lucide-react";
import type { Doctor } from "@/data/doctors";
import { getService } from "@/data/services";

/** "Dr. Layla Haddad" -> "LH" (used instead of a photo) */
function initials(name: string): string {
  return name
    .replace(/^Dr\.\s*/, "")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  const service = getService(doctor.serviceSlug);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-4">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-700 text-lg font-semibold text-white"
          aria-hidden="true"
        >
          {initials(doctor.name)}
        </span>
        <div>
          <h3 className="font-semibold text-slate-900">{doctor.name}</h3>
          <p className="text-sm text-slate-600">{doctor.title}</p>
        </div>
      </div>
      <p className="mt-4 flex-1 text-slate-600">{doctor.bio}</p>
      <dl className="mt-4 space-y-1 text-sm text-slate-600">
        <div className="flex gap-2">
          <dt className="font-medium text-slate-800">Service:</dt>
          <dd>{service?.name}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-medium text-slate-800">Experience:</dt>
          <dd>{doctor.experienceYears} years</dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="flex items-center gap-1 font-medium text-slate-800">
            <Languages className="size-4" aria-hidden="true" /> Languages:
          </dt>
          <dd>{doctor.languages.join(", ")}</dd>
        </div>
      </dl>
    </article>
  );
}
