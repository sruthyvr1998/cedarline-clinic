/** @jest-environment node */
import nodemailer from "nodemailer";
import {
  confirmationEmailSettings,
  isTurnstileTestKey,
  sendClinicNotification,
  sendConfirmationEmail,
} from "./confirmation-email";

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

  describe("on Vercel", () => {
    const testKeys = {
      TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
    };
    let warn: jest.SpyInstance;
    beforeEach(() => {
      warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    });
    afterEach(() => {
      delete process.env.VERCEL_ENV;
      warn.mockRestore();
    });

    it.each(["production", "preview"])("are off in %s with Cloudflare's test keys, which always pass", (env) => {
      Object.assign(process.env, testKeys, { VERCEL_ENV: env });
      expect(confirmationEmailSettings()).toBeNull();
    });

    it("says why in the server log, once per server process (not once per page)", async () => {
      Object.assign(process.env, testKeys, { VERCEL_ENV: "production" });
      await jest.isolateModulesAsync(async () => {
        const fresh = await import("./confirmation-email"); // a new server process, in effect
        fresh.confirmationEmailSettings();
        fresh.confirmationEmailSettings();
      });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("test keys can't be used on Vercel"));
    });

    it("are on with real keys", () => {
      Object.assign(process.env, { VERCEL_ENV: "production" });
      expect(confirmationEmailSettings()).not.toBeNull();
    });

    it("allow the test keys on a laptop", () => {
      Object.assign(process.env, testKeys);
      expect(confirmationEmailSettings()).not.toBeNull();
    });
  });
});

it("recognises Cloudflare's published test keys", () => {
  for (const key of [
    "1x00000000000000000000AA",
    "2x00000000000000000000AB",
    "3x00000000000000000000FF",
    "1x0000000000000000000000000000000AA",
    "2x0000000000000000000000000000000AA",
  ]) {
    expect(isTurnstileTestKey(key)).toBe(true);
  }
  expect(isTurnstileTestKey("0x4AAAAAAAMadeUpSiteKey")).toBe(false); // the shape of a real site key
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
