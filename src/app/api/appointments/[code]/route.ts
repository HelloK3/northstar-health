import { getProvider } from "@/data/providers";
import { isBookable } from "@/lib/availability";
import { simulateLatency } from "@/lib/latency";

/*
 * PATCH  /api/appointments/:code   Reschedule: move an appointment to a new time
 * DELETE /api/appointments/:code   Cancel an appointment
 *
 * Like POST /api/appointments, nothing is stored on the server: appointments
 * live in the visitor's browser. The server still validates each request the
 * way a real backend would, so the browser can't move an appointment to a
 * time that was never offered.
 */

type Context = { params: Promise<{ code: string }> };

const CODE_PATTERN = /^NS-[A-Z0-9]{6}$/;

function notFound() {
  return Response.json({ error: "We couldn't find that appointment." }, { status: 404 });
}

export async function PATCH(request: Request, { params }: Context) {
  const { code } = await params;
  if (!CODE_PATTERN.test(code)) return notFound();

  let body: { providerId?: string; date?: string; time?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  await simulateLatency(700);

  const provider = getProvider(body?.providerId ?? "");
  if (!provider) {
    return Response.json({ error: "We couldn't find that provider." }, { status: 404 });
  }
  if (!isBookable(provider.id, body.date, body.time)) {
    return Response.json(
      { error: "That time is no longer available. Please choose another time." },
      { status: 409 },
    );
  }

  return Response.json({
    appointment: { confirmationCode: code, date: body.date, time: body.time, updatedAt: new Date().toISOString() },
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { code } = await params;
  if (!CODE_PATTERN.test(code)) return notFound();
  await simulateLatency(500);
  // 204 No Content: it worked, and there's nothing to send back.
  return new Response(null, { status: 204 });
}
