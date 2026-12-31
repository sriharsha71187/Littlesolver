// Which science labs a child has opened and solved, kept on the device like the rest of progress.
import { LABS, labKey } from "@/labs/info";
import { changed } from "./storage";

const KEY = "littlesolver.labs.v1";
export type LabLog = { seen: string[]; done: string[] }; // seen: the explainer has been shown
export function loadLabs(): LabLog {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<LabLog>;
    return { seen: v.seen ?? [], done: v.done ?? [] };
  } catch {
    return { seen: [], done: [] };
  }
}
export function markLab(what: keyof LabLog, id: string): LabLog {
  const v = loadLabs();
  if (!v[what].includes(id)) {
    v[what] = [...v[what], id].sort();
    try { localStorage.setItem(KEY, JSON.stringify(v)); changed(); } catch { /* the lab still works */ }
  }
  return v;
}
export const LAB_KEYS: ReadonlySet<string> = new Set(LABS.map((l) => labKey(l.id)));
