/** @jest-environment node */
// The Server Action runs on the server, so this file uses Node.js instead of the pretend browser.
import { addDays, todayInDubai } from "@/lib/booking";
import { requestAppointment } from "./actions";

const validBooking = {
  fullName: "Test Patient",
  phone: "050 123 4567",
  email: "patient@example.com",
  service: "dental-care",
  date: addDays(todayInDubai(), 1),
  time: "15:00", // open every day, including Fridays
  notes: "",
  consent: true as const,
};

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
});

it("returns a reference number for a valid request", async () => {
  const result = await requestAppointment(validBooking);
  expect(result).toMatchObject({
    ok: true,
    service: "dental-care",
    time: "15:00",
    reference: expect.stringMatching(/^CC-[0-9A-F]{8}$/),
  });
});

it("checks the rules again on the server, even if the browser check was skipped", async () => {
  const result = await requestAppointment({ ...validBooking, phone: "12345" });
  // Error keys, not sentences: the form shows them in the visitor's language.
  expect(result).toMatchObject({ ok: false, fieldErrors: { phone: ["phoneInvalid"] } });
});

it("never logs the patient's personal details", async () => {
  await requestAppointment(validBooking);
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).not.toContain("Test Patient");
  expect(logged).not.toContain("patient@example.com");
  expect(logged).not.toContain("4567");
});
