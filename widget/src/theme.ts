// Design tokens for the booking widget: colours, type, spacing and corners in one place.
// The brand colours and body text colour are the same as the website's (src/app/globals.css),
// so the widget looks like Cedarline on any partner site. theme.test.ts fails if they drift apart.
// Sizes are in px, not rem: rem follows the partner page's root font size, which we don't control.

export const theme = {
  colors: {
    brand: {
      50: "#f0fdfa",
      100: "#ccfbf1",
      200: "#99f6e4",
      300: "#5eead4",
      500: "#14b8a6",
      600: "#0d9488",
      700: "#0f766e",
      800: "#115e59",
      900: "#134e4a",
    },
    heading: "#0f172a", // slate-900
    text: "#1e293b", // slate-800, the website's body text
    muted: "#64748b", // slate-500
    border: "#cbd5e1", // slate-300
    borderSubtle: "#e2e8f0", // slate-200
    surface: "#ffffff",
    error: "#dc2626", // red-600
  },
  font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  fontSize: { sm: "13px", md: "14px", base: "16px", lg: "18px" },
  radius: { md: "10px", lg: "16px", full: "9999px" },
  /** space(4) -> "16px": a 4 px grid, like Tailwind's spacing scale on the website. */
  space: (steps: number) => `${steps * 4}px`,
  focusRing: "0 0 0 3px rgba(13, 148, 136, 0.35)",
} as const;

export type CedarlineTheme = typeof theme;
