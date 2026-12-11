import { NoticeBanner } from "@/components/notice-banner";
import { getClinicNotice } from "@/data/notice";

/**
 * Server Component for the root layout. getClinicNotice() is cached ("use cache"),
 * so the notice is built into each page's prerendered static shell: no file read
 * and no loading state for visitors.
 */
export async function ClinicNotice() {
  return <NoticeBanner notice={await getClinicNotice()} />;
}
