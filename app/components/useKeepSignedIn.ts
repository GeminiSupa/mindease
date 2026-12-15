"use client";

import { useEffect } from "react";

const EVERY_MS = 10 * 60000;

/** Renews the sign-in while a dashboard is open, so it does not stop working after an hour. */
export function useKeepSignedIn(sessionUrl: string, signedIn: boolean) {
  useEffect(() => {
    if (!signedIn) return;
    const renew = () => {
      if (document.visibilityState === "visible") void fetch(sessionUrl, { cache: "no-store" }).catch(() => undefined);
    };
    const timer = window.setInterval(renew, EVERY_MS);
    document.addEventListener("visibilitychange", renew);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", renew);
    };
  }, [sessionUrl, signedIn]);
}
