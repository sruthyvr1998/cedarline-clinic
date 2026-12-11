/** @jest-environment node */
import { clinicNotificationContent } from "./clinic-notification-content";

const booking = { reference: "CC-1234ABCD", service: "dental-care", date: "2026-12-14", time: "10:00" };
const fromAd = {
  source: "google",
  medium: "cpc",
  campaign: "winter-checkup",
  landingPage: "/ar/services/dental-care",
  referrer: "www.google.com",
};

it("shows the request and where it came from", () => {
  const email = clinicNotificationContent(booking, fromAd, "ar");
  expect(email.subject).toBe("New booking request CC-1234ABCD from google / cpc / winter-checkup");
  for (const line of [
    "Reference: CC-1234ABCD",
    "Service: Dental Care",
    "Date: Monday, 14 December 2026",
    "Time: 10:00 AM",
    "Page language: Arabic",
    "Source: google",
    "Medium: cpc",
    "Campaign: winter-checkup",
    "First page: /ar/services/dental-care",
    "Came from: www.google.com",
  ]) {
    expect(email.text).toContain(line);
  }
  expect(email.html).toContain("Where it came from");
});

it("says so when the browser didn't send a lead source", () => {
  const email = clinicNotificationContent(booking, undefined, "en");
  expect(email.subject).toBe("New booking request CC-1234ABCD from unknown");
  expect(email.text).toContain("Source: Unknown");
});

it("escapes what came from the address bar", () => {
  // The schema already blocks < and >, but the email doesn't rely on that.
  const email = clinicNotificationContent(booking, { ...fromAd, campaign: 'spring "offer" & more' }, "en");
  expect(email.html).toContain("spring &quot;offer&quot; &amp; more");
});

it("explains why the patient's details aren't in it", () => {
  expect(clinicNotificationContent(booking, fromAd, "en").text).toContain("left out on purpose");
});
