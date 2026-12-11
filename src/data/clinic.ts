// Basic clinic details used across the site (footer, booking page, structured data).
// Cedarline Clinic is a fictional clinic created for a portfolio project.
import type { Locale, Localized } from "@/i18n/locales";

/** Details that are the same in every language. */
export const clinic = {
  phone: "+971 4 000 0000",
  // WhatsApp needs a mobile number. Like the phone number, it's made up (all zeros), so nobody real gets messages.
  whatsapp: "+971 50 000 0000",
  email: "care@cedarline.example",
  // A point on Al Wasl Road (Jumeirah 2) for the map and directions. The clinic itself is fictional.
  location: { latitude: 25.1907, longitude: 55.2424 },
  url: "https://cedarline.example", // placeholder: change it to the real domain when the site is deployed
  hours: [
    // "days" is a key in the messages files (Common.days); the other fields are also used for structured data.
    {
      days: "satThu",
      dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
      opens: "09:00",
      closes: "21:00",
    },
    { days: "fri", dayOfWeek: ["Friday"], opens: "14:00", closes: "21:00" },
  ],
} as const;

/** Details written in each language. */
const text = {
  name: { en: "Cedarline Clinic", ar: "عيادة سيدرلاين" },
  tagline: { en: "Family healthcare in the heart of Dubai", ar: "رعاية صحية للعائلة في قلب دبي" },
  street: { en: "Al Wasl Road, Jumeirah", ar: "شارع الوصل، جميرا" },
  city: { en: "Dubai", ar: "دبي" },
  country: { en: "UAE", ar: "الإمارات العربية المتحدة" },
} satisfies Record<string, Localized>;

// Arabic uses its own comma.
const separator: Localized = { en: ", ", ar: "، " };

export function getClinic(locale: Locale) {
  const street = text.street[locale];
  const city = text.city[locale];
  return {
    ...clinic,
    name: text.name[locale],
    tagline: text.tagline[locale],
    street,
    city,
    address: [street, city, text.country[locale]].join(separator[locale]),
  };
}
