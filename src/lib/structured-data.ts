import { clinic, getClinic } from "@/data/clinic";
import type { Service } from "@/data/services";
import type { Locale } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";
import { largerMapUrl } from "@/lib/contact-links";

// Builds the JSON-LD objects from the same data files the pages use,
// so what search engines read always matches what visitors see, in the page's language.

// One clinic, one id, whichever language the page is in.
const clinicId = `${clinic.url}/#clinic`;

function absoluteUrl(locale: Locale, href: string): string {
  return new URL(getPathname({ locale, href }), clinic.url).toString();
}

/** Home and contact pages: who the clinic is, where it is, how to reach it and when it is open. */
export function clinicJsonLd(locale: Locale) {
  const details = getClinic(locale);
  return {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    "@id": clinicId,
    name: details.name,
    description: details.tagline,
    url: absoluteUrl(locale, "/"),
    telephone: details.phone,
    email: details.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: details.street,
      addressLocality: details.city,
      addressCountry: "AE",
    },
    geo: { "@type": "GeoCoordinates", latitude: clinic.location.latitude, longitude: clinic.location.longitude },
    hasMap: largerMapUrl(clinic.location),
    openingHoursSpecification: clinic.hours.map((row) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: row.dayOfWeek,
      opens: row.opens,
      closes: row.closes,
    })),
  };
}

/** Service page: what the service is, who provides it and the starting price. */
export function serviceJsonLd(service: Service, locale: Locale) {
  const details = getClinic(locale);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    url: absoluteUrl(locale, `/services/${service.slug}`),
    areaServed: details.city,
    provider: { "@type": "MedicalClinic", "@id": clinicId, name: details.name, url: absoluteUrl(locale, "/") },
    offers: {
      "@type": "Offer",
      // The page says "From AED 350", so this is a minimum price, not a fixed one.
      priceSpecification: { "@type": "PriceSpecification", minPrice: service.priceFrom, priceCurrency: "AED" },
    },
  };
}

/** Service page: the same "Services / Dental Care" breadcrumb that is shown on the page. */
export function serviceBreadcrumbJsonLd(service: Service, locale: Locale, servicesLabel: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: servicesLabel, item: absoluteUrl(locale, "/services") },
      { "@type": "ListItem", position: 2, name: service.name, item: absoluteUrl(locale, `/services/${service.slug}`) },
    ],
  };
}
