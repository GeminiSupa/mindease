import {
  getRows,
  json,
  requireAdmin,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  value,
  writeAuditLog,
} from "../../_utils/mindease";
import { releaseSlot } from "../../_utils/slots";
import { cancelMeetEvents } from "../../_utils/google";
import { readPayment } from "../../_utils/payments";

const actionMap = {
  mark_payment_pending: {
    status: "payment_pending",
    lifecycle_stage: "payment_pending",
  },
  record_payment: {
    status: "confirmed",
    lifecycle_stage: "payment_recorded",
  },
  confirm_session: {
    status: "confirmed",
    lifecycle_stage: "session_confirmed",
  },
  complete: {
    status: "completed",
    lifecycle_stage: "completed",
  },
  cancel: {
    status: "cancelled",
    lifecycle_stage: "cancelled",
  },
} as const;

async function queuePlaceholderNotification(appointment: Record<string, unknown>, action: string) {
  const email = value(appointment, ["client_email"], "");
  const phone = value(appointment, ["client_phone"], "");
  if (!email && !phone) return;

  await serviceFetch("/rest/v1/notification_queue", {
    method: "POST",
    headers: { prefer: "return=minimal" },
    body: JSON.stringify({
      recipient_email: email || null,
      recipient_phone: phone || null,
      channel: phone ? "whatsapp" : "email",
      template_key: `appointment_${action}`,
      payload: {
        appointmentId: appointment.id,
        action,
        integrationConfigured: false,
        note: "No real notification is sent until provider credentials are configured.",
      },
      status: "pending",
    }),
  });
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update appointments." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);

  const body = await request.json();
  const id = typeof body.id === "string" ? body.id : "";
  const action = typeof body.action === "string" ? body.action : "";

  if (!id || !(action in actionMap)) {
    return json({ error: "Valid appointment id and action are required." }, 400);
  }

  const appointments = await getRows(
    "appointments",
    `id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
  );
  const appointment = appointments[0];
  if (!appointment) return json({ error: "Appointment not found." }, 404);

  const recording = action === "record_payment";
  const correcting = recording && body.correction === true;
  if (recording && !correcting && appointment.payment_recorded_at) return json({ error: "Payment is already recorded for this session." }, 409);
  if (correcting && !appointment.payment_recorded_at) return json({ error: "No payment is recorded for this session yet." }, 409);

  const payment = recording ? await readPayment(appointment, body) : null;
  if (payment && "error" in payment) return json({ error: payment.error }, payment.status);

  const paymentReference =
    payment?.reference ?? (typeof body.paymentReference === "string" ? body.paymentReference.trim().slice(0, 160) : "");
  const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim().slice(0, 1000) : "";
  const mapped = actionMap[action as keyof typeof actionMap];
  // Recording a payment after the session must not turn it back into an upcoming one.
  const held = ["completed", "no_show"].includes(value(appointment, ["status"])) && ["record_payment", "mark_payment_pending"].includes(action);
  const unchanged = { status: appointment.status, lifecycle_stage: appointment.lifecycle_stage };
  const movedFromFuture = Boolean(payment?.sessionAt) && new Date(value(appointment, ["scheduled_at"])).getTime() > Date.now();
  const notes = adminNotes || value(appointment, ["admin_notes"], "");
  const update = {
    ...mapped,
    ...(held ? { status: appointment.status } : {}),
    ...(recording && (held || correcting || appointment.status === "cancelled") ? unchanged : {}),
    ...(payment?.sessionDone ? { status: "completed", lifecycle_stage: "completed", client_confirmation_status: "confirmed" } : {}),
    ...(payment?.sessionAt ? { scheduled_at: payment.sessionAt } : {}),
    ...(movedFromFuture ? { availability_slot_id: null } : {}),
    ...(payment ? { amount: payment.amount, payment_provider: payment.provider } : {}),
    ...(correcting ? {} : { notification_status: "queued" }),
    payment_reference: payment ? paymentReference || null : paymentReference || value(appointment, ["payment_reference"], ""),
    payment_recorded_at: payment?.paidAt ?? appointment.payment_recorded_at ?? null,
    admin_notes: payment ? `${notes.replace(/\s*Paid by (jazzcash|bank|cash|other)\./g, "")} Paid by ${payment.method}.`.trim() : notes,
  };

  // The payment filter makes sure two clicks cannot record the same payment twice.
  const onlyUnpaid = recording && !correcting ? "&payment_recorded_at=is.null" : "";
  const response = await serviceFetch(`/rest/v1/appointments?id=eq.${encodeURIComponent(id)}${onlyUnpaid}`, {
    method: "PATCH",
    headers: { prefer: "return=representation" },
    body: JSON.stringify(update),
  });
  const result = await response.json();

  if (!response.ok) {
    return json({ error: result?.message ?? "Could not update appointment." }, response.status);
  }

  const updatedAppointment = Array.isArray(result) ? result[0] : result;
  if (!updatedAppointment) return json({ error: "Payment is already recorded for this session." }, 409);

  // A session that took place earlier than booked no longer needs its future slot or calendar event.
  const freesTime = action === "cancel" || movedFromFuture;
  if (freesTime) await releaseSlot(appointment.availability_slot_id, id);
  const calendarProblems = freesTime ? await cancelMeetEvents([appointment]) : [];

  let ledgerProblem = false;
  if (payment) {
    const entry = {
      provider: payment.provider,
      provider_payment_id: payment.reference || null,
      amount: payment.amount,
      paid_at: payment.paidAt,
    };
    let updatedEntry = false;
    if (correcting) {
      const changed = await serviceFetch(`/rest/v1/payments?appointment_id=eq.${encodeURIComponent(id)}&status=eq.paid`, {
        method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify(entry),
      });
      const rows = changed.ok ? await changed.json() : [];
      updatedEntry = Array.isArray(rows) && rows.length > 0;
      ledgerProblem = !changed.ok;
    }
    if (!updatedEntry && !ledgerProblem) {
      const added = await serviceFetch("/rest/v1/payments", {
        method: "POST",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify({ ...entry, appointment_id: id, client_id: appointment.client_id ?? null, currency: value(appointment, ["currency"], "PKR"), status: "paid" }),
      });
      ledgerProblem = !added.ok;
    }
  }

  if (!correcting) await queuePlaceholderNotification(updatedAppointment, action);
  await writeAuditLog({
    actorId: admin.id,
    action: correcting ? "appointment_correct_payment" : `appointment_${action}`,
    subjectTable: "appointments",
    subjectId: id,
    details: {
      paymentReference, adminNotes, update,
      ...(payment ? { previous: { status: appointment.status, scheduledAt: appointment.scheduled_at, amount: appointment.amount, paidAt: appointment.payment_recorded_at, paymentReference: appointment.payment_reference } } : {}),
    },
  });

  return json({
    appointment: updatedAppointment,
    notificationConfigured: false,
    ...(calendarProblems.length ? { warning: `The ${action === "cancel" ? "session was cancelled" : "payment was saved"}. ${calendarProblems[0]} Delete the event in Google Calendar by hand.` } : {}),
    ...(ledgerProblem ? { warning: "The session shows the payment, but its entry in the payments list could not be saved. Select Correct payment and save it again." } : {}),
  });
}
