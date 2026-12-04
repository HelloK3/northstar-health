# Northstar Health

**Live site: [northstar-health.vercel.app](https://northstar-health.vercel.app/)** · **[Read the case study](https://northstar-health.vercel.app/case-study)**

![The Northstar Health homepage](src/app/case-study/images/home.png)

A fictional healthcare provider web app, built as a front-end portfolio project. Patients can search for doctors, filter by specialty, location and language, read provider profiles, book an appointment through an accessible four-step flow, browse locations, and sign in to a demo patient portal to reschedule or cancel. It has light and dark themes.

![Booking an appointment, from choosing a visit type to the confirmation page](src/app/case-study/images/booking-flow.gif)

<p>
  <img src="src/app/case-study/images/search.png" alt="Provider search with filters" width="49%">
  <img src="src/app/case-study/images/booking-errors.png" alt="Booking form with an accessible error summary" width="49%">
</p>
<p>
  <img src="src/app/case-study/images/dashboard.png" alt="Patient portal with a dialog confirming an appointment cancellation" width="49%">
  <img src="src/app/case-study/images/home-dark.png" alt="Homepage in dark mode" width="49%">
</p>
<p>
  <img src="src/app/case-study/images/mobile-home.png" alt="Homepage on a phone" width="24%">
  <img src="src/app/case-study/images/mobile-booking.png" alt="Choosing a time on a phone" width="24%">
</p>

> **Everything here is fictional.** Providers, locations, phone numbers (555-01xx) and insurance plans are invented. No real patient data is collected or stored.

## Tech stack

| Tool | Why |
| --- | --- |
| **Next.js 16 (App Router)** | File-based routing, Server Components, static pre-rendering and API routes in one framework. |
| **React 19** | Component model for the UI. |
| **TypeScript** | Types catch mistakes (like misspelled data fields) before the code runs. |
| **Tailwind CSS v4** | Utility classes driven by design tokens defined once in `globals.css`. |
| **lucide-react** | Consistent, accessible SVG icons. |

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (also type-checks)
npm run lint
```

## Testing

```bash
npm test            # unit + component tests (Vitest + Testing Library)
npm run test:watch  # same, re-running on every save
npm run test:e2e    # end-to-end + accessibility tests (Playwright + axe)
npm run screenshots # re-capture the README and case study images (server must be running on port 3100)
```

| Layer | Tools | What it covers |
| --- | --- | --- |
| **Unit** | Vitest | Search filtering and sorting, availability generation, form validation, date formatting |
| **API** | Vitest | Booking, rescheduling and canceling endpoints: 200, 201, 204, 400, 404, 409, 422 |
| **Component** | Testing Library | Accessible fields, the search sidebar → URL, the whole booking flow with a mocked API (focus management, error summary, retry, slot-taken recovery), rescheduling, the cancel dialog and the theme toggle |
| **End-to-end** | Playwright | Real browser, desktop and phone sizes: booking from profile to portal, rescheduling and canceling, search filters, skip link, mobile menu, theme toggle |
| **Accessibility** | axe-core | Every main page, the portal and the cancel dialog scanned against WCAG 2.2 A/AA rules, in light and dark themes |
| **Layout** | Playwright | No page or booking step scrolls sideways on a phone (WCAG 1.4.10 Reflow), and the desktop header fits at 1024px |

GitHub Actions runs everything on every push (`.github/workflows/ci.yml`).

**Bugs the tests caught and that were fixed:**
- The secondary gray (`ink-500`) was 4.38:1 contrast, just under the AA minimum of 4.5:1. Darkened to 5.2:1.
- The provider "Education" list nested its `<dt>`/`<dd>` pairs incorrectly, so screen readers couldn't read it as a definition list.
- On phones, the booking calendar made the page 913px wide on a 412px screen, because `<fieldset>` defaults to `min-width: min-content`.
- The error summary was focused with `requestAnimationFrame`, which isn't guaranteed to run after React renders. It now uses an effect.
- A sideways-scrolling table couldn't be reached with the keyboard. It's now a focusable, labeled region.
- Links with hidden context were announced as one run-together word ("Detailsfor Tuesday…"), because the space was inside the visually hidden text.

Capturing the screenshots also exposed two visual bugs, now fixed and guarded: hovering the selected time slot turned its white text unreadable, and the desktop header overflowed at 1024px. Checking contrast for dark mode found that form field borders were 2.1:1 in light mode, under the 3:1 that WCAG 1.4.11 asks for; they're now 3.2:1.

## Performance

[Lighthouse](https://developer.chrome.com/docs/lighthouse) 13.7 scores for the live site, run with mobile throttling (December 2026):

| Page | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| Homepage | 100 | 100 | 100 | 100 |
| Provider search | 100 | 100 | 100 | 100 |
| Booking flow | 100 | 100 | 100 | 100 |

Largest Contentful Paint is about 1 second and layout shift is 0. Every other main page also scores 100 in a local production build. The main reasons: pages are pre-rendered HTML, only interactive parts ship JavaScript, fonts are self-hosted by `next/font`, and images go through `next/image` with fixed dimensions.

## Pages

| Route | What it shows |
| --- | --- |
| `/` | Homepage: hero search, specialties, how it works, featured providers, locations |
| `/providers` | Search with filters and sorting, stored in the URL (shareable, back button works) |
| `/providers/[id]` | Provider profile (16 pre-built static pages) |
| `/providers/[id]/book` | Four-step booking flow |
| `/appointments/confirmation` | Booking confirmation |
| `/appointments/reschedule` | Pick a new time for an existing appointment |
| `/locations`, `/locations/[id]` | Facilities with hours, services, providers and an illustrated map |
| `/portal`, `/portal/dashboard` | Demo patient portal (simulated sign-in): upcoming appointments with reschedule and cancel |
| `/design-system` | Living style guide that renders the real components |
| `/case-study` | Portfolio write-up: the problem, design decisions, accessibility and testing |
| `/api/...` | JSON endpoints: providers, availability, appointments (POST, PATCH, DELETE), locations |

## Project structure

```
src/
  app/            Routes. Each folder is a URL; page.tsx is the page, route.ts is an API endpoint
  components/
    ui/           Design-system components: Button, fields, Card, Badge, Alert, Skeleton...
    layout/       Header, footer, logo
    search/       Search filters and results
    booking/      Booking flow and confirmation
    portal/       Portal sign-in and dashboard
  data/           Fictional providers, locations, specialties
  lib/            Logic: search, availability, validation, formatting, browser storage
```

## Decision log

Short notes on *why* things are built this way. Useful in interviews.

1. **Server Components by default, Client Components only where needed.** Most pages are plain HTML generated at build time. Only interactive pieces (`"use client"`) ship JavaScript: the mobile menu, search filters, booking flow and portal.
2. **Search state lives in the URL.** `/providers?specialty=cardiology&telehealth=1` can be bookmarked and shared, works with the back button, and renders on the server. The filter form is a real `<form method="get">`, so it still works without JavaScript.
3. **Real loading states via Suspense and simulated latency.** The data is local, so `lib/latency.ts` adds a short delay to make loading skeletons actually appear. Search results use a keyed `<Suspense>` so each new search shows the skeleton.
4. **Mock API instead of a database.** `app/api/*` route handlers behave like a real backend: they validate input, return proper status codes (201, 400, 404, 409, 422) and never trust the browser. Availability is generated deterministically, so the server can verify that a requested slot was really offered.
5. **Validation shared by client and server** (`lib/validation.ts`). The browser gives instant feedback, and the server re-checks because requests can be tampered with.
6. **Accessibility target: WCAG 2.2 AA.** Visible labels, `aria-describedby` hints and errors, an error summary with links to fields, radio inputs styled as cards (so keyboard arrows work), focus moved to the heading on each booking step, skip link, a visible focus ring, ≥40px targets, color contrast checked against AA and `prefers-reduced-motion` respected.
7. **Custom components on native HTML instead of a UI kit.** This shows component design skills, and native elements are accessible without extra code.
8. **Design tokens in one place.** `globals.css` defines color, type, radius and shadow tokens. `/design-system` shows them live.
9. **No real authentication.** The portal is a clearly labeled simulation that uses localStorage. Real health-data auth needs a secure backend and HIPAA-grade safeguards, which are outside the scope of a front-end portfolio project.
10. **Static pre-rendering.** `generateStaticParams` builds all provider and location pages at deploy time, so they load instantly from a CDN.
11. **Dark mode swaps token values, not class names.** The dark theme redefines the same color tokens under `[data-theme="dark"]`, so most components needed no changes. A few semantic tokens (`surface`, `accent`) replaced raw colors that had to mean different things in each theme. An inline script in `<head>` applies the saved or system theme before the first paint, so there's no white flash.
12. **Native `<dialog>` for confirmations.** `showModal()` gives focus trapping, Escape to close and an inert background for free, with no dialog library.
13. **One picker for booking and rescheduling.** The day and time picker (`components/booking/slot-picker.tsx`) and its data hook are shared, so a fix in one flow fixes both.

## Possible next steps

- Usability testing with patients, including screen reader and magnifier users
- Real authentication and storage (a secure backend with HIPAA-grade safeguards)
