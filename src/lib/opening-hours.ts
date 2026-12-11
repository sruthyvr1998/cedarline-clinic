import { getLocale, getTranslations } from "next-intl/server";
import { clinic } from "@/data/clinic";
import { formatTimeOfDay } from "@/lib/intl";

/**
 * The opening hours as text in the page's language, for Server Components, e.g.
 * { days: "Friday", time: "2:00 PM – 9:00 PM" } or { days: "الجمعة", time: "2:00 م – 9:00 م" }.
 * The times come from the same data as the structured data, so they can never disagree.
 */
export async function getOpeningHours() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Common")]);
  return clinic.hours.map((row) => ({
    days: t(`days.${row.days}`),
    time: t("hoursRange", {
      opens: formatTimeOfDay(locale, row.opens),
      closes: formatTimeOfDay(locale, row.closes),
    }),
  }));
}
