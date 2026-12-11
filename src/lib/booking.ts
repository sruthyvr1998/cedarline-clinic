import { z } from "@/lib/zod";
import { serviceSlugs } from "@/data/services";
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

/**
 * The error messages are keys, not sentences. The form looks each key up in
 * messages/en.json or messages/ar.json (BookingForm.errors), so the patient reads the
 * error in their language, and the Server Action never needs to know the language.
 */
export const BOOKING_ERROR_KEYS = [
  "fullNameShort",
  "fullNameLong",
  "phoneInvalid",
  "emailInvalid",
  "serviceRequired",
  "dateRequired",
  "datePast",
  "dateTooFar",
  "timeRequired",
  "fridayTime",
  "timeInvalid",
  "notesLong",
  "consentRequired",
] as const;
export type BookingErrorKey = (typeof BOOKING_ERROR_KEYS)[number];

// Using this helper means a mistyped key is a TypeScript error.
const error = (key: BookingErrorKey) => key;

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
  const knownService = typeof service === "string" && serviceSlugs.includes(service) ? service : "";
  const bookableDate = typeof date === "string" && isBookableDate(date, today) ? date : "";
  const openTime = bookableDate && typeof time === "string" && availableSlots(bookableDate).includes(time) ? time : "";
  return { service: knownService, date: bookableDate, time: openTime };
}

export const bookingSchema = z
  .object({
    fullName: z.string().trim().min(3, error("fullNameShort")).max(80, error("fullNameLong")),
    // Accepts "050 123 4567", "0501234567" or "+971 50 123 4567"
    phone: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^(\+9715|05)\d{8}$/, error("phoneInvalid"))),
    email: z.string().trim().pipe(z.email(error("emailInvalid"))),
    service: z.enum(serviceSlugs as [string, ...string[]], { error: error("serviceRequired") }),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, error("dateRequired"))
      .refine((date) => date >= todayInDubai(), error("datePast"))
      .refine((date) => date <= addDays(todayInDubai(), BOOKING_WINDOW_DAYS), error("dateTooFar")),
    time: z.string().min(1, error("timeRequired")),
    notes: z.string().trim().max(500, error("notesLong")).optional(),
    consent: z.literal(true, { error: error("consentRequired") }),
  })
  // A rule that needs two fields: the chosen time must be open on the chosen day.
  .superRefine((booking, ctx) => {
    if (!availableSlots(booking.date).includes(booking.time)) {
      ctx.addIssue({
        code: "custom",
        path: ["time"],
        message: isFriday(booking.date) ? error("fridayTime") : error("timeInvalid"),
      });
    }
  });

/** What the form sends (before cleaning, e.g. the phone still has spaces). */
export type BookingInput = z.input<typeof bookingSchema>;
/** Error keys per field, e.g. { phone: ["phoneInvalid"] }. */
export type BookingFieldErrors = Partial<Record<keyof BookingInput, string[]>>;
