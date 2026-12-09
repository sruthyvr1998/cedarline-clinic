import type { Metadata } from "next";
import Script from "next/script";
import { SectionHeading } from "@/components/section-heading";
import { clinic } from "@/data/clinic";

export const metadata: Metadata = {
  title: "Booking Widget for Partners",
  description:
    "Add Cedarline Clinic appointment booking to your own website with one element and one script tag.",
};

const embedCode = `<div data-cedarline-widget data-service="general-medicine"></div>
<script src="${clinic.url}/widget/cedarline-widget.js" defer></script>`;

const features = [
  { title: "Two lines of HTML", text: "Works on any website. No framework or build step needed." },
  {
    title: "Looks the same everywhere",
    text: "The widget lives in a Shadow DOM, so your CSS cannot change it and its CSS cannot change your page.",
  },
  {
    title: "Only open times",
    text: "It uses the same booking rules as this website, so Friday mornings are never offered.",
  },
  {
    title: "Nothing is booked on your site",
    text: "Patients continue to our booking page with their choices filled in, and confirm their details there.",
  },
];

export default function PartnersPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="For partners"
        title="Add Cedarline booking to your website"
        intro="Pharmacies, gyms and employers can let their visitors choose a time with us, right on their own page."
      />

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div className="space-y-8">
          <ul className="grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <li key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-semibold text-slate-900">{feature.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{feature.text}</p>
              </li>
            ))}
          </ul>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">Embed code</h2>
            <pre className="mt-3 rounded-xl bg-slate-900 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-100 wrap-anywhere">
              <code>{embedCode}</code>
            </pre>
            <p className="mt-3 text-sm text-slate-600">
              Change <code className="font-semibold">data-service</code> to pre-select another service, or leave it
              out. Your page can listen for the <code className="font-semibold">cedarline:continue</code> event, for
              example for your own analytics.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">Live preview</h2>
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:p-6">
            {/* The widget script fills this element with the booking box. The minimum height is about the
                widget's own height, so nothing below it jumps when it appears. */}
            <div data-cedarline-widget data-service="general-medicine" className="min-h-[560px]" />
          </div>
          <p className="mt-3 text-sm text-slate-600">
            You can also see it on a{" "}
            {/* A plain static HTML file, so a normal link rather than next/link. */}
            <a href="/widget/demo.html" className="font-medium text-brand-700 underline hover:text-brand-800">
              made-up partner page with clashing styles
            </a>
            .
          </p>
        </div>
      </div>

      {/* Built from widget/ by `npm run build:widget` (Webpack) into public/widget/. */}
      <Script src="/widget/cedarline-widget.js" />
    </div>
  );
}
