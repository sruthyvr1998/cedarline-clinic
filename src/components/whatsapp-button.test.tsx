import { render, screen } from "@testing-library/react";
import { WhatsAppButton } from "./whatsapp-button";

// next-intl's server side needs a running Next.js server; this fake gives the page's language.
const mockLocale = jest.fn(() => "en");
jest.mock("next-intl/server", () => ({
  getLocale: async () => mockLocale(),
  getTranslations: async (namespace: string) =>
    jest.requireActual("@/test/intl-server").fakeServerIntl(mockLocale()).getTranslations(namespace),
}));

it("opens a WhatsApp chat with a message already typed in", async () => {
  render(await WhatsAppButton({ clinicName: "Cedarline Clinic" }));
  const link = screen.getByRole("link", { name: "Chat on WhatsApp (opens in a new tab)" });
  const url = new URL(link.getAttribute("href")!);
  expect(url.origin + url.pathname).toBe("https://wa.me/971500000000");
  expect(url.searchParams.get("text")).toBe("Hello Cedarline Clinic, I'd like to ask about an appointment.");
});

it("opens in a new tab without giving WhatsApp access to this page", async () => {
  render(await WhatsAppButton({ clinicName: "Cedarline Clinic" }));
  const link = screen.getByRole("link");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

it("writes the message in Arabic on Arabic pages", async () => {
  mockLocale.mockReturnValue("ar");
  render(await WhatsAppButton({ clinicName: "عيادة سيدرلاين" }));
  const link = screen.getByRole("link", { name: /تحدّث معنا عبر واتساب/ });
  expect(new URL(link.getAttribute("href")!).searchParams.get("text")).toBe(
    "مرحبًا عيادة سيدرلاين، أود الاستفسار عن موعد.",
  );
});
