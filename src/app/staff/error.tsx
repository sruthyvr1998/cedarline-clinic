"use client"; // error boundaries must be Client Components

import { useEffect } from "react";

/** Shown when a staff page fails. The staff header stays, because the staff layout sits above this boundary. */
export default function StaffErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="py-12 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Something went wrong</h1>
      <p className="mt-3 text-slate-600">The staff page didn&apos;t load. Please try again.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800"
      >
        Try again
      </button>
    </div>
  );
}
