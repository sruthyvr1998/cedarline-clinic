/** @jest-environment node */
import nodemailer from "nodemailer";
import { confirmationEmailSettings, sendClinicNotification, sendConfirmationEmail } from "./confirmation-email";

// Never talk to Gmail in tests.
jest.mock("nodemailer", () => ({ __esModule: true, default: { createTransport: jest.fn() } }));
const sendMail = jest.fn();

const allSettings = {
  GMAIL_USER: "clinic-demo@example.com",
  GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
  TURNSTILE_SITE_KEY: "site-key",
  TURNSTILE_SECRET_KEY: "secret-key",
};

beforeEach(() => {
  Object.assign(process.env, allSettings);
  sendMail.mockReset().mockResolvedValue({});
  jest.mocked(nodemailer.createTransport).mockReset().mockReturnValue({ sendMail } as never);
});

afterEach(() => {
  for (const key of Object.keys(allSettings)) delete process.env[key];
});

describe("settings", () => {
  it("are on only when Gmail and the spam check are both set up", () => {
    expect(confirmationEmailSettings()).toEqual({
      gmailUser: "clinic-demo@example.com",
      gmailAppPassword: "abcdefghijklmnop", // the spaces Google shows are removed
      turnstileSiteKey: "site-key",
      turnstileSecretKey: "secret-key",
    });
  });

  it.each(Object.keys(allSettings))("are off when %s is missing", (key) => {
    delete process.env[key];
    expect(confirmationEmailSettings()).toBeNull();
  });
});

it("sends the email through Gmail, from the demo account to the patient", async () => {
  const settings = confirmationEmailSettings()!;
  const booking = { reference: "CC-1234ABCD", service: "dental-care", date: "2026-12-18", time: "14:00" };
  await sendConfirmationEmail("patient@example.com", booking, "ar", settings);

  expect(nodemailer.createTransport).toHaveBeenCalledWith({
    service: "gmail",
    auth: { user: "clinic-demo@example.com", pass: "abcdefghijklmnop" },
  });
  expect(sendMail).toHaveBeenCalledWith(
    expect.objectContaining({
      from: { name: "عيادة سيدرلاين (demo)", address: "clinic-demo@example.com" },
      to: "patient@example.com",
      subject: "طلب موعدك في عيادة سيدرلاين – CC-1234ABCD",
      text: expect.stringContaining("طب الأسنان"),
      html: expect.stringContaining('dir="rtl"'),
    }),
  );
});

it("sends the clinic's email to the demo account itself, in English", async () => {
  const settings = confirmationEmailSettings()!;
  const booking = { reference: "CC-1234ABCD", service: "dental-care", date: "2026-12-18", time: "14:00" };
  const leadSource = { source: "google", medium: "cpc", landingPage: "/ar/services/dental-care" };
  await sendClinicNotification(booking, leadSource, "ar", settings);

  expect(sendMail).toHaveBeenCalledWith(
    expect.objectContaining({
      from: { name: "Cedarline Clinic booking form (demo)", address: "clinic-demo@example.com" },
      to: "clinic-demo@example.com",
      subject: "New booking request CC-1234ABCD from google / cpc",
      text: expect.stringContaining("Page language: Arabic"),
    }),
  );
});
