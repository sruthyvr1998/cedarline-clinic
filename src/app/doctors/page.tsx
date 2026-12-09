import type { Metadata } from "next";
import { DoctorCard } from "@/components/doctor-card";
import { SectionHeading } from "@/components/section-heading";
import { doctors } from "@/data/doctors";

export const metadata: Metadata = {
  title: "Our Doctors",
  description: "Meet the doctors and specialists at Cedarline Clinic in Jumeirah, Dubai.",
};

export default function DoctorsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Our team"
        title="Meet our doctors"
        intro="Experienced doctors and specialists who take time to listen, in the language you're most comfortable with."
      />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {doctors.map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} />
        ))}
      </div>
    </div>
  );
}
