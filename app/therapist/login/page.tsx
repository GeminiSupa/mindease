"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark, BrandName } from "../../components/Brand";
import { PasswordInput } from "../../components/PasswordInput";

export default function TherapistLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [recoveryConfirmation, setRecoveryConfirmation] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (params.get("type") === "recovery" && params.get("access_token")) {
      const token = params.get("access_token") ?? "";
      queueMicrotask(() => {
        setRecoveryToken(token);
        window.history.replaceState(null, "", window.location.pathname);
      });
    }
  }, []);
  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/therapist/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? "Email or password is not correct. If you changed your email or password recently, use the new one — your phone may still have the old one saved. Tap “Show” to check what you typed."
            : body.error ?? "Login failed.",
        );
      }

      window.location.href = "/therapist/dashboard";
    } catch (err) {
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "Could not reach MindEase. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setError("Type your email address above first, then tap “Forgot password?” again.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/therapist/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not send reset email.");
      setNotice(`If ${email.trim()} has a MindEase account, a reset link is on its way. Check your inbox and spam folder, and open the link on this device.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setLoading(false);
    }
  }

  async function finishRecovery(event: React.FormEvent) {
    event.preventDefault();
    if (recoveryPassword.length < 8) return setError("Password must be at least 8 characters.");
    if (!/[A-Za-z]/.test(recoveryPassword) || !/\d/.test(recoveryPassword)) return setError("Use at least one letter and one number.");
    if (recoveryPassword !== recoveryConfirmation) return setError("Passwords do not match.");
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/therapist/password", {
        method: "PATCH",
        headers: { authorization: `Bearer ${recoveryToken}`, "content-type": "application/json" },
        body: JSON.stringify({ password: recoveryPassword }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not change password.");
      setRecoveryToken("");
      setRecoveryPassword("");
      setRecoveryConfirmation("");
      setPassword("");
      setNotice("Password changed. Sign in below with your new password. If your phone offers to update the saved password, say yes.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-page dash" id="main-content">
      <section className="admin-login therapist-login">
        <div className="admin-login-copy">
          <Link className="admin-mini-brand" href="/">
            <BrandMark />
            <span><BrandName /> Therapist Portal</span>
          </Link>
          <p className="admin-kicker">Therapist access</p>
          <h1>Manage your profile and availability in one place.</h1>
          <p>
            Update your professional details, share available times, and view assigned appointments.
            Profile changes are reviewed before they appear publicly.
          </p>
          <div className="admin-feature-list">
            <span>Update your profile</span>
            <span>Share available times</span>
            <span>View appointments</span>
          </div>
        </div>

        {recoveryToken ? (
        <form className="admin-login-card" onSubmit={finishRecovery}>
          <div>
            <span>Account recovery</span>
            <h2>Choose a new password</h2>
            <p>At least 8 characters, with a letter and a number.</p>
          </div>
          <label>New password<PasswordInput autoComplete="new-password" minLength={8} name="new-password" onChange={(event) => { setRecoveryPassword(event.target.value); setError(""); }} required value={recoveryPassword} /></label>
          <label>Confirm password<PasswordInput autoComplete="new-password" minLength={8} name="confirm-password" onChange={(event) => { setRecoveryConfirmation(event.target.value); setError(""); }} required value={recoveryConfirmation} /></label>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          <button disabled={loading} type="submit">{loading ? "Saving..." : "Set new password"}</button>
        </form>
        ) : (
        <form className="admin-login-card" onSubmit={handleLogin}>
          <div>
            <span>Secure login</span>
            <h2>Therapist sign in</h2>
            <p>Use the email and password provided by MindEase.</p>
          </div>
          <label>
            Email
            <input
              autoCapitalize="none"
              autoComplete="username"
              autoCorrect="off"
              inputMode="email"
              name="email"
              onChange={(event) => { setEmail(event.target.value); setError(""); }}
              placeholder="therapist@example.com"
              required
              spellCheck={false}
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <PasswordInput
              autoComplete="current-password"
              name="password"
              onChange={(event) => { setPassword(event.target.value); setError(""); }}
              placeholder="Your password"
              required
              value={password}
            />
          </label>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          {notice ? <p className="admin-notice inline" role="status">{notice}</p> : null}
          <button disabled={loading || !email || !password} type="submit">
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <button className="admin-secondary-button" disabled={loading} onClick={resetPassword} type="button">
            Forgot password?
          </button>
        </form>
        )}
      </section>
    </main>
  );
}
