"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Account = { id: string; email: string; pendingEmail: string; createdAt: string; lastSignInAt: string; emailConfirmed: boolean; suspended: boolean };
type Props = { kind: "therapist" | "client"; id: string; name: string; token?: string; suggestedEmail?: string; onChanged?: () => void };

const when = (iso: string) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never");

/** A readable temporary password: 12 characters, letters and digits, no look-alike characters. */
export function temporaryPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = letters + digits;
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (byte) => all[byte % all.length]);
  chars[3] = digits[bytes[3] % digits.length];
  chars[8] = letters[bytes[8] % letters.length];
  return chars.join("");
}

export default function AccountAccess({ kind, id, name, token, suggestedEmail = "", onChanged }: Props) {
  const headers = useMemo(() => ({ "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }), [token]);
  const [account, setAccount] = useState<Account | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState(suggestedEmail);
  const [password, setPassword] = useState("");
  const [panel, setPanel] = useState<"" | "email" | "password">("");
  const loginUrl = typeof window === "undefined" ? "" : `${window.location.origin}/${kind}/login`;

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/accounts?kind=${kind}&id=${encodeURIComponent(id)}`, { headers, cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Could not load sign-in details.");
    setAccount(body.account ?? null);
    setLoaded(true);
  }, [headers, id, kind]);

  // Account details are loaded after hydration for the selected record.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setError(""); setNotice(""); setPanel(""); void load().catch((reason: Error) => { setError(reason.message); setLoaded(true); }); }, [load]);

  async function send(method: "POST" | "PATCH" | "DELETE", payload: Record<string, unknown>) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/accounts", { method, headers, body: JSON.stringify({ kind, id, ...payload }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not update the account.");
      setNotice(body.message ?? (method === "POST" ? `Portal account created for ${name}. Share the sign-in page and temporary password privately.` : method === "DELETE" ? "Portal sign-in removed. The client's records are kept." : "Saved."));
      setPanel("");
      await load();
      onChanged?.();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update the account.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function copy(textToCopy: string) {
    void navigator.clipboard.writeText(textToCopy).then(() => setNotice("Copied to clipboard."), () => setError("Copy failed. Select the text and copy it manually."));
  }

  const passwordField = <label>Temporary password<span className="account-password-row"><input autoComplete="new-password" minLength={8} onChange={(event) => setPassword(event.target.value)} required type="text" value={password} /><button className="secondary" onClick={() => setPassword(temporaryPassword())} type="button">Generate</button></span><small>At least 8 characters with a letter and a number. Share it privately, for example on WhatsApp or by phone, and ask them to change it.</small></label>;

  return <section className="account-access" aria-label={`${name} sign-in and security`}>
    <div className="account-access-head"><span>Sign-in &amp; security</span><strong>{kind === "client" ? "Client portal account" : "Therapist portal login"}</strong></div>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
    {!loaded ? <p className="account-muted">Loading sign-in details…</p> : account ? <>
      <dl className="account-facts">
        <div><dt>Sign-in email</dt><dd>{account.email || "—"}{account.pendingEmail ? <small>Waiting for confirmation: {account.pendingEmail}</small> : null}</dd></div>
        <div><dt>Status</dt><dd className={account.suspended ? "account-off" : "account-on"}>{account.suspended ? "Suspended" : "Active"}</dd></div>
        <div><dt>Last sign-in</dt><dd>{when(account.lastSignInAt)}</dd></div>
        <div><dt>Created</dt><dd>{when(account.createdAt)}</dd></div>
      </dl>
      <div className="share-row">
        <button className="secondary" disabled={busy} onClick={() => { setPanel(panel === "email" ? "" : "email"); setEmail(account.email); }} type="button">Change email</button>
        <button className="secondary" disabled={busy} onClick={() => { setPanel(panel === "password" ? "" : "password"); setPassword(temporaryPassword()); }} type="button">Set temporary password</button>
        <button className="secondary" disabled={busy} onClick={() => void send("PATCH", { action: "send_reset" })} type="button">Email reset link</button>
        <button className="secondary" disabled={busy} onClick={() => copy(loginUrl)} type="button">Copy sign-in link</button>
        {account.suspended
          ? <button className="secondary" disabled={busy} onClick={() => void send("PATCH", { action: "restore" })} type="button">Restore access</button>
          : <button className="secondary danger-text" disabled={busy} onClick={() => { if (confirm(`Suspend sign-in for ${name}? Their records stay, but they cannot sign in until restored.`)) void send("PATCH", { action: "suspend" }); }} type="button">Suspend sign-in</button>}
        {kind === "client" ? <button className="secondary danger-text" disabled={busy} onClick={() => { if (confirm(`Remove the portal sign-in for ${name}? Sessions, cases and records are kept. You can create a new account later.`)) void send("DELETE", { confirm: true }); }} type="button">Remove portal account</button> : null}
      </div>
      {panel === "email" ? <form className="admin-form-grid single account-form" onSubmit={(event) => { event.preventDefault(); void send("PATCH", { action: "set_email", email }); }}>
        <label>New sign-in email<input autoComplete="off" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /><small>Changes immediately. The old email stops working for sign-in.</small></label>
        <button disabled={busy || !email} type="submit">{busy ? "Saving…" : "Save new email"}</button>
      </form> : null}
      {panel === "password" ? <form className="admin-form-grid single account-form" onSubmit={(event) => { event.preventDefault(); void send("PATCH", { action: "set_password", password }); }}>
        {passwordField}
        <button disabled={busy || password.length < 8} type="submit">{busy ? "Saving…" : "Set password"}</button>
        {password ? <button className="secondary" onClick={() => copy(`Sign in: ${loginUrl}\nTemporary password: ${password}\nPlease change it after signing in (Account → Security).`)} type="button">Copy sign-in message</button> : null}
      </form> : null}
    </> : kind === "client" ? <form className="admin-form-grid single account-form" onSubmit={(event) => { event.preventDefault(); void send("POST", { email, password }); }}>
      <p className="account-muted">{name} has no portal account. With one, they can see their sessions and join links, complete questionnaires, read shared goals and documents, update contact details and send requests.</p>
      <label>Client sign-in email<input autoComplete="off" onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required type="email" value={email} /></label>
      {passwordField}
      <button disabled={busy || !email || password.length < 8} type="submit">{busy ? "Creating…" : "Create portal account"}</button>
      {password ? <button className="secondary" onClick={() => copy(`Your MindEase client portal is ready.\nSign in: ${loginUrl}\nEmail: ${email}\nTemporary password: ${password}\nPlease change the password after signing in.`)} type="button">Copy welcome message</button> : null}
    </form> : <p className="account-muted">No login is linked to this therapist profile. Create therapist access from Create therapist, or ask them to sign in once so the profile links automatically.</p>}
  </section>;
}
