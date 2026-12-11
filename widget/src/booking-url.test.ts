import { buildBookingUrl } from "./booking-url";

const choice = { service: "dental-care", date: "2026-12-14", time: "10:00" };

it("links to the booking page with the choices in the URL", () => {
  expect(buildBookingUrl("https://cedarline.example", choice)).toBe(
    "https://cedarline.example/book?service=dental-care&date=2026-12-14&time=10%3A00",
  );
});

it("works with a port or a trailing slash in the website address", () => {
  expect(buildBookingUrl("http://localhost:3000/", choice)).toBe(
    "http://localhost:3000/book?service=dental-care&date=2026-12-14&time=10%3A00",
  );
});

it("tags the link with the partner's website, because the link doesn't pass on the referrer", () => {
  expect(buildBookingUrl("https://cedarline.example", choice, "pharmacy.example")).toBe(
    "https://cedarline.example/book?service=dental-care&date=2026-12-14&time=10%3A00" +
      "&utm_source=pharmacy.example&utm_medium=partner-widget",
  );
});
