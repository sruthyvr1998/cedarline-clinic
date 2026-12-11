import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/intl";
import { Analytics } from "./analytics";
import { CookieSettingsButton } from "./cookie-settings-button";

// Never load Google's real script in tests: the stand-in only shows which script would load.
jest.mock("next/script", () => ({
  __esModule: true,
  default: ({ src }: { src: string }) => <span data-testid="script" data-src={src} />,
}));

const loadedScripts = () => screen.queryAllByTestId("script").map((script) => script.getAttribute("data-src"));
const queued = () => (window.dataLayer ?? []).map((args) => Array.from(args as ArrayLike<unknown>));

function renderSite(locale: "en" | "ar" = "en") {
  return renderWithIntl(
    <>
      <Analytics measurementId="G-TEST1234" />
      <a href="tel:+97140000000">Call us</a>
      <a href="https://www.example.com/">Partner site</a>
      <CookieSettingsButton />
    </>,
    { locale },
  );
}

beforeEach(() => {
  localStorage.clear();
  delete window.gtag;
  delete window.dataLayer;
});

it("asks first, and loads nothing from Google until the visitor says yes", () => {
  renderSite();
  expect(screen.getByRole("region", { name: "Analytics cookies" })).toHaveTextContent(
    "We never send your name, contact details or booking details to Google.",
  );
  expect(loadedScripts()).toEqual([]);
  expect(window.dataLayer).toBeUndefined();
});

it("loads Google Analytics after 'Allow analytics', and remembers the choice", async () => {
  const user = userEvent.setup();
  renderSite();
  await user.click(screen.getByRole("button", { name: "Allow analytics" }));

  expect(screen.queryByRole("region", { name: "Analytics cookies" })).not.toBeInTheDocument();
  expect(loadedScripts()).toEqual(["https://www.googletagmanager.com/gtag/js?id=G-TEST1234"]);
  expect(localStorage.getItem("cedarline:analytics-consent")).toBe("granted");
  expect(queued()).toContainEqual(["config", "G-TEST1234", expect.objectContaining({ allow_google_signals: false })]);
});

it("doesn't ask again on the next visit", () => {
  localStorage.setItem("cedarline:analytics-consent", "granted");
  renderSite();
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  expect(loadedScripts()).toHaveLength(1);
});

it("loads nothing after 'No, thanks'", async () => {
  const user = userEvent.setup();
  renderSite();
  await user.click(screen.getByRole("button", { name: "No, thanks" }));

  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  expect(loadedScripts()).toEqual([]);
  expect(localStorage.getItem("cedarline:analytics-consent")).toBe("denied");
});

it("counts taps on contact links, but only with permission", async () => {
  const user = userEvent.setup();
  localStorage.setItem("cedarline:analytics-consent", "granted");
  renderSite();

  await user.click(screen.getByRole("link", { name: "Call us" }));
  await user.click(screen.getByRole("link", { name: "Partner site" }));
  const events = queued().filter(([command]) => command === "event");
  expect(events).toEqual([["event", "contact", { method: "phone" }]]);
});

it("lets the visitor change their mind with 'Cookie settings'", async () => {
  const user = userEvent.setup();
  localStorage.setItem("cedarline:analytics-consent", "granted");
  renderSite();

  const settings = screen.getByRole("button", { name: "Cookie settings" });
  await user.click(settings);
  const banner = screen.getByRole("region", { name: "Analytics cookies" });
  expect(banner).toHaveFocus(); // keyboard and screen reader users land on it

  await user.click(screen.getByRole("button", { name: "No, thanks" }));
  expect(settings).toHaveFocus(); // and go back to where they were
  expect(queued().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);

  // Taps aren't counted any more.
  await user.click(screen.getByRole("link", { name: "Call us" }));
  expect(queued().filter(([command]) => command === "event")).toEqual([]);
});

it("follows a choice made in another tab", () => {
  renderSite();
  act(() => {
    localStorage.setItem("cedarline:analytics-consent", "denied");
    window.dispatchEvent(new StorageEvent("storage", { key: "cedarline:analytics-consent" }));
  });
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
});

it("asks in Arabic on Arabic pages", () => {
  renderSite("ar");
  expect(screen.getByRole("region", { name: "ملفات تعريف الارتباط للتحليلات" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "السماح بالتحليلات" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "لا، شكرًا" })).toBeInTheDocument();
});
