import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { EMPTY_NOTICE, noticeSchema, type Notice } from "@/lib/notice";

/**
 * Where the notice is kept. This project has no database, so the notice is a
 * small JSON file on the server. A real clinic would keep it in a database or
 * a CMS; the caching code would stay the same.
 */
function noticeFile() {
  const dir = process.env.CEDARLINE_DATA_DIR ?? path.join(process.cwd(), ".data");
  return path.join(dir, "clinic-notice.json");
}

/** Reads the notice. A missing or broken file means "no notice", never a crash. */
export async function readNotice(): Promise<Notice> {
  try {
    const parsed = noticeSchema.safeParse(JSON.parse(await readFile(noticeFile(), "utf8")));
    return parsed.success ? parsed.data : EMPTY_NOTICE;
  } catch {
    return EMPTY_NOTICE;
  }
}

export async function writeNotice(notice: Notice): Promise<void> {
  const file = noticeFile();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(notice, null, 2), "utf8");
}
