"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarClock, CalendarX, LoaderCircle } from "lucide-react";
import { getProvider, providerName } from "@/data/providers";
import { getAppointment, updateAppointment } from "@/lib/appointment-store";
import { formatTime } from "@/lib/availability";
import { formatLongDate } from "@/lib/format";
import type { Appointment, Provider } from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, Avatar, Card, EmptyState, Skeleton } from "@/components/ui/primitives";
import { SlotPicker, useAvailability } from "./slot-picker";

/*
 * RESCHEDULE: pick a new time for an existing appointment.
 * The appointment is read from this browser's storage, then the new time is
 * checked by the server (PATCH /api/appointments/:code) before it's saved.
 */

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "found"; appointment: Appointment; provider: Provider };

export function Reschedule() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    const appointment = code ? getAppointment(code) : undefined;
    const provider = appointment ? getProvider(appointment.providerId) : undefined;
    // Reading browser storage is an external system, so syncing it into state here is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(appointment && provider ? { status: "found", appointment, provider } : { status: "missing" });
  }, []);

  if (state.status === "loading") {
    return (
      <div aria-busy="true">
        <p role="status" className="sr-only">Loading your appointment…</p>
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="mt-6 h-80 rounded-card" />
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <EmptyState
        icon={<CalendarX />}
        title="We couldn't find that appointment"
        action={<ButtonLink href="/portal/dashboard">Go to your portal</ButtonLink>}
      >
        <p>Appointments are saved only in the browser where you booked them.</p>
      </EmptyState>
    );
  }

  return <RescheduleForm appointment={state.appointment} provider={state.provider} />;
}

function RescheduleForm({ appointment, provider }: { appointment: Appointment; provider: Provider }) {
  const router = useRouter();
  const name = providerName(provider);
  const [date, setDate] = useState(appointment.date);
  const [time, setTime] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);

  // Start on the appointment's current day if it's still in range, otherwise the first open day.
  const { availability, retry } = useAvailability(provider.id, (days) =>
    setDate((current) =>
      days.some((d) => d.date === current && d.slots.length > 0)
        ? current
        : (days.find((d) => d.slots.length > 0)?.date ?? ""),
    ),
  );

  // Move focus to a new error so screen readers announce it
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!date || !time) return setError("Choose a new day and time to continue.");
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/appointments/${appointment.confirmationCode}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId: provider.id, date, time }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 409) {
          // Someone took it first: refresh the openings and let them pick again.
          setTime("");
          retry();
        }
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      updateAppointment(appointment.confirmationCode, { date, time });
      router.push(`/portal/dashboard?rescheduled=${appointment.confirmationCode}`);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <Avatar name={`${provider.firstName} ${provider.lastName}`} size="md" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-600">Current appointment</p>
          <p className="font-semibold text-ink-900">{name}</p>
          <p className="text-ink-700">
            {formatLongDate(appointment.date)} at {formatTime(appointment.time)}
          </p>
        </div>
        <p className="basis-full text-sm text-ink-500 sm:basis-auto">Confirmation {appointment.confirmationCode}</p>
      </Card>

      <Card className="p-5 sm:p-8">
        <form onSubmit={submit} noValidate>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-ink-900">
            <CalendarClock className="size-6 text-accent" aria-hidden="true" /> Choose a new time
          </h2>

          {error && (
            <div ref={errorRef} tabIndex={-1} className="mt-5 outline-none">
              <Alert tone="danger" title={error} role="alert" />
            </div>
          )}

          <div className="mt-6">
            <SlotPicker
              availability={availability}
              onRetry={retry}
              date={date}
              time={time}
              onDateChange={setDate}
              onTimeChange={setTime}
              current={{ date: appointment.date, time: appointment.time }}
              noOpeningsMessage={`No other openings with Dr. ${provider.lastName} in the next two weeks.`}
            />
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-ink-100 pt-6 sm:flex-row sm:justify-between">
            <ButtonLink href="/portal/dashboard" variant="ghost">
              Keep current time
            </ButtonLink>
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden="true" /> Saving…
                </>
              ) : (
                "Confirm new time"
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
