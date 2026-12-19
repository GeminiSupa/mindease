import { cache } from "react";

const SUPABASE_URL =
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://lhcjubkyyikirliafwfd.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export type PublicContactSettings = {
  whatsappNumber: string;
  displayPhone: string;
  contactEmail: string;
  emailIsPlaceholder: boolean;
  /** Empty until an admin fills them in. Pages must hide an empty value, never invent one. */
  registeredName: string;
  businessRegistration: string;
  businessAddress: string;
};

export const defaultContactSettings: PublicContactSettings = {
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
  displayPhone: process.env.NEXT_PUBLIC_DISPLAY_PHONE ?? "",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  emailIsPlaceholder: process.env.NEXT_PUBLIC_CONTACT_EMAIL_IS_PLACEHOLDER !== "false",
  registeredName: "",
  businessRegistration: "",
  businessAddress: "",
};

type SettingsRow = {
  whatsapp_number?: string;
  display_phone?: string;
  contact_email?: string;
  email_is_placeholder?: boolean;
  registered_name?: string | null;
  business_registration?: string | null;
  business_address?: string | null;
};

const CONTACT_FIELDS = "whatsapp_number,display_phone,contact_email,email_is_placeholder";
const IDENTITY_FIELDS = "registered_name,business_registration,business_address";

// cache() keeps this to one database read per page, although the layout, the page and the footer all ask for it.
export const getPublicContactSettings = cache(async (): Promise<PublicContactSettings> => {
  // This module is only imported by server components. Prefer the server-only
  // key so a missing public grant cannot make a successful admin update look
  // like it was ignored. The anon key remains a safe fallback for local/demo
  // builds where no service key is configured.
  const readKey = SUPABASE_SERVICE_ROLE_KEY ?? SUPABASE_ANON_KEY;
  if (!readKey) return defaultContactSettings;

  const load = (select: string) => {
    const query = new URLSearchParams({ id: "eq.clinic", select, limit: "1" });
    return fetch(`${SUPABASE_URL}/rest/v1/site_settings?${query}`, {
      headers: {
        apikey: readKey,
        authorization: `Bearer ${readKey}`,
      },
      cache: "no-store",
    });
  };

  try {
    let response = await load(`${CONTACT_FIELDS},${IDENTITY_FIELDS}`);
    // The business columns are missing until their migration is run.
    if (!response.ok) response = await load(CONTACT_FIELDS);
    if (!response.ok) return defaultContactSettings;
    const rows = (await response.json()) as SettingsRow[];
    const row = rows[0];
    if (!row) return defaultContactSettings;

    return {
      whatsappNumber: row.whatsapp_number || defaultContactSettings.whatsappNumber,
      displayPhone: row.display_phone || defaultContactSettings.displayPhone,
      contactEmail: row.contact_email || defaultContactSettings.contactEmail,
      emailIsPlaceholder: row.email_is_placeholder ?? defaultContactSettings.emailIsPlaceholder,
      registeredName: row.registered_name?.trim() ?? "",
      businessRegistration: row.business_registration?.trim() ?? "",
      businessAddress: row.business_address?.trim() ?? "",
    };
  } catch {
    return defaultContactSettings;
  }
});

export function phoneHref(displayPhone: string) {
  return `tel:${displayPhone.replace(/[^+\d]/g, "")}`;
}

/** Only the contact routes that really work, ready to show or link. */
export function contactRoutes(settings: PublicContactSettings) {
  const whatsapp = /^\d{8,15}$/.test(settings.whatsappNumber) ? `https://wa.me/${settings.whatsappNumber}` : "";
  const phone = /\d{8,15}/.test(settings.displayPhone.replace(/\D/g, "")) ? settings.displayPhone : "";
  const email = !settings.emailIsPlaceholder && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.contactEmail) ? settings.contactEmail : "";
  return { whatsapp, phone, email };
}
