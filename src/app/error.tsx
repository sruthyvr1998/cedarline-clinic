"use client"; // error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";
import { clinic } from "@/data/clinic";

/**
 * Shown when a page throws an error while rendering. The header and footer stay,
 * because the root layout sits above this boundary.
 *
 * In production, server errors arrive with a generic message and a "digest" id
 * (never the real message, which could contain private details). We show the id
 * so a support request can be matched to the server log.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Error</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Something went wrong</h1>
      <p className="mt-3 text-slate-600">
        Sorry, this page didn&apos;t load. Please try again. If it keeps happening, call us on {clinic.phone}.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-brand-600 px-5 py-2.5 font-semibold text-brand-700 hover:bg-brand-50"
        >
          Home
        </Link>
      </div>
      {digest && <p className="mt-6 text-xs text-slate-500">Reference: {digest}</p>}
    </div>
  );
}
