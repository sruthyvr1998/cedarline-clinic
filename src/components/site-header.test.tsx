import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/intl";
import { SiteHeader } from "./site-header";

// next-intl reads the address through Next.js's usePathname, which only works in a real app.
const mockPathname = jest.fn(() => "/services/dental-care");
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
  useParams: () => ({}),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
}));

it("marks the current section in the menu", () => {
  renderWithIntl(<SiteHeader clinicName="Cedarline Clinic" />);
  expect(screen.getByRole("link", { name: "Services" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
});

it("opens and closes the mobile menu", async () => {
  const user = userEvent.setup();
  renderWithIntl(<SiteHeader clinicName="Cedarline Clinic" />);

  const button = screen.getByRole("button", { name: "Open menu" });
  expect(button).toHaveAttribute("aria-expanded", "false");

  await user.click(button);
  expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  expect(screen.getAllByRole("link", { name: "Doctors" })).toHaveLength(2); // desktop link + mobile link

  await user.click(screen.getByRole("button", { name: "Close menu" }));
  expect(screen.getAllByRole("link", { name: "Doctors" })).toHaveLength(1);
});

it("links to the contact page, and offers a one-tap call in the mobile menu", async () => {
  const user = userEvent.setup();
  renderWithIntl(<SiteHeader clinicName="Cedarline Clinic" />);
  expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");

  await user.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.getByRole("link", { name: "Call us" })).toHaveAttribute("href", "tel:+97140000000");
});

it("links to the same page in Arabic", () => {
  renderWithIntl(<SiteHeader clinicName="Cedarline Clinic" />);
  // One link for desktop and one for mobile.
  for (const link of screen.getAllByRole("link", { name: "العربية" })) {
    expect(link).toHaveAttribute("href", "/ar/services/dental-care");
    expect(link).toHaveAttribute("lang", "ar");
  }
});

describe("on an Arabic page", () => {
  beforeEach(() => mockPathname.mockReturnValue("/ar/services/dental-care"));

  it("shows Arabic links that keep the /ar prefix", () => {
    renderWithIntl(<SiteHeader clinicName="عيادة سيدرلاين" />, { locale: "ar" });
    const services = screen.getByRole("link", { name: "الخدمات" });
    expect(services).toHaveAttribute("href", "/ar/services");
    expect(services).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "عيادة سيدرلاين" })).toHaveAttribute("href", "/ar");
  });

  it("links back to the same page in English", () => {
    renderWithIntl(<SiteHeader clinicName="عيادة سيدرلاين" />, { locale: "ar" });
    // The /en prefix lets the proxy see the choice and remember it; it then redirects to /services/dental-care.
    for (const link of screen.getAllByRole("link", { name: "English" })) {
      expect(link).toHaveAttribute("href", "/en/services/dental-care");
      expect(link).toHaveAttribute("hreflang", "en");
      expect(link).toHaveAttribute("lang", "en");
    }
  });
});
