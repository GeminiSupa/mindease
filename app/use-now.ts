"use client";

import { useEffect, useState } from "react";

/** The current time, updated every minute, so a page left open moves finished sessions to the past. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** Runs when someone comes back to the page after at least a minute away. */
export function useOnReturn(refresh: () => void) {
  useEffect(() => {
    let leftAt = Date.now();
    const change = () => {
      if (document.visibilityState === "hidden") leftAt = Date.now();
      else if (Date.now() - leftAt > 60000) refresh();
    };
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, [refresh]);
}
