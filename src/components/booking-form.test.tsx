import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { requestAppointment } from "@/app/book/actions";
import { BookingForm } from "./booking-form";

// Replace the real Server Action, so each test decides what "the server" answers.
jest.mock("@/app/book/actions", () => ({ requestAppointment: jest.fn() }));
const mockRequest = jest.mocked(requestAppointment);

const WEDNESDAY = "2026-12-09";
const FRIDAY = "2026-12-11";

function setup(initialService = "") {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  render(<BookingForm initialService={initialService} />);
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
  render(<BookingForm initialService="pediatrics" initialDate={FRIDAY} initialTime="15:00" />);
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
    serviceName: "Dental Care",
    date: WEDNESDAY,
    time: "10:00",
  });
  const user = setup("dental-care");
  await fillValidForm(user);
  await user.click(submit());

  expect(await screen.findByRole("heading", { name: "Request received" })).toBeInTheDocument();
  expect(screen.getByText("CC-1234ABCD")).toBeInTheDocument();
  expect(mockRequest).toHaveBeenCalledTimes(1);
  expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({ service: "dental-care", date: WEDNESDAY }));
});

it("shows errors that come back from the server", async () => {
  mockRequest.mockResolvedValue({
    ok: false,
    message: "Please check the highlighted fields.",
    fieldErrors: { email: ["Enter a valid email address."] },
  });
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
