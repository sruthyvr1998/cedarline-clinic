import type { Metadata } from "next";
import Link from "next/link";
import { geistSans } from "../fonts";
import "../globals.css";

// Staff pages are private: keep them out of search engines.
export const metadata: Metadata = {
  title: { default: "Staff | Cedarline Clinic", template: "%s | Cedarline Clinic" },
  robots: { index: false, follow: false },
};

/**
 * The staff area's own root layout. The public site's root layout is app/[locale]/layout.tsx;
 * the staff area is English-only, so it sits outside [locale] with its own <html> and a simple header.
 */
export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
            <p className="font-bold text-slate-900">Cedarline Clinic · Staff</p>
            {/* The public site has a different root layout, so Next.js loads it as a full page. */}
            <Link href="/" className="text-sm font-medium text-brand-700 hover:text-brand-800">
              View website
            </Link>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
          {children}
        </main>
      </body>
    </html>
  );
}
