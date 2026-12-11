"use client";

import Script from "next/script";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  COOKIE_SETTINGS_BUTTON_ID,
  GA_SCRIPT_URL,
  contactMethod,
  isConsentSettingsOpen,
  readConsent,
  saveConsent,
  startAnalytics,
  stopAnalytics,
  subscribeToConsent,
  trackEvent,
  type ConsentChoice,
} from "@/lib/analytics";

/**
 * Google Analytics with a cookie banner. Rendered in the root layout only when a measurement ID
 * is set (NEXT_PUBLIC_GA_MEASUREMENT_ID).
 *
 * - No choice yet: the banner shows, and nothing from Google loads.
 * - "Allow analytics": Google's script loads, page views are counted, and taps on call, WhatsApp,
 *   email and directions links are sent as "contact" events.
 * - "No, thanks": nothing loads, and any Google Analytics cookies are removed.
 */
export function Analytics({ measurementId }: { measurementId: string }) {
  // localStorage only exists in the browser. On the server (and the prerendered HTML) the choice is
  // "unknown", so the banner never flashes for visitors who already chose.
  const consent = useSyncExternalStore(subscribeToConsent, readConsent, () => "unknown" as const);
  const settingsOpen = useSyncExternalStore(subscribeToConsent, isConsentSettingsOpen, () => false);

  useEffect(() => {
    if (consent === "granted") startAnalytics(measurementId);
    if (consent === "denied") stopAnalytics();
  }, [consent, measurementId]);

  // One listener for the whole page, instead of code in every call or WhatsApp link.
  useEffect(() => {
    if (consent !== "granted") return;
    function handleClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      const method = link ? contactMethod(link.getAttribute("href") ?? "") : undefined;
      if (method) trackEvent("contact", { method });
    }
    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [consent]);

  return (
    <>
      {consent === "granted" && (
        <Script src={`${GA_SCRIPT_URL}?id=${encodeURIComponent(measurementId)}`} strategy="afterInteractive" />
      )}
      {(consent === null || settingsOpen) && <ConsentBanner reopened={settingsOpen} />}
    </>
  );
}

function ConsentBanner({ reopened }: { reopened: boolean }) {
  const t = useTranslations("Consent");
  const bannerRef = useRef<HTMLElement>(null);

  // Opened from "Cookie settings": move focus to the banner, so keyboard and screen reader users land on it.
  useEffect(() => {
    if (reopened) bannerRef.current?.focus();
  }, [reopened]);

  function choose(choice: ConsentChoice) {
    saveConsent(choice);
    // Back to where the visitor was, instead of the top of the page.
    if (reopened) document.getElementById(COOKIE_SETTINGS_BUTTON_ID)?.focus();
  }

  return (
    <section
      ref={bannerRef}
      tabIndex={-1}
      aria-labelledby="consent-title"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white p-4 shadow-lg outline-none sm:start-4 sm:end-auto sm:bottom-4 sm:max-w-md sm:rounded-2xl sm:border print:hidden"
    >
      <p id="consent-title" className="font-semibold text-slate-900">
        {t("title")}
      </p>
      <p className="mt-1 text-sm text-slate-600">{t("text")}</p>
      {/* Saying no is as easy as saying yes: same size, side by side. */}
      <div className="mt-3 flex gap-3">
        <button
          type="button"
          onClick={() => choose("granted")}
          className="flex-1 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          {t("accept")}
        </button>
        <button
          type="button"
          onClick={() => choose("denied")}
          className="flex-1 rounded-full border border-brand-700 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
        >
          {t("decline")}
        </button>
      </div>
    </section>
  );
}
