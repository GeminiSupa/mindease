import {
  getRows,
  getRowsResult,
  json,
  readBody,
  requireAdmin,
  serviceFetch,
  slugify,
  SUPABASE_SERVICE_ROLE_KEY,
  writeAuditLog,
} from "../../_utils/mindease";
import { cleanEmail, createAuthAccount, deleteAuthAccount, passwordProblem } from "../../_utils/accounts";

function trimmedText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

/** Experience and fee as numbers, or an error message. */
function readNumbers(body: Record<string, unknown>) {
  const yearsExperience = Number(body.yearsExperience || 0);
  const sessionFee = Number(body.sessionFee || 0);
  if (!Number.isFinite(yearsExperience) || yearsExperience < 0 || yearsExperience > 80) return { error: "Experience must be between 0 and 80 years." };
  if (!Number.isFinite(sessionFee) || sessionFee < 0 || sessionFee > 1000000) return { error: "Session fee must be a number between 0 and 1,000,000, for example 2500." };
  return { yearsExperience: Math.round(yearsExperience), sessionFee };
}

export async function POST(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to create therapists." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) {
    return json({ error: "Admin access required." }, 403);
  }

  const body = await readBody(request);
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email = cleanEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!fullName) {
    return json({ error: "Therapist name is required." }, 400);
  }

  if (!email || !password) {
    return json({ error: "Enter a valid login email and a temporary password for the therapist." }, 400);
  }

  const weakPassword = passwordProblem(password);
  if (weakPassword) return json({ error: weakPassword }, 400);
  const numbers = readNumbers(body);
  if (numbers.error) return json({ error: numbers.error }, 400);

  const created = await createAuthAccount({ email, password, fullName, role: "therapist" });
  if (created.error || !created.account?.id) {
    const duplicate = /already|registered|exists/i.test(created.error ?? "");
    return json({ error: duplicate ? "That email already has a MindEase sign-in. Use a different email for this therapist." : created.error ?? "Could not create therapist login." }, duplicate ? 409 : 400);
  }
  const userId = created.account.id;
  try {

    const profileResponse = await serviceFetch("/rest/v1/profiles", {
      method: "POST",
      headers: { prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        id: userId,
        full_name: fullName,
        email,
        role: "therapist",
      }),
    });

    if (!profileResponse.ok) {
      const result = await profileResponse.json().catch(() => null);
      throw new Error(result?.message ?? "Could not set up the therapist account.");
    }

    await writeAuditLog({
      actorId: admin.id,
      action: "therapist_credentials_created",
      subjectTable: "profiles",
      subjectId: userId,
      details: { email, fullName },
    });

    const baseSlug = slugify(fullName) || crypto.randomUUID();
    const profileImageUrl =
      typeof body.profileImageUrl === "string" &&
      body.profileImageUrl.includes("/storage/v1/object/public/mindease-media/therapists/")
        ? body.profileImageUrl.trim()
        : "";

    const payload = {
      user_id: userId,
      slug: `${baseSlug}-${userId.slice(0, 6)}`,
      full_name: fullName,
      title:
        typeof body.title === "string" && body.title.trim()
          ? body.title.trim()
          : "Clinical Psychologist",
      qualifications:
        typeof body.qualifications === "string" ? body.qualifications.trim() : "",
      specialization:
        typeof body.specialization === "string" ? body.specialization.trim() : "",
      bio: typeof body.bio === "string" ? body.bio.trim() : "",
      profile_image_url: profileImageUrl,
      years_experience: numbers.yearsExperience,
      session_fee: numbers.sessionFee,
      country_of_origin: trimmedText(body.countryOfOrigin, 100) || "Pakistan",
      country_code: /^[A-Za-z]{2}$/.test(trimmedText(body.countryCode, 2))
        ? trimmedText(body.countryCode, 2).toUpperCase()
        : "PK",
      languages:
        typeof body.languages === "string"
          ? body.languages
              .split(",")
              .map((item: string) => item.trim())
              .filter(Boolean)
          : ["Urdu", "English"],
      is_active: false,
      approval_status: "pending",
      availability_status: "Pending admin approval",
    };

    const response = await serviceFetch("/rest/v1/therapists", {
      method: "POST",
      headers: { prefer: "return=representation" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result?.message ?? "Could not create therapist profile.");
    }

    const therapist = Array.isArray(result) ? result[0] : result;
    await writeAuditLog({
      actorId: admin.id,
      action: "therapist_profile_created",
      subjectTable: "therapists",
      subjectId: therapist?.id,
      details: { fullName },
    });

    return json(
      {
        therapist,
        credentialsCreated: true,
        loginUrl: "/therapist/login",
      },
      201,
    );
  } catch (error) {
    // Without this, the unfinished sign-in would block a second try with "email already exists".
    await deleteAuthAccount(userId).catch(() => false);
    return json({ error: `${error instanceof Error ? error.message : "Could not create therapist."} Nothing was created, so you can try again.` }, 500);
  }
}

