/** @jest-environment node */
import { NextRequest } from "next/server";
import { getRedirectUrl, getRewrittenUrl, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { STAFF_COOKIE, createSessionToken } from "@/lib/staff-session";
import { config, proxy } from "./proxy";

const secret = "a-test-secret-that-is-at-least-32-characters";

beforeEach(() => {
  process.env.STAFF_SESSION_SECRET = secret;
});

afterEach(() => {
  delete process.env.STAFF_SESSION_SECRET;
});

function requestFor(path: string, cookie?: string) {
  const request = new NextRequest(`http://localhost${path}`);
  if (cookie) request.cookies.set(STAFF_COOKIE, cookie);
  return request;
}

it("runs for pages, never for the API or files", () => {
  for (const url of ["/", "/book", "/ar/book", "/services/dental-care", "/staff", "/staff/login"]) {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  }
  for (const url of ["/api/revalidate", "/widget/cedarline-widget.js", "/sitemap.xml", "/robots.txt"]) {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  }
});

describe("languages", () => {
  function pageRequest(path: string, headers: Record<string, string> = {}) {
    return new NextRequest(`http://localhost${path}`, { headers });
  }

  it("serves English pages without a prefix, keeping the address the visitor typed", async () => {
    const response = await proxy(pageRequest("/book"));
    expect(getRedirectUrl(response)).toBeNull();
    expect(getRewrittenUrl(response)).toBe("http://localhost/en/book");
  });

  it("serves Arabic pages under /ar", async () => {
    const response = await proxy(pageRequest("/ar/book"));
    expect(getRedirectUrl(response)).toBeNull();
  });

  it("sends /en/... to the address without the prefix, so each English page has one address", async () => {
    expect(getRedirectUrl(await proxy(pageRequest("/en/book")))).toBe("http://localhost/book");
  });

  it("sends a visitor who chose Arabic before to the Arabic home page", async () => {
    const response = await proxy(pageRequest("/", { cookie: "NEXT_LOCALE=ar" }));
    expect(getRedirectUrl(response)).toBe("http://localhost/ar");
  });

  it("sends a visitor whose browser prefers Arabic to the Arabic home page", async () => {
    const response = await proxy(pageRequest("/", { "accept-language": "ar-AE,ar;q=0.9,en;q=0.8" }));
    expect(getRedirectUrl(response)).toBe("http://localhost/ar");
  });

  it("remembers when an Arabic reader switches back to English", async () => {
    const response = await proxy(pageRequest("/en/book", { cookie: "NEXT_LOCALE=ar" }));
    expect(getRedirectUrl(response)).toBe("http://localhost/book");
    expect(response.cookies.get("NEXT_LOCALE")?.value).toBe("en");
  });

  it("keeps an English-preferring visitor on the English home page", async () => {
    const response = await proxy(pageRequest("/", { "accept-language": "en-GB,en;q=0.9" }));
    expect(getRedirectUrl(response)).toBeNull();
  });
});

it("sends signed-out visitors to the sign-in page", async () => {
  expect(getRedirectUrl(await proxy(requestFor("/staff")))).toBe("http://localhost/staff/login");
  expect(getRedirectUrl(await proxy(requestFor("/staff", "1.forged")))).toBe("http://localhost/staff/login");
});

it("lets signed-in staff through, and skips the sign-in page for them", async () => {
  const token = await createSessionToken(secret);
  expect(getRedirectUrl(await proxy(requestFor("/staff", token)))).toBeNull();
  expect(getRedirectUrl(await proxy(requestFor("/staff/login", token)))).toBe("http://localhost/staff");
});

it("shows the sign-in page to signed-out visitors", async () => {
  expect(getRedirectUrl(await proxy(requestFor("/staff/login")))).toBeNull();
});

it("treats everyone as signed out when the session secret is missing", async () => {
  const token = await createSessionToken(secret);
  delete process.env.STAFF_SESSION_SECRET;
  expect(getRedirectUrl(await proxy(requestFor("/staff", token)))).toBe("http://localhost/staff/login");
});
