import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLocation } from "@/data/locations";
import { getProvider } from "@/data/providers";
import type { Provider } from "@/lib/types";
import { BookingFlow } from "./booking-flow";

/*
 * The booking flow talks to two outside systems: the Next.js router and our
 * API (via fetch). In a component test we replace both with "mocks" (fakes
 * we control), so we can test success and failure without a server.
 */

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const days = [
  { date: "2026-03-06", slots: [{ time: "09:00", label: "9:00 AM" }, { time: "14:30", label: "2:30 PM" }] },
  { date: "2026-03-09", slots: [] },
];

function mockFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(handler));
}
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

function renderFlow(id = "amara-okafor") {
  const provider = getProvider(id) as Provider;
  const locations = provider.locationIds.map((l) => getLocation(l)!);
  render(<BookingFlow provider={provider} locations={locations} />);
  return provider;
}

const continueButton = () => screen.getByRole("button", { name: /continue/i });

beforeEach(() => {
  push.mockReset();
  window.localStorage.clear();
  mockFetch(() => json({ days }));
});
afterEach(() => vi.unstubAllGlobals());

describe("BookingFlow", () => {
  it("won't continue until a visit type is chosen", async () => {
    renderFlow();
    await userEvent.click(continueButton());
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a visit type to continue.");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Visit details");
  });

  it("disables visit types the provider doesn't offer and explains why", () => {
    renderFlow("samuel-whitehorse"); // not accepting new patients
    const newPatient = screen.getByRole("radio", { name: /new patient visit/i });
    expect(newPatient).toBeDisabled();
    expect(screen.getByText("Not accepting new patients right now")).toBeInTheDocument();
  });

  it("shows openings, marks full days, and moves focus to each new step", async () => {
    renderFlow();
    await userEvent.click(screen.getByText("New patient visit"));
    await userEvent.click(continueButton());

    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toHaveTextContent("Date & time");
    expect(heading).toHaveFocus();

    expect(await screen.findByRole("radio", { name: /friday, march 6, 2 openings/i })).toBeChecked();
    expect(screen.getByRole("radio", { name: /monday, march 9, no openings/i })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "2:30 PM" })).toBeInTheDocument();
  });

  it("shows an error with a working retry when availability fails to load", async () => {
    mockFetch(() => json({ error: "down" }, 500));
    renderFlow();
    await userEvent.click(screen.getByText("Follow-up visit"));
    await userEvent.click(continueButton());

    expect(await screen.findByText("We couldn't load available times.")).toBeInTheDocument();

    mockFetch(() => json({ days }));
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByRole("radio", { name: "9:00 AM" })).toBeInTheDocument();
  });

  it("summarizes patient errors with links to each field", async () => {
    renderFlow();
    await userEvent.click(screen.getByText("New patient visit"));
    await userEvent.click(continueButton());
    await userEvent.click(await screen.findByText("9:00 AM"));
    await userEvent.click(continueButton());
    await userEvent.click(continueButton()); // submit the empty patient form

    const summary = screen.getByText(/there are 6 problems/i).closest("[role=alert]") as HTMLElement;
    expect(summary).toHaveFocus();
    expect(within(summary).getByRole("link", { name: /first name/i })).toHaveAttribute("href", "#patient-firstName");
    expect(screen.getByRole("textbox", { name: "First name" })).toHaveAttribute("aria-invalid", "true");
  });

  it("books the appointment, saves it, and goes to the confirmation page", async () => {
    mockFetch(async (url, init) => {
      if (url.endsWith("/availability")) return json({ days });
      const body = JSON.parse(String(init?.body));
      return json({ appointment: { ...body, confirmationCode: "NS-TEST01", createdAt: "now" } }, 201);
    });
    renderFlow();

    await userEvent.click(screen.getByText("New patient visit"));
    await userEvent.click(continueButton());
    await userEvent.click(await screen.findByText("2:30 PM"));
    await userEvent.click(continueButton());

    await userEvent.type(screen.getByRole("textbox", { name: "First name" }), "Jordan");
    await userEvent.type(screen.getByRole("textbox", { name: "Last name" }), "Rivera");
    await userEvent.type(screen.getByLabelText(/date of birth/i), "1990-04-12");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Insurance" }), "Medicare");
    await userEvent.type(screen.getByRole("textbox", { name: "Email" }), "jordan@example.com");
    await userEvent.type(screen.getByRole("textbox", { name: "Mobile phone" }), "6125550100");
    await userEvent.click(continueButton());

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Review");
    expect(screen.getByText(/friday, march 6, 2026 at 2:30 pm/i)).toBeInTheDocument();

    // Must acknowledge the demo notice first
    await userEvent.click(screen.getByRole("button", { name: /confirm appointment/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/understand this is a demo/i);

    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: /confirm appointment/i }));

    expect(push).toHaveBeenCalledWith("/appointments/confirmation?code=NS-TEST01");
    const saved = JSON.parse(window.localStorage.getItem("northstar:appointments")!);
    expect(saved[0]).toMatchObject({ confirmationCode: "NS-TEST01", time: "14:30", visitType: "new-patient" });
  });

  it("sends the patient back to pick a new time if the slot was taken", async () => {
    mockFetch(async (url) =>
      url.endsWith("/availability") ? json({ days }) : json({ error: "That time is no longer available." }, 409),
    );
    renderFlow();
    await userEvent.click(screen.getByText("New patient visit"));
    await userEvent.click(continueButton());
    await userEvent.click(await screen.findByText("9:00 AM"));
    await userEvent.click(continueButton());
    await userEvent.type(screen.getByRole("textbox", { name: "First name" }), "Jordan");
    await userEvent.type(screen.getByRole("textbox", { name: "Last name" }), "Rivera");
    await userEvent.type(screen.getByLabelText(/date of birth/i), "1990-04-12");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Insurance" }), "Medicare");
    await userEvent.type(screen.getByRole("textbox", { name: "Email" }), "jordan@example.com");
    await userEvent.type(screen.getByRole("textbox", { name: "Mobile phone" }), "6125550100");
    await userEvent.click(continueButton());
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: /confirm appointment/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That time is no longer available.");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Date & time");
    expect(push).not.toHaveBeenCalled();
  });
});
