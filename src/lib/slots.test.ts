import { isBookableDate, isValidIsoDate } from "./slots";

const TODAY = "2026-12-08";

describe("isValidIsoDate", () => {
  it("accepts real dates written as YYYY-MM-DD", () => {
    expect(isValidIsoDate("2026-12-08")).toBe(true);
    expect(isValidIsoDate("2028-02-29")).toBe(true); // a leap day
  });

  it("rejects dates that do not exist and other formats", () => {
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("08/12/2026")).toBe(false);
    expect(isValidIsoDate("")).toBe(false);
  });
});

describe("isBookableDate", () => {
  it("accepts today up to 60 days ahead", () => {
    expect(isBookableDate(TODAY, TODAY)).toBe(true);
    expect(isBookableDate("2027-02-06", TODAY)).toBe(true); // day 60
  });

  it("rejects the past, day 61 and impossible dates", () => {
    expect(isBookableDate("2026-12-07", TODAY)).toBe(false);
    expect(isBookableDate("2027-02-07", TODAY)).toBe(false); // day 61
    expect(isBookableDate("2026-12-32", TODAY)).toBe(false);
  });
});
