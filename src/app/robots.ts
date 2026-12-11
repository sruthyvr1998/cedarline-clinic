import type { MetadataRoute } from "next";
import { clinic } from "@/data/clinic";

/** /robots.txt: search engines may read the public site, not the staff area or the API. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/staff", "/api/"] },
    sitemap: `${clinic.url}/sitemap.xml`,
  };
}
