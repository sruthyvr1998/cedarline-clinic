import { addDays, availableSlots, bookingDefaultsFromUrl, bookingSchema, formatTime, todayInDubai } from "./booking";

// "Now" is always Tuesday 8 December 2026, 12:00 in Dubai, so the tests give the same result every day.
const NOW = new Date("2026-12-08T08:00:00Z");
const TUESDAY = "2026-12-08";
const FRIDAY = "2026-12-11";

const validBooking = {
  fullName: "Test Patient",
  phone: "050 123 4567",
  email: "patient@example.com",
  service: "dental-care",
  date: "2026-12-09",
  time: "10:00",
  notes: "",
  consent: true as const,
};

/** The error keys for one field (looked up in messages/*.json by the form), or [] if the field is valid. */
function errorsFor(field: string, changes: Record<string, unknown>) {
  const result = bookingSchema.safeParse({ ...validBooking, ...changes });
  return result.success ? [] : result.error.issues.filter((issue) => issue.path[0] === field).map((i) => i.message);
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("date and time helpers", () => {
  it("uses the date in Dubai, not the date in UTC", () => {
    expect(todayInDubai(new Date("2026-12-08T21:00:00Z"))).toBe("2026-12-09"); // 1:00 AM in Dubai
  });

  it("adds days across the end of a year", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  it.each([
    ["09:00", "9:00 AM"],
    ["12:00", "12:00 PM"],
    ["14:00", "2:00 PM"],
  ])("formats %s as %s", (time, expected) => {
    expect(formatTime(time)).toBe(expected);
  });

  it("opens at 9 AM on a weekday and 2 PM on a Friday", () => {
    expect(availableSlots(TUESDAY)[0]).toBe("09:00");
    expect(availableSlots(FRIDAY)[0]).toBe("14:00");
  });
});

describe("bookingSchema", () => {
  it("accepts a valid booking and removes spaces from the phone number", () => {
    expect(bookingSchema.parse(validBooking).phone).toBe("0501234567");
  });

  it.each(["0501234567", "+971 50 123 4567", "050-123-4567"])("accepts the UAE mobile number %s", (phone) => {
    expect(errorsFor("phone", { phone })).toEqual([]);
  });

  it.each(["12345", "04 123 4567", "+91 98765 43210"])("rejects the phone number %s", (phone) => {
    expect(errorsFor("phone", { phone })).toEqual(["phoneInvalid"]);
  });

  it("accepts today and the last day of the booking window", () => {
    expect(errorsFor("date", { date: TUESDAY })).toEqual([]);
    expect(errorsFor("date", { date: addDays(TUESDAY, 60) })).toEqual([]);
  });

  it("rejects yesterday", () => {
    expect(errorsFor("date", { date: addDays(TUESDAY, -1) })).toEqual(["datePast"]);
  });

  it("rejects a date more than 60 days ahead", () => {
    expect(errorsFor("date", { date: addDays(TUESDAY, 61) })).toEqual(["dateTooFar"]);
  });

  it("rejects a Friday morning", () => {
    expect(errorsFor("time", { date: FRIDAY, time: "10:00" })).toEqual(["fridayTime"]);
  });

  it("rejects a closed time on a weekday", () => {
    expect(errorsFor("time", { date: TUESDAY, time: "22:00" })).toEqual(["timeInvalid"]);
  });

  it("rejects an unknown service and missing consent", () => {
    expect(errorsFor("service", { service: "surgery" })).toEqual(["serviceRequired"]);
    expect(errorsFor("consent", { consent: false })).toEqual(["consentRequired"]);
  });
});

describe("choices from the booking page URL (service pages and the booking widget)", () => {
  it("keeps a known service, a bookable date and an open time", () => {
    expect(bookingDefaultsFromUrl({ service: "dental-care", date: "2026-12-14", time: "10:00" })).toEqual({
      service: "dental-care",
      date: "2026-12-14",
      time: "10:00",
    });
  });

  it("drops an unknown service, a past date and a date too far ahead", () => {
    expect(bookingDefaultsFromUrl({ service: "surgery" }).service).toBe("");
    expect(bookingDefaultsFromUrl({ date: "2026-12-07" }).date).toBe("");
    expect(bookingDefaultsFromUrl({ date: addDays(TUESDAY, 61) }).date).toBe("");
  });

  it("drops a closed time, and any time without a valid date", () => {
    expect(bookingDefaultsFromUrl({ date: FRIDAY, time: "10:00" })).toEqual({ service: "", date: FRIDAY, time: "" });
    expect(bookingDefaultsFromUrl({ date: FRIDAY, time: "14:00" }).time).toBe("14:00");
    expect(bookingDefaultsFromUrl({ time: "10:00" }).time).toBe("");
  });

  it("ignores repeated parameters (?service=a&service=b) instead of guessing", () => {
    expect(bookingDefaultsFromUrl({ service: ["dental-care", "pediatrics"] }).service).toBe("");
  });
});
