"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarX, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDayParts } from "@/lib/format";
import type { DayAvailability } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/primitives";

/*
 * The day and time picker, shared by booking and rescheduling.
 *
 * useAvailability() loads a provider's openings from our API.
 * <SlotPicker> shows them as radio buttons styled as cards: real radios mean
 * arrow keys, screen readers and form behavior all work without extra code.
 */

export type Availability =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; days: DayAvailability[] };

/**
 * Fetches a provider's availability. `onLoad` runs once the days arrive
 * (for example, to pre-select the first open day).
 */
export function useAvailability(providerId: string, onLoad?: (days: DayAvailability[]) => void) {
  const [availability, setAvailability] = useState<Availability>({ status: "loading" });
  const [reloadCount, setReloadCount] = useState(0);

  // Keep the latest callback in a ref, so a new function on every render doesn't refetch.
  const onLoadRef = useRef(onLoad);
  useEffect(() => {
    onLoadRef.current = onLoad;
  });

  useEffect(() => {
    // AbortController cancels the request if the component unmounts first.
    const controller = new AbortController();
    fetch(`/api/providers/${providerId}/availability`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
        return res.json() as Promise<{ days: DayAvailability[] }>;
      })
      .then(({ days }) => {
        setAvailability({ status: "ready", days });
        onLoadRef.current?.(days);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.error(err);
        setAvailability({ status: "error", message: "We couldn't load available times." });
      });
    return () => controller.abort();
  }, [providerId, reloadCount]);

  function retry() {
    setAvailability({ status: "loading" });
    setReloadCount((n) => n + 1);
  }

  return { availability, retry };
}

/** The first day that has openings, if any. */
export function firstOpenDay(days: DayAvailability[]) {
  return days.find((d) => d.slots.length > 0)?.date ?? "";
}

type SlotPickerProps = {
  availability: Availability;
  onRetry: () => void;
  date: string;
  time: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  /** Shown when no day in the range has openings. */
  noOpeningsMessage: string;
  /** Marks one slot as "Current" (used when rescheduling). */
  current?: { date: string; time: string };
};

export function SlotPicker({
  availability,
  onRetry,
  date,
  time,
  onDateChange,
  onTimeChange,
  noOpeningsMessage,
  current,
}: SlotPickerProps) {
  if (availability.status === "loading") return <AvailabilitySkeleton />;

  if (availability.status === "error") {
    return (
      <div className="space-y-4">
        <Alert tone="danger" title={availability.message} role="alert">
          This is usually temporary. Please try again.
        </Alert>
        <Button variant="secondary" onClick={onRetry}>
          <RotateCcw aria-hidden="true" /> Try again
        </Button>
      </div>
    );
  }

  const selectedDay = availability.days.find((d) => d.date === date);

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="mb-3 font-semibold text-ink-800">Choose a day</legend>
        <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pt-1 pb-3">
          {availability.days.map((d) => {
            const parts = formatDayParts(d.date);
            const full = d.slots.length === 0;
            return (
              // `relative` keeps the visually hidden radio inside its label, so focusing it
              // doesn't make the browser scroll to wherever it would otherwise be positioned.
              <label key={d.date} className="relative snap-start">
                <input
                  type="radio"
                  name="date"
                  value={d.date}
                  checked={date === d.date}
                  disabled={full}
                  onChange={() => {
                    onDateChange(d.date);
                    onTimeChange("");
                  }}
                  className="peer sr-only"
                  aria-label={`${parts.full}${full ? ", no openings" : `, ${d.slots.length} openings`}`}
                />
                <span
                  className={cn(
                    "flex w-20 cursor-pointer flex-col items-center rounded-control border-2 border-ink-200 bg-surface px-2 py-3 text-center transition",
                    "peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white",
                    "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-500",
                    "peer-disabled:cursor-not-allowed peer-disabled:border-dashed peer-disabled:bg-ink-50 peer-disabled:text-ink-500",
                    "hover:border-brand-500 peer-checked:hover:border-brand-700",
                  )}
                  aria-hidden="true"
                >
                  <span className="text-xs font-semibold uppercase">{parts.weekday}</span>
                  <span className="font-display text-2xl font-semibold">{parts.day}</span>
                  <span className="text-xs">{full ? "Full" : parts.month}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {selectedDay && selectedDay.slots.length > 0 ? (
        <fieldset>
          <legend className="mb-3 font-semibold text-ink-800">
            Available times on {formatDayParts(selectedDay.date).full}
          </legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {selectedDay.slots.map((slot) => {
              const isCurrent = current?.date === selectedDay.date && current.time === slot.time;
              return (
                <label key={slot.time} className="relative">
                  <input
                    type="radio"
                    name="time"
                    value={slot.time}
                    checked={time === slot.time}
                    disabled={isCurrent}
                    onChange={() => onTimeChange(slot.time)}
                    className="peer sr-only"
                    aria-label={isCurrent ? `${slot.label}, your current time` : undefined}
                  />
                  <span
                    className={cn(
                      "flex h-11 cursor-pointer flex-col items-center justify-center rounded-control border border-ink-300 bg-surface text-sm font-semibold text-accent-strong transition",
                      "hover:border-brand-500 hover:bg-brand-50",
                      "peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white",
                      // Without this, hovering the selected time showed white text on the pale hover color
                      "peer-checked:hover:border-brand-700 peer-checked:hover:bg-brand-700",
                      "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-500",
                      "peer-disabled:cursor-not-allowed peer-disabled:border-dashed peer-disabled:bg-ink-50 peer-disabled:text-ink-600 peer-disabled:hover:border-ink-300",
                    )}
                    aria-hidden={isCurrent || undefined}
                  >
                    {slot.label}
                    {isCurrent && <span className="text-[0.6875rem] leading-none font-medium">Current</span>}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <div className="flex items-center gap-3 rounded-control bg-ink-50 p-4 text-ink-700">
          <CalendarX className="size-5 shrink-0 text-ink-500" aria-hidden="true" />
          <p>
            {availability.days.some((d) => d.slots.length)
              ? "Choose a day above to see available times."
              : noOpeningsMessage}
          </p>
        </div>
      )}
    </div>
  );
}

function AvailabilitySkeleton() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading available times…
      </p>
      <Skeleton className="mb-3 h-5 w-32" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-21 w-20 shrink-0 rounded-control" />
        ))}
      </div>
      <Skeleton className="mt-8 mb-3 h-5 w-56" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-11 rounded-control" />
        ))}
      </div>
    </div>
  );
}
