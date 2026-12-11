"use server";

import { z } from "@/lib/zod";
import { bookingSchema, type BookingFieldErrors, type BookingInput } from "@/lib/booking";

export type BookingResult =
  | { ok: true; reference: string; service: string; date: string; time: string }
  | { ok: false; fieldErrors: BookingFieldErrors };

/**
 * Server Action: runs on the server when the booking form is submitted.
 * Anyone can call a Server Action, so we never trust the browser's checks:
 * the same rules are validated again here.
 *
 * It answers with codes (the service slug, error keys), not sentences, so it works the
 * same for English and Arabic visitors: the form turns them into text in the right language.
 */
export async function requestAppointment(input: BookingInput): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors as BookingFieldErrors };
  }

  const booking = parsed.data;
  const reference = `CC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  // In a real clinic, this is where the request would be saved to the booking
  // system or sent to reception. We only log non-personal details.
  console.info(`[booking] ${reference} ${booking.service} ${booking.date} ${booking.time}`);

  return { ok: true, reference, service: booking.service, date: booking.date, time: booking.time };
}
