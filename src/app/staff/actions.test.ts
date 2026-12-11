/** @jest-environment node */
// Tests the staff Server Actions on their own: Next.js request APIs are replaced
// with simple fakes, so we can check exactly what each action does.
import { updateTag } from "next/cache";
import { writeNotice } from "@/lib/notice-store";
import { STAFF_COOKIE, createSessionToken } from "@/lib/staff-session";
import { saveNotice, signIn, signOut } from "./actions";

const mockCookies = new Map<string, string>();
const mockSetCookie = jest.fn((name: string, value: string) => mockCookies.set(name, value));
const mockDeleteCookie = jest.fn(({ name }: { name: string }) => mockCookies.delete(name));

jest.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (mockCookies.has(name) ? { name, value: mockCookies.get(name) } : undefined),
    set: mockSetCookie,
    delete: mockDeleteCookie,
  }),
}));
// The real redirect() stops the action by throwing; the fake does the same.
jest.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
jest.mock("next/cache", () => ({ updateTag: jest.fn() }));
jest.mock("@/lib/notice-store", () => ({ writeNotice: jest.fn() }));

const secret = "a-test-secret-that-is-at-least-32-characters";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

async function signInAsStaff() {
  mockCookies.set(STAFF_COOKIE, await createSessionToken(secret));
}

beforeEach(() => {
  process.env.STAFF_PASSWORD = "correct horse";
  process.env.STAFF_SESSION_SECRET = secret;
  mockCookies.clear();
  jest.clearAllMocks();
});

afterEach(() => {
  delete process.env.STAFF_PASSWORD;
  delete process.env.STAFF_SESSION_SECRET;
});

describe("signIn", () => {
  it("rejects a wrong password without starting a session", async () => {
    await expect(signIn({}, form({ password: "wrong" }))).resolves.toEqual({ error: "That password is not correct." });
    expect(mockSetCookie).not.toHaveBeenCalled();
  });

  it("starts a secure session cookie and opens the staff page for the right password", async () => {
    await expect(signIn({}, form({ password: "correct horse" }))).rejects.toThrow("redirect:/staff");
    expect(mockSetCookie).toHaveBeenCalledWith(
      STAFF_COOKIE,
      expect.any(String),
      expect.objectContaining({ httpOnly: true, sameSite: "strict", path: "/staff" }),
    );
  });

  it("says so when staff sign-in isn't set up", async () => {
    delete process.env.STAFF_SESSION_SECRET;
    await expect(signIn({}, form({ password: "correct horse" }))).resolves.toEqual({
      error: "Staff sign-in is not set up on this server.",
    });
  });
});

describe("saveNotice", () => {
  const idle = { status: "idle" } as const;

  it("refuses visitors without a session, even if they call the action directly", async () => {
    await expect(saveNotice(idle, form({ message: "Hacked", tone: "info" }))).rejects.toThrow("redirect:/staff/login");
    expect(writeNotice).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("saves the notice and expires the cached copy straight away", async () => {
    await signInAsStaff();
    const result = await saveNotice(idle, form({ message: "  Closed on 2 December  ", tone: "warning" }));

    expect(result).toEqual({ status: "saved", message: "Saved. The notice now shows on every page." });
    expect(writeNotice).toHaveBeenCalledWith({ message: "Closed on 2 December", tone: "warning" });
    expect(updateTag).toHaveBeenCalledWith("clinic-notice");
  });

  it("clears the notice when the message is empty", async () => {
    await signInAsStaff();
    await expect(saveNotice(idle, form({ message: "", tone: "info" }))).resolves.toEqual({
      status: "saved",
      message: "Cleared. No notice is shown.",
    });
  });

  it("returns an error and saves nothing when the notice is too long", async () => {
    await signInAsStaff();
    const result = await saveNotice(idle, form({ message: "a".repeat(161), tone: "info" }));

    expect(result).toEqual({ status: "error", message: "Keep the notice under 160 characters." });
    expect(writeNotice).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });
});

it("signOut deletes the session cookie and returns to the sign-in page", async () => {
  await signInAsStaff();
  await expect(signOut()).rejects.toThrow("redirect:/staff/login");
  expect(mockDeleteCookie).toHaveBeenCalledWith({ name: STAFF_COOKIE, path: "/staff" });
  expect(mockCookies.has(STAFF_COOKIE)).toBe(false);
});
