// Basic clinic details used across the site (footer, booking page, structured data).
// Cedarline Clinic is a fictional clinic created for a portfolio project.
const street = "Al Wasl Road, Jumeirah";
const city = "Dubai";

export const clinic = {
  name: "Cedarline Clinic",
  tagline: "Family healthcare in the heart of Dubai",
  phone: "+971 4 000 0000",
  email: "care@cedarline.example",
  url: "https://cedarline.example", // placeholder: change it to the real domain when the site is deployed
  street,
  city,
  address: `${street}, ${city}, UAE`,
  hours: [
    // "days" and "time" are shown to visitors; the other fields are for structured data.
    {
      days: "Saturday – Thursday",
      time: "9:00 AM – 9:00 PM",
      dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
      opens: "09:00",
      closes: "21:00",
    },
    { days: "Friday", time: "2:00 PM – 9:00 PM", dayOfWeek: ["Friday"], opens: "14:00", closes: "21:00" },
  ],
};
