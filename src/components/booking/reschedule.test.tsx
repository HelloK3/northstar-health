import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAppointment, saveAppointment } from "@/lib/appointment-store";
import type { Appointment } from "@/lib/types";
import { Reschedule } from "./reschedule";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const days = [
  { date: "2026-03-06", slots: [{ time: "09:00", label: "9:00 AM" }, { time: "14:30", label: "2:30 PM" }] },
  { date: "2026-03-09", slots: [{ time: "11:00", label: "11:00 AM" }] },
];

const booked: Appointment = {
  confirmationCode: "NS-AAAAAA",
  createdAt: "2026-03-01T12:00:00Z",
  providerId: "amara-okafor",
  locationId: "northgate-clinic",
  visitType: "follow-up",
  date: "2026-03-06",
  time: "09:00",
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

const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

function mockApi(onPatch: () => Promise<Response>) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) =>
    init?.method === "PATCH" ? onPatch() : json({ days }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  push.mockReset();
  window.localStorage.clear();
  saveAppointment(booked);
  window.history.replaceState(null, "", "/appointments/reschedule?code=NS-AAAAAA");
});
afterEach(() => vi.unstubAllGlobals());

describe("Reschedule", () => {
  it("shows the current appointment and marks its time as current", async () => {
    mockApi(() => json({}));
    render(<Reschedule />);
    expect(await screen.findByText("Friday, March 6, 2026 at 9:00 AM")).toBeInTheDocument();
    expect(await screen.findByRole("radio", { name: "9:00 AM, your current time" })).toBeDisabled();
  });

  it("saves the new time after the server accepts it", async () => {
    const fetchMock = mockApi(() => json({ appointment: {} }));
    render(<Reschedule />);
    await userEvent.click(await screen.findByText("2:30 PM"));
    await userEvent.click(screen.getByRole("button", { name: "Confirm new time" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/appointments/NS-AAAAAA",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ providerId: "amara-okafor", date: "2026-03-06", time: "14:30" }) }),
    );
    expect(getAppointment("NS-AAAAAA")).toMatchObject({ date: "2026-03-06", time: "14:30" });
    expect(push).toHaveBeenCalledWith("/portal/dashboard?rescheduled=NS-AAAAAA");
  });

  it("asks for a time before submitting", async () => {
    const fetchMock = mockApi(() => json({}));
    render(<Reschedule />);
    await screen.findByText("2:30 PM");
    await userEvent.click(screen.getByRole("button", { name: "Confirm new time" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a new day and time to continue.");
    expect(fetchMock).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: "PATCH" }));
  });

  it("keeps the old time and explains when the new one was just taken", async () => {
    mockApi(() => json({ error: "That time is no longer available. Please choose another time." }, 409));
    render(<Reschedule />);
    await userEvent.click(await screen.findByText("2:30 PM"));
    await userEvent.click(screen.getByRole("button", { name: "Confirm new time" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That time is no longer available.");
    expect(getAppointment("NS-AAAAAA")).toMatchObject({ time: "09:00" });
    expect(push).not.toHaveBeenCalled();
  });

  it("explains when the appointment can't be found", async () => {
    window.history.replaceState(null, "", "/appointments/reschedule?code=NS-ZZZZZZ");
    render(<Reschedule />);
    expect(await screen.findByRole("heading", { name: "We couldn't find that appointment" })).toBeInTheDocument();
  });
});
