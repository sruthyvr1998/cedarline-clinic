/** @jest-environment node */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { EMPTY_NOTICE } from "./notice";
import { readNotice, writeNotice } from "./notice-store";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cedarline-notice-"));
  process.env.CEDARLINE_DATA_DIR = dir;
});

afterEach(async () => {
  delete process.env.CEDARLINE_DATA_DIR;
  await rm(dir, { recursive: true, force: true });
});

it("returns no notice when nothing has been saved yet", async () => {
  await expect(readNotice()).resolves.toEqual(EMPTY_NOTICE);
});

it("reads back the notice that was saved", async () => {
  await writeNotice({ message: "Closed on 2 December", tone: "warning" });
  await expect(readNotice()).resolves.toEqual({ message: "Closed on 2 December", tone: "warning" });
});

it("treats a broken or invalid file as no notice instead of crashing the site", async () => {
  await writeFile(path.join(dir, "clinic-notice.json"), "{ not json", "utf8");
  await expect(readNotice()).resolves.toEqual(EMPTY_NOTICE);

  await writeFile(path.join(dir, "clinic-notice.json"), JSON.stringify({ message: 42, tone: "info" }), "utf8");
  await expect(readNotice()).resolves.toEqual(EMPTY_NOTICE);
});
