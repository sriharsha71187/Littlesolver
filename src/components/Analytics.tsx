"use client";
import { Analytics as VercelAnalytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ANALYTICS_ON } from "@/lib/track";

// Drop query strings and #fragments before anything leaves the page, so a code or other detail
// that ever lands in a URL is never sent.
function clean<T extends { url: string }>(e: T): T {
  const u = new URL(e.url);
  u.search = "";
  u.hash = "";
  return { ...e, url: u.toString() };
}

export default function Analytics() {
  if (!ANALYTICS_ON) return null;
  return (
    <>
      <VercelAnalytics beforeSend={(e: BeforeSendEvent) => clean(e)} />
      <SpeedInsights beforeSend={(e) => clean(e)} />
    </>
  );
}
