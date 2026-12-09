// The clinic's opening rules, with no other dependencies.
// The booking form, the Server Action and the embeddable booking widget (widget/) all use
// this one file, so they can never disagree about which times are open.

export const TIME_SLOTS = [
  "09:00", "10:00", "11:00", "12:00", "13:00", "14:00",
  "15:00", "16:00", "17:00", "18:00", "19:00", "20:00",
] as const;
export const FRIDAY_OPENING = "14:00"; // the clinic opens at 2 PM on Fridays
export const BOOKING_WINDOW_DAYS = 60; // patients can book up to 60 days ahead

/** Today's date in Dubai as "YYYY-MM-DD" (the clinic's time zone, not the visitor's). */
export function todayInDubai(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(now);
}

/** Adds days to a "YYYY-MM-DD" date and returns a "YYYY-MM-DD" date. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** True only for a real calendar date written as "YYYY-MM-DD" (so not "2026-02-30"). */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** True for a real date from today up to BOOKING_WINDOW_DAYS ahead. */
export function isBookableDate(isoDate: string, today: string = todayInDubai()): boolean {
  return isValidIsoDate(isoDate) && isoDate >= today && isoDate <= addDays(today, BOOKING_WINDOW_DAYS);
}

export function isFriday(isoDate: string): boolean {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay() === 5;
}

/** Time slots for a date: Fridays only have afternoon slots. */
export function availableSlots(isoDate: string): string[] {
  return isoDate && isFriday(isoDate) ? TIME_SLOTS.filter((time) => time >= FRIDAY_OPENING) : [...TIME_SLOTS];
}

/** "14:00" -> "2:00 PM" */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}
