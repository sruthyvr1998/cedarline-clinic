/** @jest-environment node */
// The Server Action runs on the server, so this file uses Node.js instead of the pretend browser.
import { addDays, todayInDubai } from "@/lib/booking";
import { confirmationEmailSettings, sendConfirmationEmail } from "@/lib/confirmation-email";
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
});
