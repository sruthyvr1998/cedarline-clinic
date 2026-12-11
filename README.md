# Cedarline Clinic — Healthcare Website

A personal project: a responsive, multi-page website for a fictional clinic in Dubai, with service listings,
doctor profiles and an online appointment booking form.

> Cedarline Clinic is not a real medical provider. All clinic details, doctors and prices are made up.

## Features

- **Pages:** Home, Services, a page for each service, Doctors, Book an Appointment, Contact, For Partners, and a
  custom 404 page.
- **Contact options (all free, no API keys):**
  - a floating WhatsApp button on every page that opens a chat with a message already typed in the page's language
    (on a service page: "I have a question about Dental Care");
  - click-to-call: every phone number is a `tel:` link, and the mobile menu has a "Call us" button;
  - a Contact page with an OpenStreetMap map, "Get directions" (Google Maps), email, opening hours and the UAE
    ambulance number;
  - the clinic's map location in the JSON-LD (`geo`, `hasMap`) for local search.
- **English and Arabic:** every public page in both languages, with a right-to-left layout, an Arabic font, and
  dates, times and plurals written the Arabic way. See [English and Arabic](#english-and-arabic).
- **Embeddable booking widget** for partner websites, built with styled-components and bundled with Webpack.
  See [Booking widget](#booking-widget) below.
- **Clinic notice with a staff editor:** a short message above every page ("Closed on 2 December"), cached with
  Next.js 16 Cache Components and refreshed on demand. See [Clinic notice: caching](#clinic-notice-caching).
- **Security:** a Content Security Policy and other security headers, a signed staff session cookie, a Proxy
  that guards staff pages, and server-side checks in every Server Action. See [Security](#security).
- **Error handling:** an error page with "Try again" (`error.tsx`), a last-resort `global-error.tsx`, a loading
  skeleton (`loading.tsx`) for staff pages, and a custom 404 page.
- **Static Site Generation (SSG):** pages, including one page per service (`generateStaticParams`),
  are built to static HTML at build time, so they load fast and search engines can read them.
  On the booking page, only the form is rendered per request, because it reads `?service=`, `?date=` and
  `?time=` from the URL.
- **SEO:** a page title and description for every page (`metadata` and `generateMetadata`).
- **Structured data (JSON-LD):** `MedicalClinic` on the home page, and `Service` and `BreadcrumbList` on each
  service page. It is built from the same data files as the pages (`src/lib/structured-data.ts`).
- **Appointment booking form:**
  - Validated in the browser for instant feedback, then validated again on the server in a Server Action,
    using the same Zod schema (`src/lib/booking.ts`).
  - Business rules: UAE mobile numbers, no past dates, booking up to 60 days ahead, and Friday slots
    only from 2:00 PM.
  - Pending state ("Sending request…"), clear error messages, and focus moves to the first invalid field.
  - Pre-selects the service when you come from a service page (`/book?service=dental-care`), and the service,
    date and time when you come from the booking widget. The server ignores any value that is unknown, in the
    past or closed, so an edited link still opens a working form.
- **Accessibility:** one `<h1>` per page, labels on every field, errors linked with `aria-describedby`, a skip
  link, `aria-current` on the active menu link, keyboard-friendly navigation, and links that open a new tab say so
  to screen readers.
- **Mobile-first, responsive design** with Tailwind CSS and brand colour tokens defined in `globals.css`.

## Booking widget

A small "Book at Cedarline" box that other websites (a pharmacy, a gym, an employer's intranet) can add to their
own pages. The visitor picks a service, a day and an open time, then continues to the Cedarline booking page with
those choices filled in. Nothing is booked or sent from the widget itself.

A partner website adds two lines:

```html
<div data-cedarline-widget data-service="general-medicine"></div>
<script src="https://cedarline.example/widget/cedarline-widget.js" defer></script>
```

Try it at `/partners` (live preview) and `/widget/demo.html` (a made-up partner page with clashing styles).

**Layout**

```
┌───────────────────────────────────────┐
│ Book at Cedarline Clinic              │
│ Choose a service, a day and a time.   │
│                                       │
│ Service  [ General Medicine        ▾] │
│          20 min · from AED 250        │
│ Day      [ 14-12-2026             📅] │
│          Fridays from 2:00 PM         │
│ Time     (9:00 AM) (10:00 AM) (11:00…)│
│          (12:00 PM) (1:00 PM) (…)     │
│                                       │
│ General Medicine · Mon 14 Dec · 4 PM  │
│ (        Continue to booking        ) │
│ Nothing is booked until you send the  │
│ form on our website.                  │
└───────────────────────────────────────┘
```

**Design decisions**

| Decision | Why |
| --- | --- |
| **Shadow DOM** (`attachShadow`) | The widget runs on websites we don't control. A Shadow DOM is a sealed box: the partner's CSS cannot change the widget, and the widget's CSS cannot change the partner's page. The demo page styles every button pink; the widget is not affected. |
| **styled-components** | Each component gets its own generated class name, and `StyleSheetManager target={shadowRoot}` puts the CSS inside the Shadow DOM instead of the page's `<head>`. A `ThemeProvider` holds the design tokens (colours, type sizes, spacing, corners) and a transient prop (`$tone`) switches hint text between normal and error. |
| **Same design tokens as the site** | `widget/src/theme.ts` uses the website's brand colours from `globals.css`. A test fails if the two ever differ, so the widget always looks like Cedarline. |
| **Webpack 5** | Next.js builds the website, but the widget is a separate script for other websites. `widget/webpack.config.mjs` bundles it with React and styled-components into `public/widget/cedarline-widget.js` (ts-loader for TypeScript, a production build with a source map, a size warning above 300 KB). Next.js then serves it like any static file. |
| **Shared booking rules** | The widget imports `src/lib/slots.ts` through the same `@/` alias as the site, so it can never offer a time the booking form would reject (Friday mornings, past dates, more than 60 days ahead). |
| **Browser APIs** | `document.currentScript` (which website loaded the script, so links go back there), `IntersectionObserver` (render only when the widget is near the screen), `MutationObserver` (also works on single-page apps that add the element later), `CustomEvent` (`cedarline:continue` tells the partner page when a visitor continues), and the `URL` API to build the booking link. |
| **No storage on partner sites** | The widget does not save anything in `localStorage` or cookies. A service choice can be personal health information, and it would be stored on someone else's website. |
| **Accessible** | Real radio buttons drawn as pills (keyboard and screen reader friendly), labels on every field, a live region that announces the chosen time, and "opens in a new tab" for screen readers. |
| **Responsive** | A CSS container query switches the time grid from three columns to two when the widget is placed in a narrow column, whatever the screen size. |

Size: about 253 KB minified, 82 KB compressed (gzip), mostly React and styled-components.

## Clinic notice: caching

Staff can show a short notice above every page of the site, for example holiday hours or a closure. The notice is
stored as a small JSON file on the server (`.data/clinic-notice.json`), because this project has no database. A
real clinic would keep it in a database or a CMS; the caching code would stay the same.

**How it is cached**

```ts
// src/data/notice.ts
export async function getClinicNotice() {
  "use cache";            // keep the result, so pages don't read the file on every visit
  cacheLife("max");       // the notice rarely changes: no timer-based refresh
  cacheTag("clinic-notice"); // a label, so we can refresh it on demand
  return readNotice();
}
```

The notice sits in the root layout. Because it is cached, it is built into each page's prerendered static shell:
visitors get it with the first HTML, with no loading state.

**Two ways to refresh it**

| | `updateTag` | `revalidateTag(tag, "max")` |
| --- | --- | --- |
| Where | Staff editor, Server Action `saveNotice` (`src/app/staff/actions.ts`) | Webhook, Route Handler `POST /api/revalidate` (`src/app/api/revalidate/route.ts`) |
| What happens | The cached notice expires at once. The next page load waits for the new notice. | Visitors keep getting the cached notice while a fresh copy is made in the background (stale-while-revalidate). |
| Why | Read-your-own-writes: staff must see their change straight away. | For changes made outside the app (an edited file today, a CMS later). A short delay is fine, and no visitor waits. |

Checked in a real browser on the production build: after a staff save, the home page showed the new notice on the
next load. After editing the file and calling the webhook, the first visit still showed the old notice, and the
next visit showed the new one.

**Webhook**

```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H "Authorization: Bearer $REVALIDATE_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"tag":"clinic-notice"}'
```

It answers 401 without the right secret, and 400 for any tag other than `clinic-notice`, so callers can't wipe
other caches.

**Rendering notes (Next.js 16 with Partial Prefetching)**

Adding a cached, refreshable notice to the root layout means Next.js now rebuilds page shells at runtime, not only
at build time. That exposed three things the first build hadn't, all fixed the way the Next.js docs recommend:

- The header reads the current URL (`usePathname`) to highlight the active link. That part is now a small
  component inside `<Suspense>`, so the rest of the header stays in the static shell even when the URL isn't
  known yet.
- The service page reads `params` inside `<Suspense>`. All six services are still prerendered in full; the
  generic shell for `/services/[slug]` shows a skeleton. A made-up service URL shows the 404 page (status 404
  for search engines; the very first visit gets the same page marked `noindex`).
- The booking form and the staff page read the current time (dates, session expiry), so they call
  `connection()` first. That keeps the time out of any prerender or prefetch.

## English and Arabic

Built with [next-intl](https://next-intl.dev). English pages keep their addresses (`/book`); Arabic pages are
under `/ar` (`/ar/book`).

**Addresses**

| Address | What happens |
| --- | --- |
| `/book` | English. The Proxy rewrites it to `app/[locale]/book` with `locale = "en"`; the address stays `/book`. |
| `/ar/book` | Arabic. |
| `/en/book` | Redirects to `/book`, so each English page has one address. |
| `/` | A new visitor whose browser prefers Arabic goes to `/ar`. A visitor who chose a language before (the `NEXT_LOCALE` cookie) goes to that one. |
| "العربية" / "English" in the header | Opens the same page in the other language. It's a full page load: the whole page changes direction and font, and the Proxy saves the choice. |

**Text**

- Interface text is in `messages/en.json` and `messages/ar.json`, in groups per page or component
  (`BookingForm`, `Header`, ...). `src/global.d.ts` gives the keys TypeScript types, so a missing or mistyped key
  is a build error.
- Clinic content (services, doctors, clinic name and address) is in `src/data/`, with both languages side by
  side (`{ en: "Dental Care", ar: "طب الأسنان" }`). The booking widget reuses these files.
- Only the groups that Client Components need (`Header`, `BookingForm`, `Error`) are sent to the browser;
  Server Components read the rest on the server.
- Booking errors are keys (`"datePast"`), not sentences. The Server Action doesn't need to know the language,
  and the form shows the message in the visitor's language.
- A test checks that both files have the same keys and placeholders, and that every booking error has a message.

**Right to left**

- `<html lang="ar" dir="rtl">` turns the whole page round. Styles use logical classes (`ps-5`, `text-start`,
  `start-4`) that follow the direction, so the same markup works for both languages.
- Arrows are flipped (`rtl:-scale-x-100`), and letter spacing is removed for Arabic (`rtl:tracking-normal`).
- Phone numbers, email addresses and code stay left to right (`dir="ltr"`, or Unicode isolate characters inside
  Arabic sentences), so "050 123 4567" never shows as "4567 123 050".
- Fonts: Geist on English pages and Cairo on Arabic pages (`globals.css`). Cairo isn't preloaded, so English
  pages never download it.

**Dates, times and plurals**

- `Intl` formats dates and times with fixed locales: `en-AE` ("Friday, 18 December 2026", "2:00 PM") and
  `ar-AE-u-nu-latn` ("الجمعة، 18 ديسمبر 2026", "2:00 م", with the Western digits used in the UAE).
- Plurals use ICU rules, which have six forms in Arabic: "سنة واحدة", "سنتان", "9 سنوات", "12 سنة".
- Language names ("الإنجليزية") come from `Intl.DisplayNames` and lists from `Intl.ListFormat`.

**SEO**

- Each page has a canonical address and `hreflang` links to its other language (`src/lib/seo.ts`).
- `sitemap.xml` lists every page with both languages; `robots.txt` keeps search engines out of `/staff` and
  `/api/`.
- JSON-LD and page titles are in the page's language.

**Static pages stay static**

next-intl reads the language from the `[locale]` root param (`next/root-params`), not from request headers. So
both languages are still prerendered at build time, and cached functions can use translations.

**What stays English:** the staff area (it has its own root layout, `app/staff/layout.tsx`), and the booking
widget, which partner sites embed in their own pages.

**Known limits**

- The Arabic texts were written for this demo. A real clinic would have a native speaker review them.
- A made-up address with a dot in it (`/old-page.html`) skips the Proxy, so it gets Next.js's plain 404 page
  (still status 404) instead of the styled one.

## Security

| Measure | Where | Why |
| --- | --- | --- |
| **Content Security Policy** | `src/lib/security-headers.ts`, applied in `next.config.ts` | Scripts, styles, images, fonts and connections may only come from this site. No plugins (`object-src 'none'`), no framing (`frame-ancestors 'none'`), no changing `<base>`, and forms can only post to this site. The one outside domain is the contact page map: `frame-src https://www.openstreetmap.org`. |
| **The map frame** | `src/app/[locale]/contact/page.tsx` | The map runs in a sandboxed `<iframe>` (scripts and new tabs only), so it can't touch our page. It loads lazily, only when it's near the screen. |
| **Why `'unsafe-inline'` for scripts** | same | The pages are prerendered once (static shell). Next.js puts small inline scripts in that HTML. A stricter nonce-based CSP needs a new nonce per request, which means rendering every page per request and giving up the static shell. For a public site with no third-party scripts, we keep static rendering and still block scripts from other domains. |
| **Zod `jitless` mode** | `src/lib/zod.ts` | Zod normally tests whether `eval` works. The CSP blocks it and the browser reports a violation, so that test is turned off. |
| **Other headers** | same | `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` (older browsers), a `Permissions-Policy` that turns off camera, microphone, location and payment, `Strict-Transport-Security`, and no `X-Powered-By`. |
| **Staff session cookie** | `src/lib/staff-session.ts`, `src/lib/staff-auth.ts` | Signed with HMAC-SHA256 (Web Crypto) and an expiry time, checked in constant time. `httpOnly` (scripts can't read it, so an XSS bug can't steal it), `SameSite=Strict` (not sent on requests from other sites: CSRF), `Secure` in production, and only sent to `/staff`. |
| **Proxy** (`src/proxy.ts`) | runs before every page (not the API or files) | For `/staff` pages, a quick early check that sends signed-out visitors to the sign-in page. For public pages it only picks the language. |
| **Server-side checks** | `requireStaff()` on the staff page, and inside `saveNotice` | Proxy is not the only lock. A Server Action is a public POST endpoint, so it checks the session itself; a matcher change can't silently open it. |
| **Secrets compared in constant time** | `src/lib/secure-compare.ts` | The staff password and the webhook secret are compared with `timingSafeEqual`, so response times don't reveal partly correct guesses. |
| **`server-only`** | data, auth and comparison modules | The build fails if a Client Component imports code that reads secrets or files. |
| **Validation on the server** | Zod schemas in every Server Action and the webhook | Nothing from the browser is trusted. |

Not included, because this is a demo: one shared staff password instead of personal accounts, and no limit on
sign-in attempts. A real clinic would add both.

## Testing

Jest and React Testing Library. `npm test` runs 124 tests:

- **Booking widget** (`widget/src/*.test.ts(x)`): only open times (afternoons on Fridays), the booking link, the
  `cedarline:continue` event, rendering inside a Shadow DOM with its CSS kept there, waiting until it is near the
  screen, picking up elements added later, and the design tokens matching the website.
- **Booking rules** (`src/lib/booking.test.ts`, `src/lib/slots.test.ts`): phone numbers, dates, Friday hours, the
  Dubai time zone, and which `?service=`, `?date=` and `?time=` values the booking page accepts.
- **Server Action** (`src/app/[locale]/book/actions.test.ts`): the rules are checked again on the server, and
  personal details are never logged.
- **Booking form** (`src/components/booking-form.test.tsx`): error messages, keyboard focus, Friday times, the
  confirmation, choices filled in from the widget, what happens when the request fails, and the Arabic version
  (labels, errors, "2:00 م", phone and email typed left to right).
- **Header** (`src/components/site-header.test.tsx`): the active link, the mobile menu (with its "Call us"
  button), the Contact link, and the link to the same page in the other language.
- **Contact links** (`src/lib/contact-links.test.ts`, `src/components/whatsapp-button.test.tsx`): `tel:` and
  `mailto:` links, the WhatsApp link and its typed-in message (English and Arabic), and the map and directions
  links.
- **Translations** (`src/i18n/messages.test.ts`): English and Arabic have the same keys and placeholders, phone
  examples stay left to right, and every booking error has a message.
- **Clinic notice** (`src/lib/notice*.test.ts`, `src/components/notice-form.test.tsx`,
  `src/components/clinic-notice.test.tsx`): the notice rules, saving and reading the file (a broken file means no
  notice, not a crash), the editor's live preview and messages, and the banner.
- **Staff Server Actions** (`src/app/staff/actions.test.ts`): wrong passwords, the session cookie settings, refusing
  callers without a session, `updateTag` after saving, and sign-out.
- **Webhook** (`src/app/api/revalidate/route.test.ts`): 401 without the secret, 400 for unknown tags, and
  `revalidateTag(tag, "max")` with the right secret.
- **Proxy** (`src/proxy.test.ts`): runs on pages but not the API or files; picks the language (rewrites,
  redirects, the saved choice, the browser's language); redirects signed-out staff visitors and lets signed-in
  staff through (using `next/experimental/testing/server`).
- **Sessions and headers** (`src/lib/staff-session.test.ts`, `src/lib/security-headers.test.ts`): expired, forged
  and malformed tokens are rejected; the CSP and headers are sent on every route.
- **Error page** (`src/app/[locale]/error.test.tsx`): "Try again", the error reference, the phone number as a
  call link, and the Arabic version.

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, type checks, tests and the build.

## Core Web Vitals

Measured on 7 December 2026 on the production build, running locally in Chrome with a 4x slower CPU and a slow
4G connection. Old and new versions were tested in turns; each number is the median of 7 runs. These are lab
results, not data from real visitors.

| Booking page | Before | After |
| --- | --- | --- |
| Form visible (all screen sizes) | 2.4–3.1 s | 1.1–1.3 s |
| LCP, 1024 px tablet | 3.2 s | 1.1 s |
| LCP, other screen sizes | 0.9–1.0 s | 1.1–1.2 s |
| CLS, worst screen size | 0.037 | 0.0001 |

- **Problem:** the form read `?service=` with `useSearchParams`, so it was missing from the HTML and only appeared
  after the JavaScript had loaded. The placeholder was also shorter than the form, so the content below it jumped.
- **Fix:** the page reads `searchParams` on the server and streams the form as HTML inside `<Suspense>`. The
  placeholder now has the same shape as the form. The fields stay disabled until the JavaScript is ready.
- **INP** (how fast the page reacts) was already good: about 80–130 ms for opening the menu, typing and submitting.
- **Lighthouse** (mobile): accessibility went from 96–97 to 100 on the pages with low-contrast buttons. SEO and
  best practices are 100.

## Tech stack

Next.js 16 (App Router, Cache Components, Partial Prefetching, Proxy) · React 19 · TypeScript · Tailwind CSS 4 ·
next-intl · Zod · styled-components · Webpack 5 · Web Crypto API · Jest · React Testing Library · GitHub Actions ·
lucide-react icons

## Project structure

```
messages/
  en.json, ar.json           Interface text in English and Arabic
src/
  app/
    [locale]/                Public pages, in English (/...) and Arabic (/ar/...)
      layout.tsx             Root layout: <html lang dir>, header, footer, clinic notice
      page.tsx               Home page
      services/page.tsx      All services
      services/[slug]/       One page per service (SSG)
      doctors/page.tsx       Doctors
      book/page.tsx          Booking page
      book/actions.ts        Server Action that validates and accepts a booking request
      contact/page.tsx       Contact: call, WhatsApp, email, directions, opening hours and the map
      partners/page.tsx      For Partners: embed code and a live preview of the widget
      error.tsx              Error page with "Try again"
      not-found.tsx          Custom 404 page in the page's language
    staff/                   Staff sign-in and the notice editor, with its own root layout (English only)
    api/revalidate/route.ts  Webhook that refreshes the cached notice
    global-error.tsx         Last-resort error page if a root layout fails
    global-not-found.tsx     404 for addresses that match no route
    sitemap.ts, robots.ts    sitemap.xml and robots.txt
    fonts.ts                 Geist (English) and Cairo (Arabic)
  i18n/                      next-intl setup: languages, routing, navigation, request config
  proxy.ts                   Picks the language for public pages; sends signed-out visitors away from staff pages
  components/                Reusable UI: header, footer, cards, booking form, notice banner and editor
  data/                      Clinic details, services, doctors (both languages), and the cached notice (notice.ts)
  components/whatsapp-button.tsx  The floating WhatsApp button
  components/phone-link.tsx  A phone number that starts a call when tapped
  lib/contact-links.ts       tel:, mailto:, WhatsApp, map and directions links
  lib/intl.ts                Dates, times, language names and lists for each language (Intl)
  lib/seo.ts                 Canonical and hreflang links
  lib/security-headers.ts    Content Security Policy and other security headers
  lib/staff-session.ts       Signed session tokens (Web Crypto)
  lib/staff-auth.ts          Staff sign-in and session checks (server only)
  lib/booking.ts             Booking rules (Zod schema) shared by the browser and the server
  lib/slots.ts               Opening rules (time slots, Fridays, 60-day window) shared with the widget
  lib/structured-data.ts     JSON-LD for the clinic, services and breadcrumbs
widget/
  src/index.ts               Script entry: finds the widget elements on the partner page
  src/mount.tsx              Renders the widget inside a Shadow DOM
  src/booking-widget.tsx     The widget (React)
  src/styles.ts              styled-components
  src/theme.ts               Design tokens
  demo.html                  A made-up partner page for trying the widget
  webpack.config.mjs         Webpack build -> public/widget/cedarline-widget.js
```

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the staff password and the two secrets
npm run dev          # http://localhost:3000 (builds the widget first); staff editor at /staff
npm run dev:widget   # widget dev server with the demo page: http://localhost:3001/demo.html
npm run build        # production build: the widget (Webpack), then the site (Next.js)
npm test             # all tests
npm run lint         # ESLint
npm run typecheck
```
