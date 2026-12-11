import { describeLeadSource, leadSourceFromVisit, leadSourceSchema, readLeadSource, rememberLeadSource } from "./lead-source";

const SITE = "https://cedarline.example";

describe("where a visit came from", () => {
  it("uses the UTM tags from an ad or a newsletter link", () => {
    const url = `${SITE}/services/dental-care?utm_source=google&utm_medium=cpc&utm_campaign=winter-checkup`;
    expect(leadSourceFromVisit(url, "https://www.google.com/")).toEqual({
      source: "google",
      medium: "cpc",
      campaign: "winter-checkup",
      landingPage: "/services/dental-care",
      referrer: "www.google.com",
    });
  });

  it("treats a Google Ads click ID without UTM tags as a paid Google visit", () => {
    expect(leadSourceFromVisit(`${SITE}/?gclid=abc123`, "")).toEqual({ source: "google", medium: "cpc", landingPage: "/" });
  });

  it.each([
    ["https://www.google.ae/", "google", "organic"],
    ["https://www.bing.com/search?q=clinic", "bing", "organic"],
    ["https://l.instagram.com/", "instagram", "social"],
    ["https://t.co/abc", "x", "social"],
    ["https://www.pharmacy.example/offers", "pharmacy.example", "referral"],
  ])("names the website that linked here: %s", (referrer, source, medium) => {
    expect(leadSourceFromVisit(`${SITE}/ar`, referrer)).toMatchObject({ source, medium, landingPage: "/ar" });
  });

  it("calls it direct when nothing came before, or the visitor was already on this site", () => {
    expect(leadSourceFromVisit(`${SITE}/book`, "")).toEqual({ source: "(direct)", medium: "(none)", landingPage: "/book" });
    expect(leadSourceFromVisit(`${SITE}/book`, `${SITE}/services`)).toMatchObject({ source: "(direct)" });
  });

  it("drops UTM values that aren't safe to keep", () => {
    const url = `${SITE}/?utm_source=%3Cscript%3E&utm_medium=email%0D%0ABcc:x`;
    expect(leadSourceFromVisit(url, "")).toMatchObject({ source: "(direct)" });
    const tagged = leadSourceFromVisit(`${SITE}/?utm_source=newsletter&utm_medium=a%0Ab`, "");
    expect(tagged).toMatchObject({ source: "newsletter", medium: "(not set)" });
  });

  it("keeps only the page's path, not its query string", () => {
    expect(leadSourceFromVisit(`${SITE}/book?service=dental-care&utm_source=x`, "").landingPage).toBe("/book");
  });
});

describe("remembering it for the booking form", () => {
  beforeEach(() => sessionStorage.clear());

  it("keeps the source of the visit while the visitor moves around the site", () => {
    rememberLeadSource(leadSourceFromVisit(`${SITE}/?utm_source=instagram&utm_medium=social`, ""));
    rememberLeadSource(leadSourceFromVisit(`${SITE}/book`, `${SITE}/`)); // a later page load on our site
    expect(readLeadSource()).toMatchObject({ source: "instagram", landingPage: "/" });
  });

  it("lets a new ad click replace it", () => {
    rememberLeadSource(leadSourceFromVisit(`${SITE}/?utm_source=instagram&utm_medium=social`, ""));
    rememberLeadSource(leadSourceFromVisit(`${SITE}/services?utm_source=google&utm_medium=cpc`, ""));
    expect(readLeadSource()).toMatchObject({ source: "google", landingPage: "/services" });
  });

  it("ignores a broken or edited saved value", () => {
    sessionStorage.setItem("cedarline:lead-source", "{not json");
    expect(readLeadSource()).toBeUndefined();
    sessionStorage.setItem("cedarline:lead-source", JSON.stringify({ source: "<b>", medium: "x", landingPage: "/" }));
    expect(readLeadSource()).toBeUndefined();
  });

  it("works without storage (blocked by the browser): the source is just unknown", () => {
    const blocked = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(() => rememberLeadSource(leadSourceFromVisit(`${SITE}/`, ""))).not.toThrow();
    expect(readLeadSource()).toBeUndefined();
    blocked.mockRestore();
  });
});

it("is checked the same way on the server", () => {
  expect(leadSourceSchema.safeParse({ source: "google", medium: "cpc", landingPage: "/ar/book" }).success).toBe(true);
  expect(leadSourceSchema.safeParse({ source: "google", medium: "cpc", landingPage: "https://evil.example" }).success).toBe(
    false,
  );
  expect(leadSourceSchema.safeParse({ source: "x".repeat(101), medium: "cpc", landingPage: "/" }).success).toBe(false);
});

it("reads as one short line in logs and emails", () => {
  expect(describeLeadSource({ source: "google", medium: "cpc", campaign: "winter", landingPage: "/" })).toBe(
    "google / cpc / winter",
  );
  expect(describeLeadSource({ source: "(direct)", medium: "(none)", landingPage: "/" })).toBe("(direct) / (none)");
  expect(describeLeadSource(undefined)).toBe("unknown");
});
