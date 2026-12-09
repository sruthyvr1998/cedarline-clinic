import { clinic } from "@/data/clinic";
import type { Service } from "@/data/services";

// Builds the JSON-LD objects from the same data files the pages use,
// so what search engines read always matches what visitors see.

const clinicId = `${clinic.url}/#clinic`;

/** Home page: who the clinic is, where it is and when it is open. */
export function clinicJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    "@id": clinicId,
    name: clinic.name,
    description: clinic.tagline,
    url: clinic.url,
    telephone: clinic.phone,
    email: clinic.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: clinic.street,
      addressLocality: clinic.city,
      addressCountry: "AE",
    },
    openingHoursSpecification: clinic.hours.map((row) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: row.dayOfWeek,
      opens: row.opens,
      closes: row.closes,
    })),
  };
}

/** Service page: what the service is, who provides it and the starting price. */
export function serviceJsonLd(service: Service) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    url: `${clinic.url}/services/${service.slug}`,
    areaServed: clinic.city,
    provider: { "@type": "MedicalClinic", "@id": clinicId, name: clinic.name, url: clinic.url },
    offers: {
      "@type": "Offer",
      // The page says "From AED 350", so this is a minimum price, not a fixed one.
      priceSpecification: { "@type": "PriceSpecification", minPrice: service.priceFrom, priceCurrency: "AED" },
    },
  };
}

/** Service page: the same "Services / Dental Care" breadcrumb that is shown on the page. */
export function serviceBreadcrumbJsonLd(service: Service) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Services", item: `${clinic.url}/services` },
      { "@type": "ListItem", position: 2, name: service.name, item: `${clinic.url}/services/${service.slug}` },
    ],
  };
}
