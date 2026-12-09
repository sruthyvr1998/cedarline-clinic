// Fictional doctors for the portfolio site.
export type Doctor = {
  id: string;
  name: string;
  title: string;
  serviceSlug: string; // links each doctor to a service in services.ts
  experienceYears: number;
  languages: string[];
  bio: string;
};

export const doctors: Doctor[] = [
  {
    id: "layla-haddad",
    name: "Dr. Layla Haddad",
    title: "Consultant General Practitioner",
    serviceSlug: "general-medicine",
    experienceYears: 12,
    languages: ["English", "Arabic"],
    bio: "Focuses on preventive care and long-term conditions such as diabetes and high blood pressure.",
  },
  {
    id: "arjun-menon",
    name: "Dr. Arjun Menon",
    title: "Specialist Pediatrician",
    serviceSlug: "pediatrics",
    experienceYears: 9,
    languages: ["English", "Hindi", "Malayalam"],
    bio: "Cares for newborns, children and teenagers, with a special interest in childhood allergies.",
  },
  {
    id: "sofia-romano",
    name: "Dr. Sofia Romano",
    title: "Specialist Dermatologist",
    serviceSlug: "dermatology",
    experienceYears: 11,
    languages: ["English", "Italian"],
    bio: "Treats acne, eczema and pigmentation, and performs regular skin and mole checks.",
  },
  {
    id: "omar-farouk",
    name: "Dr. Omar Farouk",
    title: "General Dentist",
    serviceSlug: "dental-care",
    experienceYears: 14,
    languages: ["English", "Arabic"],
    bio: "Provides family dentistry with a calm, gentle approach for nervous patients.",
  },
  {
    id: "priya-nair",
    name: "Priya Nair",
    title: "Senior Physiotherapist",
    serviceSlug: "physiotherapy",
    experienceYears: 10,
    languages: ["English", "Hindi", "Malayalam"],
    bio: "Helps patients recover from sports injuries, back pain and surgery.",
  },
  {
    id: "hana-yousef",
    name: "Dr. Hana Yousef",
    title: "Specialist Obstetrician & Gynaecologist",
    serviceSlug: "womens-health",
    experienceYears: 15,
    languages: ["English", "Arabic", "French"],
    bio: "Supports women through routine check-ups, pregnancy and family planning.",
  },
];

export function getDoctorsForService(serviceSlug: string): Doctor[] {
  return doctors.filter((doctor) => doctor.serviceSlug === serviceSlug);
}
