// Fictional doctors for the portfolio site.
import type { Locale, Localized } from "@/i18n/locales";

/** Language codes (ISO 639-1). Pages show them by name in the visitor's language, e.g. "ml" -> "Malayalam" / "المالايالامية". */
type LanguageCode = "en" | "ar" | "hi" | "ml" | "it" | "fr";

/** A doctor in one language, ready to show on a page. */
export type Doctor = {
  id: string;
  name: string;
  title: string;
  serviceSlug: string; // links each doctor to a service in services.ts
  experienceYears: number;
  languages: LanguageCode[];
  bio: string;
};

type DoctorContent = Omit<Doctor, "name" | "title" | "bio"> & { name: Localized; title: Localized; bio: Localized };

const content: DoctorContent[] = [
  {
    id: "layla-haddad",
    serviceSlug: "general-medicine",
    experienceYears: 12,
    languages: ["en", "ar"],
    name: { en: "Dr. Layla Haddad", ar: "د. ليلى حداد" },
    title: { en: "Consultant General Practitioner", ar: "طبيبة عامة استشارية" },
    bio: {
      en: "Focuses on preventive care and long-term conditions such as diabetes and high blood pressure.",
      ar: "تركّز على الرعاية الوقائية والأمراض المزمنة مثل السكري وارتفاع ضغط الدم.",
    },
  },
  {
    id: "arjun-menon",
    serviceSlug: "pediatrics",
    experienceYears: 9,
    languages: ["en", "hi", "ml"],
    name: { en: "Dr. Arjun Menon", ar: "د. أرجون مينون" },
    title: { en: "Specialist Pediatrician", ar: "أخصائي طب الأطفال" },
    bio: {
      en: "Cares for newborns, children and teenagers, with a special interest in childhood allergies.",
      ar: "يعتني بحديثي الولادة والأطفال والمراهقين، مع اهتمام خاص بالحساسية لدى الأطفال.",
    },
  },
  {
    id: "sofia-romano",
    serviceSlug: "dermatology",
    experienceYears: 11,
    languages: ["en", "it"],
    name: { en: "Dr. Sofia Romano", ar: "د. صوفيا رومانو" },
    title: { en: "Specialist Dermatologist", ar: "أخصائية الأمراض الجلدية" },
    bio: {
      en: "Treats acne, eczema and pigmentation, and performs regular skin and mole checks.",
      ar: "تعالج حب الشباب والإكزيما والتصبّغات، وتجري فحوصات دورية للبشرة والشامات.",
    },
  },
  {
    id: "omar-farouk",
    serviceSlug: "dental-care",
    experienceYears: 14,
    languages: ["en", "ar"],
    name: { en: "Dr. Omar Farouk", ar: "د. عمر فاروق" },
    title: { en: "General Dentist", ar: "طبيب أسنان عام" },
    bio: {
      en: "Provides family dentistry with a calm, gentle approach for nervous patients.",
      ar: "يقدّم طب أسنان العائلة بأسلوب هادئ ولطيف يناسب المرضى القلقين.",
    },
  },
  {
    id: "priya-nair",
    serviceSlug: "physiotherapy",
    experienceYears: 10,
    languages: ["en", "hi", "ml"],
    name: { en: "Priya Nair", ar: "بريا ناير" },
    title: { en: "Senior Physiotherapist", ar: "أخصائية علاج طبيعي أولى" },
    bio: {
      en: "Helps patients recover from sports injuries, back pain and surgery.",
      ar: "تساعد المرضى على التعافي من الإصابات الرياضية وآلام الظهر وبعد العمليات الجراحية.",
    },
  },
  {
    id: "hana-yousef",
    serviceSlug: "womens-health",
    experienceYears: 15,
    languages: ["en", "ar", "fr"],
    name: { en: "Dr. Hana Yousef", ar: "د. هناء يوسف" },
    title: { en: "Specialist Obstetrician & Gynaecologist", ar: "أخصائية أمراض النساء والولادة" },
    bio: {
      en: "Supports women through routine check-ups, pregnancy and family planning.",
      ar: "ترافق النساء في الفحوصات الدورية والحمل وتنظيم الأسرة.",
    },
  },
];

function localize(doctor: DoctorContent, locale: Locale): Doctor {
  return { ...doctor, name: doctor.name[locale], title: doctor.title[locale], bio: doctor.bio[locale] };
}

export function getDoctors(locale: Locale): Doctor[] {
  return content.map((doctor) => localize(doctor, locale));
}

export function getDoctorsForService(serviceSlug: string, locale: Locale): Doctor[] {
  return getDoctors(locale).filter((doctor) => doctor.serviceSlug === serviceSlug);
}
