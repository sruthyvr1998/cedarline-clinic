/** @jest-environment node */
import { verifyTurnstileToken } from "./turnstile";

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

const answer = (body: unknown, status = 200) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

it("asks Cloudflare with the secret key and the token, and accepts a real token", async () => {
  answer({ success: true });
  await expect(verifyTurnstileToken("token-1", "secret-1")).resolves.toBe(true);

  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
  expect(options.method).toBe("POST");
  expect(Object.fromEntries(options.body)).toEqual({ secret: "secret-1", response: "token-1" });
});

it("rejects a token Cloudflare says is fake, used or too old", async () => {
  answer({ success: false, "error-codes": ["timeout-or-duplicate"] });
  await expect(verifyTurnstileToken("token-1", "secret-1")).resolves.toBe(false);
});

it("says no when Cloudflare can't be reached or answers with an error (fail closed)", async () => {
  fetchMock.mockRejectedValue(new Error("network down"));
  await expect(verifyTurnstileToken("token-1", "secret-1")).resolves.toBe(false);

  answer({ success: true }, 500);
  await expect(verifyTurnstileToken("token-1", "secret-1")).resolves.toBe(false);
});

it("doesn't ask Cloudflare about a missing or oversized token", async () => {
  await expect(verifyTurnstileToken(undefined, "secret-1")).resolves.toBe(false);
  await expect(verifyTurnstileToken("x".repeat(2049), "secret-1")).resolves.toBe(false);
  expect(fetchMock).not.toHaveBeenCalled();
});
