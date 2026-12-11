import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

// Shown for unknown addresses inside a language, e.g. /services/unknown or /ar/unknown,
// with the site's header and footer in that language.
export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("title")}</h1>
      <p className="mt-3 text-slate-600">{t("text")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800">
          {t("home")}
        </Link>
        <Link
          href="/services"
          className="rounded-full border border-brand-600 px-5 py-2.5 font-semibold text-brand-700 hover:bg-brand-50"
        >
          {t("services")}
        </Link>
      </div>
    </div>
  );
}
