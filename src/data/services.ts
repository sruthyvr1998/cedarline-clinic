export type ServiceIconName = "stethoscope" | "baby" | "sparkles" | "smile" | "activity" | "heart-pulse";

export type Service = {
  slug: string; // used in the URL: /services/[slug]
  name: string;
  summary: string; // short text for cards
  description: string; // longer text for the service page
  icon: ServiceIconName;
  durationMinutes: number;
  priceFrom: number; // AED
  includes: string[];
};

export const services: Service[] = [
  {
    slug: "general-medicine",
    name: "General Medicine",
    summary: "Check-ups, everyday illnesses and health advice for adults.",
    description:
      "Our general practitioners look after your everyday health, from coughs, fevers and infections to routine check-ups and long-term conditions such as diabetes and high blood pressure.",
    icon: "stethoscope",
    durationMinutes: 20,
    priceFrom: 250,
    includes: ["Consultation with a GP", "Blood pressure and basic health checks", "Referrals and follow-up plans"],
  },
  {
    slug: "pediatrics",
    name: "Pediatrics",
    summary: "Gentle care for children, from newborns to teenagers.",
    description:
      "Our pediatricians care for babies, children and teenagers, with growth checks, vaccinations and same-week appointments when your child is unwell.",
    icon: "baby",
    durationMinutes: 30,
    priceFrom: 300,
    includes: ["Growth and development checks", "Vaccination schedule review", "Sick-child visits"],
  },
  {
    slug: "dermatology",
    name: "Dermatology",
    summary: "Care for skin, hair and nail conditions.",
    description:
      "Our dermatologists diagnose and treat skin, hair and nail concerns, from acne and eczema to mole checks and hair loss.",
    icon: "sparkles",
    durationMinutes: 30,
    priceFrom: 400,
    includes: ["Acne and eczema care", "Mole and skin checks", "Hair and scalp concerns"],
  },
  {
    slug: "dental-care",
    name: "Dental Care",
    summary: "Check-ups, cleaning and fillings for the whole family.",
    description:
      "Our dentists keep your smile healthy with regular check-ups, professional cleaning and treatment for common dental problems.",
    icon: "smile",
    durationMinutes: 45,
    priceFrom: 350,
    includes: ["Dental exam and X-rays", "Scaling and polishing", "Fillings"],
  },
  {
    slug: "physiotherapy",
    name: "Physiotherapy",
    summary: "Recovery from injuries, back and neck pain.",
    description:
      "Our physiotherapists help you recover from injuries and manage back, neck and joint pain with hands-on treatment and a personal exercise plan.",
    icon: "activity",
    durationMinutes: 45,
    priceFrom: 300,
    includes: ["Full assessment", "Personal exercise plan", "Posture and sports injury care"],
  },
  {
    slug: "womens-health",
    name: "Women's Health",
    summary: "Routine check-ups, pregnancy care and advice.",
    description:
      "Our women's health specialists provide routine gynaecology check-ups, pregnancy follow-up and family planning advice in a private, caring setting.",
    icon: "heart-pulse",
    durationMinutes: 30,
    priceFrom: 400,
    includes: ["Routine check-ups", "Pregnancy follow-up", "Family planning advice"],
  },
];

export function getService(slug: string): Service | undefined {
  return services.find((service) => service.slug === slug);
}
