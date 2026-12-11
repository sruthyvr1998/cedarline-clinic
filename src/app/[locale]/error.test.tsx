import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/intl";
import ErrorPage from "./error";

let consoleError: jest.SpyInstance;

beforeEach(() => {
  consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  consoleError.mockRestore();
});

it("explains the problem and lets the visitor try again", async () => {
  const retry = jest.fn();
  renderWithIntl(<ErrorPage error={new Error("boom")} retry={retry} />);

  expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");

  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledTimes(1);
});

it("shows the server error reference, so support can find it in the logs", () => {
  const error = Object.assign(new Error("An error occurred in the Server Components render."), { digest: "4021337" });
  renderWithIntl(<ErrorPage error={error} retry={() => {}} />);
  expect(screen.getByText("Reference: 4021337")).toBeInTheDocument();
});

it("copes with a thrown value that isn't an Error", () => {
  renderWithIntl(<ErrorPage error="something odd" retry={() => {}} />);
  expect(screen.queryByText(/Reference:/)).not.toBeInTheDocument();
});

it("speaks Arabic on Arabic pages, keeping the phone number left to right", () => {
  renderWithIntl(<ErrorPage error={new Error("boom")} retry={() => {}} />, { locale: "ar" });
  expect(screen.getByRole("heading", { name: "حدث خطأ ما" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "الرئيسية" })).toHaveAttribute("href", "/ar");
  const phone = screen.getByRole("link", { name: "+971 4 000 0000" });
  expect(phone).toHaveAttribute("dir", "ltr");
  expect(phone).toHaveAttribute("href", "tel:+97140000000"); // one tap calls the clinic
});
