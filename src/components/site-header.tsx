"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Menu, Stethoscope, X } from "lucide-react";

const links = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/doctors", label: "Doctors" },
];

const styles = {
  desktop: { active: "text-brand-700", idle: "text-slate-600", base: "text-sm font-medium transition hover:text-brand-700" },
  mobile: { active: "bg-brand-50 text-brand-700", idle: "text-slate-700", base: "block rounded-lg px-3 py-2 font-medium" },
};

type Variant = keyof typeof styles;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** The menu links. pathname null = no link marked as current. */
function NavLinkList({
  variant,
  pathname,
  onNavigate,
}: {
  variant: Variant;
  pathname: string | null;
  onNavigate?: () => void;
}) {
  const style = styles[variant];
  return links.map((link) => {
    const active = isActive(pathname, link.href);
    const anchor = (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? "page" : undefined}
        className={`${style.base} ${active ? style.active : style.idle}`}
        onClick={onNavigate}
      >
        {link.label}
      </Link>
    );
    return variant === "mobile" ? <li key={link.href}>{anchor}</li> : anchor;
  });
}

function CurrentNavLinks(props: { variant: Variant; onNavigate?: () => void }) {
  return <NavLinkList {...props} pathname={usePathname()} />;
}

/**
 * Highlights the current section. usePathname() is kept in this small leaf
 * inside <Suspense>: on a page whose URL isn't known when the static shell is
 * built (an unlisted /services/[slug]), the hook waits for the request, and
 * only these links wait. The rest of the header stays in the static shell.
 */
function NavLinks({ variant, onNavigate }: { variant: Variant; onNavigate?: () => void }) {
  return (
    <Suspense fallback={<NavLinkList variant={variant} pathname={null} onNavigate={onNavigate} />}>
      <CurrentNavLinks variant={variant} onNavigate={onNavigate} />
    </Suspense>
  );
}

// Client Component: it needs the current URL (to highlight the active link)
// and state (to open and close the mobile menu).
export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6" aria-label="Main">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900" onClick={closeMenu}>
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Stethoscope className="size-5" aria-hidden="true" />
          </span>
          Cedarline Clinic
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-6 md:flex">
          <NavLinks variant="desktop" />
          <Link
            href="/book"
            className="rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            Book appointment
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="rounded-lg p-2 text-slate-700 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
        </button>
      </nav>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <ul className="space-y-1">
            <NavLinks variant="mobile" onNavigate={closeMenu} />
          </ul>
          <Link
            href="/book"
            className="mt-3 block rounded-full bg-brand-700 px-4 py-2.5 text-center font-semibold text-white"
            onClick={closeMenu}
          >
            Book appointment
          </Link>
        </div>
      )}
    </header>
  );
}
