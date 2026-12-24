import { getRows, json, readBody, requireAdmin, serviceFetch, SUPABASE_SERVICE_ROLE_KEY, writeAuditLog } from "../../_utils/mindease";
import { guessFromPhone, isValidTimezone, normalizePhone } from "../../../session-utils";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Unauthorized" }, 401);

  const rows = await getRows(
    "leads",
    "select=*&order=created_at.desc&limit=500",
  );

  const leads = rows.map((row) => ({
    id: String(row.id ?? ""),
    contactMethod: String(row.contact_method ?? ""),
    contactValue: String(row.contact_value ?? ""),
    source: String(row.source ?? "directory_gate"),
    createdAt: String(row.created_at ?? ""),
    name: String(row.name ?? ""), city: String(row.city ?? ""), inferredCity: String(row.inferred_city ?? ""), region: String(row.region ?? ""), countryCode: String(row.country_code ?? ""),
    ipPrefix: String(row.ip_prefix ?? ""), ipHash: String(row.ip_hash ?? ""), referrer: String(row.referrer ?? ""), landingPage: String(row.landing_page ?? row.page_url ?? ""),
    utmSource: String(row.utm_source ?? ""), utmMedium: String(row.utm_medium ?? ""), utmCampaign: String(row.utm_campaign ?? ""),
    browserLanguage: String(row.browser_language ?? ""), timezone: String(row.timezone ?? ""), deviceType: String(row.device_type ?? ""),
    consentAccepted: row.consent_accepted === true, leadStatus: String(row.lead_status ?? "new"), leadScore: Number(row.lead_score) || 0,
    notes: String(row.notes ?? ""), converted: row.converted === true, hasPortal: Boolean(row.client_user_id),
  }));

  return json({ leads });
}

// Coordinator adds a client who reached the clinic by phone, WhatsApp, email or referral.
export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Lead management is not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Unauthorized" }, 401);
  const body = await readBody(request);
  const name = String(body.name ?? "").trim().slice(0, 120);
  const contactMethod = body.contactMethod === "email" ? "email" : "whatsapp";
  const rawContact = String(body.contactValue ?? "").trim();
  const contactValue = contactMethod === "email" ? rawContact.toLowerCase().slice(0, 200) : normalizePhone(rawContact);
  if (!name) return json({ error: "Add a client name or reference code (e.g. AB1)." }, 400);
  if (contactMethod === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue)) return json({ error: "Enter a valid email address." }, 400);
  if (contactMethod === "whatsapp" && !contactValue) return json({ error: "Enter the phone number in international format, starting with + and the country code (e.g. +81 90 1234 5678)." }, 400);
  const guess = contactMethod === "whatsapp" ? guessFromPhone(contactValue) : null;
  const timezone = isValidTimezone(String(body.timezone ?? "")) ? String(body.timezone) : guess?.timezone ?? "";

  const existing = await getRows("leads", `contact_value=eq.${encodeURIComponent(contactValue)}&select=id,name&limit=1`);
  if (existing.length) return json({ error: `This contact already exists as "${String(existing[0].name || "an existing lead")}". Choose it from the lead list instead.`, leadId: existing[0].id }, 409);

  const payload = {
    name, contact_method: contactMethod, contact_value: contactValue, source: "coordinator_manual",
    city: String(body.city ?? "").trim().slice(0, 120) || null,
    country_code: String(body.countryCode ?? guess?.countryCode ?? "").trim().toUpperCase().slice(0, 2) || null,
    timezone: timezone || null, lead_status: "qualified", lead_score: 80,
    notes: String(body.notes ?? "").trim().slice(0, 2000), last_contacted_at: new Date().toISOString(), created_by: admin.id,
  };
  const response = await serviceFetch("/rest/v1/leads", { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not add client." }, response.status);
  const lead = Array.isArray(result) ? result[0] : result;
  await writeAuditLog({ actorId: admin.id, action: "lead_created_manually", subjectTable: "leads", subjectId: String(lead.id), details: { contactMethod } });
  return json({ lead }, 201);
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Lead management is not configured." }, 500);
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Unauthorized" }, 401);
  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  if (body.action === "edit_details") return editDetails(id, admin.id, body);
  const leadStatus = typeof body.leadStatus === "string" && ["new", "contacted", "qualified", "booked", "not_interested"].includes(body.leadStatus) ? body.leadStatus : "";
  if (!id || !leadStatus) return json({ error: "Lead and status are required." }, 400);
  const [current] = await getRows("leads", `id=eq.${encodeURIComponent(id)}&select=converted_at,last_contacted_at&limit=1`);
  if (!current) return json({ error: "Client not found." }, 404);
  const converted = leadStatus === "booked" || body.converted === true;
  const now = new Date().toISOString();
  const update = { lead_status: leadStatus, ...(typeof body.notes === "string" ? { notes: body.notes.trim().slice(0, 2000) } : {}), converted,
    // The first booking date and the last contact date are history, so another save must not erase them.
    converted_at: converted ? current.converted_at ?? now : null, last_contacted_at: ["contacted", "qualified", "booked"].includes(leadStatus) ? now : current.last_contacted_at ?? null };
  const response = await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify(update) });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not update lead." }, response.status);
  await writeAuditLog({ actorId: admin.id, action: "lead_status_updated", subjectTable: "leads", subjectId: id, details: { leadStatus, converted } });
  return json({ lead: Array.isArray(result) ? result[0] : result });
}

