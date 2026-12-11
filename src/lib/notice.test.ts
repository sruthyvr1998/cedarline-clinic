import { NOTICE_MAX_LENGTH, noticeSchema } from "./notice";

it("trims the message and accepts both tones", () => {
  expect(noticeSchema.parse({ message: "  Closed on Friday  ", tone: "warning" })).toEqual({
    message: "Closed on Friday",
    tone: "warning",
  });
  expect(noticeSchema.safeParse({ message: "Open late", tone: "info" }).success).toBe(true);
});

it("allows an empty message, which means no notice", () => {
  expect(noticeSchema.parse({ message: "   ", tone: "info" }).message).toBe("");
});

it("rejects a message that is too long, or an unknown tone", () => {
  const tooLong = noticeSchema.safeParse({ message: "a".repeat(NOTICE_MAX_LENGTH + 1), tone: "info" });
  expect(tooLong.success).toBe(false);
  expect(tooLong.error?.issues[0]?.message).toMatch(/under 160 characters/);

  expect(noticeSchema.safeParse({ message: "Hi", tone: "danger" }).success).toBe(false);
});
