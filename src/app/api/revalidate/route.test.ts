/** @jest-environment node */
import { revalidateTag } from "next/cache";
import { POST } from "./route";

jest.mock("next/cache", () => ({ revalidateTag: jest.fn() }));

const secret = "a-revalidate-secret-that-is-at-least-32-chars";

function webhook(body: unknown, token?: string) {
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  process.env.REVALIDATE_SECRET = secret;
  jest.mocked(revalidateTag).mockClear();
});

afterEach(() => {
  delete process.env.REVALIDATE_SECRET;
});

it("refreshes the notice in the background (stale-while-revalidate) with the right secret", async () => {
  const response = await POST(webhook({ tag: "clinic-notice" }, secret));
  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual({ revalidated: true, tag: "clinic-notice" });
  expect(revalidateTag).toHaveBeenCalledWith("clinic-notice", "max");
});

it("refuses callers without the secret, or with a wrong one", async () => {
  expect((await POST(webhook({ tag: "clinic-notice" }))).status).toBe(401);
  expect((await POST(webhook({ tag: "clinic-notice" }, "wrong-secret"))).status).toBe(401);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("only accepts known tags and valid JSON", async () => {
  expect((await POST(webhook({ tag: "everything" }, secret))).status).toBe(400);
  expect((await POST(webhook("{ not json", secret))).status).toBe(400);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("is switched off when the server has no secret", async () => {
  delete process.env.REVALIDATE_SECRET;
  expect((await POST(webhook({ tag: "clinic-notice" }, ""))).status).toBe(503);
  expect(revalidateTag).not.toHaveBeenCalled();
});
