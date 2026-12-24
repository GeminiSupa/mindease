import {
  getRows,
  json,
  readBody,
  requireAdmin,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  value,
  writeAuditLog,
} from "../../_utils/mindease";
import { claimSlot, releaseSlot, sessionClash } from "../../_utils/slots";

// Clients always see the JazzCash steps. This note is extra and may be empty.
const DEFAULT_PAYMENT_INSTRUCTIONS = process.env.MINDEASE_PAYMENT_INSTRUCTIONS ?? null;

function notificationPayload(kind: string, details: Record<string, unknown>) {
  return {
    kind,
    integrationConfigured: false,
    note: "No real email or WhatsApp notification is sent until provider credentials are configured.",
    ...details,
  };
}

async function queuePlaceholderNotification(input: {
  email?: string;
  phone?: string;
  template: string;
  payload: Record<string, unknown>;
}) {
  const recipientEmail = input.email || null;
  const recipientPhone = input.phone || null;
  if (!recipientEmail && !recipientPhone) return;

  await serviceFetch("/rest/v1/notification_queue", {
    method: "POST",
    headers: { prefer: "return=minimal" },
    body: JSON.stringify({
      recipient_email: recipientEmail,
      recipient_phone: recipientPhone,
      channel: recipientPhone ? "whatsapp" : "email",
      template_key: input.template,
      payload: input.payload,
      status: "pending",
    }),
  });
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update inquiries." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) {
    return json({ error: "Admin access required." }, 403);
  }

  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? body.status : "";
  const suggestedTherapistId =
    typeof body.suggestedTherapistId === "string" && body.suggestedTherapistId
      ? body.suggestedTherapistId
      : null;
  const coordinatorNote =
    typeof body.coordinatorNote === "string" ? body.coordinatorNote.trim() : "";
  // Sent only when the coordinator edited it, so saving something else never wipes the note.
  const paymentInstructions =
    typeof body.paymentInstructions === "string" ? body.paymentInstructions.trim() || DEFAULT_PAYMENT_INSTRUCTIONS : undefined;
  const slotId = body.statusOnly !== true && typeof body.slotId === "string" && body.slotId ? body.slotId : null;

  if (!id || !["open", "in_progress", "closed", "spam"].includes(status)) {
    return json({ error: "Valid inquiry id and status are required." }, 400);
  }

  const messages = await getRows(
    "contact_messages",
    `id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
  );
  const message = messages[0];
  if (!message) return json({ error: "Inquiry not found." }, 404);

  const appointmentId = value(message, ["appointment_id"], "");
  const [current] = appointmentId ? await getRows("appointments", `id=eq.${encodeURIComponent(appointmentId)}&select=id,status,therapist_id,availability_slot_id,payment_recorded_at&limit=1`) : [];
  // A booked or paid session must not go back to "requested" because someone saved a note here.
  // Messages sent from the client portal are about an existing session, so they never change one either.
  // Closing, reopening or marking as spam without other edits only changes the status.
  const canPlan = body.statusOnly !== true && status !== "spam" && (status !== "closed" || slotId) && !value(message, ["request_type"]) && (!current || (["requested", "cancelled"].includes(value(current, ["status"])) && !current.payment_recorded_at));
  // A cancelled session has given its slot back, so the slot must be claimed again before it is reused.
  const cancelled = value(current ?? {}, ["status"]) === "cancelled";
  const heldSlot = cancelled ? "" : value(current ?? {}, ["availability_slot_id"]);

  let assignedTo: string | null = null;
  let therapistName = "";
  let amount = 0;

  if (suggestedTherapistId) {
    const therapists = await getRows(
      "therapists",
      `id=eq.${encodeURIComponent(suggestedTherapistId)}&select=id,user_id,full_name,session_fee,is_active,approval_status&limit=1`,
    );
    const therapist = therapists[0];
    // A match saved earlier may be hidden by now. That must not stop the inquiry from being closed.
    const alreadySuggested = suggestedTherapistId === value(message, ["suggested_therapist_id"]);
    if (!therapist || ((!alreadySuggested || (canPlan && (slotId || suggestedTherapistId !== value(current ?? {}, ["therapist_id"])))) && (therapist.is_active !== true || therapist.approval_status !== "approved"))) {
      return json({ error: "Suggested therapist must be active and approved." }, 400);
    }
    const userId = therapist.user_id;
    assignedTo = typeof userId === "string" ? userId : null;
    therapistName = value(therapist, ["full_name"], "Therapist");
    amount = Number(therapist.session_fee) || 0;
  }

  const booked = current && !["requested", "cancelled"].includes(value(current, ["status"])) && !canPlan && body.statusOnly !== true && status !== "spam";
  if (booked && suggestedTherapistId && suggestedTherapistId !== value(message, ["suggested_therapist_id"]) && suggestedTherapistId !== value(current, ["therapist_id"])) {
    return json({ error: "This client already has a booked session with another therapist. Cancel it, or reassign the client in Referrals first." }, 409);
  }

  let scheduledAt: string | null = null;
  let slotMinutes = 0;
  if (slotId && !suggestedTherapistId) return json({ error: "Choose the therapist for this time slot." }, 400);
  if (slotId && slotId !== heldSlot && !canPlan) return json({ error: "This client already has a booked session. Change its time in Referrals or Appointments." }, 409);
  if (slotId && slotId !== heldSlot) {
    const slots = await getRows(
      "availability_slots",
      `id=eq.${encodeURIComponent(slotId)}&select=*&limit=1`,
    );
    const slot = slots[0];
    if (!slot || slot.is_booked === true || slot.approval_status !== "approved" || slot.slot_type === "blocked") {
      return json({ error: "Selected slot is unavailable." }, 400);
    }
    if (value(slot, ["therapist_id"]) !== suggestedTherapistId) {
      return json({ error: "Selected slot does not belong to the suggested therapist." }, 400);
    }
    const startsAt = new Date(value(slot, ["starts_at"]));
    if (!(startsAt.getTime() > Date.now())) return json({ error: "That time has passed. Choose another slot." }, 400);
    scheduledAt = startsAt.toISOString();
    slotMinutes = Math.round((new Date(value(slot, ["ends_at"])).getTime() - startsAt.getTime()) / 60000) || 50;
    const slotError = (await sessionClash(suggestedTherapistId ?? "", startsAt, slotMinutes, appointmentId)) || (await claimSlot(slotId, suggestedTherapistId ?? "", startsAt));
    if (slotError) return json({ error: slotError }, 409);
  }
  const claimedSlot = scheduledAt ? slotId : null;

  const contactResponse = await serviceFetch(
    `/rest/v1/contact_messages?id=eq.${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      body: JSON.stringify({
        status,
        suggested_therapist_id: suggestedTherapistId,
        assigned_to: assignedTo,
        coordinator_note: coordinatorNote,
      }),
    },
  );
  const contactResult = await contactResponse.json();

  if (!contactResponse.ok) {
    await releaseSlot(claimedSlot);
    return json({ error: contactResult?.message ?? "Could not update inquiry." }, contactResponse.status);
  }

  let appointment = null;

  const changedTherapist = value(current ?? {}, ["therapist_id"]) !== suggestedTherapistId;
  // Saving only a note or a status leaves the session, its fee and its time alone.
  const newPlan = changedTherapist || Boolean(claimedSlot);
  if (suggestedTherapistId && canPlan && (newPlan || (paymentInstructions !== undefined && current && !cancelled))) {
    const appointmentPayload = {
      therapist_id: suggestedTherapistId,
      therapist_name: therapistName,
      ...(newPlan ? {
        availability_slot_id: claimedSlot, scheduled_at: scheduledAt, ...(slotMinutes ? { duration_minutes: slotMinutes } : {}),
        client_confirmation_status: "pending", lifecycle_stage: "therapist_suggested", notification_status: "queued", status: "requested",
      } : {}),
      ...(changedTherapist ? { amount } : {}),
      ...(paymentInstructions !== undefined || !current ? { payment_instructions: paymentInstructions ?? DEFAULT_PAYMENT_INSTRUCTIONS } : {}),
    };

    const appointmentResponse = current
      ? await serviceFetch(`/rest/v1/appointments?id=eq.${encodeURIComponent(appointmentId)}`, {
          method: "PATCH",
          headers: { prefer: "return=representation" },
          body: JSON.stringify(appointmentPayload),
        })
      : await serviceFetch("/rest/v1/appointments", {
          method: "POST",
          headers: { prefer: "return=representation" },
          body: JSON.stringify({
            ...appointmentPayload,
            contact_message_id: id,
            client_name: value(message, ["name"], "Website visitor"),
            client_email: value(message, ["email"], ""),
            client_phone: value(message, ["phone"], ""),
            concern: value(message, ["message"], "Website inquiry"),
            client_confirmation_token: crypto.randomUUID(),
          }),
        });

    const appointmentResult = await appointmentResponse.json();
    if (!appointmentResponse.ok) {
      await releaseSlot(claimedSlot);
      return json({ error: appointmentResult?.message ?? "Could not update appointment." }, appointmentResponse.status);
    }
    appointment = Array.isArray(appointmentResult) ? appointmentResult[0] : appointmentResult;
    if (heldSlot && value(appointment ?? {}, ["availability_slot_id"]) !== heldSlot) await releaseSlot(heldSlot, appointmentId);

    if (!current && appointment?.id) {
      await serviceFetch(`/rest/v1/contact_messages?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify({ appointment_id: appointment.id }),
      });
    }

    if (newPlan) await queuePlaceholderNotification({
      email: value(message, ["email"], ""),
      phone: value(message, ["phone"], ""),
      template: "therapist_suggestion_pending_client_confirmation",
      payload: notificationPayload("therapist_suggestion", {
        appointmentId: appointment?.id,
        therapistName,
        scheduledAt,
      }),
    });
  }

  // A spam booking request must not keep a time slot or stay in the list of requests.
  if (status === "spam" && current && !value(message, ["request_type"]) && value(current, ["status"]) === "requested" && !current.payment_recorded_at) {
    const cancelledResponse = await serviceFetch(`/rest/v1/appointments?id=eq.${encodeURIComponent(appointmentId)}&status=eq.requested`, {
      method: "PATCH", headers: { prefer: "return=minimal" },
      body: JSON.stringify({ status: "cancelled", lifecycle_stage: "cancelled", availability_slot_id: null }),
    });
    if (cancelledResponse.ok) await releaseSlot(heldSlot, appointmentId);
  }

  await writeAuditLog({
    actorId: admin.id,
    action: "inquiry_updated",
    subjectTable: "contact_messages",
    subjectId: id,
    details: {
      status,
      suggestedTherapistId,
      coordinatorNote,
      appointmentId: appointment?.id ?? appointmentId,
      slotId,
    },
  });

  return json({
    inquiry: Array.isArray(contactResult) ? contactResult[0] : contactResult,
    appointment,
  });
}

export async function DELETE(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to delete inquiries." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);

  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  const confirmed = body.confirm === true;
  if (!id || !confirmed) return json({ error: "Inquiry id and deletion confirmation are required." }, 400);

  const messages = await getRows("contact_messages", `id=eq.${encodeURIComponent(id)}&select=id,name,appointment_id&limit=1`);
  const message = messages[0];
  if (!message) return json({ error: "Inquiry not found." }, 404);

  const response = await serviceFetch(`/rest/v1/contact_messages?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { prefer: "return=representation" },
  });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not delete inquiry." }, response.status);

  await writeAuditLog({
    actorId: admin.id,
    action: "inquiry_deleted",
    subjectTable: "contact_messages",
    subjectId: id,
    details: { name: value(message, ["name"], ""), appointmentId: value(message, ["appointment_id"], "") },
  });

  return json({ deleted: true, id });
}
