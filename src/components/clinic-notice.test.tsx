import { render, screen } from "@testing-library/react";
import { getClinicNotice } from "@/data/notice";
import { ClinicNotice } from "./clinic-notice";

// The cached data function needs a running Next.js server; a fake stands in for it.
jest.mock("@/data/notice", () => ({ getClinicNotice: jest.fn() }));

it("shows the saved notice above the page", async () => {
  jest.mocked(getClinicNotice).mockResolvedValue({ message: "Open until 11 PM during Ramadan", tone: "info" });
  render(await ClinicNotice());
  expect(screen.getByRole("complementary", { name: "Clinic notice" })).toHaveTextContent(
    "Open until 11 PM during Ramadan",
  );
});

it("shows nothing when there is no notice", async () => {
  jest.mocked(getClinicNotice).mockResolvedValue({ message: "", tone: "info" });
  const { container } = render(await ClinicNotice());
  expect(container).toBeEmptyDOMElement();
});
