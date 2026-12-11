import { BOOKING_ERROR_KEYS } from "@/lib/booking";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";

/** Every text in a messages file, keyed by its full name (e.g. "BookingForm.errors.datePast"). */
function flatten(messages: object, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(messages).flatMap(([key, value]) =>
      typeof value === "string" ? [[prefix + key, value]] : Object.entries(flatten(value, `${prefix}${key}.`)),
    ),
  );
}

/** The values ({name}, {count, plural, ...}) and tags (<link>) a text needs, which both languages must share. */
function placeholders(text: string) {
  const values = [...text.matchAll(/\{(\w+)[,}]/g)].map((match) => match[1]);
  const tags = [...text.matchAll(/<(\w+)>/g)].map((match) => `<${match[1]}>`);
  return [...new Set([...values, ...tags])].sort();
}

const english = flatten(en);
const arabic = flatten(ar);

it("has an Arabic text for every English text, and nothing extra", () => {
  expect(Object.keys(arabic).sort()).toEqual(Object.keys(english).sort());
});

it("uses the same placeholders in both languages", () => {
  const mismatched = Object.keys(english).filter(
    (key) => placeholders(arabic[key] ?? "").join() !== placeholders(english[key]).join(),
  );
  expect(mismatched).toEqual([]);
});

it("keeps phone-number examples left to right inside Arabic text", () => {
  // In right-to-left text, "050 123 4567" would show its groups in reverse order ("4567 123 050").
  // Wrapping it in U+2066 ... U+2069 (left-to-right isolate) keeps it the right way round.
  const outsideIsolates = (text: string) => text.replace(/⁦[^⁩]*⁩/g, "");
  const unwrapped = Object.keys(arabic).filter((key) => /\d+ \d+/.test(outsideIsolates(arabic[key])));
  expect(unwrapped).toEqual([]);
});

it("has a translated message for every booking error the form can show", () => {
  expect(Object.keys(en.BookingForm.errors).sort()).toEqual([...BOOKING_ERROR_KEYS].sort());
});
