import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { gaMeasurementId } from "./src/lib/analytics-config";
import { securityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false, // don't advertise "X-Powered-By: Next.js"
  experimental: {
    // app/global-not-found.tsx: the 404 page for addresses outside both root layouts
    // (app/[locale]/layout.tsx and app/staff/layout.tsx).
    globalNotFound: true,
  },
  async headers() {
    const isDev = process.env.NODE_ENV === "development";
    // Google's domains are allowed only when Google Analytics is switched on.
    return [{ source: "/(.*)", headers: securityHeaders(isDev, { analytics: !!gaMeasurementId() }) }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Connects next-intl to its configuration in src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
