/** @jest-environment node */
// The Server Action runs on the server, so this file uses Node.js instead of the pretend browser.
import { addDays, todayInDubai } from "@/lib/booking";
import { confirmationEmailSettings, sendClinicNotification, sendConfirmationEmail } from "@/lib/confirmation-email";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { requestAppointment } from "./actions";

// Stand-ins for Cloudflare, Gmail and Next.js's after(), so no test talks to the internet.
// Tasks given to after() are collected and run by the test, as Next.js would after the response.
const mockAfterTasks: (() => Promise<void>)[] = [];
jest.mock("next/server", () => ({ after: (task: () => Promise<void>) => mockAfterTasks.push(task) }));
jest.mock("@/lib/turnstile", () => ({ verifyTurnstileToken: jest.fn() }));
jest.mock("@/lib/confirmation-email", () => ({
  confirmationEmailSettings: jest.fn(() => null),
  sendConfirmationEmail: jest.fn(),
  sendClinicNotification: jest.fn(),
}));
const runAfterTasks = () => Promise.all(mockAfterTasks.splice(0).map((task) => task()));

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
let errorLog: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, "info").mockImplementation(() => {});
  errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
  mockAfterTasks.length = 0;
});

afterEach(() => {
  log.mockRestore();
  errorLog.mockRestore();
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

describe("lead tracking", () => {
  const fromAd = { source: "google", medium: "cpc", campaign: "winter-checkup", landingPage: "/services/dental-care" };

  it("logs where the booking came from", async () => {
    await requestAppointment(validBooking, { leadSource: fromAd });
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^\[booking\] CC-\w+ dental-care .* from google \/ cpc \/ winter-checkup$/));
  });

  it("still accepts the booking when the browser sends no lead source, or a broken one", async () => {
    const broken = { source: "<script>", medium: "cpc", landingPage: "not-a-path" };
    const results = [await requestAppointment(validBooking), await requestAppointment(validBooking, { leadSource: broken as never })];

    expect(results.map((result) => result.ok)).toEqual([true, true]);
    expect(log.mock.calls.map(([line]) => String(line).endsWith("from unknown"))).toEqual([true, true]);
    expect(JSON.stringify(log.mock.calls)).not.toContain("<script>");
  });
});

it("sends no email and needs no spam check while emails are switched off", async () => {
  const result = await requestAppointment(validBooking);
  expect(result).toMatchObject({ ok: true, confirmationEmail: false });
  expect(verifyTurnstileToken).not.toHaveBeenCalled();
  expect(mockAfterTasks).toHaveLength(0);
});

describe("with confirmation emails switched on", () => {
  const settings = {
    gmailUser: "clinic-demo@example.com",
    gmailAppPassword: "app-password",
    turnstileSiteKey: "site-key",
    turnstileSecretKey: "secret-key",
  };

  beforeEach(() => {
    jest.mocked(confirmationEmailSettings).mockReturnValue(settings);
    jest.mocked(verifyTurnstileToken).mockReset();
    jest.mocked(sendConfirmationEmail).mockReset().mockResolvedValue(undefined);
    jest.mocked(sendClinicNotification).mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.mocked(confirmationEmailSettings).mockReturnValue(null);
  });

  it("refuses the request when the spam check fails, and sends nothing", async () => {
    jest.mocked(verifyTurnstileToken).mockResolvedValue(false);
    const result = await requestAppointment(validBooking, { locale: "en", turnstileToken: "bad-token" });

    expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "verificationFailed" });
    expect(verifyTurnstileToken).toHaveBeenCalledWith("bad-token", "secret-key");
    expect(mockAfterTasks).toHaveLength(0);
    expect(sendClinicNotification).not.toHaveBeenCalled();
  });

  it("checks the form rules first, so a mistake doesn't use up the spam-check token", async () => {
    await requestAppointment({ ...validBooking, phone: "12345" }, { turnstileToken: "token-1" });
    expect(verifyTurnstileToken).not.toHaveBeenCalled();
  });

  it("sends the email in the page's language after answering the browser", async () => {
    jest.mocked(verifyTurnstileToken).mockResolvedValue(true);
    const result = await requestAppointment(validBooking, { locale: "ar", turnstileToken: "token-1" });

    expect(result).toMatchObject({ ok: true, confirmationEmail: true });
    expect(sendConfirmationEmail).not.toHaveBeenCalled(); // not yet: it waits for after()

    await runAfterTasks();
    expect(sendConfirmationEmail).toHaveBeenCalledWith(
      "patient@example.com",
      expect.objectContaining({ service: "dental-care", time: "15:00" }),
      "ar",
      settings,
    );
  });

  it("tells the clinic where the booking came from, in a separate email", async () => {
    jest.mocked(verifyTurnstileToken).mockResolvedValue(true);
    const fromInstagram = { source: "instagram", medium: "social", landingPage: "/ar", referrer: "l.instagram.com" };
    await requestAppointment(validBooking, { locale: "ar", turnstileToken: "token-1", leadSource: fromInstagram });
    await runAfterTasks();

    expect(sendClinicNotification).toHaveBeenCalledWith(
      expect.objectContaining({ service: "dental-care", reference: expect.stringMatching(/^CC-/) }),
      fromInstagram,
      "ar",
      settings,
    );
    // Nothing personal goes to the clinic's email: only the booking reference and the lead source.
    expect(JSON.stringify(jest.mocked(sendClinicNotification).mock.calls)).not.toMatch(/Test Patient|patient@|4567/);
  });

  it("falls back to English for an unknown language", async () => {
    jest.mocked(verifyTurnstileToken).mockResolvedValue(true);
    await requestAppointment(validBooking, { locale: "xx", turnstileToken: "token-1" });
    await runAfterTasks();
    expect(jest.mocked(sendConfirmationEmail).mock.calls[0][2]).toBe("en");
  });

  it("keeps the booking when Gmail fails, and logs it without the patient's address", async () => {
    jest.mocked(verifyTurnstileToken).mockResolvedValue(true);
    jest.mocked(sendConfirmationEmail).mockRejectedValue(Object.assign(new Error("Invalid login"), { code: "EAUTH" }));

    const result = await requestAppointment(validBooking, { locale: "en", turnstileToken: "token-1" });
    await runAfterTasks();

    expect(result.ok).toBe(true);
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("confirmation email failed (EAUTH)"));
    expect(JSON.stringify(errorLog.mock.calls)).not.toContain("patient@example.com");
  });

  it("still sends the clinic's email when the patient's email fails", async () => {
    jest.mocked(verifyTurnstileToken).mockResolvedValue(true);
    jest.mocked(sendConfirmationEmail).mockRejectedValue(new Error("Mailbox unavailable"));

    await requestAppointment(validBooking, { locale: "en", turnstileToken: "token-1" });
    await runAfterTasks();

    expect(sendClinicNotification).toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith(expect.stringMatching(/confirmation email failed \(unknown\)$/));
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/clinic email sent$/));
  });
});
