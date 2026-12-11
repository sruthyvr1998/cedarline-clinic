import { render, screen } from "@testing-library/react";
import { getClinicNotice } from "@/data/notice";
import { ClinicNotice } from "./clinic-notice";

// The cached data function needs a running Next.js server; a fake stands in for it.
jest.mock("@/data/notice", () => ({ getClinicNotice: jest.fn() }));
// So does next-intl's server side: this fake gives English labels.
jest.mock("next-intl/server", () => jest.requireActual("@/test/intl-server").fakeServerIntl("en"));

it("shows the saved notice above the page", async () => {
  jest.mocked(getClinicNotice).mockResolvedValue({ message: "Open until 11 PM during Ramadan", tone: "info" });
  render(await ClinicNotice());
  expect(screen.getByRole("complementary", { name: "Clinic notice" })).toHaveTextContent(
    "Open until 11 PM during Ramadan",
  );
});

it("lets the browser pick the direction of the notice text (staff may write in Arabic)", async () => {
  jest.mocked(getClinicNotice).mockResolvedValue({ message: "مغلق يوم العيد", tone: "warning" });
  render(await ClinicNotice());
  expect(screen.getByRole("complementary", { name: "Important notice" })).toBeInTheDocument();
  expect(screen.getByText("مغلق يوم العيد")).toHaveAttribute("dir", "auto");
});

it("shows nothing when there is no notice", async () => {
  jest.mocked(getClinicNotice).mockResolvedValue({ message: "", tone: "info" });
  const { container } = render(await ClinicNotice());
  expect(container).toBeEmptyDOMElement();
});
