// Links that open the phone, WhatsApp or a map app. All of them are free and need no API key.

type Location = { latitude: number; longitude: number };

/** A "tel:" link: tapping it on a phone starts a call. "+971 4 000 0000" -> "tel:+97140000000". */
export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** An email link that opens the visitor's email app. */
export function emailHref(email: string): string {
  return `mailto:${email}`;
}

/**
 * WhatsApp "click to chat": opens a chat with the clinic, with a message already typed in
 * for the visitor to send or change. The number has digits only, without "+" or spaces.
 */
export function whatsappHref(number: string, message: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

/** The OpenStreetMap map shown on the contact page, with a marker on the clinic. */
export function mapEmbedUrl({ latitude, longitude }: Location): string {
  const around = 0.004; // about 400 m on each side of the marker
  const bbox = [longitude - around, latitude - around, longitude + around, latitude + around];
  const url = new URL("https://www.openstreetmap.org/export/embed.html");
  url.searchParams.set("bbox", bbox.map((value) => value.toFixed(4)).join(","));
  url.searchParams.set("layer", "mapnik");
  url.searchParams.set("marker", `${latitude},${longitude}`);
  return url.toString();
}

/** The same map on openstreetmap.org, full size. */
export function largerMapUrl({ latitude, longitude }: Location): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
}

/** Directions in Google Maps (on a phone it opens the Google Maps app), using Google's free Maps URLs. */
export function directionsUrl({ latitude, longitude }: Location): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}
