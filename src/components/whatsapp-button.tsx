import { getTranslations } from "next-intl/server";
import { MessageCircle } from "lucide-react";
import { clinic } from "@/data/clinic";
import { whatsappHref } from "@/lib/contact-links";

/**
 * The floating WhatsApp button on every public page. It sits in the bottom corner on the
 * reading side's end (right on English pages, left on Arabic pages), and opens a chat with a
 * short message already typed in the page's language. On phones only the icon shows.
 */
export async function WhatsAppButton({ clinicName }: { clinicName: string }) {
  const [t, tCommon] = await Promise.all([getTranslations("WhatsApp"), getTranslations("Common")]);
  return (
    <a
      href={whatsappHref(clinic.whatsapp, t("message", { clinic: clinicName }))}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed end-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-green-700 p-4 font-semibold text-white shadow-lg transition hover:bg-green-800 sm:px-5 sm:py-3 print:hidden"
    >
      <MessageCircle className="size-6" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{t("label")}</span>
      <span className="sr-only"> {tCommon("newTab")}</span>
    </a>
  );
}
