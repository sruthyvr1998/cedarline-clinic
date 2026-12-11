import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { NoticeForm } from "@/components/notice-form";
import { getClinicNotice } from "@/data/notice";
import { requireStaff } from "@/lib/staff-auth";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Clinic notice" };

export default async function StaffNoticePage() {
  // Reads the session cookie, so this page renders per request, inside the
  // Suspense boundary that loading.tsx creates.
  await requireStaff();
  const notice = await getClinicNotice();

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Staff</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Clinic notice</h1>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>
      <p className="mt-3 mb-8 text-slate-600">
        The notice shows above every page of the website. Use it for closures, holiday hours or urgent updates.
      </p>
      <NoticeForm current={notice} />
    </>
  );
}
