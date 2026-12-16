"use client";
// Anonymous usage counts, through Vercel Web Analytics (no cookies, no user IDs).
// Rules, because this is a kids app (COPPA, India's DPDP): never send a nickname, badge, family code,
// free text, device ID or anything that could pick out a child. Only game ids, levels, counts and outcomes.
// Vercel Pro keeps at most 2 properties per event, so every event sends 2 or fewer.
// The website (builds made on Vercel, see next.config.ts) sends straight to Vercel.
// The Android app has no server of its own, so it posts the same events to the live site's /api/track,
// which checks each one against EVENTS below and passes it on to the same Vercel project.
// Local runs, tests and the iOS app send nothing.
import { track as send } from "@vercel/analytics";
import { api } from "./api";

export const ANALYTICS_ON = process.env.NEXT_PUBLIC_ANALYTICS === "1";
const IN_APP = process.env.NEXT_PUBLIC_APP === "1";
const onAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

export type Outcome = "solved" | "solved with hints" | "not solved";
export type Events = {
  "App opened": Record<string, never>;
  "Age picked": { age: number };
  "Day started": { day: number };
  "Day finished": { day: number; games: number };
  "Game started": { game: string; level: number };
  "Game finished": { game: string; outcome: Outcome };
  "Shuffle started": { room: string };
  "Shuffle stopped": { played: number; solved: number };
};

export function track<K extends keyof Events>(name: K, props: Events[K]) {
  try {
    if (ANALYTICS_ON) send(name, props);
    else if (IN_APP && onAndroid()) {
      void fetch(api("/api/track"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, props }), keepalive: true }).catch(() => {});
    }
  } catch {
    // Analytics must never break a game.
  }
}

// Once per launch of the Android app: the app has no page views, so this is how app use is counted.
export function trackAppOpened() {
  if (IN_APP) track("App opened", {});
}

export const outcome = (r: { good: boolean; clues: number }): Outcome =>
  !r.good ? "not solved" : r.clues > 0 ? "solved with hints" : "solved";
