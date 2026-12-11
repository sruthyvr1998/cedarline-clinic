/**
 * The Google Analytics 4 measurement ID ("G-XXXXXXXXXX"), or undefined when analytics is off.
 *
 * Read at build time by the root layout (the cookie banner and Google's script) and by
 * next.config.ts (the Content Security Policy allows Google's domains only when it is set).
 * It isn't a secret: it is in every page that uses Google Analytics.
 */
export function gaMeasurementId(): string | undefined {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return id && /^G-[A-Z0-9]{4,20}$/.test(id) ? id : undefined;
}
