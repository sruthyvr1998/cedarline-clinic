// Shown while a staff page is rendered on the server. The staff page reads the
// session cookie, so it can't be prerendered: this loading UI is the Suspense
// fallback that streams first, then the page replaces it.
export default function StaffLoading() {
  return (
    <div aria-busy="true" className="animate-pulse space-y-6">
      <p className="sr-only">Loading…</p>
      <div className="h-4 w-16 rounded bg-slate-200" />
      <div className="h-9 w-56 rounded bg-slate-200" />
      <div className="h-64 rounded-2xl bg-slate-100" />
    </div>
  );
}
