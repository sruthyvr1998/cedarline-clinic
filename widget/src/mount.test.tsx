import { act, fireEvent, within } from "@testing-library/react";
import { addDays, availableSlots, formatTime, todayInDubai } from "@/lib/slots";
import { mount, mountWhenVisible, startAutoMount } from "./mount";

const ORIGIN = "https://cedarline.example";

/** A partner page element: <div data-cedarline-widget ...attributes></div> */
function addHost(attributes: Record<string, string> = {}) {
  const element = document.createElement("div");
  element.setAttribute("data-cedarline-widget", "");
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  document.body.appendChild(element);
  return element;
}

/** Queries that look inside the widget's Shadow DOM. */
const inShadow = (host: HTMLElement) => within(host.shadowRoot as unknown as HTMLElement);

afterEach(() => {
  document.body.innerHTML = "";
  Reflect.deleteProperty(window, "IntersectionObserver");
});

it("renders inside a Shadow DOM and keeps its CSS there", () => {
  const host = addHost();
  act(() => {
    mount(host, {}, ORIGIN);
  });

  expect(inShadow(host).getByRole("heading", { name: "Book at Cedarline Clinic" })).toBeInTheDocument();
  // The page's own DOM cannot see inside the widget...
  expect(document.body.querySelector("h2")).toBeNull();
  // ...and styled-components added its <style> to the shadow root, not to the page's <head>.
  expect(host.shadowRoot?.querySelector("style")).not.toBeNull();
  expect(document.head.querySelector("style")).toBeNull();
});

it("uses data-service and data-origin from the partner's element", () => {
  const host = addHost({ "data-service": "dental-care", "data-origin": "http://localhost:3000" });
  act(() => {
    mount(host, {}, ORIGIN);
  });
  const shadow = host.shadowRoot as ShadowRoot;
  expect(shadow.querySelector("select")).toHaveValue("dental-care");

  const day = addDays(todayInDubai(), 3);
  const time = availableSlots(day)[0];
  fireEvent.change(shadow.querySelector('input[type="date"]') as HTMLInputElement, { target: { value: day } });
  fireEvent.click(inShadow(host).getByRole("radio", { name: formatTime(time) }));

  expect(inShadow(host).getByRole("link", { name: /Continue to booking/ })).toHaveAttribute(
    "href",
    `http://localhost:3000/book?service=dental-care&date=${day}&time=${encodeURIComponent(time)}` +
      "&utm_source=localhost&utm_medium=partner-widget",
  );
});

it("never renders two widgets in one element, and can be removed", () => {
  const host = addHost();
  let first = () => {};
  let second = () => {};
  act(() => {
    first = mount(host, {}, ORIGIN);
    second = mount(host, {}, ORIGIN);
  });
  expect(second).toBe(first);
  expect(host.shadowRoot?.querySelectorAll("section")).toHaveLength(1);

  act(() => first());
  expect(host.shadowRoot?.querySelector("section")).toBeNull();
});

it("waits until the widget is near the screen before rendering it", () => {
  // The test browser has no IntersectionObserver, so the test provides a fake one.
  let reportVisibility: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {};
  const observe = jest.fn();
  const disconnect = jest.fn();
  window.IntersectionObserver = jest.fn((callback: (entries: Partial<IntersectionObserverEntry>[]) => void) => {
    reportVisibility = callback;
    return { observe, disconnect };
  }) as unknown as typeof IntersectionObserver;

  const host = addHost();
  mountWhenVisible(host, ORIGIN);
  expect(observe).toHaveBeenCalledWith(host);
  expect(host.shadowRoot).toBeNull(); // nothing rendered yet

  act(() => reportVisibility([{ isIntersecting: false }]));
  expect(host.shadowRoot).toBeNull();

  act(() => reportVisibility([{ isIntersecting: true }]));
  expect(disconnect).toHaveBeenCalled();
  expect(host.shadowRoot?.querySelector("section")).not.toBeNull();
});

it("finds widgets already on the page and ones the page adds later", async () => {
  const before = addHost();
  let observer: MutationObserver | undefined;
  act(() => {
    observer = startAutoMount(ORIGIN);
  });
  expect(before.shadowRoot?.querySelector("section")).not.toBeNull();

  const later = addHost(); // like a single-page app adding content after the script has run
  await act(async () => {
    await Promise.resolve(); // MutationObserver reports changes after the current task
  });
  expect(later.shadowRoot?.querySelector("section")).not.toBeNull();

  observer?.disconnect();
});
