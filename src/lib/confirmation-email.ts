import "server-only";
import nodemailer from "nodemailer";
import { getClinic } from "@/data/clinic";
import type { Locale } from "@/i18n/locales";
import { confirmationEmailContent, type ConfirmedBooking } from "@/lib/confirmation-email-content";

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
export function confirmationEmailSettings(): ConfirmationEmailSettings | null {
  const gmailUser = process.env.GMAIL_USER?.trim();
  // Google shows app passwords in groups ("abcd efgh ijkl mnop"); the spaces aren't part of it.
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY?.trim();
  const turnstileSecretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!gmailUser || !gmailAppPassword || !turnstileSiteKey || !turnstileSecretKey) return null;
  return { gmailUser, gmailAppPassword, turnstileSiteKey, turnstileSecretKey };
}

/**
 * Sends the confirmation email from the demo Gmail account, using Gmail's SMTP server
 * (free, about 500 emails a day) with an app password.
 */
export async function sendConfirmationEmail(
  to: string,
  booking: ConfirmedBooking,
  locale: Locale,
  settings: ConfirmationEmailSettings,
) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: settings.gmailUser, pass: settings.gmailAppPassword },
  });
  const { subject, text, html } = confirmationEmailContent(booking, locale);
  await transporter.sendMail({
    from: { name: `${getClinic(locale).name} (demo)`, address: settings.gmailUser },
    to,
    subject,
    text,
    html,
  });
}