export async function PATCH(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to update therapists." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) {
    return json({ error: "Admin access required." }, 403);
  }

  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  const action = typeof body.action === "string" ? body.action : "";

  if (!id || !["approve", "reject", "hide", "edit"].includes(action)) {
    return json({ error: "Valid therapist id and action are required." }, 400);
  }

  let update: Record<string, unknown>;

  if (action === "edit") {
    const fullName = trimmedText(body.fullName, 120);
    const title = trimmedText(body.title, 120);
    const numbers = readNumbers(body);
    const profileImageUrl = trimmedText(body.profileImageUrl, 2000);

    if (!fullName || !title) {
      return json({ error: "Therapist name and professional title are required." }, 400);
    }

    if (numbers.error) return json({ error: numbers.error }, 400);

    if (profileImageUrl && !profileImageUrl.startsWith("https://") && !profileImageUrl.startsWith("/")) {
      return json({ error: "Profile image must use a secure URL or a site image path." }, 400);
    }

    const languages = trimmedText(body.languages, 300)
      .split(",")
      .map((language) => language.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 8);

    update = {
      full_name: fullName,
      title,
      qualifications: trimmedText(body.qualifications, 300),
      specialization: trimmedText(body.specialization, 500),
      languages: languages.length ? languages : ["Urdu", "English"],
      years_experience: numbers.yearsExperience,
      session_fee: numbers.sessionFee,
      profile_image_url: profileImageUrl,
      bio: trimmedText(body.bio, 2000),
      availability_status: trimmedText(body.availabilityStatus, 120) || "Available",
      country_of_origin: trimmedText(body.countryOfOrigin, 100) || "Pakistan",
      country_code: /^[A-Za-z]{2}$/.test(trimmedText(body.countryCode, 2))
        ? trimmedText(body.countryCode, 2).toUpperCase()
        : "PK",
    };

    const registrationBody = trimmedText(body.registrationBody, 160);
    const registrationNumber = trimmedText(body.registrationNumber, 80);
    const [existing] = await getRows("therapists", `id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    if (existing && "registration_body" in existing) {
      // "Checked" needs something to check, and keeps its first date until it is unticked or the details change.
      const same = (existing.registration_body ?? "") === registrationBody && (existing.registration_number ?? "") === registrationNumber;
      const checked = body.registrationChecked === true && Boolean(registrationBody || registrationNumber);
      Object.assign(update, {
        registration_body: registrationBody || null,
        registration_number: registrationNumber || null,
        registration_checked_at: checked ? (same && existing.registration_checked_at) || new Date().toISOString() : null,
      });
    } else if (registrationBody || registrationNumber) {
      return json({ error: "Run supabase/migrations/business_identity_registrations_reviews.sql in Supabase first. Then the registration details can be saved." }, 409);
    }
  } else {
    update =
      action === "approve"
      ? {
          approval_status: "approved",
          is_active: true,
          availability_status: "Available",
          approved_at: new Date().toISOString(),
          approved_by: admin.id,
        }
      : action === "hide"
        ? {
            is_active: false,
            availability_status: "Hidden by admin",
          }
        : {
          approval_status: "rejected",
          is_active: false,
          availability_status: "Rejected by admin",
        };
  }

  const response = await serviceFetch(`/rest/v1/therapists?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { prefer: "return=representation" },
    body: JSON.stringify(update),
  });
  const result = await response.json();

  if (!response.ok) {
    return json({ error: result?.message ?? "Could not update therapist profile." }, response.status);
  }

  if (Array.isArray(result) && !result.length) return json({ error: "Therapist not found." }, 404);

  await writeAuditLog({
    actorId: admin.id,
    action: `therapist_${action}`,
    subjectTable: "therapists",
    subjectId: id,
    details: update,
  });

  return json({ therapist: Array.isArray(result) ? result[0] : result });
}

export async function DELETE(request: Request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "SUPABASE_SERVICE_ROLE_KEY is required to delete therapists." }, 500);
  }

  const admin = await requireAdmin(request);
  if (!admin) return json({ error: "Admin access required." }, 403);

  const body = await readBody(request);
  const id = typeof body.id === "string" ? body.id : "";
  const confirmed = body.confirm === true;
  if (!id || !confirmed) return json({ error: "Therapist id and deletion confirmation are required." }, 400);

  const therapists = await getRows("therapists", `id=eq.${encodeURIComponent(id)}&select=id,user_id,full_name&limit=1`);
  const therapist = therapists[0];
  if (!therapist) return json({ error: "Therapist not found." }, 404);

  const [upcoming, cases, referrals] = await Promise.all([
    getRowsResult("appointments", `therapist_id=eq.${encodeURIComponent(id)}&status=in.(payment_pending,confirmed,reschedule_requested)&select=id&limit=100`),
    getRowsResult("clinical_cases", `therapist_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
    getRowsResult("client_referrals", `therapist_id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
  ]);
  if (upcoming.error) return json({ error: "This therapist's sessions could not be checked. Please try again." }, 502);
  if (upcoming.rows.length) return json({ error: `This therapist still has ${upcoming.rows.length} open ${upcoming.rows.length === 1 ? "session" : "sessions"}. Complete or cancel them first, or hide the profile instead.` }, 409);
  if (cases.rows.length || referrals.rows.length) return json({ error: "This therapist has clinical records or referrals that the clinic must keep, so the profile cannot be deleted. Hide it from the site and suspend the sign-in instead." }, 409);

  const response = await serviceFetch(`/rest/v1/therapists?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { prefer: "return=representation" },
  });
  const result = await response.json();
  if (!response.ok) return json({ error: result?.message ?? "Could not delete therapist profile." }, response.status);

  const userId = typeof therapist.user_id === "string" ? therapist.user_id : "";
  let accountDeleted = false;
  if (userId) {
    accountDeleted = await deleteAuthAccount(userId);
  }

  await writeAuditLog({
    actorId: admin.id,
    action: "therapist_deleted",
    subjectTable: "therapists",
    subjectId: id,
    details: { fullName: therapist.full_name, userId, accountDeleted },
  });

  return json({ deleted: true, id, accountDeleted });
}
