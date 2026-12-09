import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SiteHeader } from "./site-header";

jest.mock("next/navigation", () => ({ usePathname: () => "/services/dental-care" }));

it("marks the current section in the menu", () => {
  render(<SiteHeader />);
  expect(screen.getByRole("link", { name: "Services" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
});

it("opens and closes the mobile menu", async () => {
  const user = userEvent.setup();
  render(<SiteHeader />);

  const button = screen.getByRole("button", { name: "Open menu" });
  expect(button).toHaveAttribute("aria-expanded", "false");

  await user.click(button);
  expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  expect(screen.getAllByRole("link", { name: "Doctors" })).toHaveLength(2); // desktop link + mobile link

  await user.click(screen.getByRole("button", { name: "Close menu" }));
  expect(screen.getAllByRole("link", { name: "Doctors" })).toHaveLength(1);
});
