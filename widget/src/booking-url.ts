export type BookingChoice = { service: string; date: string; time: string };

/**
 * The booking page on the Cedarline website, with the visitor's choices in the URL:
 * https://cedarline.example/book?service=dental-care&date=2026-12-14&time=10%3A00
 * The page checks these values again on the server, so an edited link cannot book a closed time.
 */
export function buildBookingUrl(origin: string, choice: BookingChoice): string {
  const url = new URL("/book", origin);
  url.search = new URLSearchParams(choice).toString();
  return url.href;
}
