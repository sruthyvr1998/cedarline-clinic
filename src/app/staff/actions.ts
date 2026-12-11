"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { NOTICE_TAG, noticeSchema } from "@/lib/notice";
import { writeNotice } from "@/lib/notice-store";
import { safeEqual } from "@/lib/secure-compare";
import { endStaffSession, getStaffConfig, isStaffSignedIn, startStaffSession } from "@/lib/staff-auth";

export type SignInState = { error?: string };

export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const config = getStaffConfig();
  if (!config) return { error: "Staff sign-in is not set up on this server." };

  const password = formData.get("password");
  if (typeof password !== "string" || !safeEqual(password, config.password)) {
    return { error: "That password is not correct." };
  }

  await startStaffSession(config.secret);
  redirect("/staff");
}

export async function signOut(): Promise<void> {
  await endStaffSession();
  redirect("/staff/login");
}

export type SaveNoticeState =
  | { status: "idle" }
  | { status: "saved"; message: string }
  | { status: "error"; message: string };

export async function saveNotice(_previous: SaveNoticeState, formData: FormData): Promise<SaveNoticeState> {
  // A Server Action is a public POST endpoint that anyone can call, so it checks
  // the session itself. It doesn't rely on proxy.ts or on the page having checked.
  if (!(await isStaffSignedIn())) redirect("/staff/login");

  const parsed = noticeSchema.safeParse({ message: formData.get("message"), tone: formData.get("tone") });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check the notice." };
  }

  await writeNotice(parsed.data);

  // Read-your-own-writes: expire the cached notice now, so the next page load
  // shows the new text instead of the old cached copy.
  updateTag(NOTICE_TAG);

  return {
    status: "saved",
    message: parsed.data.message ? "Saved. The notice now shows on every page." : "Cleared. No notice is shown.",
  };
}
