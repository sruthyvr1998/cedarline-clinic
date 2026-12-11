"use client"; // error boundaries must be Client Components

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { clinic } from "@/data/clinic";
import { Link } from "@/i18n/navigation";
import { phoneHref } from "@/lib/contact-links";

/**
 * Shown when a page throws an error while rendering. The header and footer stay,
 * because the root layout sits above this boundary.
 *
 * In production, server errors arrive with a generic message and a "digest" id
 * (never the real message, which could contain private details). We show the id
 * so a support request can be matched to the server log.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("Error");

  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700 rtl:tracking-normal">{t("label")}</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("title")}</h1>
      <p className="mt-3 text-slate-600">
        {t.rich("text", {
          number: clinic.phone,
          phone: (chunks) => (
            <a href={phoneHref(clinic.phone)} dir="ltr" className="font-medium text-brand-700 underline">
              {chunks}
            </a>
          ),
        })}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800"
        >
          {t("tryAgain")}
        </button>
        <Link
          href="/"
          className="rounded-full border border-brand-600 px-5 py-2.5 font-semibold text-brand-700 hover:bg-brand-50"
        >
          {t("home")}
        </Link>
      </div>
      {digest && <p className="mt-6 text-xs text-slate-500">{t("reference", { digest })}</p>}
    </div>
  );
}
