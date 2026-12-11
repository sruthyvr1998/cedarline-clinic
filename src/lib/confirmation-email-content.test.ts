import { confirmationEmailContent } from "./confirmation-email-content";

const booking = { reference: "CC-1234ABCD", service: "dental-care", date: "2026-12-18", time: "14:00" };

describe("in English", () => {
  const email = confirmationEmailContent(booking, "en");

  it("puts the reference in the subject", () => {
    expect(email.subject).toBe("Your appointment request at Cedarline Clinic – CC-1234ABCD");
  });

  it("lists the request in words a patient reads easily", () => {
    expect(email.text).toContain("We've received your appointment request");
    expect(email.text).toContain("Reference: CC-1234ABCD");
    expect(email.text).toContain("Service: Dental Care");
    expect(email.text).toContain("Date: Friday, 18 December 2026");
    expect(email.text).toContain("Time: 2:00 PM");
  });

  it("says it's a demo, and what to do if the patient didn't ask for it", () => {
    expect(email.text).toContain("Cedarline Clinic is not a real clinic");
    expect(email.text).toContain("Didn't ask for this?");
  });

  it("makes the phone number a call link in the HTML version", () => {
    expect(email.html).toContain('<html lang="en" dir="ltr">');
    expect(email.html).toContain('href="tel:+97140000000"');
  });
});

describe("in Arabic", () => {
  const email = confirmationEmailContent(booking, "ar");

  it("writes the whole email in Arabic, right to left", () => {
    expect(email.subject).toBe("طلب موعدك في عيادة سيدرلاين – CC-1234ABCD");
    expect(email.text).toContain("الخدمة: طب الأسنان");
    expect(email.text).toContain("التاريخ: الجمعة، 18 ديسمبر 2026");
    expect(email.text).toContain("الوقت: 2:00 م");
    expect(email.html).toContain('<html lang="ar" dir="rtl">');
  });

  it("keeps the phone number left to right inside the Arabic text", () => {
    expect(email.text).toContain("⁦+971 4 000 0000⁩");
  });
});

it("never contains text the visitor typed, so the form can't send strangers a message", () => {
  // The function only receives the reference, a service id, a date and a time: there is no name
  // or note to pass. An unknown service id is still escaped in the HTML.
  const email = confirmationEmailContent({ ...booking, service: "<b>free money</b>" }, "en");
  expect(email.html).not.toContain("<b>free money</b>");
  expect(email.html).toContain("&lt;b&gt;free money&lt;/b&gt;");
});