// Coordinator corrects a client's name, contact details, location or timezone.
// Upcoming sessions are updated too, so reminders and invites use the new details.
async function editDetails(id: string, adminId: string, body: Record<string, unknown>) {
  if (!id) return json({ error: "Client is required." }, 400);
  const [current] = await getRows("leads", `id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  if (!current) return json({ error: "Client not found." }, 404);
  const name = String(body.name ?? "").trim().slice(0, 120);
  const contactMethod = body.contactMethod === "email" ? "email" : "whatsapp";
  const rawContact = String(body.contactValue ?? "").trim();
  const contactValue = contactMethod === "email" ? rawContact.toLowerCase().slice(0, 200) : normalizePhone(rawContact);
  if (!name) return json({ error: "Add a client name or reference code." }, 400);
  if (contactMethod === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue)) return json({ error: "Enter a valid email address." }, 400);
  if (contactMethod === "whatsapp" && !contactValue) return json({ error: "Enter the phone number in international format, starting with + and the country code." }, 400);
  const duplicate = await getRows("leads", `contact_value=eq.${encodeURIComponent(contactValue)}&id=neq.${encodeURIComponent(id)}&select=id,name&limit=1`);
  if (duplicate.length) return json({ error: `Another client ("${String(duplicate[0].name || "unnamed")}") already uses this contact.` }, 409);
  const timezone = String(body.timezone ?? "");
  const countryCode = String(body.countryCode ?? "").trim().toUpperCase();
  const update = {
    name, contact_method: contactMethod, contact_value: contactValue,
    city: String(body.city ?? "").trim().slice(0, 120) || null,
    country_code: /^[A-Z]{2}$/.test(countryCode) ? countryCode : null,
    timezone: isValidTimezone(timezone) ? timezone : null,
    notes: String(body.notes ?? "").trim().slice(0, 2000),
  };
  const response = await serviceFetch(`/rest/v1/leads?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify(update) });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not update client." }, response.status);

  await serviceFetch(`/rest/v1/appointments?lead_id=eq.${encodeURIComponent(id)}&status=not.in.(completed,cancelled,no_show)`, {
    method: "PATCH", headers: { prefer: "return=minimal" },
    body: JSON.stringify({ client_name: name, client_phone: contactMethod === "email" ? null : contactValue, client_email: contactMethod === "email" ? contactValue : null, ...(update.timezone ? { client_timezone: update.timezone } : {}) }),
  });
  if (current.client_user_id) {
    await serviceFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(String(current.client_user_id))}`, {
      method: "PATCH", headers: { prefer: "return=minimal" },
      body: JSON.stringify({ full_name: name, ...(contactMethod === "email" ? {} : { phone: contactValue }), ...(update.timezone ? { timezone: update.timezone } : {}), updated_at: new Date().toISOString() }),
    });
  }
  await writeAuditLog({ actorId: adminId, action: "lead_details_edited", subjectTable: "leads", subjectId: id, details: { fields: Object.keys(update) } });
  return json({ lead: Array.isArray(result) ? result[0] : result });
}
