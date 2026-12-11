import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { saveNotice } from "@/app/staff/actions";
import { NoticeForm } from "./notice-form";

// The Server Action is replaced with a fake; its own tests are in actions.test.ts.
jest.mock("@/app/staff/actions", () => ({ saveNotice: jest.fn() }));

beforeEach(() => {
  jest.mocked(saveNotice).mockReset();
});

it("previews the notice as the staff member types, with a character count", async () => {
  render(<NoticeForm current={{ message: "", tone: "info" }} />);
  expect(screen.getByText("No notice will be shown.")).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText("Notice text"), "Closed on Friday");
  await userEvent.click(screen.getByRole("radio", { name: /Important/ }));

  expect(screen.getByRole("complementary", { name: "Important notice" })).toHaveTextContent("Closed on Friday");
  expect(screen.getByText(/16\/160 characters/)).toBeInTheDocument();
});

it("sends the notice to the server and shows the result", async () => {
  jest.mocked(saveNotice).mockResolvedValue({ status: "saved", message: "Saved. The notice now shows on every page." });
  render(<NoticeForm current={{ message: "Open late on Thursday", tone: "info" }} />);

  await userEvent.click(screen.getByRole("button", { name: "Save notice" }));

  expect(await screen.findByRole("status")).toHaveTextContent("Saved. The notice now shows on every page.");
  const sent = jest.mocked(saveNotice).mock.calls[0][1];
  expect(Object.fromEntries(sent)).toEqual({ message: "Open late on Thursday", tone: "info" });
});

it("shows the server's error message", async () => {
  jest.mocked(saveNotice).mockResolvedValue({ status: "error", message: "Keep the notice under 160 characters." });
  render(<NoticeForm current={{ message: "Hello", tone: "info" }} />);

  await userEvent.click(screen.getByRole("button", { name: "Save notice" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Keep the notice under 160 characters.");
});
