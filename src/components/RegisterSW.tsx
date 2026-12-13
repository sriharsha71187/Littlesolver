"use client";
import { useEffect } from "react";

// Registers the service worker in production so the app can be installed and opens offline.
export default function RegisterSW() {
  useEffect(() => {
    // The phone apps carry their own files, so they need no service worker.
    if (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_APP === "1" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
