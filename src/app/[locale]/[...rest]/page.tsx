import { notFound } from "next/navigation";

// Catches unknown addresses such as /ar/xyz (and /xyz, which proxy.ts sends here as /en/xyz),
// so they get the 404 page in the right language, with the header and footer.
export default function UnknownPage() {
  notFound();
}
