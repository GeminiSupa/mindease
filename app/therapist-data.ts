// Public therapist profiles and client reviews, read on the server only.
import { cache } from "react";

const SUPABASE_URL =
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://lhcjubkyyikirliafwfd.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const READ_KEY = SERVICE_KEY ?? process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type TherapistProfile = {
  id: string;
  slug: string;
  full_name: string;
  title: string;
  qualifications?: string | null;
  years_experience?: number | null;
  bio?: string | null;
  specialization?: string | null;
  languages?: string[] | null;
  therapy_methods?: string[] | null;
  session_fee?: number | null;
  currency?: string | null;
  availability_status?: string | null;
  profile_image_url?: string | null;
  rating?: number | null;
  review_count?: number | null;
  country_of_origin?: string | null;
  country_code?: string | null;
  registration_body?: string | null;
  registration_number?: string | null;
  registration_checked_at?: string | null;
};

export type OpenSlot = { id: string; therapist_id: string; starts_at: string; ends_at: string };
export type ClientReview = { id: string; therapist_id: string; client_name: string; rating: number; body: string; created_at: string };

const BASE = "id,slug,full_name,title,qualifications,years_experience,bio,specialization,languages,therapy_methods,session_fee,currency,availability_status,profile_image_url";
// Newest columns first, so an older database still returns every column it has.
const SELECTS = [
  `${BASE},rating,review_count,country_of_origin,country_code,registration_body,registration_number,registration_checked_at`,
  `${BASE},rating,review_count,country_of_origin,country_code`,
  `${BASE},rating,review_count`,
  BASE,
];

function read(table: string, query: Record<string, string>, key = READ_KEY) {
  return fetch(`${SUPABASE_URL}/rest/v1/${table}?${new URLSearchParams(query)}`, {
    headers: { apikey: key ?? "", authorization: `Bearer ${key}` },
    cache: "no-store",
  });
}

/** Approved, published therapists. Empty when the database cannot be reached: never sample people. */
export const getApprovedTherapists = cache(async (): Promise<TherapistProfile[]> => {
  if (!READ_KEY) return [];
  try {
    for (const select of SELECTS) {
      const response = await read("therapists", { select, is_active: "eq.true", approval_status: "eq.approved", order: "is_featured.desc,created_at.desc", limit: "100" });
      if (response.ok) return (await response.json()) as TherapistProfile[];
    }
  } catch { /* handled below */ }
  return [];
});

export async function getTherapistBySlug(slug: string) {
  return (await getApprovedTherapists()).find((therapist) => therapist.slug === slug) ?? null;
}

export function acceptsClients(therapist: TherapistProfile) {
  return therapist.availability_status?.trim().toLowerCase() !== "unavailable";
}

/** Therapists who list the closest focus first; the others keep their order. */
export function matchesFirst(therapists: TherapistProfile[], first?: RegExp) {
  const rank = (item: TherapistProfile) => Number(first?.test(item.specialization ?? "") ?? false);
  return first ? [...therapists].sort((a, b) => rank(b) - rank(a)) : therapists;
}

/** Approved times that are still free, from a few hours ahead so the coordinator has time to confirm. */
export const getOpenSlots = cache(async (): Promise<OpenSlot[]> => {
  if (!READ_KEY) return [];
  try {
    const response = await read("availability_slots", {
      select: "id,therapist_id,starts_at,ends_at",
      is_booked: "eq.false", slot_type: "eq.available", approval_status: "eq.approved",
      starts_at: `gte.${new Date(Date.now() + 3 * 3600000).toISOString()}`,
      order: "starts_at.asc", limit: "500",
    });
    return response.ok ? ((await response.json()) as OpenSlot[]) : [];
  } catch {
    return [];
  }
});

/** Reviews an admin has approved. Each is tied to a completed session and was sent with consent to publish. */
export const getApprovedReviews = cache(async (): Promise<ClientReview[]> => {
  if (!SERVICE_KEY) return [];
  try {
    const response = await read("reviews", {
      select: "id,therapist_id,client_name,rating,body,created_at",
      is_approved: "eq.true", appointment_id: "not.is.null", publish_consent_at: "not.is.null",
      order: "created_at.desc", limit: "100",
    }, SERVICE_KEY);
    if (!response.ok) return [];
    const rows = (await response.json()) as ClientReview[];
    return rows.filter((row) => row.body?.trim());
  } catch {
    return [];
  }
});
