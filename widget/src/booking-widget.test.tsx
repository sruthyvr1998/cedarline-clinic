import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "styled-components";
import { BookingWidget, CONTINUE_EVENT } from "./booking-widget";
import { theme } from "./theme";

const ORIGIN = "https://cedarline.example";
const MONDAY = "2026-12-14";
const FRIDAY = "2026-12-11";

// "Now" is always Tuesday 8 December 2026 in Dubai, so the tests give the same result every day.
beforeEach(() => {
  jest.useFakeTimers({ now: new Date("2026-12-08T08:00:00Z") });
});

afterEach(() => {
  jest.useRealTimers();
});

function setup(props: { initialService?: string; host?: HTMLElement } = {}) {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  render(
    <ThemeProvider theme={theme}>
      <BookingWidget origin={ORIGIN} {...props} />
    </ThemeProvider>,
  );
  return user;
}

const setDay = (date: string) => fireEvent.change(screen.getByLabelText("Day"), { target: { value: date } });
const continueLink = () => screen.getByRole("link", { name: /Continue to booking/ });

it("pre-selects the service from the partner page and shows its length and price", () => {
  setup({ initialService: "dental-care" });
  expect(screen.getByLabelText("Service")).toHaveValue("dental-care");
  expect(screen.getByText(/min · from AED \d+/)).toBeInTheDocument();
});

it("ignores an unknown service from the partner page", () => {
  setup({ initialService: "surgery" });
  expect(screen.getByLabelText("Service")).toHaveValue("");
});

it("shows open times only after a day is chosen, and only afternoon times on Fridays", () => {
  setup();
  expect(screen.queryAllByRole("radio")).toHaveLength(0);
  expect(screen.getByText("Choose a day to see the open times.")).toBeInTheDocument();

  setDay(MONDAY);
  expect(screen.getAllByRole("radio")).toHaveLength(12);

  setDay(FRIDAY);
  expect(screen.getAllByRole("radio")).toHaveLength(7);
  expect(screen.getByRole("radio", { name: "2:00 PM" })).toBeInTheDocument();
  expect(screen.queryByRole("radio", { name: "10:00 AM" })).not.toBeInTheDocument();
});

it("clears a morning time when the day changes to a Friday", async () => {
  const user = setup({ initialService: "dental-care" });
  setDay(MONDAY);
  await user.click(screen.getByRole("radio", { name: "10:00 AM" }));
  expect(continueLink()).toHaveAttribute("href");

  setDay(FRIDAY);
  expect(screen.queryByRole("radio", { checked: true })).not.toBeInTheDocument();
  expect(continueLink()).toHaveAttribute("aria-disabled", "true");
});

it("explains a day outside the booking window and offers no times", () => {
  setup();
  setDay("2026-12-01");
  const day = screen.getByLabelText("Day");
  expect(day).toBeInvalid();
  expect(day).toHaveAccessibleDescription("Choose a day from today up to 60 days ahead.");
  expect(screen.queryAllByRole("radio")).toHaveLength(0);
});

it("keeps Continue disabled until all three are chosen, then links to the booking page", async () => {
  const user = setup();
  expect(continueLink()).toHaveAttribute("aria-disabled", "true");
  expect(continueLink()).not.toHaveAttribute("href");

  await user.selectOptions(screen.getByLabelText("Service"), "pediatrics");
  setDay(MONDAY);
  await user.click(screen.getByRole("radio", { name: "4:00 PM" }));

  expect(screen.getByRole("status")).toHaveTextContent(/^Pediatrics · Mon,? 14 Dec · 4:00 PM$/);
  const link = continueLink();
  // The partner's website (jsdom's page is on localhost) goes with the link, for lead tracking.
  expect(link).toHaveAttribute(
    "href",
    `${ORIGIN}/book?service=pediatrics&date=2026-12-14&time=16%3A00&utm_source=localhost&utm_medium=partner-widget`,
  );
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(link).toHaveAccessibleName("Continue to booking (opens in a new tab)");
});

it("tells the partner page when the visitor continues", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const onContinue = jest.fn();
  document.addEventListener(CONTINUE_EVENT, onContinue);

  const user = setup({ host, initialService: "dermatology" });
  setDay(MONDAY);
  await user.click(screen.getByRole("radio", { name: "9:00 AM" }));
  const link = continueLink();
  link.addEventListener("click", (event) => event.preventDefault()); // the test browser cannot open tabs
  await user.click(link);

  expect(onContinue).toHaveBeenCalledTimes(1);
  expect(onContinue.mock.calls[0][0].detail).toEqual({ service: "dermatology", date: MONDAY, time: "09:00" });

  document.removeEventListener(CONTINUE_EVENT, onContinue);
  host.remove();
});
