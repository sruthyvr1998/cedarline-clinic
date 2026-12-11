import { revalidateTag } from "next/cache";
import { z } from "@/lib/zod";
import { NOTICE_TAG } from "@/lib/notice";
import { safeEqual } from "@/lib/secure-compare";
import { MIN_SECRET_LENGTH } from "@/lib/staff-session";

// Only these tags can be refreshed from outside, so a caller can't wipe other caches.
const bodySchema = z.object({ tag: z.enum([NOTICE_TAG]) });

/**
 * Webhook: POST /api/revalidate with "Authorization: Bearer <REVALIDATE_SECRET>"
 * and a JSON body like {"tag":"clinic-notice"}.
 *
 * For content that changes outside this app (an edited file today, a CMS
 * later). It uses revalidateTag(tag, "max"): visitors keep getting the cached
 * notice while a fresh copy is made in the background (stale-while-revalidate).
 * Staff edits inside the app use updateTag() instead, to see the change at once.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    return Response.json({ error: "Revalidation is not set up on this server." }, { status: 503 });
  }

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!safeEqual(token, secret)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: `Send a JSON body like {"tag":"${NOTICE_TAG}"}.` }, { status: 400 });
  }

  revalidateTag(parsed.data.tag, "max");
  return Response.json({ revalidated: true, tag: parsed.data.tag });
}
