"use client";

import Script from "next/script";
import { useEffect, useEffectEvent, useRef, useState } from "react";

// The parts of Cloudflare's Turnstile script that we use (it adds window.turnstile).
type TurnstileOptions = {
  sitekey: string;
  language: string;
  theme: "light";
  size: "flexible" | "compact";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};
declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: TurnstileOptions): string;
      reset(widgetId: string): void;
      remove(widgetId: string): void;
    };
  }
}

export const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * Cloudflare Turnstile, a free "are you human?" check. Most people never have to click anything.
 * It gives the form a token, which the Server Action checks with Cloudflare.
 *
 * - onToken receives the token, or null when it expires or the check fails.
 * - Change resetKey to get a new token (each token can only be used once).
 */
export function TurnstileCheck({
  siteKey,
  locale,
  resetKey,
  onToken,
}: {
  siteKey: string;
  locale: string;
  resetKey: number;
  onToken: (token: string | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const reportToken = useEffectEvent(onToken);

  // Draw the widget once the script is ready, and remove it when the form goes away.
  useEffect(() => {
    const element = container.current;
    if (!scriptReady || !element || !window.turnstile) return;
    const id = window.turnstile.render(element, {
      sitekey: siteKey,
      language: locale,
      theme: "light",
      // The full-width widget needs 300 px; on narrow phones the compact one fits.
      size: element.offsetWidth < 300 ? "compact" : "flexible",
      callback: (token) => reportToken(token),
      "expired-callback": () => reportToken(null),
      "error-callback": () => reportToken(null),
    });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = null;
    };
  }, [scriptReady, siteKey, locale]);

  // A used or rejected token can't be sent again: ask Cloudflare for a new one.
  useEffect(() => {
    if (resetKey > 0 && widgetId.current) window.turnstile?.reset(widgetId.current);
  }, [resetKey]);

  return (
    <>
      {/* onReady also runs when the form is shown again and the script is already loaded. */}
      <Script src={TURNSTILE_SCRIPT} strategy="afterInteractive" onReady={() => setScriptReady(true)} />
      <div ref={container} />
    </>
  );
}
