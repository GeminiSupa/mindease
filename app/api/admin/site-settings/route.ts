import {
  json,
  readBody,
  requireAdmin,
  serviceFetch,
  SUPABASE_SERVICE_ROLE_KEY,
  writeAuditLog,
} from "../../_utils/mindease";

type SettingsRow = {
  whatsapp_number?: string;
  display_phone?: string;
  contact_email?: string;
  email_is_placeholder?: boolean;
  updated_at?: string;
  registered_name?: string | null;
  business_registration?: string | null;
  business_address?: string | null;
};

const IDENTITY_LIMITS = { registeredName: 200, businessRegistration: 120, businessAddress: 400 } as const;
const IDENTITY_MIGRATION = "Run supabase/migrations/business_identity_registrations_reviews.sql in Supabase first. Then the business details can be saved.";

function publicSettings(row: SettingsRow) {
  return {
    whatsappNumber: row.whatsapp_number ?? "",
    displayPhone: row.display_phone ?? "",
    contactEmail: row.contact_email ?? "",
    emailIsPlaceholder: row.email_is_placeholder !== false,
    updatedAt: row.updated_at ?? "",
    registeredName: row.registered_name ?? "",
    businessRegistration: row.business_registration ?? "",
    businessAddress: row.business_address ?? "",
    identityReady: "registered_name" in row,
  };
}

async function readPersistedSettings() {
  const query = new URLSearchParams({
    id: "eq.clinic",
    select: "*",
    limit: "1",
  });
  const response = await serviceFetch(`/rest/v1/site_settings?${query}`, {
    cache: "no-store",
  });
  const result = (await response.json().catch(() => null)) as SettingsRow[] | { message?: string } | null;

  if (!response.ok) {
    const message = !Array.isArray(result) ? result?.message : undefined;
    throw new Error(message ?? "Could not read the saved public contact settings.");
  }

  const row = Array.isArray(result) ? result[0] : undefined;
  if (!row) throw new Error("The public contact settings row is missing. Run the site settings SQL migration.");
  return publicSettings(row);
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to read site settings." }, 500);
  }

  try {
    return json({ settings: await readPersistedSettings() });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Could not read public contact settings." },
      502,
    );
  }
}

function normalizePayload(body: Record<string, unknown>) {
  const whatsappNumber = typeof body.whatsappNumber === "string"
    ? body.whatsappNumber.replace(/\D/g, "")
    : "";
  const displayPhone = typeof body.displayPhone === "string" ? body.displayPhone.trim() : "";
  const contactEmail = typeof body.contactEmail === "string" ? body.contactEmail.trim().toLowerCase() : "";
  const emailIsPlaceholder = body.emailIsPlaceholder === true;

  if (!/^\d{8,15}$/.test(whatsappNumber)) {
    return { error: "WhatsApp number must contain 8 to 15 digits, including country code." };
  }
  if (displayPhone.length < 8 || displayPhone.length > 30) {
    return { error: "Display phone must be between 8 and 30 characters." };
  }
  if (
    contactEmail.length > 254 ||
    (!emailIsPlaceholder && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) ||
    (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))
  ) {
    return { error: "Enter a valid contact email address." };
  }

  return {
    payload: {
      id: "clinic",
      whatsapp_number: whatsappNumber,
      display_phone: displayPhone,
      contact_email: contactEmail,
      email_is_placeholder: emailIsPlaceholder,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update site settings." }, 500);
  }

  const body = (await readBody(request)) as Record<string, unknown>;
  const normalized = normalizePayload(body);
  if (normalized.error || !normalized.payload) return json({ error: normalized.error }, 400);

  const identity = Object.fromEntries(
    Object.entries(IDENTITY_LIMITS).map(([field, max]) => [field, typeof body[field] === "string" ? (body[field] as string).trim().slice(0, max) : ""]),
  );
  let identityReady = false;
  try {
    identityReady = (await readPersistedSettings()).identityReady;
  } catch { /* The first save creates the row. */ }
  if (!identityReady && Object.values(identity).some(Boolean)) return json({ error: IDENTITY_MIGRATION }, 409);

  const payload = {
    ...normalized.payload,
    ...(identityReady ? {
      registered_name: identity.registeredName || null,
      business_registration: identity.businessRegistration || null,
      business_address: identity.businessAddress || null,
    } : {}),
    updated_by: admin.id,
  };
  const response = await serviceFetch("/rest/v1/site_settings?on_conflict=id", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();

  if (!response.ok) {
    return json({ error: result?.message ?? "Could not update public contact settings." }, response.status);
  }

  await writeAuditLog({
    actorId: admin.id,
    action: "site_contact_settings_updated",
    subjectTable: "site_settings",
    details: {
      whatsappNumber: payload.whatsapp_number,
      displayPhone: payload.display_phone,
      contactEmail: payload.contact_email,
      emailIsPlaceholder: payload.email_is_placeholder,
      ...(identityReady ? identity : {}),
    },
  });

  try {
    const settings = await readPersistedSettings();
    return json({ settings, published: true });
  } catch (error) {
    return json(
      {
        error:
          error instanceof Error
            ? `The update was sent, but it could not be verified: ${error.message}`
            : "The update was sent, but it could not be verified.",
      },
      502,
    );
  }
}
