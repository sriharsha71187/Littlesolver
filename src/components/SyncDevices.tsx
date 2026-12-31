"use client";
// Grown-ups' page for family sync: one code links the devices a child uses. No accounts, no email.
import Link from "next/link";
import { useEffect, useState } from "react";
import GrownUpGate, { passedGate } from "./GrownUpGate";
import { deleteSynced, join, leave, newCode, removeDevice, settings, syncNow, syncState, turnOn, type DeviceRow, type SyncResult } from "@/lib/sync";

const since = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 2 ? "now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

export default function SyncDevices() {
  const [gate, setGate] = useState<boolean | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [typed, setTyped] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"" | "delete" | "rotate">("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGate(passedGate());
    setCode(settings()?.code ?? null);
  }, []);
  useEffect(() => {
    if (!gate || !code) return;
    syncNow().then((r) => { if (r.ok) setDevices(r.devices ?? []); else { setMsg(r.error); setCode(settings()?.code ?? null); } });
  }, [gate, code]);

  async function run(p: Promise<SyncResult>, done?: (r: Extract<SyncResult, { ok: true }>) => void) {
    setBusy(true); setMsg("");
    const r = await p.catch(() => ({ ok: false, error: "Couldn't reach the sync service. Progress is safe on this device." }) as SyncResult);
    setBusy(false); setConfirm("");
    if (!r.ok) { setMsg(r.error); setCode(settings()?.code ?? null); return; }
    setCode(settings()?.code ?? null);
    if (r.devices) setDevices(r.devices);
    done?.(r);
  }

  if (gate === null) return <main className="app" style={{ background: "var(--enamel)" }} />;
  return (
    <main className="app" style={{ background: "var(--enamel)" }}>
      <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
        <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Home</Link>
        <span style={{ font: "800 15px/1.2 var(--head)", textAlign: "right" }}>For grown-ups</span>
      </div>
      <div className="log enter">
        <h2>Sync devices</h2>
        <p className="fine" style={{ margin: "-8px 0 0" }}>Use one family code to share your child&apos;s badge, levels, skills and days played across phones, tablets and computers. No account, email or password.</p>
        {!gate ? <GrownUpGate onPass={() => setGate(true)} /> : !code ? (
          <>
            <section className="set">
              <h3>First device</h3>
              <p>Turn on sync here to get a family code. Then enter that code on each other device.</p>
              <button className="go" disabled={busy} onClick={() => run(turnOn())}>Turn on sync</button>
            </section>
            <section className="set">
              <h3>Already have a code?</h3>
              <p>Progress on this device and the family&apos;s progress are combined. Nothing is lost.</p>
              <form className="acct-form" onSubmit={(e) => { e.preventDefault(); run(join(typed), (r) => { if (r.changedHere) setMsg("Joined. This device now has the family's progress."); }); }}>
                <label htmlFor="code">Family code</label>
                <input id="code" autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="otter-maple-comet-4821" value={typed} onChange={(e) => setTyped(e.target.value.slice(0, 60))} />
                <button className="go ghost dark" disabled={busy || typed.trim().length < 8}>Join</button>
              </form>
            </section>
          </>
        ) : (
          <>
            <section className="set">
              <h3>Your family code</h3>
              <div className="famcode" aria-label={`Family code ${code.split("-").join(" ")}`}>{code.split("-").map((w, i) => <span key={i}>{w}</span>)}</div>
              <div className="row">
                <button className="go grow" onClick={async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* no clipboard */ } }}>{copied ? "Copied" : "Copy code"}</button>
                <button className="go ghost dark" disabled={busy} onClick={() => run(syncNow(), () => setMsg("Synced."))}>Sync now</button>
              </div>
              <p>On the other device, open Sync devices and choose &ldquo;Already have a code?&rdquo;. Keep the code private: anyone with it can see this progress.</p>
              <p className="fine">{syncState().error ?? (syncState().at ? "Synced just now." : "")}</p>
            </section>
            <section className="set">
              <h3>Devices <span className="fine">{devices.length}</span></h3>
              <ul className="devs">
                {devices.map((d) => (
                  <li key={d.id}>
                    <div><b>{d.name}{d.me ? " (this one)" : ""}</b><small>Last synced {since(d.seen)}</small></div>
                    {!d.me && <button className="go ghost dark" disabled={busy} onClick={() => run(removeDevice(d.id), () => setMsg(`${d.name} removed. It keeps its own copy but no longer syncs.`))}>Remove</button>}
                  </li>
                ))}
              </ul>
            </section>
            <section className="set">
              <h3>Privacy controls</h3>
              {confirm === "rotate" ? (
                <div className="row"><button className="go grow" disabled={busy} onClick={() => run(newCode(), () => setMsg("New code made. The old code no longer works; devices already linked keep syncing."))}>Yes, make a new code</button><button className="go ghost dark" onClick={() => setConfirm("")}>Cancel</button></div>
              ) : <button className="go ghost dark" onClick={() => setConfirm("rotate")}>Make a new code (if the old one was shared)</button>}
              <button className="go ghost dark" disabled={busy} onClick={() => { leave(); setCode(null); setMsg("This device stopped syncing. Its progress stays here."); }}>Stop syncing on this device</button>
              {confirm === "delete" ? (
                <div className="row"><button className="go danger" disabled={busy} onClick={() => run(deleteSynced(), () => { setCode(null); setMsg("The synced copy was deleted for every device. Each device keeps its own progress."); })}>Yes, delete it</button><button className="go ghost dark" onClick={() => setConfirm("")}>Keep it</button></div>
              ) : <button className="go ghost dark" onClick={() => setConfirm("delete")}>Delete the synced copy</button>}
            </section>
          </>
        )}
        {msg && <p className="line" role="status">{msg}</p>}
        <p className="fine" style={{ margin: 0 }}>Synced: the nickname, badge, age, levels and game results. Never a real name, photo, contact details or location. Synced copies that aren&apos;t used for 400 days are deleted automatically. <Link href="/privacy">Privacy policy</Link></p>
      </div>
    </main>
  );
}
