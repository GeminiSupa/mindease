"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function ClientLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("access_token") ?? "";
    queueMicrotask(() => {
      if (params.get("type") === "recovery" && token) setRecoveryToken(token);
      if (params.get("error_description")) setError(params.get("error_description") ?? "");
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    });
  }, []);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/client/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Sign-in failed.");
      window.location.href = "/client/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setLoading(false);
    }
  }

  async function forgot() {
    if (!email) return setError("Enter your email address first.");
    setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/client/password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not send the reset email.");
      setNotice("If this email has a client portal account, a reset link is on its way. Check your inbox and spam folder.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reset email.");
    } finally {
      setLoading(false);
    }
  }

  async function finishRecovery(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword !== confirmation) return setError("Passwords do not match.");
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/client/password", { method: "PATCH", headers: { authorization: `Bearer ${recoveryToken}`, "content-type": "application/json" }, body: JSON.stringify({ password: newPassword }) });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not change the password.");
      setRecoveryToken(""); setNewPassword(""); setConfirmation("");
      setNotice("Password changed. Sign in with your new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-page dash" id="main-content">
      <section className="admin-login client-login">
        <div className="admin-login-copy">
          <Link className="admin-mini-brand" href="/">
            <Image src="/brand/mindease-app-icon.svg" alt="" width={44} height={44} />
            <span>MindEase Client Portal</span>
          </Link>
          <p className="admin-kicker">Your care, in one private place</p>
          <h1>See your sessions, questionnaires and care plan.</h1>
          <p>Join online sessions, complete check-in questionnaires, read what your therapist shares with you, keep your contact details up to date and send requests to the care team.</p>
          <div className="admin-feature-list">
            <span>Session times &amp; join links</span>
            <span>Questionnaires &amp; progress</span>
            <span>Shared goals &amp; documents</span>
          </div>
          <p className="client-login-safety">MindEase is not an emergency service. If you or someone else is in immediate danger, contact local emergency services or go to the nearest emergency department.</p>
        </div>

        {recoveryToken ? (
          <form className="admin-login-card" onSubmit={finishRecovery}>
            <div><span>Account recovery</span><h2>Choose a new password</h2><p>At least 8 characters, with a letter and a number.</p></div>
            <label>New password<input autoComplete="new-password" minLength={8} onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} /></label>
            <label>Confirm password<input autoComplete="new-password" minLength={8} onChange={(event) => setConfirmation(event.target.value)} required type="password" value={confirmation} /></label>
            {error ? <p className="admin-error" role="alert">{error}</p> : null}
            <button disabled={loading} type="submit">{loading ? "Saving..." : "Set new password"}</button>
          </form>
        ) : (
          <form className="admin-login-card" onSubmit={signIn}>
            <div><span>Secure sign in</span><h2>Client portal</h2><p>Use the email and password from your MindEase care coordinator.</p></div>
            <label>Email<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} /></label>
            <label>Password<input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
            {error ? <p className="admin-error" role="alert">{error}</p> : null}
            {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
            <button disabled={loading || !email || !password} type="submit">{loading ? "Signing in..." : "Sign in"}</button>
            <button className="admin-secondary-button" disabled={loading} onClick={() => void forgot()} type="button">Forgot password?</button>
            <small className="client-login-help">No account yet? Your care coordinator creates portal access for you. Ask them on WhatsApp.</small>
          </form>
        )}
      </section>
    </main>
  );
}
