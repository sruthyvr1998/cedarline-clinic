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
- **Booking confirmation email (optional):** the patient gets an email in their language with the reference,
  service, date and time, sent with Nodemailer through Gmail and protected by a Cloudflare Turnstile spam check.
  See [Booking confirmation email](#booking-confirmation-email).
- **Lead tracking and Google Analytics (optional):** each booking request records where the visitor came from
  (UTM tags, the referring website, the first page), and reception gets it by email. Google Analytics 4 counts
  visits, booking requests and taps on call, WhatsApp, email and directions, only after the visitor allows it in a
  cookie banner. See [Lead tracking and analytics](#lead-tracking-and-analytics).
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
| **Lead tracking** | The "Continue" link opens with `rel="noreferrer"`, so the Cedarline site can't see which website the visitor came from. The link carries UTM tags instead: `utm_source=<partner website>&utm_medium=partner-widget`, so each booking shows which partner sent it. |
| **No storage on partner sites** | The widget does not save anything in `localStorage` or cookies. A service choice can be personal health information, and it would be stored on someone else's website. |
| **Accessible** | Real radio buttons drawn as pills (keyboard and screen reader friendly), labels on every field, a live region that announces the chosen time, and "opens in a new tab" for screen readers. |
| **Responsive** | A CSS container query switches the time grid from three columns to two when the widget is placed in a narrow column, whatever the screen size. |

Size: about 253 KB minified, 82 KB compressed (gzip), mostly React and styled-components.

## Booking confirmation email

After a booking request, the patient gets an email at the address they typed, in the language of the page:

```
From:    Cedarline Clinic (demo)
Subject: Your appointment request at Cedarline Clinic – CC-5194D349

We've received your appointment request
Thank you. Our reception team will call you to confirm the time.

Reference   CC-5194D349
Service     Dental Care
Date        Monday, 14 December 2026
Time        10:00 AM

Need to change something? Call us on +971 4 000 0000.
Didn't ask for this? You can ignore this email: someone may have typed your address by mistake.
```

**How it works**

1. The booking form shows a Cloudflare Turnstile check (`src/components/turnstile-check.tsx`). It runs by itself
   for most visitors and gives the form a one-time token.
2. The Server Action (`src/app/[locale]/book/actions.ts`) checks the form with Zod, then sends the token to
   Cloudflare (`src/lib/turnstile.ts`). If the check fails, nothing is accepted and the form asks the visitor to
   try again.
3. The Server Action answers the visitor at once, and sends the email afterwards with `after()` from
   `next/server`, so the visitor never waits for Gmail.
4. Nodemailer sends the email through Gmail's SMTP server with an app password (`src/lib/confirmation-email.ts`).
   The email has a plain text and an HTML version (`src/lib/confirmation-email-content.ts`), with `lang` and
   `dir="rtl"` for Arabic.
5. If Gmail fails, the server logs the booking reference and the error code (`EAUTH`), never the email address.
6. Reception gets its own email with the request and where it came from: see
   [Lead tracking and analytics](#lead-tracking-and-analytics). Each email is tried even if the other fails.

**Design decisions**

| Decision | Why |
| --- | --- |
| **Nothing the visitor typed is in the email** | Anyone can type any address into the form. If the email repeated the name or notes, the form could be used to send strangers a message from the clinic. The email only has the reference and values from fixed lists (service, date, time) that the server has checked. |
| **All or nothing** | Emails are on only when all four settings are set: `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Without the spam check, a bot could make the clinic's Gmail send emails to any address. With any setting missing (as in GitHub Actions), bookings still work and no email is sent. |
| **The check fails closed** | A Turnstile token is used once, lasts 5 minutes and is at most 2,048 characters. If Cloudflare can't be reached in 10 seconds or answers anything but `success: true`, the booking is refused. |
| **Only the public key reaches the browser** | The booking page passes `TURNSTILE_SITE_KEY` to the form. The secret and the Gmail details stay in `server-only` modules. |
| **A demo Gmail account** | A new Gmail account made only for this project, never a personal one, with an app password (it needs 2-Step Verification). Gmail allows about 500 emails a day, which is plenty for a demo. |
| **Nothing is stored by the site** | No database and no files: a booking request only lives in the server log (without personal details) and in the emails. Gmail keeps a copy of each email it sends in the demo account's Sent folder, and the footer says so when emails are on. |
| **Accessible** | The email field says "We'll email you a confirmation" (`aria-describedby`), the check's messages are read out by screen readers, and the widget follows the page's language. On narrow screens it switches to its compact size. |

## Lead tracking and analytics

Two questions a clinic asks about its website: *where do our patients come from?* and *which pages and ads
work?* Lead tracking answers the first for each booking; Google Analytics answers the second for all visitors.

**Lead tracking: where each booking came from**

1. On the first page of a visit, `LeadSourceTracker` (in the root layout) works out where the visitor came from
   (`src/lib/lead-source.ts`):

   | The visit came from | source / medium |
   | --- | --- |
   | A link with UTM tags (an ad, a newsletter, an Instagram bio) | the tags, e.g. `instagram / social / winter-checkup` |
   | A Google Ads click without UTM tags (`?gclid=`) | `google / cpc` |
   | The booking widget on a partner's site | `pharmacy.example / partner-widget` |
   | A search engine or social network link | `google / organic`, `instagram / social` |
   | Any other website | its domain `/ referral` |
   | Nothing (typed in, a bookmark) | `(direct) / (none)` |

2. It is saved in `sessionStorage` (this tab only, gone when the tab closes, no cookie) with the first page of
   the visit. Moving around the site keeps it; a new ad click replaces it.
3. The booking form sends it with the request. The Server Action checks it with Zod (short values, no line
   breaks, no `<` or `>`): a missing or broken value never stops a booking, it is just "unknown".
4. The server log shows it: `[booking] CC-7795CD96 dental-care 2026-12-14 10:00 from instagram / social / winter-checkup`.
5. With emails on, reception gets an email (in English, like the staff area):

```
Subject: New booking request CC-7795CD96 from instagram / social / winter-checkup

New booking request

Reference: CC-7795CD96
Service: Dental Care
Date: Monday, 14 December 2026
Time: 10:00 AM
Page language: English

Where it came from
Source: instagram
Medium: social
Campaign: winter-checkup
First page: /
Came from: –
```

The clinic's email has no name, phone, email address or notes, on purpose: this is a public demo, so the site
doesn't collect personal details. A real clinic would see them in its booking system.

**Google Analytics 4, only with permission**

Switched on by one setting, `NEXT_PUBLIC_GA_MEASUREMENT_ID`. Without it there is no banner, no script and no
Google domain in the CSP.

| | |
| --- | --- |
| **Cookie banner** | Nothing from Google loads until the visitor clicks "Allow analytics". "No, thanks" is the same size, side by side. The choice is kept in `localStorage`; "Cookie settings" in the footer opens the banner again (focus moves to it, then back). English and Arabic, and it follows a choice made in another tab. |
| **Saying no later** | Analytics stops (`consent update: denied`) and Google's `_ga` cookies are removed. |
| **Ads features off** | Consent Mode: `ad_storage`, `ad_user_data` and `ad_personalization` are denied; Google Signals and ad personalisation are off. |
| **Events** | Page views (GA4's enhanced measurement also counts moves between pages without a reload). `generate_lead` when a booking request is accepted, with `lead_source`. `contact` with `method` (`phone`, `whatsapp`, `email`, `directions`) when one of those links is tapped: one click listener for the whole page (`src/components/analytics.tsx`). In GA, mark `generate_lead` and `contact` as key events. |
| **No personal or health details** | Events never include names, contact details or the service: a service choice can be health information. |
| **CSP** | Google's domains are added only when the setting is on, exactly as Google's CSP guide lists them for GA4 without ads features. |

Checked in headless Edge on the production build: no request to Google before a choice; after "Allow
analytics", Google's script and page views load with no CSP errors, and a phone tap and a booking send
`contact` and `generate_lead`; after "No, thanks", nothing loads and no `_ga` cookie is set.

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
| **Content Security Policy** | `src/lib/security-headers.ts`, applied in `next.config.ts` | Scripts, styles, images, fonts and connections may only come from this site. No plugins (`object-src 'none'`), no framing (`frame-ancestors 'none'`), no changing `<base>`, and forms can only post to this site. The outside domains are the contact page map (`frame-src https://www.openstreetmap.org`) and the Turnstile spam check (`script-src` and `frame-src https://challenges.cloudflare.com`). Google Analytics' domains are added only when analytics is switched on. |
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
| **Analytics only with consent** | `src/components/analytics.tsx`, `src/lib/analytics.ts` | Google's script loads only after "Allow analytics"; ads features are off; no personal or health details are sent. See [Lead tracking and analytics](#lead-tracking-and-analytics). |
| **Lead source checked on the server** | `src/lib/lead-source.ts` | It comes from the address bar, so the Server Action validates it like any input, and the clinic's email escapes it. |
| **Spam check before email** | `src/lib/turnstile.ts`, `src/app/[locale]/book/actions.ts` | Cloudflare Turnstile is checked on the server before a booking that sends an email is accepted. It fails closed. |
| **The email can't carry a message** | `src/lib/confirmation-email-content.ts` | Nothing the visitor typed goes into the email, and every value is HTML-escaped. See [Booking confirmation email](#booking-confirmation-email). |

Not included, because this is a demo: one shared staff password instead of personal accounts, and no limit on
sign-in attempts. A real clinic would add both.

## Testing

Jest and React Testing Library. `npm test` runs 204 tests:

- **Booking widget** (`widget/src/*.test.ts(x)`): only open times (afternoons on Fridays), the booking link (with
  the partner's website as UTM tags), the
  `cedarline:continue` event, rendering inside a Shadow DOM with its CSS kept there, waiting until it is near the
  screen, picking up elements added later, and the design tokens matching the website.
- **Booking rules** (`src/lib/booking.test.ts`, `src/lib/slots.test.ts`): phone numbers, dates, Friday hours, the
  Dubai time zone, and which `?service=`, `?date=` and `?time=` values the booking page accepts.
- **Server Action** (`src/app/[locale]/book/actions.test.ts`): the rules are checked again on the server,
  personal details are never logged, the spam check runs only after the form is valid, a failed check refuses
  the booking, the email is sent after the answer (in Arabic from an Arabic page), a Gmail failure is logged
  without the address, the clinic's email gets the lead source and nothing personal, each email is tried even if
  the other fails, and a missing or broken lead source never stops a booking.
- **Booking form** (`src/components/booking-form.test.tsx`): error messages, keyboard focus, Friday times, the
  confirmation, choices filled in from the widget, what happens when the request fails, the Arabic version
  (labels, errors, "2:00 م", phone and email typed left to right), and, with emails on: the email hint, waiting
  for the spam check, a failed check, a fresh token after an error, and "A confirmation email is on its way";
  the lead source goes with the request, and `generate_lead` is sent only with permission.
- **Confirmation email** (`src/lib/confirmation-email*.test.ts`, `src/lib/turnstile.test.ts`): the email in
  English and Arabic, HTML escaping, no typed-in text, the all-or-nothing settings, the Gmail sender, and the
  Turnstile check (missing, too long, refused, network errors); the clinic's email (`src/lib/clinic-notification-content.test.ts`);
  and on Vercel, emails stay off with Cloudflare's test keys.
- **Site address** (`src/data/clinic.test.ts`): the live Vercel domain, a custom domain, or the placeholder.
- **Lead tracking** (`src/lib/lead-source.test.ts`): UTM tags, Google Ads clicks, search engines, social networks,
  other websites and direct visits; unsafe values dropped; which visit wins in `sessionStorage`; blocked storage.
- **Analytics** (`src/lib/analytics.test.ts`, `src/components/analytics.test.tsx`): nothing from Google before a
  choice; "Allow analytics" loads the script with ads features off; "No, thanks" loads nothing and removes the
  cookies; "Cookie settings" and focus; a choice made in another tab; contact taps counted only with permission;
  the Arabic banner; and contact links recognised from the site's own link builders.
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
next-intl · Zod · styled-components · Webpack 5 · Nodemailer · Cloudflare Turnstile · Google Analytics 4 · Web Crypto API · Jest ·
React Testing Library · GitHub Actions · lucide-react icons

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
      book/actions.ts        Server Action: validates a booking, checks Turnstile, sends the email after answering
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
  components/turnstile-check.tsx  The Cloudflare Turnstile spam check on the booking form
  lib/turnstile.ts           Checks a Turnstile token with Cloudflare (server only)
  lib/confirmation-email.ts  Email settings and sending through Gmail with Nodemailer (server only)
  lib/confirmation-email-content.ts  The email's subject, plain text and HTML in both languages
  lib/clinic-notification-content.ts  Reception's email: the request and where it came from
  lib/lead-source.ts         Lead tracking: UTM tags, referrer and first page, checked with Zod
  components/lead-source-tracker.tsx  Notes where the visit came from (root layout)
  lib/analytics.ts           Consent choice, Google's tag (gtag.js) and events
  lib/analytics-config.ts    The GA4 measurement ID setting (also used for the CSP)
  components/analytics.tsx   Google Analytics and the cookie banner
  components/cookie-settings-button.tsx  "Cookie settings" in the footer
  lib/contact-links.ts       tel:, mailto:, WhatsApp, map and directions links
  lib/intl.ts                Dates, times, language names and lists for each language (Intl)
  lib/seo.ts                 Canonical and hreflang links
  lib/security-headers.ts    Content Security Policy and other security headers
  lib/staff-session.ts       Signed session tokens (Web Crypto)
  lib/staff-auth.ts          Staff sign-in and session checks (server only)
  lib/booking.ts             Booking rules (Zod schema) shared by the browser and the server
  lib/slots.ts               Opening rules (time slots, Fridays, 60-day window) shared with the widget
  lib/structured-data.ts     JSON-LD for the clinic, services and breadcrumbs
vercel.json                  Vercel build command (widget first, then the site)
widget/
  src/index.ts               Script entry: finds the widget elements on the partner page
  src/mount.tsx              Renders the widget inside a Shadow DOM
  src/booking-widget.tsx     The widget (React)
  src/styles.ts              styled-components
  src/theme.ts               Design tokens
  demo.html                  A made-up partner page for trying the widget
  webpack.config.mjs         Webpack build -> public/widget/cedarline-widget.js
```

## Deployment (Vercel)

The site runs on Vercel's free Hobby plan, connected to this GitHub repository: every push to `main` is built
and published, and every pull request gets its own preview link. `vercel.json` makes Vercel run
`npm run build`, which builds the booking widget (Webpack) before the site (Next.js).

**What works on the live site, and what is switched off**

| Feature | Live | Why |
| --- | --- | --- |
| All pages, both languages, booking form, widget, map, WhatsApp, click-to-call | On | No settings needed. |
| Canonical links, hreflang, sitemap, JSON-LD | On | The site's address comes from Vercel (`VERCEL_PROJECT_PRODUCTION_URL`), see `siteUrl()` in `src/data/clinic.ts`. |
| Booking emails | Off until set up | Needs the demo Gmail **and real Turnstile keys** (a free Cloudflare account). Cloudflare's test keys always pass, so on Vercel the code refuses them and keeps emails off. |
| Google Analytics | Off until set up | Needs a GA4 measurement ID. It's read at build time, so redeploy after adding it. |
| Staff notice editor and webhook | Off | Vercel's file system is read-only, so the notice's JSON file can't be saved there. Without `STAFF_PASSWORD` and the secrets, sign-in says "not set up on this server" and the webhook answers 503. A real clinic would keep the notice in a database or CMS. |

**Settings on Vercel** (Project → Settings → Environment Variables)

| Variable | When |
| --- | --- |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | To turn on booking emails (with the two below). |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Real keys from Cloudflare → Turnstile → Add widget, with the live domain as hostname. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | To turn on Google Analytics, then redeploy. |
| `NEXT_PUBLIC_SITE_URL` | Only for a custom domain. |

Vercel adds `X-Robots-Tag: noindex` to preview links, so only the live site is indexed.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the staff password and the two secrets (optional: demo Gmail, GA4 ID)
npm run dev          # http://localhost:3000 (builds the widget first); staff editor at /staff
npm run dev:widget   # widget dev server with the demo page: http://localhost:3001/demo.html
npm run build        # production build: the widget (Webpack), then the site (Next.js)
npm test             # all tests
npm run lint         # ESLint
npm run typecheck
```
