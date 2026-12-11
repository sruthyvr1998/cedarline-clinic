import { createTranslator } from "next-intl";
import { clinic, getClinic } from "@/data/clinic";
import { getService } from "@/data/services";
import { directionOf, type Locale } from "@/i18n/locales";
import { phoneHref } from "@/lib/contact-links";
import { formatIsoDate, formatTimeOfDay } from "@/lib/intl";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";

export type ConfirmedBooking = { reference: string; service: string; date: string; time: string };

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

/**
 * The confirmation email for a booking request, in the visitor's language: a subject, a plain
 * text version and an HTML version.
 *
 * On purpose, it contains nothing the visitor typed (no name, no notes). Anyone can type any
 * email address into the form, so if the email repeated their words, the form could be used to
 * send strangers a message from the clinic's address. The service, date and time come from fixed
 * lists that the server has already checked.
 */
export function confirmationEmailContent(booking: ConfirmedBooking, locale: Locale) {
  const t = createTranslator({ locale, messages: { en, ar }[locale], namespace: "Email" });
  const clinicName = getClinic(locale).name;

  const rows: [string, string][] = [
    [t("reference"), booking.reference],
    [t("service"), getService(booking.service, locale)?.name ?? booking.service],
    [t("date"), formatIsoDate(locale, booking.date)],
    [t("time"), formatTimeOfDay(locale, booking.time)],
  ];
  const subject = t("subject", { clinic: clinicName, reference: booking.reference });

  // U+2066 ... U+2069 keep the phone number left to right inside Arabic text.
  const text = [
    t("heading"),
    "",
    t("intro"),
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    t.markup("change", { number: clinic.phone, phone: (chunks) => `⁦${chunks}⁩` }),
    "",
    t("notYou"),
    "",
    t("demoNote", { clinic: clinicName }),
    "",
    clinicName,
  ].join("\n");

  const dir = directionOf(locale);
  const align = dir === "rtl" ? "right" : "left";
  const html = `<!doctype html>
<html lang="${locale}" dir="${dir}">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;text-align:${align};">
    <p style="margin:0;color:#0f766e;font-weight:bold;">${escapeHtml(clinicName)}</p>
    <h1 style="margin:8px 0 0;font-size:22px;color:#0f172a;">${escapeHtml(t("heading"))}</h1>
    <p style="margin:12px 0 0;">${escapeHtml(t("intro"))}</p>
    <table role="presentation" style="margin:20px 0 0;width:100%;border-collapse:collapse;">
      ${rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #e2e8f0;">${escapeHtml(label)}</td>` +
            `<td style="padding:8px 0;font-weight:bold;border-top:1px solid #e2e8f0;text-align:${dir === "rtl" ? "left" : "right"};">${escapeHtml(value)}</td></tr>`,
        )
        .join("\n      ")}
    </table>
    <p style="margin:20px 0 0;">${t.markup("change", {
      number: escapeHtml(clinic.phone),
      phone: (chunks) => `<a href="${phoneHref(clinic.phone)}" dir="ltr" style="color:#0f766e;">${chunks}</a>`,
    })}</p>
    <p style="margin:16px 0 0;font-size:13px;color:#64748b;">${escapeHtml(t("notYou"))}</p>
    <p style="margin:16px 0 0;font-size:13px;color:#64748b;">${escapeHtml(t("demoNote", { clinic: clinicName }))}</p>
  </div>
</body>
</html>`;

  return { subject, text, html };
}
