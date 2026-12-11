import { directionsUrl, emailHref, phoneHref, whatsappHref } from "./contact-links";
import { contactMethod, readConsent, saveConsent, startAnalytics, stopAnalytics, trackEvent } from "./analytics";

beforeEach(() => {
  localStorage.clear();
  delete window.gtag;
  delete window.dataLayer;
});

/** The commands queued for Google's script, as plain arrays. */
const queued = () => (window.dataLayer ?? []).map((args) => Array.from(args as ArrayLike<unknown>));

it("knows which links are ways to get in touch, using the site's own link builders", () => {
  expect(contactMethod(phoneHref("+971 4 000 0000"))).toBe("phone");
  expect(contactMethod(whatsappHref("+971 50 000 0000", "Hello"))).toBe("whatsapp");
  expect(contactMethod(emailHref("care@cedarline.example"))).toBe("email");
  expect(contactMethod(directionsUrl({ latitude: 25.19, longitude: 55.24 }))).toBe("directions");
  expect(contactMethod("/book")).toBeUndefined();
});

it("starts Google's tag with ads features off", () => {
  startAnalytics("G-TEST1234");
  expect(queued()).toEqual([
    ["consent", "default", expect.objectContaining({ analytics_storage: "granted", ad_storage: "denied" })],
    ["js", expect.any(Date)],
    ["config", "G-TEST1234", { allow_google_signals: false, allow_ad_personalization_signals: false }],
  ]);
});

it("sends events only when the visitor said yes", () => {
  startAnalytics("G-TEST1234");
  trackEvent("generate_lead", { lead_source: "google" });
  expect(queued()).toHaveLength(3); // no choice yet: nothing sent

  saveConsent("granted");
  trackEvent("generate_lead", { lead_source: "google" });
  expect(queued().at(-1)).toEqual(["event", "generate_lead", { lead_source: "google" }]);
});

it("does nothing when analytics isn't set up", () => {
  saveConsent("granted");
  expect(() => trackEvent("contact", { method: "phone" })).not.toThrow();
  expect(window.dataLayer).toBeUndefined();
});

it("stops counting and removes Google's cookies when the visitor says no", () => {
  startAnalytics("G-TEST1234");
  document.cookie = "_ga=GA1.1.123; path=/";
  document.cookie = "_ga_TEST1234=GS1.1.456; path=/";
  document.cookie = "other=kept; path=/";

  saveConsent("denied");
  stopAnalytics();

  expect(readConsent()).toBe("denied");
  expect(queued().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
  expect(document.cookie).toBe("other=kept");
});

it("remembers the choice on this page when the browser blocks storage", () => {
  const blocked = [
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    }),
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    }),
  ];
  saveConsent("denied");
  expect(readConsent()).toBe("denied");
  blocked.forEach((spy) => spy.mockRestore());
});
