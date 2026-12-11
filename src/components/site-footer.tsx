import { getLocale, getTranslations } from "next-intl/server";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getClinic } from "@/data/clinic";
import { getServices } from "@/data/services";
import { Link } from "@/i18n/navigation";
import { CookieSettingsButton } from "@/components/cookie-settings-button";
import { PhoneLink } from "@/components/phone-link";
import { gaMeasurementId } from "@/lib/analytics-config";
import { confirmationEmailSettings } from "@/lib/confirmation-email";
import { emailHref } from "@/lib/contact-links";
import { getOpeningHours } from "@/lib/opening-hours";

export async function SiteFooter() {
  const locale = await getLocale();
  const [t, tCommon, hours] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Common"),
    getOpeningHours(),
  ]);
  const clinic = getClinic(locale);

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
              <Phone className="size-4 shrink-0 translate-y-0.5" aria-hidden="true" />
              <PhoneLink phone={clinic.phone} className="hover:text-brand-700" />
            </li>
            <li className="flex gap-2">
              <Mail className="size-4 shrink-0 translate-y-0.5" aria-hidden="true" />
              <a href={emailHref(clinic.email)} dir="ltr" className="hover:text-brand-700">
                {clinic.email}
              </a>
            </li>
          </ul>
          <ul className="mt-4 space-y-2 text-sm font-medium">
            <li>
              <Link href="/contact" className="text-brand-700 hover:text-brand-800">
                {t("contactLink")}
              </Link>
            </li>
            <li>
              <Link href="/partners" className="text-brand-700 hover:text-brand-800">
                {t("partnersLink")}
              </Link>
            </li>
            {gaMeasurementId() && (
              <li>
                <CookieSettingsButton />
              </li>
            )}
          </ul>
        </div>

        <div>
          <p className="font-semibold text-slate-900">{t("services")}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {getServices(locale).map((service) => (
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
            <Clock className="size-4" aria-hidden="true" /> {tCommon("openingHours")}
          </p>
          <dl className="mt-3 space-y-2 text-sm text-slate-600">
            {hours.map((row) => (
              <div key={row.days}>
                <dt className="font-medium text-slate-800">{row.days}</dt>
                <dd>{row.time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {/* Extra space at the bottom on phones, so the floating WhatsApp button doesn't cover this line. */}
      <p className="border-t border-slate-200 px-4 pt-4 pb-24 text-center text-sm text-slate-600 sm:pb-4">
        {/* With emails on, say honestly that Gmail keeps a copy of what it sends. */}
        {t(confirmationEmailSettings() ? "demoNoteWithEmail" : "demoNote", { name: clinic.name })}
      </p>
    </footer>
  );
}
