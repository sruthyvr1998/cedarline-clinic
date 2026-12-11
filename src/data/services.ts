import type { Locale, Localized } from "@/i18n/locales";

export type ServiceIconName = "stethoscope" | "baby" | "sparkles" | "smile" | "activity" | "heart-pulse";

/** A service in one language, ready to show on a page. */
export type Service = {
  slug: string; // used in the URL: /services/[slug] and /ar/services/[slug]
  name: string;
  summary: string; // short text for cards
  description: string; // longer text for the service page
  icon: ServiceIconName;
  durationMinutes: number;
  priceFrom: number; // AED
  includes: string[];
};

/** A service as it is stored: every text in English and Arabic (like a CMS with two locales). */
type ServiceContent = Omit<Service, "name" | "summary" | "description" | "includes"> & {
  name: Localized;
  summary: Localized;
  description: Localized;
  includes: Localized<string[]>;
};

const content: ServiceContent[] = [
  {
    slug: "general-medicine",
    icon: "stethoscope",
    durationMinutes: 20,
    priceFrom: 250,
    name: { en: "General Medicine", ar: "الطب العام" },
    summary: {
      en: "Check-ups, everyday illnesses and health advice for adults.",
      ar: "فحوصات دورية وعلاج الأمراض الشائعة ونصائح صحية للبالغين.",
    },
    description: {
      en: "Our general practitioners look after your everyday health, from coughs, fevers and infections to routine check-ups and long-term conditions such as diabetes and high blood pressure.",
      ar: "يعتني أطباؤنا العامّون بصحتك اليومية، من السعال والحمّى والالتهابات إلى الفحوصات الدورية والأمراض المزمنة مثل السكري وارتفاع ضغط الدم.",
    },
    includes: {
      en: ["Consultation with a GP", "Blood pressure and basic health checks", "Referrals and follow-up plans"],
      ar: ["استشارة مع طبيب عام", "قياس ضغط الدم وفحوصات صحية أساسية", "التحويل إلى الأخصائيين وخطط المتابعة"],
    },
  },
  {
    slug: "pediatrics",
    icon: "baby",
    durationMinutes: 30,
    priceFrom: 300,
    name: { en: "Pediatrics", ar: "طب الأطفال" },
    summary: {
      en: "Gentle care for children, from newborns to teenagers.",
      ar: "رعاية لطيفة للأطفال، من حديثي الولادة حتى المراهقين.",
    },
    description: {
      en: "Our pediatricians care for babies, children and teenagers, with growth checks, vaccinations and same-week appointments when your child is unwell.",
      ar: "يعتني أطباء الأطفال لدينا بالرضّع والأطفال والمراهقين، مع فحوصات النمو والتطعيمات ومواعيد خلال الأسبوع نفسه عندما يكون طفلك مريضًا.",
    },
    includes: {
      en: ["Growth and development checks", "Vaccination schedule review", "Sick-child visits"],
      ar: ["فحوصات النمو والتطور", "مراجعة جدول التطعيمات", "زيارات الطفل المريض"],
    },
  },
  {
    slug: "dermatology",
    icon: "sparkles",
    durationMinutes: 30,
    priceFrom: 400,
    name: { en: "Dermatology", ar: "الأمراض الجلدية" },
    summary: {
      en: "Care for skin, hair and nail conditions.",
      ar: "علاج مشكلات البشرة والشعر والأظافر.",
    },
    description: {
      en: "Our dermatologists diagnose and treat skin, hair and nail concerns, from acne and eczema to mole checks and hair loss.",
      ar: "يشخّص أطباء الجلدية لدينا مشكلات البشرة والشعر والأظافر ويعالجونها، من حب الشباب والإكزيما إلى فحص الشامات وتساقط الشعر.",
    },
    includes: {
      en: ["Acne and eczema care", "Mole and skin checks", "Hair and scalp concerns"],
      ar: ["علاج حب الشباب والإكزيما", "فحص الشامات والبشرة", "مشكلات الشعر وفروة الرأس"],
    },
  },
  {
    slug: "dental-care",
    icon: "smile",
    durationMinutes: 45,
    priceFrom: 350,
    name: { en: "Dental Care", ar: "طب الأسنان" },
    summary: {
      en: "Check-ups, cleaning and fillings for the whole family.",
      ar: "فحوصات وتنظيف وحشوات لجميع أفراد العائلة.",
    },
    description: {
      en: "Our dentists keep your smile healthy with regular check-ups, professional cleaning and treatment for common dental problems.",
      ar: "يحافظ أطباء الأسنان لدينا على صحة ابتسامتك من خلال الفحوصات المنتظمة والتنظيف الاحترافي وعلاج مشكلات الأسنان الشائعة.",
    },
    includes: {
      en: ["Dental exam and X-rays", "Scaling and polishing", "Fillings"],
      ar: ["فحص الأسنان والأشعة السينية", "إزالة الجير والتلميع", "الحشوات"],
    },
  },
  {
    slug: "physiotherapy",
    icon: "activity",
    durationMinutes: 45,
    priceFrom: 300,
    name: { en: "Physiotherapy", ar: "العلاج الطبيعي" },
    summary: {
      en: "Recovery from injuries, back and neck pain.",
      ar: "التعافي من الإصابات وآلام الظهر والرقبة.",
    },
    description: {
      en: "Our physiotherapists help you recover from injuries and manage back, neck and joint pain with hands-on treatment and a personal exercise plan.",
      ar: "يساعدك أخصائيو العلاج الطبيعي لدينا على التعافي من الإصابات والتعامل مع آلام الظهر والرقبة والمفاصل، من خلال العلاج اليدوي وخطة تمارين خاصة بك.",
    },
    includes: {
      en: ["Full assessment", "Personal exercise plan", "Posture and sports injury care"],
      ar: ["تقييم شامل", "خطة تمارين شخصية", "علاج وضعية الجسم وإصابات الرياضة"],
    },
  },
  {
    slug: "womens-health",
    icon: "heart-pulse",
    durationMinutes: 30,
    priceFrom: 400,
    name: { en: "Women's Health", ar: "صحة المرأة" },
    summary: {
      en: "Routine check-ups, pregnancy care and advice.",
      ar: "فحوصات دورية ومتابعة الحمل والاستشارات.",
    },
    description: {
      en: "Our women's health specialists provide routine gynaecology check-ups, pregnancy follow-up and family planning advice in a private, caring setting.",
      ar: "تقدّم أخصائيات صحة المرأة لدينا فحوصات نسائية دورية ومتابعة الحمل واستشارات تنظيم الأسرة، في أجواء خاصة ومريحة.",
    },
    includes: {
      en: ["Routine check-ups", "Pregnancy follow-up", "Family planning advice"],
      ar: ["فحوصات دورية", "متابعة الحمل", "استشارات تنظيم الأسرة"],
    },
  },
];

export const serviceSlugs = content.map((service) => service.slug);

function localize(service: ServiceContent, locale: Locale): Service {
  return {
    ...service,
    name: service.name[locale],
    summary: service.summary[locale],
    description: service.description[locale],
    includes: service.includes[locale],
  };
}

export function getServices(locale: Locale): Service[] {
  return content.map((service) => localize(service, locale));
}

export function getService(slug: string, locale: Locale): Service | undefined {
  const service = content.find((item) => item.slug === slug);
  return service && localize(service, locale);
}
