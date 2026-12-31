// Every local save calls changed(), so the account sync (src/lib/cloud.ts) knows to upload.
export const SYNC_KEYS = ["littlesolver.profile.v1", "littlesolver.log.v1", "littlesolver.results.v1", "littlesolver.voice", "littlesolver.labs.v1"] as const;
export function changed() {
  try { window.dispatchEvent(new Event("littlesolver:changed")); } catch { /* server render */ }
}
