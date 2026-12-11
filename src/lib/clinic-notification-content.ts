import { getClinic } from "@/data/clinic";
import { getService } from "@/data/services";
import type { Locale } from "@/i18n/locales";
import { formatIsoDate, formatTimeOfDay, languageName } from "@/lib/intl";
import { describeLeadSource, type LeadSource } from "@/lib/lead-source";
import type { ConfirmedBooking } from "@/lib/confirmation-email-content";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

/**
 * The email reception gets for each booking request: what was asked for, and where the visitor
 * came from (lead tracking). In English, like the rest of the staff side.
 *
 * On purpose, it has no name, phone number, email address or notes. This is a public demo, so
 * the site doesn't collect personal details. A real clinic would see them in its booking system.
 */
export function clinicNotificationContent(
  booking: ConfirmedBooking,
  leadSource: LeadSource | undefined,
  locale: Locale,
) {
  const request: [string, string][] = [
    ["Reference", booking.reference],
    ["Service", getService(booking.service, "en")?.name ?? booking.service],
    ["Date", formatIsoDate("en", booking.date)],
    ["Time", formatTimeOfDay("en", booking.time)],
    ["Page language", languageName("en", locale)],
  ];
  const origin: [string, string][] = leadSource
    ? [
        ["Source", leadSource.source],
        ["Medium", leadSource.medium],
        ["Campaign", leadSource.campaign ?? "–"],
        ["First page", leadSource.landingPage],
        ["Came from", leadSource.referrer ?? "–"],
      ]
    : [["Source", "Unknown (the browser didn't send it)"]];

  const clinicName = getClinic("en").name;
  const subject = `New booking request ${booking.reference} from ${describeLeadSource(leadSource)}`;
  const privacyNote =
    "Demo: the patient's name and contact details are left out on purpose. " +
    "A real clinic would see them in its booking system.";

  const textRows = (rows: [string, string][]) => rows.map(([label, value]) => `${label}: ${value}`);
  const text = [
    "New booking request",
    "",
    ...textRows(request),
    "",
    "Where it came from",
    ...textRows(origin),
    "",
    privacyNote,
    "",
    `${clinicName} booking form`,
  ].join("\n");

  const htmlRows = (rows: [string, string][]) =>
    rows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#64748b;border-top:1px solid #e2e8f0;">${escapeHtml(label)}</td>` +
          `<td style="padding:6px 0;font-weight:bold;border-top:1px solid #e2e8f0;">${escapeHtml(value)}</td></tr>`,
      )
      .join("\n      ");
  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
    <p style="margin:0;color:#0f766e;font-weight:bold;">${escapeHtml(clinicName)} booking form</p>
    <h1 style="margin:8px 0 0;font-size:22px;color:#0f172a;">New booking request</h1>
    <table role="presentation" style="margin:16px 0 0;border-collapse:collapse;">
      ${htmlRows(request)}
    </table>
    <h2 style="margin:24px 0 0;font-size:16px;color:#0f172a;">Where it came from</h2>
    <table role="presentation" style="margin:8px 0 0;border-collapse:collapse;">
      ${htmlRows(origin)}
    </table>
    <p style="margin:20px 0 0;font-size:13px;color:#64748b;">${escapeHtml(privacyNote)}</p>
  </div>
</body>
</html>`;

  return { subject, text, html };
}
