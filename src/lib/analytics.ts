/**
 * Google Analytics 4, only with the visitor's permission (browser code).
 *
 * Nothing from Google loads until the visitor clicks "Allow analytics" in the cookie banner.
 * The choice is kept in localStorage, and "Cookie settings" in the footer opens the banner again.
 * Ads features are off: no Google Signals, no ad personalisation, ad storage denied.
 * No name, contact details or health details are sent: events only say that something
 * happened ("generate_lead", "contact") and where the visitor came from.
 */

export type ConsentChoice = "granted" | "denied";

export const CONSENT_STORAGE_KEY = "cedarline:analytics-consent";
export const GA_SCRIPT_URL = "https://www.googletagmanager.com/gtag/js";
/** The footer button that opens the banner again; focus goes back to it after a new choice. */
export const COOKIE_SETTINGS_BUTTON_ID = "cookie-settings";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

// ---- The visitor's choice: a tiny store for useSyncExternalStore ----

let memoryChoice: ConsentChoice | null = null; // used when the browser blocks localStorage
let settingsOpen = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function subscribeToConsent(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // a choice made in another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** "granted", "denied", or null when the visitor hasn't chosen yet. */
export function readConsent(): ConsentChoice | null {
  try {
    const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return stored === "granted" || stored === "denied" ? stored : null;
  } catch {
    return memoryChoice; // localStorage blocked: the choice made on this page
  }
}

export function saveConsent(choice: ConsentChoice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // remembered for this page only
  }
  settingsOpen = false;
  notify();
}

/** "Cookie settings" in the footer: shows the banner again. */
export function openConsentSettings() {
  settingsOpen = true;
  notify();
}

export function isConsentSettingsOpen() {
  return settingsOpen;
}

// ---- Google's tag (gtag.js) ----

/**
 * Sets up gtag() and queues the first commands. Google's script, loaded next, reads the queue
 * (window.dataLayer). Called only after the visitor has said yes.
 */
export function startAnalytics(measurementId: string) {
  if (window.gtag) {
    // Already set up on this page: the visitor said no, then yes again.
    window.gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  const dataLayer = (window.dataLayer = window.dataLayer ?? []);
  window.gtag = function gtag() {
    // gtag.js expects the arguments object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { allow_google_signals: false, allow_ad_personalization_signals: false });
}

/** The visitor said no (now, or earlier and on another visit): stop, and remove Google's cookies. */
export function stopAnalytics() {
  window.gtag?.("consent", "update", { analytics_storage: "denied" });
  const names = document.cookie
    .split(";")
    .map((cookie) => cookie.trim().split("=")[0])
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  // Google sets its cookies on the widest domain it can (example.com for www.example.com), so try each.
  const parts = window.location.hostname.split(".");
  const domains = parts.map((_, index) => parts.slice(index).join("."));
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}`;
  }
}

/** Sends an event to Google Analytics, only if the visitor said yes and the tag is set up. */
export function trackEvent(name: string, params: Record<string, string> = {}) {
  if (readConsent() !== "granted" || !window.gtag) return;
  window.gtag("event", name, params);
}

export type ContactMethod = "phone" | "whatsapp" | "email" | "directions";

/** Which way of getting in touch a link is, for the "contact" event (see lib/contact-links.ts). */
export function contactMethod(href: string): ContactMethod | undefined {
  if (href.startsWith("tel:")) return "phone";
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("https://wa.me/")) return "whatsapp";
  if (href.startsWith("https://www.google.com/maps/dir/")) return "directions";
  return undefined;
}
