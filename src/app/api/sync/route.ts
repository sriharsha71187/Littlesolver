// Family sync by code. No accounts: whoever holds the code shares the progress.
// Storage is Upstash Redis over REST (Vercel Marketplace sets KV_REST_API_URL / KV_REST_API_TOKEN).
// Only a hash of the code is stored as the key. Unused families expire after 400 days.
import { createHash, randomInt } from "node:crypto";
import { merge, type Snapshot } from "@/lib/merge";
import { WORDS } from "@/lib/words";
import { preflight, withCors } from "@/lib/cors";

const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 400 * 86400;
const MAX_BYTES = 300_000;

type Device = { name: string; seen: string };
type Family = { data: Snapshot; devices: Record<string, Device>; removed: string[]; created: string };

async function redis<T = unknown>(...cmd: (string | number)[]): Promise<T> {
  const res = await fetch(URL_!, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd), cache: "no-store" });
  if (!res.ok) throw new Error(`store ${res.status}`);
  return ((await res.json()) as { result: T }).result;
}
const keyOf = (code: string) => `ls:fam:${createHash("sha256").update(`littlesolver:${code}`).digest("hex")}`;
const normal = (code: string) => code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const newCode = () => `${[0, 1, 2].map(() => WORDS[randomInt(WORDS.length)]).join("-")}-${String(randomInt(10000)).padStart(4, "0")}`;
const now = () => new Date().toISOString();
async function load(code: string): Promise<Family | null> {
  const raw = await redis<string | null>("GET", keyOf(code));
  return raw ? (JSON.parse(raw) as Family) : null;
}
const save = (code: string, f: Family) => redis("SET", keyOf(code), JSON.stringify(f), "EX", TTL);
const list = (f: Family, me: string) => Object.entries(f.devices).map(([id, d]) => ({ id, name: d.name, seen: d.seen, me: id === me }));

// Wrong codes are counted per network address per hour, so codes can't be guessed by brute force.
async function tooManyMisses(ip: string, add: boolean) {
  const k = `ls:miss:${ip}:${Math.floor(Date.now() / 3600000)}`;
  if (!add) return Number((await redis<string | null>("GET", k)) ?? 0) >= 20;
  const n = await redis<number>("INCR", k);
  if (n === 1) await redis("EXPIRE", k, 3600);
  return n >= 20;
}
const fail = (reason: string, status: number) => Response.json({ error: reason }, { status });

async function handle(request: Request) {
  if (!URL_ || !TOKEN) return fail("off", 503);
  const text = await request.text();
  if (text.length > MAX_BYTES) return fail("too_big", 413);
  let body: { action?: string; code?: string; device?: string; name?: string; data?: Snapshot; target?: string };
  try { body = JSON.parse(text); } catch { return fail("bad", 400); }
  const device = String(body.device ?? "").slice(0, 40);
  const name = String(body.name ?? "Device").slice(0, 40);
  if (!/^[a-z0-9-]{8,40}$/.test(device)) return fail("bad", 400);
  const data = (body.data && typeof body.data === "object" ? body.data : {}) as Snapshot;
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();

  try {
    if (body.action === "create") {
      const code = newCode();
      const f: Family = { data, devices: { [device]: { name, seen: now() } }, removed: [], created: now() };
      await save(code, f);
      return Response.json({ code, data, devices: list(f, device) });
    }
    const code = normal(String(body.code ?? ""));
    if (!code) return fail("bad", 400);
    if (await tooManyMisses(ip, false)) return fail("rate", 429);
    const f = await load(code);
    if (!f) { await tooManyMisses(ip, true); return fail("not_found", 404); }

    if (body.action === "sync") {
      if (f.removed.includes(device)) {
        f.removed = f.removed.filter((d) => d !== device);
        await save(code, f);
        return fail("removed", 403);
      }
      f.data = merge(f.data, data);
      f.devices[device] = { name, seen: now() };
      await save(code, f);
      return Response.json({ code, data: f.data, devices: list(f, device) });
    }
    if (body.action === "remove") {
      const t = String(body.target ?? "");
      delete f.devices[t];
      if (t !== device) f.removed = [...new Set([...f.removed, t])].slice(-50);
      await save(code, f);
      return Response.json({ code, devices: list(f, device) });
    }
    if (body.action === "rotate") {
      // A fresh code for the same family; the old one stops working at once.
      const next = newCode();
      await save(next, f);
      await redis("DEL", keyOf(code));
      return Response.json({ code: next, devices: list(f, device) });
    }
    if (body.action === "delete") {
      await redis("DEL", keyOf(code));
      return Response.json({ ok: true });
    }
    return fail("bad", 400);
  } catch {
    return fail("store", 502);
  }
}

export const POST = withCors(handle);
export const OPTIONS = preflight;
