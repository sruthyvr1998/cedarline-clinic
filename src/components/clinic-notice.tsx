import { getTranslations } from "next-intl/server";
import { NoticeBanner } from "@/components/notice-banner";
import { getClinicNotice } from "@/data/notice";

/**
 * Server Component for the root layout. getClinicNotice() is cached ("use cache"),
 * so the notice is built into each page's prerendered static shell: no file read
 * and no loading state for visitors. There is one notice for both languages.
 */
export async function ClinicNotice() {
  const [notice, t] = await Promise.all([getClinicNotice(), getTranslations("Notice")]);
  return <NoticeBanner notice={notice} labels={{ info: t("info"), warning: t("warning") }} />;
}
