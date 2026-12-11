import { Cairo, Geist } from "next/font/google";

// next/font downloads these at build time and serves them from this site
// (no request to Google from the visitor's browser, so the CSP can stay "self").

export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// The font of Arabic pages (globals.css switches to it when <html lang="ar">), with its Latin
// letters for numbers and English words. Not preloaded: English pages never download it.
export const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  preload: false,
});
