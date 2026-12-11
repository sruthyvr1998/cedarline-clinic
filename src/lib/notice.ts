import { z } from "@/lib/zod";

/** The cache tag on everything that shows the clinic notice. */
export const NOTICE_TAG = "clinic-notice";

export const NOTICE_MAX_LENGTH = 160;

/**
 * The clinic notice: a short message shown above every public page, such as
 * "Closed on 2 December for National Day". An empty message means no notice.
 */
export const noticeSchema = z.object({
  message: z
    .string()
    .trim()
    .max(NOTICE_MAX_LENGTH, `Keep the notice under ${NOTICE_MAX_LENGTH} characters.`),
  tone: z.enum(["info", "warning"]),
});

export type Notice = z.infer<typeof noticeSchema>;

export const EMPTY_NOTICE: Notice = { message: "", tone: "info" };
