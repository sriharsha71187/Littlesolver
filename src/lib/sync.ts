// Family sync by code, browser side. Turned on from the grown-ups' Sync devices page.
import { merge, same, type Snapshot } from "./merge";
import { SYNC_KEYS } from "./storage";
import { api } from "./api";

const KEY = "littlesolver.sync.v1";
export type SyncSettings = { code: string; device: string };
export type DeviceRow = { id: string; name: string; seen: string; me: boolean };
export type SyncResult = { ok: true; code: string; devices?: DeviceRow[]; changedHere?: boolean } | { ok: false; error: string };

export function settings(): SyncSettings | null {
  try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as SyncSettings) : null; } catch { return null; }
}
function setSettings(s: SyncSettings | null) {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* optional */ }
}
// A random number that tells this family's devices apart. Made once, kept on the device.
function deviceId() {
  const k = "littlesolver.device";
  let id = localStorage.getItem(k);
  if (!id) {
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    id = Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(k, id);
  }
  return id;
}
export function deviceName() {
  const ua = navigator.userAgent;
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/iPhone/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android phone" : "Android tablet";
  if (/CrOS/.test(ua)) return "Chromebook";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows computer";
  return "Computer";
}

function readLocal(): Snapshot {
  const out: Snapshot = {};
  for (const k of SYNC_KEYS) {
    const raw = localStorage.getItem(k);
    if (raw === null) continue;
    try { out[k] = JSON.parse(raw); } catch { out[k] = raw; }
  }
  return out;
}
function writeLocal(s: Snapshot) {
  for (const k of SYNC_KEYS) if (s[k] !== undefined) localStorage.setItem(k, typeof s[k] === "string" ? (s[k] as string) : JSON.stringify(s[k]));
}

async function call(action: string, extra: Record<string, unknown>) {
  const res = await fetch(api("/api/sync"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, device: deviceId(), name: deviceName(), ...extra }) });
  const json = (await res.json().catch(() => ({}))) as { error?: string; code?: string; data?: Snapshot; devices?: DeviceRow[] };
  return { ok: res.ok, ...json };
}
const MESSAGES: Record<string, string> = {
  not_found: "That code didn't match. Check the spelling and try again.",
  rate: "Too many wrong codes from this network. Try again in an hour.",
  removed: "This device was removed from family sync. Its progress stays here.",
  off: "Sync isn't switched on for this site yet.",
  too_big: "There's too much data to sync.",
};
const err = (e?: string): SyncResult => ({ ok: false, error: MESSAGES[e ?? ""] ?? "Couldn't reach the sync service. Progress is safe on this device." });

let state: { at?: number; error?: string } = {};
export const syncState = () => state;
const tell = () => window.dispatchEvent(new Event("littlesolver:sync"));

// Sends this device's progress, gets back the family's merged progress, and saves it here.
async function exchange(action: "create" | "sync", code?: string): Promise<SyncResult> {
  const local = readLocal();
  const device = deviceId();
  const r = await call(action, { code, data: local });
  if (!r.ok || !r.code) {
    if (r.error === "removed") setSettings(null);
    const e = err(r.error);
    state = { ...state, error: e.ok ? undefined : e.error }; tell();
    return e;
  }
  setSettings({ code: r.code, device });
  const merged = merge(local, r.data ?? {});
  const changedHere = !same(merge(local, {}), merged);
  if (changedHere) writeLocal(merged);
  state = { at: Date.now() }; tell();
  return { ok: true, code: r.code, devices: r.devices, changedHere };
}
export const turnOn = () => exchange("create");
export const join = (code: string) => exchange("sync", code);
export async function syncNow(): Promise<SyncResult> {
  const s = settings();
  return s ? exchange("sync", s.code) : err("off");
}
export async function removeDevice(target: string): Promise<SyncResult> {
  const s = settings(); if (!s) return err("off");
  const r = await call("remove", { code: s.code, target });
  if (!r.ok) return err(r.error);
  if (target === s.device) setSettings(null);
  return { ok: true, code: s.code, devices: r.devices };
}
export async function newCode(): Promise<SyncResult> {
  const s = settings(); if (!s) return err("off");
  const r = await call("rotate", { code: s.code });
  if (!r.ok || !r.code) return err(r.error);
  setSettings({ ...s, code: r.code });
  return { ok: true, code: r.code, devices: r.devices };
}
// Deletes the family's synced copy for every device. Each device keeps its own local progress.
export async function deleteSynced(): Promise<SyncResult> {
  const s = settings(); if (!s) return err("off");
  const r = await call("delete", { code: s.code });
  if (!r.ok) return err(r.error);
  setSettings(null);
  return { ok: true, code: "" };
}
export const leave = () => setSettings(null);
