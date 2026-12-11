import type { Metadata } from "next";
import Link from "next/link";
import { cairo, geistSans } from "./fonts";
import "./globals.css";

// Used only for addresses that match no route at all, such as /staff/unknown or a missing file.
// Unknown public pages (/xyz, /ar/xyz) get the full 404 page in their own language instead
// (app/[locale]/not-found.tsx). This page bypasses every layout, so it brings its own <html>,
// styles and fonts, and says the same thing in English and Arabic.
export const metadata: Metadata = {
  title: "Page not found | Cedarline Clinic",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${geistSans.variable} ${cairo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col items-center justify-center px-4 py-24 text-center font-sans">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">404</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">We couldn&apos;t find that page</h1>
        <p lang="ar" dir="rtl" className="mt-2 font-(family-name:--font-cairo) text-2xl font-bold text-slate-900">
          لم نتمكن من العثور على هذه الصفحة
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800">
            Home
          </Link>
          <Link
            href="/ar"
            lang="ar"
            className="rounded-full border border-brand-600 px-5 py-2.5 font-semibold text-brand-700 hover:bg-brand-50"
          >
            الرئيسية
          </Link>
        </div>
      </body>
    </html>
  );
}
