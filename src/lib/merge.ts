// Merging progress from two devices so nothing earned on either side is lost.
// Used by the browser and by the sync API, so both sides agree.
import type { SYNC_KEYS } from "./storage";

export type Snapshot = Partial<Record<(typeof SYNC_KEYS)[number], unknown>>;
type Day = { date: string; games?: string[]; played?: string[]; complete?: boolean; lab?: string };
type Labs = { seen?: string[]; done?: string[] };
const both = (x: string[] = [], y: string[] = []) => [...new Set([...x, ...y])].sort();
type Prof = { name?: string; badge?: string; age?: number; since?: string; levels?: Record<string, number> };
export function merge(a: Snapshot, b: Snapshot): Snapshot {
  const out: Snapshot = { ...a, ...b };
  const ra = (a["littlesolver.results.v1"] as unknown[]) ?? [], rb = (b["littlesolver.results.v1"] as unknown[]) ?? [];
  if (ra.length || rb.length) {
    const seen = new Map<string, unknown>();
    for (const r of [...ra, ...rb]) seen.set(JSON.stringify(r), r);
    out["littlesolver.results.v1"] = [...seen.entries()].sort(([x], [y]) => {
      const tx = (seen.get(x) as { t?: string }).t ?? "", ty = (seen.get(y) as { t?: string }).t ?? "";
      return tx < ty ? -1 : tx > ty ? 1 : x < y ? -1 : x > y ? 1 : 0;
    }).map(([, r]) => r).slice(-800);
  }
  const la = (a["littlesolver.log.v1"] as Day[]) ?? [], lb = (b["littlesolver.log.v1"] as Day[]) ?? [];
  if (la.length || lb.length) {
    const days = new Map<string, Day>();
    const score = (d: Day) => (d.complete || d.lab ? 100 : 0) + (d.games?.length ?? d.played?.length ?? 0);
    for (const d of [...la, ...lb]) { const cur = days.get(d.date); if (!cur || score(d) > score(cur)) days.set(d.date, d); }
    out["littlesolver.log.v1"] = [...days.values()].sort((x, y) => (x.date < y.date ? -1 : 1)).slice(-120);
  }
  const pa = a["littlesolver.profile.v1"] as Prof | undefined, pb = b["littlesolver.profile.v1"] as Prof | undefined;
  if (pa && pb) {
    const levels: Record<string, number> = { ...pa.levels };
    for (const [k, v] of Object.entries(pb.levels ?? {})) levels[k] = Math.max(levels[k] ?? 0, v);
    out["littlesolver.profile.v1"] = { ...pa, ...pb, since: [pa.since, pb.since].filter(Boolean).sort()[0], levels };
  }
  const sa = a["littlesolver.labs.v1"] as Labs | undefined, sb = b["littlesolver.labs.v1"] as Labs | undefined;
  if (sa || sb) out["littlesolver.labs.v1"] = { seen: both(sa?.seen, sb?.seen), done: both(sa?.done, sb?.done) };
  return out;
}
export const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);

