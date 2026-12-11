/** @jest-environment node */
import { NextRequest } from "next/server";
import { getRedirectUrl, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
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

it("runs only for staff pages, never for public pages or files", () => {
  for (const url of ["/staff", "/staff/login"]) {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  }
  for (const url of ["/", "/book", "/services/dental-care", "/widget/cedarline-widget.js", "/api/revalidate"]) {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  }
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
