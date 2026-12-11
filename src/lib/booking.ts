import { z } from "@/lib/zod";
import { getService, services } from "@/data/services";
import { BOOKING_WINDOW_DAYS, addDays, availableSlots, isBookableDate, isFriday, todayInDubai } from "@/lib/slots";

// The booking rules live in ONE place and are used twice:
// in the browser (instant feedback) and in the Server Action (security).
// The opening rules (time slots, Fridays, the 60-day window) are in slots.ts, which the
// booking widget shares; they are re-exported here so the form can import everything from one file.
export {
  BOOKING_WINDOW_DAYS,
  FRIDAY_OPENING,
  TIME_SLOTS,
  addDays,
  availableSlots,
  formatTime,
  isBookableDate,
  isFriday,
  isValidIsoDate,
  todayInDubai,
} from "@/lib/slots";

const serviceSlugs = services.map((service) => service.slug) as [string, ...string[]];

export type BookingDefaults = { service: string; date: string; time: string };

/**
 * Reads ?service=, ?date= and ?time= from the booking page URL (sent by service pages and by the
 * booking widget). Anything unknown, in the past, too far ahead or closed is ignored, so a wrong
 * or edited link still opens a working, empty form.
 */
export function bookingDefaultsFromUrl(
  params: Record<string, string | string[] | undefined>,
  today: string = todayInDubai(),
): BookingDefaults {
  const { service, date, time } = params;
  const knownService = typeof service === "string" && getService(service) !== undefined ? service : "";
  const bookableDate = typeof date === "string" && isBookableDate(date, today) ? date : "";
  const openTime = bookableDate && typeof time === "string" && availableSlots(bookableDate).includes(time) ? time : "";
  return { service: knownService, date: bookableDate, time: openTime };
}

export const bookingSchema = z
  .object({
    fullName: z.string().trim().min(3, "Please enter your full name.").max(80, "Please use 80 characters or fewer."),
    // Accepts "050 123 4567", "0501234567" or "+971 50 123 4567"
    phone: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^(\+9715|05)\d{8}$/, "Enter a UAE mobile number, for example 050 123 4567.")),
    email: z.string().trim().pipe(z.email("Enter a valid email address.")),
    service: z.enum(serviceSlugs, { error: "Please choose a service." }),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a date.")
      .refine((date) => date >= todayInDubai(), "Please choose today or a future date.")
      .refine(
        (date) => date <= addDays(todayInDubai(), BOOKING_WINDOW_DAYS),
        `Appointments can be booked up to ${BOOKING_WINDOW_DAYS} days ahead.`,
      ),
    time: z.string().min(1, "Please choose a time."),
    notes: z.string().trim().max(500, "Please keep notes under 500 characters.").optional(),
    consent: z.literal(true, { error: "Please agree so our team can contact you about this appointment." }),
  })
  // A rule that needs two fields: the chosen time must be open on the chosen day.
  .superRefine((booking, ctx) => {
    if (!availableSlots(booking.date).includes(booking.time)) {
      ctx.addIssue({
        code: "custom",
        path: ["time"],
        message: isFriday(booking.date) ? "On Fridays the clinic opens at 2:00 PM." : "Please choose a valid time.",
      });
    }
  });

/** What the form sends (before cleaning, e.g. the phone still has spaces). */
export type BookingInput = z.input<typeof bookingSchema>;
export type BookingFieldErrors = Partial<Record<keyof BookingInput, string[]>>;
