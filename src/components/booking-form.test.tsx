import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { requestAppointment } from "@/app/[locale]/book/actions";
import { getServices } from "@/data/services";
import type { Locale } from "@/i18n/locales";
import { renderWithIntl } from "@/test/intl";
import { BookingForm } from "./booking-form";

// Replace the real Server Action, so each test decides what "the server" answers.
jest.mock("@/app/[locale]/book/actions", () => ({ requestAppointment: jest.fn() }));
const mockRequest = jest.mocked(requestAppointment);

// next/script can't load Cloudflare's script in tests: this stand-in says "loaded" straight away,
// and a fake window.turnstile plays Cloudflare's part.
jest.mock("next/script", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    __esModule: true,
    default: function MockScript({ onReady }: { onReady?: () => void }) {
      useEffect(() => onReady?.(), [onReady]);
      return null;
    },
  };
});

const WEDNESDAY = "2026-12-09";
const FRIDAY = "2026-12-11";

type Defaults = { initialService?: string; initialDate?: string; initialTime?: string; turnstileSiteKey?: string };

function renderForm({ initialService = "", ...defaults }: Defaults = {}, locale: Locale = "en") {
  const services = getServices(locale).map(({ slug, name }) => ({ slug, name }));
  const clinicName = locale === "ar" ? "عيادة سيدرلاين" : "Cedarline Clinic";
  renderWithIntl(
    <BookingForm services={services} clinicName={clinicName} initialService={initialService} {...defaults} />,
    { locale },
  );
}

function setup(initialService = "", locale: Locale = "en") {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  renderForm({ initialService }, locale);
  return user;
}

const setDate = (date: string) => fireEvent.change(screen.getByLabelText("Preferred date"), { target: { value: date } });
const submit = () => screen.getByRole("button", { name: "Request appointment" });

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Test Patient");
  await user.type(screen.getByLabelText("Mobile number"), "0501234567");
  await user.type(screen.getByLabelText("Email"), "patient@example.com");
  setDate(WEDNESDAY);
  await user.selectOptions(screen.getByLabelText("Preferred time"), "10:00");
  await user.click(screen.getByRole("checkbox"));
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date("2026-12-08T08:00:00Z") });
  mockRequest.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});

it("selects the service that came from the URL", () => {
  setup("dental-care");
  expect(screen.getByLabelText("Service")).toHaveValue("dental-care");
});

it("fills in the service, date and time chosen in the booking widget", () => {
  renderForm({ initialService: "pediatrics", initialDate: FRIDAY, initialTime: "15:00" });
  expect(screen.getByLabelText("Service")).toHaveValue("pediatrics");
  expect(screen.getByLabelText("Preferred date")).toHaveValue(FRIDAY);
  expect(screen.getByLabelText("Preferred time")).toHaveValue("15:00");
});

it("shows errors, moves focus to the first one and does not call the server", async () => {
  const user = setup();
  await user.click(submit());

  expect(screen.getByRole("alert")).toHaveTextContent("Please check the highlighted fields.");
  const name = screen.getByLabelText("Full name");
  expect(name).toHaveFocus();
  expect(name).toBeInvalid();
  expect(name).toHaveAccessibleDescription("Please enter your full name.");
  expect(mockRequest).not.toHaveBeenCalled();
});

it("clears a field's error when the patient starts to fix it", async () => {
  const user = setup();
  await user.click(submit());
  await user.type(screen.getByLabelText("Full name"), "T");
  expect(screen.queryByText("Please enter your full name.")).not.toBeInTheDocument();
});

it("removes morning times, and a chosen morning time, when the date is a Friday", async () => {
  const user = setup();
  const time = screen.getByLabelText("Preferred time");
  setDate(WEDNESDAY);
  await user.selectOptions(time, "10:00");

  setDate(FRIDAY);

  expect(time).toHaveValue("");
  expect(within(time).queryByRole("option", { name: "10:00 AM" })).not.toBeInTheDocument();
  expect(within(time).getByRole("option", { name: "2:00 PM" })).toBeInTheDocument();
});

it("sends a valid request and shows the confirmation", async () => {
  mockRequest.mockResolvedValue({
    ok: true,
    reference: "CC-1234ABCD",
    service: "dental-care",
    date: WEDNESDAY,
    time: "10:00",
    confirmationEmail: false,
  });
  const user = setup("dental-care");
  await fillValidForm(user);
  await user.click(submit());

  const confirmation = await screen.findByRole("status");
  expect(within(confirmation).getByRole("heading", { name: "Request received" })).toBeInTheDocument();
  expect(confirmation).toHaveTextContent("CC-1234ABCD");
  expect(confirmation).toHaveTextContent("Dental Care");
  expect(confirmation).toHaveTextContent("Wednesday, 9 December 2026");
  expect(confirmation).toHaveTextContent("10:00 AM");
  expect(confirmation).not.toHaveTextContent("confirmation email"); // emails are off in this test
  expect(mockRequest).toHaveBeenCalledTimes(1);
  expect(mockRequest).toHaveBeenCalledWith(
    expect.objectContaining({ service: "dental-care", date: WEDNESDAY }),
    { locale: "en", turnstileToken: undefined },
  );
});

