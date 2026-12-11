import { z } from "@/lib/zod";

/**
 * Lead tracking: where a visitor came from before they asked for an appointment, so the clinic
 * can see which ads, websites and partners bring in bookings.
 *
 * - source:      google, instagram, pharmacy.example, or (direct)
 * - medium:      cpc (paid ad), organic (search), social, referral (a link on another site),
 *                partner-widget (the booking widget), or (none)
 * - campaign:    the ad campaign, from utm_campaign
 * - landingPage: the first page of the visit (path only, no query string)
 * - referrer:    the website the visitor came from (its domain only)
 *
 * The same names as Google Analytics (UTM tags), so the clinic's reports and emails match.
 */
export type LeadSource = {
  source: string;
  medium: string;
  campaign?: string;
  landingPage: string;
  referrer?: string;
};

// UTM tags come from the address bar, so anyone can type anything into them. They're short,
// with no control characters (line breaks) and no < or >.
const tag = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[^<>\p{Cc}]+$/u);

/** Checks a lead source from the browser (sessionStorage, or the Server Action's input). */
export const leadSourceSchema = z.object({
  source: tag,
  medium: tag,
  campaign: tag.optional(),
  landingPage: z
    .string()
    .max(200)
    .regex(/^\/[^\s<>]*$/),
  referrer: z
    .string()
    .max(253)
    .regex(/^[a-z0-9.-]+$/)
    .optional(),
});

/** A visit with no ad tags and no other website before it (typed in, a bookmark, an app). */
export const DIRECT = { source: "(direct)", medium: "(none)" } as const;

/** Search engines and social networks, so a plain link from them gets the right medium. */
const KNOWN_SITES: { host: RegExp; source: string; medium: "organic" | "social" }[] = [
  { host: /(^|\.)google\.(com|[a-z]{2}|com?\.[a-z]{2})$/, source: "google", medium: "organic" },
  { host: /(^|\.)bing\.com$/, source: "bing", medium: "organic" },
  { host: /(^|\.)duckduckgo\.com$/, source: "duckduckgo", medium: "organic" },
  { host: /(^|\.)search\.yahoo\.com$/, source: "yahoo", medium: "organic" },
  { host: /(^|\.)(facebook\.com|fb\.com)$/, source: "facebook", medium: "social" },
  { host: /(^|\.)instagram\.com$/, source: "instagram", medium: "social" },
  { host: /(^|\.)(x\.com|twitter\.com|t\.co)$/, source: "x", medium: "social" },
  { host: /(^|\.)(linkedin\.com|lnkd\.in)$/, source: "linkedin", medium: "social" },
  { host: /(^|\.)tiktok\.com$/, source: "tiktok", medium: "social" },
  { host: /(^|\.)youtube\.com$/, source: "youtube", medium: "social" },
];

/** A UTM value, or undefined if it's missing or not safe to keep. */
function cleanTag(value: string | null): string | undefined {
  const result = tag.safeParse(value?.slice(0, 100));
  return result.success ? result.data : undefined;
}

/** The referring website's domain, unless it is this website itself (moving between our pages). */
function externalHost(referrer: string, siteHost: string): string | undefined {
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    const host = url.hostname.toLowerCase();
    return host && host !== siteHost ? host : undefined;
  } catch {
    return undefined; // no referrer at all
  }
}

/**
 * Works out where this visit came from, from the page's address and document.referrer:
 * 1. UTM tags in the link (an ad, a newsletter, the partner widget) win;
 * 2. then a Google Ads click ID (gclid) without UTM tags;
 * 3. then the website that linked here (search engine, social network or any other site);
 * 4. otherwise it's a direct visit.
 */
export function leadSourceFromVisit(pageUrl: string, referrer: string): LeadSource {
  const url = new URL(pageUrl);
  const landingPage = url.pathname;
  const referrerHost = externalHost(referrer, url.hostname);
  const withReferrer = referrerHost ? { referrer: referrerHost } : {};

  const utmSource = cleanTag(url.searchParams.get("utm_source"));
  if (utmSource) {
    const campaign = cleanTag(url.searchParams.get("utm_campaign"));
    return {
      source: utmSource,
      medium: cleanTag(url.searchParams.get("utm_medium")) ?? "(not set)",
      ...(campaign ? { campaign } : {}),
      landingPage,
      ...withReferrer,
    };
  }
  if (url.searchParams.has("gclid")) return { source: "google", medium: "cpc", landingPage, ...withReferrer };
  if (referrerHost) {
    const known = KNOWN_SITES.find((site) => site.host.test(referrerHost));
    const { source, medium } = known ?? { source: referrerHost.replace(/^www\./, ""), medium: "referral" };
    return { source, medium, landingPage, referrer: referrerHost };
  }
  return { ...DIRECT, landingPage };
}

const STORAGE_KEY = "cedarline:lead-source";

/**
 * Saves where this visit came from in sessionStorage (this browser tab only, gone when the tab is
 * closed; no cookie). The last visit that came from somewhere wins: a new ad click replaces the
 * saved source, but moving around the site or reloading a page keeps it.
 */
export function rememberLeadSource(visit: LeadSource) {
  try {
    const storage = window.sessionStorage;
    if (visit.source === DIRECT.source && storage.getItem(STORAGE_KEY)) return;
    storage.setItem(STORAGE_KEY, JSON.stringify(visit));
  } catch {
    // Storage can be blocked (private mode, browser settings): the booking then says "unknown".
  }
}

/** The saved lead source, if there is one and it is still valid. */
export function readLeadSource(): LeadSource | undefined {
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    return saved ? leadSourceSchema.safeParse(JSON.parse(saved)).data : undefined;
  } catch {
    return undefined;
  }
}

/** "google / cpc / winter-checkup", for logs and the clinic's email. */
export function describeLeadSource(leadSource: LeadSource | undefined): string {
  if (!leadSource) return "unknown";
  return [leadSource.source, leadSource.medium, leadSource.campaign].filter(Boolean).join(" / ");
}
