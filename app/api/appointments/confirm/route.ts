import {
  getRows,
  json,
  readBody,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  value,
} from "../../_utils/mindease";
import { releaseSlot } from "../../_utils/slots";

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
      template_key: action === "confirm" ? "client_confirmed_payment_pending" : "client_declined_suggestion",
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

export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "Appointment confirmation is not configured." }, 500);
  }

  const body = await readBody(request);
  const token = typeof body.token === "string" ? body.token.trim() : "";
  const action = typeof body.action === "string" ? body.action : "";

  if (!token || !["confirm", "decline"].includes(action)) {
    return json({ error: "Valid confirmation token and action are required." }, 400);
  }

  const appointments = await getRows(
    "appointments",
    `client_confirmation_token=eq.${encodeURIComponent(token)}&select=*&limit=1`,
  );
  const appointment = appointments[0];
  if (!appointment) return json({ error: "Appointment confirmation link is invalid." }, 404);
  // An old link must not cancel or reset a session that has moved on.
  if (value(appointment, ["client_confirmation_status"], "pending") !== "pending" || value(appointment, ["status"]) !== "requested") {
    return json({ error: "This link has already been used. Please contact the coordinator to change your session." }, 409);
  }

  const update =
    action === "confirm"
      ? {
          client_confirmation_status: "confirmed",
          lifecycle_stage: "payment_pending",
          status: "payment_pending",
          notification_status: "queued",
        }
      : {
          client_confirmation_status: "declined",
          lifecycle_stage: "cancelled",
          status: "cancelled",
          availability_slot_id: null,
          notification_status: "queued",
        };

  const response = await serviceFetch(
    `/rest/v1/appointments?id=eq.${encodeURIComponent(value(appointment, ["id"]))}`,
    {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      body: JSON.stringify(update),
    },
  );
  if (!response.ok) return json({ error: "Could not update appointment." }, response.status);

  if (action === "decline") await releaseSlot(appointment.availability_slot_id, value(appointment, ["id"]));
  await queuePlaceholderNotification(appointment, action);

  return json({
    status: update.status,
    notificationConfigured: false,
  });
}
