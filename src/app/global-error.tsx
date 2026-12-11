"use client"; // error boundaries must be Client Components

import "./globals.css";

/**
 * Last-resort error page, used only when a root layout itself fails. It replaces the
 * root layout, so it brings its own <html>, <body> and styles. The language isn't
 * known here, so it says the same thing in English and Arabic.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-full flex-col items-center justify-center px-4 py-24 text-center font-sans">
        <title>Something went wrong | Cedarline Clinic</title>
        <h1 className="text-3xl font-bold text-slate-900">Something went wrong</h1>
        <p className="mt-3 text-slate-600">Sorry, the website didn&apos;t load. Please try again in a moment.</p>
        <p lang="ar" dir="rtl" className="mt-2 text-slate-600">
          عذرًا، لم يتم تحميل الموقع. يرجى المحاولة مرة أخرى بعد قليل.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-8 rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800"
        >
          Try again · <span lang="ar">حاول مرة أخرى</span>
        </button>
      </body>
    </html>
  );
}