describe("lead tracking", () => {
  const confirmed = {
    ok: true as const,
    reference: "CC-1234ABCD",
    service: "dental-care",
    date: WEDNESDAY,
    time: "10:00",
    confirmationEmail: false,
  };
  const fromAd = { source: "google", medium: "cpc", campaign: "winter-checkup", landingPage: "/services/dental-care" };

  beforeEach(() => {
    sessionStorage.setItem("cedarline:lead-source", JSON.stringify(fromAd));
    localStorage.clear();
    delete window.gtag;
    delete window.dataLayer;
  });

  afterEach(() => sessionStorage.clear());

  it("sends where the visitor came from with the request", async () => {
    mockRequest.mockResolvedValue(confirmed);
    const user = setup("dental-care");
    await fillValidForm(user);
    await user.click(submit());

    await screen.findByRole("status");
    expect(mockRequest).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ leadSource: fromAd }));
  });

  it("counts the booking in Google Analytics only if the visitor allowed it, with no personal details", async () => {
    mockRequest.mockResolvedValue(confirmed);
    const events: unknown[][] = [];
    window.gtag = (...args: unknown[]) => events.push(args);

    const user = setup("dental-care");
    await fillValidForm(user);
    await user.click(submit());
    await screen.findByRole("status");
    expect(events).toEqual([]); // no choice yet

    localStorage.setItem("cedarline:analytics-consent", "granted");
    await user.click(screen.getByRole("button", { name: "Book another appointment" }));
    await user.selectOptions(screen.getByLabelText("Service"), "dental-care");
    await fillValidForm(user);
    await user.click(submit());
    await screen.findByRole("status");
    expect(events).toEqual([["event", "generate_lead", { lead_source: "google" }]]);
  });
});

it("shows errors that come back from the server", async () => {
  mockRequest.mockResolvedValue({ ok: false, fieldErrors: { email: ["emailInvalid"] } });
  const user = setup("dental-care");
  await fillValidForm(user);
  await user.click(submit());

  expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
});

it("keeps the patient's answers and shows a message when the request fails", async () => {
  mockRequest.mockRejectedValue(new Error("Network error"));
  const user = setup("dental-care");
  await fillValidForm(user);
  await user.click(submit());

  expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong.");
  expect(screen.getByLabelText("Full name")).toHaveValue("Test Patient");
});

describe("with confirmation emails switched on", () => {
  const turnstile = { render: jest.fn(), reset: jest.fn(), remove: jest.fn() };
  const solveCheck = (token: string) => act(() => turnstile.render.mock.calls.at(-1)[1].callback(token));

  beforeEach(() => {
    turnstile.render.mockReset().mockReturnValue("widget-1");
    turnstile.reset.mockReset();
    window.turnstile = turnstile;
  });

  afterEach(() => {
    delete window.turnstile;
  });

  function setupWithCheck(locale: Locale = "en") {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderForm({ initialService: "dental-care", turnstileSiteKey: "test-site-key" }, locale);
    return user;
  }

  it("shows the spam check in the page's language, and says an email will follow", () => {
    setupWithCheck();
    expect(turnstile.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: "test-site-key", language: "en" }),
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("We'll email you a confirmation.");
  });

  it("waits for the spam check before sending", async () => {
    const user = setupWithCheck();
    await fillValidForm(user);
    await user.click(submit());

    expect(screen.getByRole("alert")).toHaveTextContent("Please wait for the security check");
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it("sends the token and the page's language, then says where the email is going", async () => {
    mockRequest.mockResolvedValue({
      ok: true,
      reference: "CC-1234ABCD",
      service: "dental-care",
      date: WEDNESDAY,
      time: "10:00",
      confirmationEmail: true,
    });
    const user = setupWithCheck();
    await fillValidForm(user);
    solveCheck("token-1");
    await user.click(submit());

    const confirmation = await screen.findByRole("status");
    expect(confirmation).toHaveTextContent("A confirmation email is on its way to patient@example.com.");
    expect(within(confirmation).getByText("patient@example.com")).toHaveAttribute("dir", "ltr");
    expect(mockRequest).toHaveBeenCalledWith(expect.anything(), { locale: "en", turnstileToken: "token-1" });
  });

  it("asks Cloudflare for a new token when the server rejects the check", async () => {
    mockRequest.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "verificationFailed" });
    const user = setupWithCheck();
    await fillValidForm(user);
    solveCheck("token-1");
    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent("The security check didn't work.");
    expect(turnstile.reset).toHaveBeenCalledWith("widget-1");

    // The used token is gone: sending again waits for a new one.
    await user.click(submit());
    expect(screen.getByRole("alert")).toHaveTextContent("Please wait for the security check");
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it("shows the check in Arabic on Arabic pages", () => {
    setupWithCheck("ar");
    expect(turnstile.render).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ language: "ar" }));
  });
});

describe("in Arabic", () => {
  it("shows the labels, services and errors in Arabic", async () => {
    const user = setup("", "ar");
    expect(screen.getByRole("option", { name: "طب الأسنان" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "اطلب الموعد" }));

    expect(screen.getByRole("alert")).toHaveTextContent("يرجى مراجعة الحقول المحدّدة.");
    expect(screen.getByLabelText("الاسم الكامل")).toHaveAccessibleDescription("يرجى إدخال اسمك الكامل.");
  });

  it("shows Arabic times with Western digits, and the Friday rule", () => {
    renderForm({ initialDate: FRIDAY }, "ar");
    const time = screen.getByLabelText("الوقت المفضّل");
    expect(within(time).getByRole("option", { name: "2:00 م" })).toBeInTheDocument();
    expect(screen.getByText("أيام الجمعة ابتداءً من 2:00 م")).toBeInTheDocument();
  });

  it("keeps the phone and email fields left to right", () => {
    renderForm({}, "ar");
    expect(screen.getByLabelText("رقم الهاتف المتحرك")).toHaveAttribute("dir", "ltr");
    expect(screen.getByLabelText("البريد الإلكتروني")).toHaveAttribute("dir", "ltr");
  });
});
