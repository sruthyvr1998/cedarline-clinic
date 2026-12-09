import { createRoot } from "react-dom/client";
import { StyleSheetManager, ThemeProvider } from "styled-components";
import { BookingWidget } from "./booking-widget";
import { theme } from "./theme";

/** Partner pages add <div data-cedarline-widget></div> where the widget should appear. */
export const WIDGET_SELECTOR = "[data-cedarline-widget]";

export type MountOptions = {
  /** The Cedarline website to link to. Default: the element's data-origin, then the script's own website. */
  origin?: string;
  /** A service to pre-select. Default: the element's data-service. */
  service?: string;
};

const mounted = new WeakMap<HTMLElement, () => void>(); // element -> function that removes the widget
const waiting = new WeakSet<HTMLElement>(); // elements waiting to scroll into view

/**
 * Renders the widget inside the element's Shadow DOM, a separate DOM tree with its own styles:
 * the partner page's CSS cannot reach the widget, and the widget's CSS cannot change the partner
 * page. StyleSheetManager tells styled-components to put its <style> tags inside that shadow root
 * instead of the page's <head>. Returns a function that removes the widget again.
 */
export function mount(element: HTMLElement, options: MountOptions = {}, fallbackOrigin = window.location.origin) {
  const existing = mounted.get(element);
  if (existing) return existing; // never render two widgets in one element

  const shadowRoot = element.shadowRoot ?? element.attachShadow({ mode: "open" });
  const container = document.createElement("div");
  shadowRoot.appendChild(container);

  const root = createRoot(container);
  root.render(
    <StyleSheetManager target={shadowRoot}>
      <ThemeProvider theme={theme}>
        <BookingWidget
          origin={options.origin ?? element.dataset.origin ?? fallbackOrigin}
          host={element}
          initialService={options.service ?? element.dataset.service}
        />
      </ThemeProvider>
    </StyleSheetManager>,
  );

  const unmount = () => {
    root.unmount();
    container.remove();
    mounted.delete(element);
  };
  mounted.set(element, unmount);
  return unmount;
}

/**
 * Renders the widget only when it is about to scroll into view (IntersectionObserver), so a widget
 * at the bottom of a long partner page does no work until the visitor gets near it.
 */
export function mountWhenVisible(element: HTMLElement, fallbackOrigin?: string): void {
  if (mounted.has(element) || waiting.has(element)) return;
  if (typeof IntersectionObserver === "undefined") {
    mount(element, {}, fallbackOrigin);
    return;
  }
  waiting.add(element);
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      waiting.delete(element);
      mount(element, {}, fallbackOrigin);
    },
    { rootMargin: "200px" }, // start a little before it is visible
  );
  observer.observe(element);
}

/**
 * Finds every widget element on the page now, and keeps watching (MutationObserver) for elements
 * the page adds later. Single-page apps (React, Next.js, ...) add content without reloading the
 * page, so the widget script must notice new elements by itself.
 */
export function startAutoMount(fallbackOrigin: string, doc: Document = document): MutationObserver {
  const mountWithin = (node: ParentNode) => {
    if (node instanceof HTMLElement && node.matches(WIDGET_SELECTOR)) mountWhenVisible(node, fallbackOrigin);
    node.querySelectorAll<HTMLElement>(WIDGET_SELECTOR).forEach((element) => mountWhenVisible(element, fallbackOrigin));
  };

  mountWithin(doc);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) mountWithin(node);
      });
    }
  });
  observer.observe(doc.documentElement, { childList: true, subtree: true });
  return observer;
}
