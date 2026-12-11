"use client";

import { useLocale, useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { Menu, Phone, Stethoscope, X } from "lucide-react";
import { clinic } from "@/data/clinic";
import type { Locale } from "@/i18n/locales";
import { Link, getPathname, usePathname } from "@/i18n/navigation";
import { phoneHref } from "@/lib/contact-links";

const links = [
  { href: "/", label: "home" },
  { href: "/services", label: "services" },
  { href: "/doctors", label: "doctors" },
  { href: "/contact", label: "contact" },
] as const;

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
  const t = useTranslations("Header");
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
        {t(link.label)}
      </Link>
    );
    return variant === "mobile" ? <li key={link.href}>{anchor}</li> : anchor;
  });
}

function CurrentNavLinks(props: { variant: Variant; onNavigate?: () => void }) {
  // next-intl's usePathname leaves out the language: "/services" on /ar/services too.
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

type LanguageLinkProps = { className: string };

/**
 * A link to the same page in the other language: "العربية" on English pages, "English" on Arabic pages.
 *
 * It's a plain <a>, so switching language loads a fresh page: the whole page changes direction,
 * font and <html lang>. The address always has the language prefix (/en/... too), so the proxy
 * sees the choice, saves it in the NEXT_LOCALE cookie, and then drops /en from the address.
 * (A client-side switch through that redirect left Next.js prefetching the wrong pages.)
 */
function LanguageLinkTo({ pathname, className }: LanguageLinkProps & { pathname: string }) {
  const t = useTranslations("Header");
  const other: Locale = useLocale() === "ar" ? "en" : "ar";
  const href = getPathname({ href: pathname, locale: other, forcePrefix: true });
  return (
    // hrefLang: the page it opens is in that language; lang: screen readers read the link text in it.
    <a href={href} hrefLang={other} lang={other} className={className}>
      {t("switchLanguage")}
    </a>
  );
}

function CurrentLanguageLink(props: LanguageLinkProps) {
  return <LanguageLinkTo {...props} pathname={usePathname()} />;
}

/** Same idea as NavLinks: until the address is known, the link goes to the other language's home page. */
function LanguageLink(props: LanguageLinkProps) {
  return (
    <Suspense fallback={<LanguageLinkTo {...props} pathname="/" />}>
      <CurrentLanguageLink {...props} />
    </Suspense>
  );
}

// Client Component: it needs the current URL (to highlight the active link)
// and state (to open and close the mobile menu).
export function SiteHeader({ clinicName }: { clinicName: string }) {
  const t = useTranslations("Header");
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6" aria-label={t("mainNav")}>
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900" onClick={closeMenu}>
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Stethoscope className="size-5" aria-hidden="true" />
          </span>
          {clinicName}
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-6 md:flex">
          <NavLinks variant="desktop" />
          <LanguageLink className="text-sm font-medium text-slate-600 transition hover:text-brand-700" />
          <Link
            href="/book"
            className="rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            {t("bookAppointment")}
          </Link>
        </div>

        {/* Mobile: the language link stays visible, the rest is in the menu */}
        <div className="flex items-center gap-1 md:hidden">
          <LanguageLink className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700" />
          <button
            type="button"
            className="rounded-lg p-2 text-slate-700"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
            <span className="sr-only">{menuOpen ? t("closeMenu") : t("openMenu")}</span>
          </button>
        </div>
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
            {t("bookAppointment")}
          </Link>
          {/* On a phone, one tap starts the call. */}
          <a
            href={phoneHref(clinic.phone)}
            className="mt-2 flex items-center justify-center gap-2 rounded-full border border-brand-600 px-4 py-2.5 font-semibold text-brand-700"
          >
            <Phone className="size-4" aria-hidden="true" /> {t("callUs")}
          </a>
        </div>
      )}
    </header>
  );
}
