"use client";

import { Analytics, type BeforeSend } from "@vercel/analytics/react";
import { analyticsUrl } from "../analytics-url";

const beforeSend: BeforeSend = (event) => {
  const url = analyticsUrl(event.url, event.type === "event");
  return url ? { ...event, url } : null;
};

/** Cookie-free visit counts. They show up once Web Analytics is switched on for the project in Vercel. */
export default function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
