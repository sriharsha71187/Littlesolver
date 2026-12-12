"use client";
// Keeps this device in step with the family's synced progress. Does nothing until sync is turned on.
import { useEffect } from "react";
import { settings, syncNow } from "@/lib/sync";

// Only screens that read progress once on load get refreshed after a sync; never mid-game.
const CALM = ["/play", "/play/skills", "/play/parent", "/play/settings"];

export default function CloudSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pull = async () => {
      if (!settings()) return;
      const r = await syncNow().catch(() => null);
      if (r?.ok && r.changedHere && CALM.includes(location.pathname)) location.reload();
    };
    const onChange = () => { clearTimeout(timer); timer = setTimeout(() => { if (settings()) syncNow().catch(() => {}); }, 2000); };
    const onVisible = () => { if (document.visibilityState === "visible") pull(); };
    pull();
    window.addEventListener("littlesolver:changed", onChange);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("littlesolver:changed", onChange);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
