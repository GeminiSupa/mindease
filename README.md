# vinext-starter

A clean full-stack starter running on
[vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and
Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`

## Quick Start

```bash
npm install
npm run dev
npm run build
```

## Supabase Setup

Run the SQL files in the Supabase SQL Editor for the project configured by
`SUPABASE_URL`, in this order:

1. `supabase/mindease-admin-schema.sql`
2. `supabase/mindease-production-upgrade.sql`
3. `supabase/migrations/clinical_records_and_assessments.sql`
4. `supabase/migrations/enhance_lead_capture_attribution.sql`
5. `supabase/migrations/controlled_referral_workflow.sql`
6. `supabase/migrations/referral_online_sessions.sql`
7. `supabase/migrations/client_portal_accounts.sql`
8. `supabase/mindease-site-settings.sql`
9. `supabase/grant-saeed-admin.sql`
10. `supabase/migrations/google_calendar_meet.sql` (only for Google Calendar + Meet)
11. `supabase/migrations/security_hardening.sql`
12. `supabase/migrations/business_identity_registrations_reviews.sql`
13. `supabase/migrations/admin_alerts.sql` (new-request alerts on admin phones and computers)
14. `supabase/migrations/content_from_ux4u.sql` (articles sent from the UX4U dashboard)

The site settings migration creates and seeds `public.site_settings`, then
reloads the PostgREST schema cache so the admin settings screen can use it
immediately.

The clinical migration adds consent-gated case records, intake history,
treatment plans, signed progress and psychotherapy notes, PHQ-9/GAD-7
assignments, and a private document bucket. Clinical files are never placed in
the public media bucket. Apply local retention, breach-response, consent, and
record-release policies appropriate to every jurisdiction in which the clinic
operates before using these features with real clients.

The controlled referral migration adds limited-data therapist review, explicit
client consent, secure coordinator messages, reassignment, and access history.
Apply it before opening the new Referral pipeline or therapist Referral inbox.

The online sessions migration lets the coordinator add phone/WhatsApp clients
manually, book an online session for a consented referral, and share a private
`/session/<token>` join page. The video-room address is only released from 15
minutes before the start, every release is logged, and the therapist starts the
room from their Referral inbox.

The client portal migration adds client sign-ins and editable client records:

- Admin → Clients: edit a client's name, contact, city and timezone (upcoming
  sessions update too), and create, suspend or remove their portal sign-in,
  change its email, set a temporary password or email a reset link.
- Admin → Therapists → Edit profile & login: change a therapist's sign-in
  email, set a temporary password, email a reset link or suspend sign-in.
- Therapist → Account & security: change own email (confirmed by email) and
  password; both need the current password.
- Therapist → Clinical records: edit the client's chart details and case
  status, and choose which goals and documents the client can see.
- Clients sign in at `/client/login` and see sessions with join pages,
  questionnaires and scores, shared goals and documents, fees, consents, their
  own details, and can send requests that arrive in Client inquiries.
  Clinical notes, formulation and risk records are never shown to clients.

### Google Calendar + Google Meet (optional)

Sessions booked from Admin → Referrals can use **Google Meet (automatic)**. The
app creates the event in the connected clinic Google account's calendar with a
new Meet link, sends the therapist (and, if ticked, the client) a calendar
invitation, moves the event when the session is rescheduled and deletes it when
the session is cancelled. The client still joins from their `/session/<token>`
page.

1. In [Google Cloud Console](https://console.cloud.google.com/) create a project
   and enable the **Google Calendar API**.
2. Under Google Auth Platform, set up the consent screen. With Google Workspace,
   choose **Internal**. With a personal Gmail account choose **External** and
   publish the app (an app left in "Testing" loses its sign-in after 7 days;
   Google may ask you to verify it because it uses the calendar permission).
3. Create an OAuth client of type **Web application** and add this authorized
   redirect URI for every address the admin is used from, for example
   `https://your-domain/api/admin/google/callback` and
   `http://127.0.0.1:3000/api/admin/google/callback`.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server (see
   `.env.example`) and run `supabase/migrations/google_calendar_meet.sql`.
5. In Admin → Referrals, press **Connect Google account** and sign in with the
   clinic account. Its sign-in is stored encrypted and only the server reads it.

People on the invitation join the Meet straight away when they are signed in to
Google with that email. Anyone else has to ask to join and must be let in by the
meeting's host, the clinic account. For therapy sessions a Google Workspace
account is recommended over free Gmail.

This starter does not use `wrangler.jsonc`.

## Included Shape

- edit site code under `app/`
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/schema.ts` starts intentionally empty
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Email and name are intended for display or contact purposes.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- Use `chatGPTSignInPath(returnTo)` and `chatGPTSignOutPath(returnTo)` for
  browser links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

## Useful Commands

- `npm run dev`: start local development
- `npm run build`: verify the vinext build output
- `npm test`: build the starter and verify its rendered loading skeleton
- `npm run db:generate`: generate Drizzle migrations after schema changes

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
