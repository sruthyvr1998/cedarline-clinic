// Entry point of the widget script (public/widget/cedarline-widget.js). A partner website adds:
//   <div data-cedarline-widget data-service="general-medicine"></div>
//   <script src="https://cedarline.example/widget/cedarline-widget.js" defer></script>
import { mount, startAutoMount, type MountOptions } from "./mount";

declare global {
  interface Window {
    CedarlineWidget?: { mount: (element: HTMLElement, options?: MountOptions) => () => void };
  }
}

// The website this script was loaded from. The "Continue" link goes back to it, so the same
// script works on localhost and on the live site. document.currentScript is only set while the
// script first runs, so it has to be read here at the top, not later.
const script = document.currentScript;
const scriptOrigin =
  script instanceof HTMLScriptElement && script.src ? new URL(script.src).origin : window.location.origin;

// If a page includes the script twice, the second copy does nothing.
if (!window.CedarlineWidget) {
  // For pages that create the element themselves: window.CedarlineWidget.mount(element).
  window.CedarlineWidget = { mount: (element, options) => mount(element, options, scriptOrigin) };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => startAutoMount(scriptOrigin), { once: true });
  } else {
    startAutoMount(scriptOrigin);
  }
}
