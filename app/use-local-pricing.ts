"use client";

import { useEffect, useState } from "react";
import type { LocalPricing } from "./local-price";

let request: Promise<LocalPricing | null> | null = null;

function loadPricing() {
  // In development `?country=GB` on the page tries it as a visitor from that country; the server ignores it in production.
  const country = new URLSearchParams(window.location.search).get("country");
  const url = country ? `/api/local-currency?country=${encodeURIComponent(country)}` : "/api/local-currency";
  request ??= fetch(url)
    .then((response) => (response.ok ? response.json() : null))
    .then((body: { pricing?: LocalPricing | null } | null) => body?.pricing ?? null)
    .catch(() => null);
  return request;
}

/** The visitor's currency and rates, or null until known (and when fees should show as they are). */
export function useLocalPricing() {
  const [pricing, setPricing] = useState<LocalPricing | null>(null);
  useEffect(() => {
    let live = true;
    void loadPricing().then((value) => { if (live) setPricing(value); });
    return () => { live = false; };
  }, []);
  return pricing;
}
