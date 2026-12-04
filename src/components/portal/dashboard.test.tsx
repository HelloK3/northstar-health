import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAppointments, saveAppointment } from "@/lib/appointment-store";
import { startSession } from "@/lib/demo-session";
import type { Appointment } from "@/lib/types";
import { Dashboard } from "./dashboard";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function appointment(code: string, date: string, time: string): Appointment {
  return {
    confirmationCode: code,
    createdAt: "2026-03-01T12:00:00Z",
    providerId: "amara-okafor",
    locationId: "northgate-clinic",
    visitType: "follow-up",
    date,
    time,
    reason: "",
    patient: {
      firstName: "Jordan",
      lastName: "Rivera",
      dateOfBirth: "1990-04-12",
      email: "jordan@example.com",
      phone: "(612) 555-0100",
      insurance: "Medicare",
    },
  };
}

beforeEach(() => {
  window.localStorage.clear();
  startSession({ name: "Jordan Rivera", email: "jordan@example.com" });
  // Saved newest first, on purpose, to check the dashboard sorts soonest first
  saveAppointment(appointment("NS-AAAAAA", "2026-03-10", "09:00"));
  saveAppointment(appointment("NS-BBBBBB", "2026-03-20", "14:30"));
});
afterEach(() => vi.unstubAllGlobals());

describe("Dashboard appointments", () => {
  it("lists upcoming appointments soonest first, with actions for each", async () => {
    render(<Dashboard />);
    const codes = await screen.findAllByText(/^Confirmation NS-/);
    expect(codes.map((c) => c.textContent)).toEqual(["Confirmation NS-AAAAAA", "Confirmation NS-BBBBBB"]);
    expect(screen.getByRole("link", { name: "Reschedule appointment on Tuesday, March 10" })).toHaveAttribute(
      "href",
      "/appointments/reschedule?code=NS-AAAAAA",
    );
  });

  it("asks before canceling, and keeps the appointment if you change your mind", async () => {
    render(<Dashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel appointment on Tuesday, March 10" }));

    const dialog = screen.getByRole("dialog", { name: "Cancel this appointment?" });
    expect(dialog).toHaveTextContent("Dr. Amara Okafor on Tuesday, March 10, 2026 at 9:00 AM");
    expect(within(dialog).getByRole("button", { name: "Keep appointment" })).toHaveFocus();

    await userEvent.click(within(dialog).getByRole("button", { name: "Keep appointment" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getAppointments()).toHaveLength(2);
  });

  it("cancels through the API, removes the appointment and confirms it", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    render(<Dashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel appointment on Tuesday, March 10" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));

    expect(fetchMock).toHaveBeenCalledWith("/api/appointments/NS-AAAAAA", { method: "DELETE" });
    const notice = await screen.findByRole("status");
    expect(notice).toHaveTextContent("Canceled your appointment with Dr. Amara Okafor on Tuesday, March 10");
    await waitFor(() => expect(notice.parentElement).toHaveFocus());
    expect(screen.queryByText("NS-AAAAAA", { exact: false })).not.toBeInTheDocument();
    expect(getAppointments().map((a) => a.confirmationCode)).toEqual(["NS-BBBBBB"]);
  });

  it("keeps the appointment and explains when canceling fails", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(null, { status: 500 }))));
    render(<Dashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel appointment on Tuesday, March 10" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't cancel your appointment.");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(getAppointments()).toHaveLength(2);
  });
});
