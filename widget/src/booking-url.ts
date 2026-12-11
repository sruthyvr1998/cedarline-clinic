export type BookingChoice = { service: string; date: string; time: string };

/**
 * The booking page on the Cedarline website, with the visitor's choices in the URL:
 * https://cedarline.example/book?service=dental-care&date=2026-12-14&time=10%3A00
 * The page checks these values again on the server, so an edited link cannot book a closed time.
 *
 * Lead tracking: the link opens with rel="noreferrer" (the partner's page address isn't passed
 * on), so the Cedarline site couldn't tell which partner sent the visitor. UTM tags say it:
 * utm_source=<partner website>&utm_medium=partner-widget.
 */
export function buildBookingUrl(origin: string, choice: BookingChoice, partnerHost?: string): string {
  const url = new URL("/book", origin);
  const params = new URLSearchParams(choice);
  if (partnerHost) {
    params.set("utm_source", partnerHost);
    params.set("utm_medium", "partner-widget");
  }
  url.search = params.toString();
  return url.href;
}
