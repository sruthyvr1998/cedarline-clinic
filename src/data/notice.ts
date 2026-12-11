import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { NOTICE_TAG } from "@/lib/notice";
import { readNotice } from "@/lib/notice-store";

/**
 * The notice, cached with Next.js Cache Components.
 *
 * - "use cache" stores the result, so pages that show the notice can stay in
 *   the prerendered static shell instead of reading the file on every visit.
 * - cacheLife("max") keeps it for a long time: the notice changes rarely, and
 *   we don't want to re-read it on a timer.
 * - cacheTag(NOTICE_TAG) labels it, so it can be refreshed on demand:
 *   updateTag() after staff save a new notice (they see it at once), or
 *   revalidateTag() from the webhook when it changes outside the app.
 */
export async function getClinicNotice() {
  "use cache";
  cacheLife("max");
  cacheTag(NOTICE_TAG);
  return readNotice();
}
