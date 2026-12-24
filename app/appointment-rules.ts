// Which changes make sense for a session in its current state. The server refuses the
// rest, and the admin page uses the same rules to show only the buttons that will work.

export type AppointmentAction = "mark_payment_pending" | "record_payment" | "confirm_session" | "complete" | "no_show" | "cancel" | "set_time";
type State = { status: string; scheduledAt: string; paid: boolean; fromReferral?: boolean };

const OPEN = ["requested", "payment_pending", "confirmed", "reschedule_requested"];

/** Returns why an action is not possible, or "" when it is. */
export function appointmentProblem(action: AppointmentAction, { status, scheduledAt, paid, fromReferral }: State, now = Date.now()) {
  const at = scheduledAt ? new Date(scheduledAt).getTime() : NaN;
  const hasTime = !Number.isNaN(at);
  const isOpen = OPEN.includes(status);
  const closed = `This session is already ${status === "no_show" ? "marked as not attended" : status.replaceAll("_", " ")}.`;

  switch (action) {
    case "mark_payment_pending":
      if (paid) return "Payment is already recorded for this session.";
      return isOpen && status !== "payment_pending" ? "" : closed;
    case "confirm_session":
      if (!isOpen || status === "confirmed") return closed;
      if (!hasTime) return "Set the session time first, then confirm it.";
      return at > now ? "" : "The session time has passed. Set a new time, or mark the session as complete.";
    case "complete":
    case "no_show":
      if (status === "cancelled" || status === (action === "complete" ? "completed" : "no_show")) return closed;
      if (!hasTime) return "Set the session time first.";
      return at <= now ? "" : "This session has not started yet.";
    case "cancel":
      return isOpen ? "" : closed;
    case "set_time":
      if (!isOpen) return closed;
      return fromReferral ? "This session was booked from a referral. Change its time in Referrals, so the join link and calendar stay correct." : "";
    default:
      return "";
  }
}
