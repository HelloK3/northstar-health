import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card, Container } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

// Static imports let Next.js read each image's size (no layout shift) and serve optimized versions.
import bookingErrors from "./images/booking-errors.png";
import bookingFlow from "./images/booking-flow.gif";
import bookingTimeDark from "./images/booking-time-dark.png";
import bookingTime from "./images/booking-time.png";
import dashboard from "./images/dashboard.png";
import designSystem from "./images/design-system.png";
import homeDark from "./images/home-dark.png";
import home from "./images/home.png";
import mobileBooking from "./images/mobile-booking.png";
import mobileHome from "./images/mobile-home.png";
import search from "./images/search.png";

export const metadata: Metadata = {
  title: "Case study",
  description:
    "How Northstar Health was designed and built: the problem, the design system, the booking flow, accessibility and testing.",
};

/*
 * CASE STUDY (route: /case-study)
 * A portfolio write-up for reviewers: the problem, the design decisions and
 * the engineering behind them. Plain Server Component, no client JavaScript.
 */

const REPO = "https://github.com/HelloK3/northstar-health";

const facts = [
  { label: "Role", value: "Product design and front-end development" },
  { label: "Stack", value: "Next.js 16, React 19, TypeScript, Tailwind CSS v4" },
  { label: "Quality", value: "WCAG 2.2 AA, 173 automated tests, CI on every push" },
];

const stats = [
  { value: "4", label: "step booking flow, with recovery from every error" },
  { value: "0", label: "axe accessibility violations on every main page, in light and dark" },
  { value: "173", label: "automated tests: unit, component, API and browser" },
  { value: "100", label: "Lighthouse score in all four categories on the live site" },
];

const sections = [
  { id: "problem", label: "The problem" },
  { id: "design-system", label: "Design system" },
  { id: "search", label: "Search" },
  { id: "booking", label: "Booking flow" },
  { id: "manage", label: "Managing visits" },
  { id: "mobile", label: "Mobile" },
  { id: "dark-mode", label: "Dark mode" },
  { id: "accessibility", label: "Accessibility" },
  { id: "engineering", label: "Engineering" },
  { id: "next", label: "What's next" },
];

