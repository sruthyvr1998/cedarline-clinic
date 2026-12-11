import { directionsUrl, emailHref, largerMapUrl, mapEmbedUrl, phoneHref, whatsappHref } from "./contact-links";

const location = { latitude: 25.1907, longitude: 55.2424 };

it("turns a phone number into a link that starts a call", () => {
  expect(phoneHref("+971 4 000 0000")).toBe("tel:+97140000000");
  expect(phoneHref("04-000 0000")).toBe("tel:040000000");
});

it("makes an email link", () => {
  expect(emailHref("care@cedarline.example")).toBe("mailto:care@cedarline.example");
});

describe("WhatsApp link", () => {
  it("uses the number's digits only, as wa.me expects", () => {
    expect(whatsappHref("+971 50 000 0000", "Hi")).toBe("https://wa.me/971500000000?text=Hi");
  });

  it("encodes the message, so spaces, commas and question marks arrive as typed", () => {
    const href = whatsappHref("+971 50 000 0000", "Hello, any time on Friday? 2 & 3 PM");
    expect(new URL(href).searchParams.get("text")).toBe("Hello, any time on Friday? 2 & 3 PM");
    expect(href).toContain("Hello%2C%20any%20time");
  });

  it("keeps an Arabic message intact", () => {
    const message = "مرحبًا عيادة سيدرلاين، أود الاستفسار عن موعد.";
    expect(new URL(whatsappHref("+971 50 000 0000", message)).searchParams.get("text")).toBe(message);
  });
});

describe("map links", () => {
  it("centres the embedded map on the clinic, with a marker", () => {
    const url = new URL(mapEmbedUrl(location));
    expect(url.origin).toBe("https://www.openstreetmap.org");
    expect(url.searchParams.get("marker")).toBe("25.1907,55.2424");
    const [west, south, east, north] = url.searchParams.get("bbox")!.split(",").map(Number);
    expect(west).toBeLessThan(location.longitude);
    expect(east).toBeGreaterThan(location.longitude);
    expect(south).toBeLessThan(location.latitude);
    expect(north).toBeGreaterThan(location.latitude);
  });

  it("links to a larger map and to directions", () => {
    expect(largerMapUrl(location)).toBe(
      "https://www.openstreetmap.org/?mlat=25.1907&mlon=55.2424#map=17/25.1907/55.2424",
    );
    expect(directionsUrl(location)).toBe("https://www.google.com/maps/dir/?api=1&destination=25.1907,55.2424");
  });
});
