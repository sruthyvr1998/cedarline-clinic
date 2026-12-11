"use server";

import { after } from "next/server";
import { z } from "@/lib/zod";
import { defaultLocale, isLocale } from "@/i18n/locales";
import { bookingSchema, type BookingFieldErrors, type BookingInput } from "@/lib/booking";
import { confirmationEmailSettings, sendClinicNotification, sendConfirmationEmail } from "@/lib/confirmation-email";
import { describeLeadSource, leadSourceSchema, type LeadSource } from "@/lib/lead-source";
import { verifyTurnstileToken } from "@/lib/turnstile";

export type BookingResult =
  | { ok: true; reference: string; service: string; date: string; time: string; confirmationEmail: boolean }
  | { ok: false; fieldErrors: BookingFieldErrors; formError?: "verificationFailed" };

/** Sent with the form, next to the booking itself. */
export type BookingRequestExtras = {
  /** The page's language. Server Actions can't read the [locale] root param, so the form sends it. */
  locale?: string;
  /** The token from the Turnstile spam check, when confirmation emails are switched on. */
  turnstileToken?: string;
  /** Where the visitor came from (UTM tags, referrer, first page), saved in their browser tab. */
  leadSource?: LeadSource;
};

/**
 * Server Action: runs on the server when the booking form is submitted.
 * Anyone can call a Server Action, so we never trust the browser's checks:
 * the same rules are validated again here.
 *
 * It answers with codes (the service slug, error keys), not sentences, so it works the
 * same for English and Arabic visitors: the form turns them into text in the right language.
 */
export async function requestAppointment(input: BookingInput, extras: BookingRequestExtras = {}): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors as BookingFieldErrors };
  }

  // Confirmation emails (when switched on): first make sure a person, not a bot, sent the form.
  const emailSettings = confirmationEmailSettings();
  if (emailSettings && !(await verifyTurnstileToken(extras.turnstileToken, emailSettings.turnstileSecretKey))) {
    return { ok: false, fieldErrors: {}, formError: "verificationFailed" };
  }

  const booking = parsed.data;
  const reference = `CC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const locale = extras.locale && isLocale(extras.locale) ? extras.locale : defaultLocale;
  const confirmed = { reference, service: booking.service, date: booking.date, time: booking.time };
  // Lead tracking. Like everything from the browser it is checked, but a missing or odd value
  // never stops a booking: it is just "unknown".
  const leadSource = leadSourceSchema.safeParse(extras.leadSource).data;

  // In a real clinic, this is where the request would be saved to the booking
  // system. We only log non-personal details.
  console.info(
    `[booking] ${reference} ${booking.service} ${booking.date} ${booking.time} from ${describeLeadSource(leadSource)}`,
  );

  if (emailSettings) {
    // after(): the emails are sent once the answer has gone back to the browser, so the patient
    // doesn't wait for Gmail. Each email is tried even if the other fails. A failed email doesn't
    // undo the booking request; it's logged without the address.
    after(async () => {
      const [patient, clinic] = await Promise.allSettled([
        sendConfirmationEmail(booking.email, confirmed, locale, emailSettings),
        sendClinicNotification(confirmed, leadSource, locale, emailSettings),
      ]);
      logEmail(reference, "confirmation email", patient);
      logEmail(reference, "clinic email", clinic);
    });
  }

  return { ok: true, ...confirmed, confirmationEmail: !!emailSettings };
}

function logEmail(reference: string, email: string, result: PromiseSettledResult<void>) {
  if (result.status === "fulfilled") {
    console.info(`[booking] ${reference} ${email} sent`);
    return;
  }
  const error: unknown = result.reason;
  const code = error instanceof Error && "code" in error ? String(error.code) : "unknown";
  console.error(`[booking] ${reference} ${email} failed (${code})`);
}
