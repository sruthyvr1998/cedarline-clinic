# Cedarline Clinic — Healthcare Website

A personal project: a responsive, multi-page website for a fictional clinic in Dubai, with service listings,
doctor profiles and an online appointment booking form.

> Cedarline Clinic is not a real medical provider. All clinic details, doctors and prices are made up.

## Features

- **Pages:** Home, Services, a page for each service, Doctors, Book an Appointment, For Partners, and a custom
  404 page.
- **Embeddable booking widget** for partner websites, built with styled-components and bundled with Webpack.
  See [Booking widget](#booking-widget) below.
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
- **Accessibility:** labels on every field, errors linked with `aria-describedby`, a skip link,
  `aria-current` on the active menu link, and keyboard-friendly navigation.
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

## Testing

Jest and React Testing Library. `npm test` runs 55 tests:

- **Booking widget** (`widget/src/*.test.ts(x)`): only open times (afternoons on Fridays), the booking link, the
  `cedarline:continue` event, rendering inside a Shadow DOM with its CSS kept there, waiting until it is near the
  screen, picking up elements added later, and the design tokens matching the website.
- **Booking rules** (`src/lib/booking.test.ts`, `src/lib/slots.test.ts`): phone numbers, dates, Friday hours, the
  Dubai time zone, and which `?service=`, `?date=` and `?time=` values the booking page accepts.
- **Server Action** (`src/app/book/actions.test.ts`): the rules are checked again on the server, and personal details
  are never logged.
- **Booking form** (`src/components/booking-form.test.tsx`): error messages, keyboard focus, Friday times, the
  confirmation, choices filled in from the widget, and what happens when the request fails.
- **Header** (`src/components/site-header.test.tsx`): the active link and the mobile menu.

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

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod · styled-components · Webpack 5 · Jest ·
React Testing Library · GitHub Actions · lucide-react icons

## Project structure

```
src/
  app/
    page.tsx                 Home page
    services/page.tsx        All services
    services/[slug]/page.tsx One page per service (SSG)
    doctors/page.tsx         Doctors
    book/page.tsx            Booking page
    book/actions.ts          Server Action that validates and accepts a booking request
    partners/page.tsx        For Partners: embed code and a live preview of the widget
    not-found.tsx            Custom 404 page
  components/                Reusable UI: header, footer, cards, booking form
  data/                      Clinic details, services and doctors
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
npm run dev          # http://localhost:3000 (builds the widget first)
npm run dev:widget   # widget dev server with the demo page: http://localhost:3001/demo.html
npm run build        # production build: the widget (Webpack), then the site (Next.js)
npm test             # all tests
npm run lint         # ESLint
npm run typecheck
```