export default function CaseStudyPage() {
  return (
    <>
      <PageHeader
        title="Case study: Northstar Health"
        description="Designing and building a calm, accessible way to find a doctor and book care, from design tokens to tested production code."
        crumbs={[{ href: "/", label: "Home" }, { label: "Case study" }]}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href={REPO} target="_blank" rel="noreferrer">
            View the code on GitHub <ArrowUpRight aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </ButtonLink>
          <ButtonLink href="/providers/amara-okafor/book" variant="secondary">
            Try the booking flow
          </ButtonLink>
        </div>
      </PageHeader>

      <Container className="py-12">
        <dl className="grid gap-6 border-b border-ink-100 pb-10 md:grid-cols-3">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-sm font-semibold tracking-wide text-accent uppercase">{f.label}</dt>
              <dd className="mt-1 text-ink-800">{f.value}</dd>
            </div>
          ))}
        </dl>

        <Figure
          src={home}
          alt="The Northstar Health homepage: a deep blue hero with the headline and a search field, followed by specialties."
          caption="The homepage leads with one task: search for care."
          eager
          className="mt-10"
        />

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <li key={s.label}>
              <Card className="h-full p-5">
                <p className="font-display text-4xl font-semibold text-accent-strong">{s.value}</p>
                <p className="mt-1 text-sm text-ink-600">{s.label}</p>
              </Card>
            </li>
          ))}
        </ul>

        <div className="mt-16 lg:grid lg:grid-cols-[12rem_1fr] lg:gap-12">
          <nav aria-label="Case study sections" className="hidden lg:block">
            <ol className="sticky top-24 space-y-2 border-l border-ink-200 text-sm">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px block border-l-2 border-transparent py-1 pl-4 text-ink-600 hover:border-brand-500 hover:text-ink-900"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 space-y-20">
            <Section id="problem" eyebrow="01" title="The problem">
              <p>
                Booking a doctor is stressful even when nothing is wrong. People often have to call during business
                hours, wait on hold, and only then find out whether a provider takes their insurance or new patients.
                Many health system websites make this worse with dense pages, unclear next steps and forms that
                don&apos;t work with a keyboard or screen reader.
              </p>
              <p>Northstar is a fictional health system. The goals for its website were:</p>
              <CheckList
                items={[
                  "Find the right provider in seconds, filtering by what actually matters: specialty, location, language, new patients and video visits.",
                  "Book without a phone call, in a few short steps, on any screen size.",
                  "Never leave anyone stuck: every loading, empty and error state is designed, and every error explains how to fix it.",
                  "Work for everyone, with WCAG 2.2 AA as the minimum.",
                ]}
              />
            </Section>

            <Section id="design-system" eyebrow="02" title="Design system first">
              <p>
                Before building pages, the visual language was defined as design tokens: colors, type, radius and
                shadows, written once in <Code>globals.css</Code>. Tailwind turns each token into a utility class, the
                same way Figma styles feed a design file. Every text and background pair was chosen to meet AA
                contrast.
              </p>
              <p>
                Components (buttons, fields, cards, badges, alerts and skeletons) are built on native HTML elements,
                so they&apos;re accessible by default. The{" "}
                <a href="/design-system" className="font-semibold text-accent-strong underline">
                  living style guide
                </a>{" "}
                renders the real production components, so it can never drift out of date.
              </p>
              <Figure
                src={designSystem}
                alt="The design system page showing three design principles and the brand and neutral color palettes."
                caption="Three principles guide every decision: calm and clear, accessible by default, trust through honesty."
              />
            </Section>

            <Section id="search" eyebrow="03" title="Search that respects the URL">
              <p>
                Every filter is stored in the address bar, for example{" "}
                <Code>/providers?specialty=primary-care&amp;telehealth=1</Code>. That means results can be
                bookmarked and shared, the back button works as expected, and the server renders the results, so
                they appear fast. The filters are a real HTML form, so search still works if JavaScript fails to load.
              </p>
              <p>
                Dropdowns and checkboxes apply instantly. A loading skeleton shows during each update, and an empty
                state suggests how to widen the search instead of showing a blank page.
              </p>
              <Figure
                src={search}
                alt="The Find a doctor page filtered to Primary Care providers who offer video visits, showing two provider cards."
                caption="Filters on the left, results on the right. Each card answers the key questions at a glance."
              />
            </Section>

            <Section id="booking" eyebrow="04" title="A booking flow that can't strand you">
              <p>
                Booking is split into four short steps: visit type, date and time, patient details and review. Each
                step asks one kind of question, and a summary card keeps earlier choices visible.
              </p>
              <Figure
                src={bookingFlow}
                alt="Animation of the full booking flow: choosing a new patient visit, picking a time, filling in patient details, reviewing and confirming."
                caption="The whole journey, from visit type to confirmation, in under a minute."
                unoptimized
              />
              <h3 className="font-display text-xl font-semibold text-ink-900">Decisions that matter</h3>
              <CheckList
                items={[
                  "Days and times are real radio buttons styled as cards, so arrow keys, screen readers and validation all work without extra code.",
                  "When a step changes, focus moves to its heading, so screen reader users hear where they are.",
                  "Invalid forms get an error summary at the top with a link to each field, plus a specific message next to each field.",
                  "Validation code is shared by the browser and the server. The browser gives instant feedback, and the server re-checks every request because requests can be tampered with.",
                  "If someone else takes the time slot first, the server returns a 409 conflict and the flow sends the patient back to pick a new time instead of failing.",
                ]}
              />
              <div className="grid gap-6 md:grid-cols-2">
                <Figure
                  src={bookingTime}
                  alt="Step 2 of booking: a scrollable row of days with full days marked, and available times for Tuesday."
                  caption="Full days are shown, not hidden, so patients understand why they can't pick them."
                />
                <Figure
                  src={bookingErrors}
                  alt="Step 3 of booking with an error summary listing six problems, each linking to its field."
                  caption="The error summary receives focus and links to each field that needs fixing."
                />
              </div>
            </Section>

            <Section id="manage" eyebrow="05" title="Plans change: rescheduling and canceling">
              <p>
                From the patient portal, each appointment can be rescheduled or canceled. Rescheduling reuses the same
                day and time picker as booking, so there&apos;s one component to maintain, and it marks the current
                time so patients don&apos;t pick it by mistake. The appointment stays booked until the new time is
                confirmed by the server.
              </p>
              <CheckList
                items={[
                  "Canceling asks first, in a native <dialog>: the browser keeps focus inside it, closes it with Escape and hides the page behind it from screen readers.",
                  "The safe choice, Keep appointment, has focus first, so pressing Enter can't cancel by accident.",
                  "The API uses the right HTTP verbs: PATCH to change the time (with the same 409 conflict check as booking) and DELETE to cancel (204 No Content).",
                  "After either action, a confirmation message receives focus, so screen reader users hear what happened and keyboard users aren't left on a button that no longer exists.",
                ]}
              />
              <Figure
                src={dashboard}
                alt="The patient portal with two upcoming appointments and a dialog asking: Cancel this appointment? with Keep appointment and Cancel appointment buttons."
                caption="Canceling is a two-step action with a clear, safe default."
              />
            </Section>

            <Section id="mobile" eyebrow="06" title="Designed for phones, too">
              <p>
                Most people book care on a phone. Layouts collapse to a single column, the day picker scrolls sideways
                inside its own row, buttons span the full width, and every touch target is at least 40px.
              </p>
              <div className="grid grid-cols-2 gap-4 sm:gap-8 md:mx-auto md:max-w-xl">
                <Figure
                  src={mobileHome}
                  alt="The homepage on a phone, with the hero headline and search field stacked."
                  caption="Homepage"
                  phone
                />
                <Figure
                  src={mobileBooking}
                  alt="The date and time step on a phone, with a sideways-scrolling row of days and a full-width Continue button."
                  caption="Choosing a time"
                  phone
                />
              </div>
            </Section>

            <Section id="dark-mode" eyebrow="07" title="Dark mode from the same tokens">
              <p>
                Because every color is a token, dark mode didn&apos;t mean restyling components. The dark theme gives
                the same token names new values: neutrals flip, tints deepen, and text colors lighten, all chosen to
                keep AA contrast. A few semantic tokens, like <Code>surface</Code> and <Code>accent</Code>, replaced
                raw colors where one value couldn&apos;t work in both themes.
              </p>
              <p>
                The site follows the operating system&apos;s setting until the visitor picks a theme with the header
                button. A tiny inline script applies the saved theme before the first paint, so dark mode never
                flashes white. The accessibility scans run on every page in both themes.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <Figure
                  src={homeDark}
                  alt="The homepage in dark mode: dark surfaces with light text and the same blue brand colors."
                  caption="The homepage in dark mode."
                />
                <Figure
                  src={bookingTimeDark}
                  alt="The date and time booking step in dark mode, with the selected day and time highlighted in blue."
                  caption="Selected states stay clear on a dark surface."
                />
              </div>
            </Section>

            <Section id="accessibility" eyebrow="08" title="Accessibility, built in and checked">
              <p>The target is WCAG 2.2 AA. In practice, that meant:</p>
              <CheckList
                items={[
                  "A skip link, landmarks and a logical heading order on every page.",
                  "Visible labels on every field, with hints and errors connected by aria-describedby.",
                  "A strong, consistent focus ring for keyboard users.",
                  "Text contrast of at least 4.5:1, checked automatically.",
                  "Motion reduced for people who ask their operating system for less.",
                ]}
              />
              <p>
                Automated scans with axe-core run on every main page at desktop and phone sizes. They found three real
                issues, now fixed: a secondary gray at 4.38:1 (just under the 4.5:1 minimum), a definition list that
                screen readers couldn&apos;t interpret, and a sideways-scrolling table that keyboard users couldn&apos;t
                reach. Component tests caught a subtler one: links like &ldquo;Details&rdquo; with extra hidden context
                were announced as one run-together word (&ldquo;Detailsfor Tuesday&rdquo;) because the space sat inside
                the hidden text.
              </p>
            </Section>

            <Section id="engineering" eyebrow="09" title="Engineering for confidence">
              <p>
                Pages are Server Components by default, so most of the site ships as plain HTML with no JavaScript.
                Only interactive parts (the mobile menu, search filters, booking flow and portal) run in the browser.
                Provider and location pages are pre-built at deploy time, so they load instantly. The live site scores
                100 in all four Lighthouse categories (performance, accessibility, best practices and SEO) on mobile,
                with the largest content painted in about one second and zero layout shift.
              </p>
              <p>
                A mock API behaves like a real backend: it validates input and returns proper status codes. Its
                availability is generated deterministically, so the server can check that a requested time was really
                offered.
              </p>
              {/* Focusable so keyboard users can scroll the table sideways on small screens */}
              <div className="overflow-x-auto rounded-control" tabIndex={0} role="region" aria-label="Automated tests by layer">

                <table className="w-full min-w-[32rem] text-left text-sm">
                  <caption className="sr-only">Automated tests by layer</caption>
                  <thead className="border-b border-ink-200 text-ink-800">
                    <tr>
                      <th scope="col" className="py-2 pr-4 font-semibold">Layer</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Tools</th>
                      <th scope="col" className="py-2 font-semibold">What it proves</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100 text-ink-700">
                    {[
                      ["Unit and API", "Vitest", "Search, availability, validation and every booking API status code"],
                      ["Component", "Testing Library", "The booking flow's focus management, errors, retry and slot-taken recovery"],
                      ["End-to-end", "Playwright", "Real browsers at desktop and phone sizes, booking from profile to portal"],
                      ["Accessibility", "axe-core", "No WCAG 2.2 A/AA violations on any main page"],
                    ].map(([layer, tools, what]) => (
                      <tr key={layer}>
                        <th scope="row" className="py-3 pr-4 font-medium text-ink-900">{layer}</th>
                        <td className="py-3 pr-4">{tools}</td>
                        <td className="py-3">{what}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                GitHub Actions runs everything on every push. The phone tests found the most surprising bug: the
                booking page was 913px wide on a 412px screen, because browsers give <Code>&lt;fieldset&gt;</Code> a
                minimum width equal to its content. A one-line CSS fix solved it, and a test now guards against it.
              </p>
            </Section>

            <Section id="next" eyebrow="10" title="What's next">
              <CheckList
                items={[
                  "Usability testing with real patients, including people who use screen readers and screen magnifiers.",
                  "Real authentication and storage. Health data needs a secure backend with HIPAA-grade safeguards, which is outside the scope of a front-end demo.",
                ]}
              />
              <div className="flex flex-wrap gap-3 pt-2">
                <ButtonLink href="/providers">Explore the site</ButtonLink>
                <ButtonLink href={REPO} target="_blank" rel="noreferrer" variant="secondary">
                  Read the code <ArrowUpRight aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </ButtonLink>
              </div>
            </Section>
          </div>
        </div>
      </Container>
    </>
  );
}

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 space-y-5 text-lg leading-relaxed text-ink-700">
      <p className="text-sm font-semibold tracking-wide text-accent">{eyebrow}</p>
      <h2 id={`${id}-title`} className="-mt-3 font-display text-3xl font-semibold tracking-tight text-ink-900">
        {title}
      </h2>
      {children}
    </section>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3 text-base">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Check className="mt-1 size-5 shrink-0 text-success-700" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[0.85em] break-words text-ink-900">{children}</code>;
}

function Figure({
  src,
  alt,
  caption,
  eager,
  unoptimized,
  phone,
  className,
}: {
  src: StaticImageData;
  alt: string;
  caption: string;
  eager?: boolean;
  unoptimized?: boolean;
  phone?: boolean;
  className?: string;
}) {
  return (
    <figure className={className}>
      <Image
        src={src}
        alt={alt}
        loading={eager ? "eager" : undefined}
        fetchPriority={eager ? "high" : undefined}
        unoptimized={unoptimized}
        sizes={phone ? "(min-width: 768px) 288px, 45vw" : "(min-width: 1024px) 860px, 100vw"}
        className={cn(
          "h-auto w-full border border-ink-100 shadow-card",
          phone ? "rounded-[1.5rem]" : "rounded-card",
        )}
      />
      <figcaption className="mt-3 text-sm text-ink-600">{caption}</figcaption>
    </figure>
  );
}
