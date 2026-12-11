import "server-only";
import nodemailer from "nodemailer";
import { getClinic } from "@/data/clinic";
import type { Locale } from "@/i18n/locales";
import { clinicNotificationContent } from "@/lib/clinic-notification-content";
import { confirmationEmailContent, type ConfirmedBooking } from "@/lib/confirmation-email-content";
import type { LeadSource } from "@/lib/lead-source";

export type ConfirmationEmailSettings = {
  gmailUser: string;
  gmailAppPassword: string;
  turnstileSiteKey: string;
  turnstileSecretKey: string;
};

/**
 * The settings for confirmation emails, or null when they're switched off.
 *
 * Emails are only sent when the spam check (Turnstile) is set up too. Without it, a bot could
 * use the form to make the clinic's Gmail send emails to any address. So it's all or nothing:
 * with any setting missing (as in GitHub Actions), bookings work and no email is sent.
 */
let warnedAboutTestKeys = false;

export function confirmationEmailSettings(): ConfirmationEmailSettings | null {
  const gmailUser = process.env.GMAIL_USER?.trim();
  // Google shows app passwords in groups ("abcd efgh ijkl mnop"); the spaces aren't part of it.
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY?.trim();
  const turnstileSecretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!gmailUser || !gmailAppPassword || !turnstileSiteKey || !turnstileSecretKey) return null;
  // Cloudflare's test keys always pass. That's fine on a laptop, but on a public Vercel site it would
  // let bots send emails from the demo Gmail. There, emails stay off until real keys are set.
  const onVercel = process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview";
  if (onVercel && (isTurnstileTestKey(turnstileSiteKey) || isTurnstileTestKey(turnstileSecretKey))) {
    if (!warnedAboutTestKeys) {
      console.warn("[booking] confirmation emails are off: Cloudflare's Turnstile test keys can't be used on Vercel");
      warnedAboutTestKeys = true; // once per server process, not once per page
    }
    return null;
  }
  return { gmailUser, gmailAppPassword, turnstileSiteKey, turnstileSecretKey };
}

/** Cloudflare's published test keys, e.g. 1x00000000000000000000AA and 1x0000000000000000000000000000000AA. */
export function isTurnstileTestKey(key: string): boolean {
  return /^[123]x0+[A-F]{2}$/.test(key);
}

/** Gmail's SMTP server (free, about 500 emails a day), signed in with the demo account's app password. */
function gmail(settings: ConfirmationEmailSettings) {
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: settings.gmailUser, pass: settings.gmailAppPassword },
  });
}

/** Sends the patient their confirmation email, from the demo Gmail account. */
export async function sendConfirmationEmail(
  to: string,
  booking: ConfirmedBooking,
  locale: Locale,
  settings: ConfirmationEmailSettings,
) {
  const { subject, text, html } = confirmationEmailContent(booking, locale);
  await gmail(settings).sendMail({
    from: { name: `${getClinic(locale).name} (demo)`, address: settings.gmailUser },
    to,
    subject,
    text,
    html,
  });
}

/**
 * Tells reception about the request and where the visitor came from (lead tracking). The demo
 * Gmail account plays the clinic's inbox, so it sends this email to itself.
 */
export async function sendClinicNotification(
  booking: ConfirmedBooking,
  leadSource: LeadSource | undefined,
  locale: Locale,
  settings: ConfirmationEmailSettings,
) {
  const { subject, text, html } = clinicNotificationContent(booking, leadSource, locale);
  await gmail(settings).sendMail({
    from: { name: `${getClinic("en").name} booking form (demo)`, address: settings.gmailUser },
    to: settings.gmailUser,
    subject,
    text,
    html,
  });
}
