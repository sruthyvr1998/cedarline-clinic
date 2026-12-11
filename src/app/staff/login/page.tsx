import type { Metadata } from "next";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Staff sign-in" };

// A static page: it doesn't read the session. proxy.ts sends visitors who are
// already signed in straight to /staff.
export default function StaffSignInPage() {
  return (
    <>
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Staff</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-3 mb-8 text-slate-600">For Cedarline staff, to update the clinic notice.</p>
      <SignInForm />
    </>
  );
}
