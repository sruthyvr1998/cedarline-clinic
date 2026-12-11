import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Script from "next/script";
import { SectionHeading } from "@/components/section-heading";
import { clinic } from "@/data/clinic";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Metadata")]);
  return {
    title: t("partnersTitle"),
    description: t("partnersDescription"),
    alternates: alternatesFor(locale, "/partners"),
  };
}

const embedCode = `<div data-cedarline-widget data-service="general-medicine"></div>
<script src="${clinic.url}/widget/cedarline-widget.js" defer></script>`;

const features = ["twoLines", "sameEverywhere", "openTimes", "nothingBooked"] as const;

export default async function PartnersPage() {
  const t = await getTranslations("Partners");
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeading level={1} eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} />

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div className="space-y-8">
          <ul className="grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <li key={feature} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-semibold text-slate-900">{t(`features.${feature}.title`)}</h2>
                <p className="mt-1 text-sm text-slate-600">{t(`features.${feature}.text`)}</p>
              </li>
            ))}
          </ul>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t("embedTitle")}</h2>
            {/* Code is always written left to right, also on the Arabic page. */}
            <pre
              dir="ltr"
              className="mt-3 rounded-xl bg-slate-900 p-4 text-left text-sm leading-relaxed whitespace-pre-wrap text-slate-100 wrap-anywhere"
            >
              <code>{embedCode}</code>
            </pre>
            <p className="mt-3 text-sm text-slate-600">
              {t.rich("embedHelp", {
                code: (chunks) => (
                  <code dir="ltr" className="font-semibold">
                    {chunks}
                  </code>
                ),
              })}
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t("previewTitle")}</h2>
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:p-6">
            {/* The widget script fills this element with the booking box. The minimum height is about the
                widget's own height, so nothing below it jumps when it appears. */}
            <div data-cedarline-widget data-service="general-medicine" dir="ltr" className="min-h-[560px]" />
          </div>
          <p className="mt-3 text-sm text-slate-600">
            {t("widgetLanguage")}{" "}
            {t.rich("demoLink", {
              // A plain static HTML file, so a normal link rather than next/link.
              link: (chunks) => (
                <a href="/widget/demo.html" className="font-medium text-brand-700 underline hover:text-brand-800">
                  {chunks}
                </a>
              ),
            })}
          </p>
        </div>
      </div>

      {/* Built from widget/ by `npm run build:widget` (Webpack) into public/widget/. */}
      <Script src="/widget/cedarline-widget.js" />
    </div>
  );
}
