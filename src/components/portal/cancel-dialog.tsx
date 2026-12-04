"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/primitives";

/*
 * "Are you sure?" dialog for canceling an appointment.
 *
 * Built on the native <dialog> element opened with showModal(). The browser
 * then handles the hard accessibility parts for free: focus moves into the
 * dialog, Tab stays inside it, Escape closes it, and the page behind is
 * hidden from screen readers.
 */

type Props = {
  /** What's being canceled, e.g. "Dr. Amara Okafor on Tuesday, December 8 at 9:00 AM". */
  description: string;
  confirmationCode: string;
  onCanceled: () => void;
  onClose: () => void;
};

export function CancelDialog({ description, confirmationCode, onCanceled, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Open as a modal as soon as it's rendered
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/appointments/${confirmationCode}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      dialogRef.current?.close();
      onCanceled();
    } catch {
      setError("We couldn't cancel your appointment. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-title"
      aria-describedby="cancel-description"
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card bg-surface p-6 text-ink-900 shadow-raised backdrop:bg-black/60"
    >
      <h2 id="cancel-title" className="font-display text-xl font-semibold">
        Cancel this appointment?
      </h2>
      <p id="cancel-description" className="mt-2 text-ink-700">
        {description}. If you change your mind, you&apos;ll need to book again.
      </p>

      {error && (
        <Alert tone="danger" title={error} role="alert" className="mt-4" />
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {/* autoFocus: the safe choice gets focus first, so pressing Enter doesn't cancel by accident */}
        <Button variant="secondary" autoFocus onClick={() => dialogRef.current?.close()}>
          Keep appointment
        </Button>
        <Button variant="danger" onClick={confirm} disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden="true" /> Canceling…
            </>
          ) : (
            "Cancel appointment"
          )}
        </Button>
      </div>
    </dialog>
  );
}
