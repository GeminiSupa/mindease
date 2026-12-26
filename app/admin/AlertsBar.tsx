"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardIcon } from "../components/DashboardIcon";
import { PopMenu } from "../components/DashboardUI";

type State = "loading" | "setup" | "unsupported" | "iphone" | "blocked" | "off" | "on";

const WORKER = "/admin-alerts-sw.js";

const encode = (buffer: ArrayBuffer | null) => (buffer ? btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "");
const decode = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));

async function call(method: "POST" | "DELETE", payload: Record<string, unknown>) {
  const response = await fetch("/api/admin/alerts", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new Error(body.error ?? "Please try again.");
}

const details = (device: PushSubscription) => ({ endpoint: device.endpoint, p256dh: encode(device.getKey("p256dh")), auth: encode(device.getKey("auth")) });

async function subscribe(registration: ServiceWorkerRegistration, publicKey: string) {
  const current = await registration.pushManager.getSubscription();
  if (current && encode(current.options.applicationServerKey) === publicKey) return current;
  await current?.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decode(publicKey) });
}

/** Turns new-request notifications on or off for the phone or computer being used. */
export default function AlertsBar({ quietWhenOn }: { quietWhenOn: boolean }) {
  const [state, setState] = useState<State>("loading");
  const [publicKey, setPublicKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);

  const check = useCallback(async () => {
    const response = await fetch("/api/admin/alerts", { cache: "no-store" });
    if (!response.ok) return;
    const setup = (await response.json()) as { ready: boolean; publicKey?: string };
    if (!setup.ready || !setup.publicKey) return setState("setup");
    setPublicKey(setup.publicKey);
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return setState(/iphone|ipad/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "iphone" : "unsupported");
    }
    if (Notification.permission === "denied") return setState("blocked");
    const registration = await navigator.serviceWorker.getRegistration("/admin");
    const device = await registration?.pushManager.getSubscription();
    if (!registration || !device || Notification.permission !== "granted") return setState("off");
    // Saving again keeps the device working if the server's list or key has changed.
    await call("POST", details(await subscribe(registration, setup.publicKey)));
    setState("on");
  }, []);

  useEffect(() => { queueMicrotask(() => void check().catch(() => setState("off"))); }, [check]);

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ text: await action() });
    } catch (reason) {
      setMessage({ text: reason instanceof Error && reason.message ? reason.message : "Please try again.", bad: true });
    } finally {
      setBusy(false);
    }
  }

  const turnOn = () => run(async () => {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      if (permission === "denied") setState("blocked");
      throw new Error("Alerts need your permission. Choose Allow when the browser asks.");
    }
    await navigator.serviceWorker.register(WORKER, { scope: "/admin", updateViaCache: "none" });
    const registration = await ready();
    await call("POST", details(await subscribe(registration, publicKey)));
    setState("on");
    await call("POST", { ...details(await subscribe(registration, publicKey)), test: true });
    return "Alerts are on. We sent a test to this device.";
  });

  const test = () => run(async () => {
    const registration = await ready();
    await call("POST", { ...details(await subscribe(registration, publicKey)), test: true });
    return "Test sent. If nothing appears, check that notifications are allowed for this browser in your device settings.";
  });

  const turnOff = () => run(async () => {
    const device = await (await ready()).pushManager.getSubscription();
    if (device) {
      await call("DELETE", { endpoint: device.endpoint });
      await device.unsubscribe();
    }
    setState("off");
    return "Alerts are off on this device.";
  });

  if (state === "loading" || (state === "on" && quietWhenOn && !message)) return null;
  return (
    <section aria-label="New request alerts" className="admin-alerts">
      <DashboardIcon name="bell" />
      <div>
        <strong>{state === "on" ? "Alerts are on for this device" : "Get an alert when a new request arrives"}</strong>
        <p>{TEXT[state]}</p>
        {message ? <p className={message.bad ? "is-bad" : undefined} role={message.bad ? "alert" : "status"}>{message.text}</p> : null}
      </div>
      {state === "off" ? <button disabled={busy} onClick={() => void turnOn()} type="button">{busy ? "Turning on…" : "Turn on alerts"}</button> : null}
      {state === "on" ? <PopMenu disabled={busy} label="Alert settings"><button onClick={() => void test()} type="button">Send a test</button><button onClick={() => void turnOff()} type="button">Turn off on this device</button></PopMenu> : null}
    </section>
  );
}

const TEXT: Record<State, string> = {
  loading: "",
  setup: "Run supabase/migrations/admin_alerts.sql in Supabase first.",
  unsupported: "This browser cannot show alerts. Open the admin page in Chrome, Edge, Firefox or Safari.",
  iphone: "On iPhone or iPad, tap Share, then Add to Home Screen. Open MindEase Admin from your home screen and turn on alerts there.",
  blocked: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload this page.",
  off: "Turn this on for each phone or computer you use. Alerts never show client details.",
  on: "You will be told about booking requests and website inquiries, even when this page is closed.",
};

/** The registration once its worker is running, because a browser refuses to subscribe before that. */
async function ready() {
  const registration = await navigator.serviceWorker.getRegistration("/admin");
  if (!registration) throw new Error("Alerts are not set up on this device. Reload the page and try again.");
  const worker = registration.active ? null : registration.installing ?? registration.waiting;
  if (worker) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Alerts could not start. Reload the page and try again.")), 10000);
      const done = () => { if (worker.state === "activated") { clearTimeout(timer); resolve(); } };
      worker.addEventListener("statechange", done);
      done();
    });
  }
  return registration;
}
