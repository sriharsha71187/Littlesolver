"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { startLevels, STRAND_NAMES, STRANDS } from "@/lib/daily";
import { changed, SYNC_KEYS } from "@/lib/storage";
import { leave } from "@/lib/sync";
import { BADGES, clearProfile, loadProfile, saveProfile, type Profile } from "@/lib/profile";

// Grown-up settings: badge, age, read-aloud, levels, and erasing everything on this device.
export default function Settings() {
  const [p, setP] = useState<Profile | null>(null);
  const [voice, setVoice] = useState(true);
  const [saved, setSaved] = useState("");
  const [confirmErase, setConfirmErase] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setP(loadProfile());
    try { setVoice(localStorage.getItem("littlesolver.voice") !== "off"); } catch { /* optional */ }
  }, []);
  const update = (next: Profile, msg = "Saved.") => { setP(next); saveProfile(next); setSaved(msg); };

  return (
    <main className="app" style={{ background: "var(--enamel)" }}>
      <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
        <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Home</Link>
        <span style={{ font: "800 15px/1.2 var(--head)", textAlign: "right" }}>Settings</span>
      </div>
      <div className="log enter">
        <h2>Settings</h2>
        {!p ? <p style={{ margin: 0 }}>No player on this device yet. <Link href="/play">Start playing</Link> to make one.</p> : (
          <>
            <section className="set">
              <h3>Player</h3>
              <label className="nick"><span>Nickname</span><input value={p.name} onChange={(e) => update({ ...p, name: e.target.value.slice(0, 16) || p.name })} /></label>
              <div className="badges" role="radiogroup" aria-label="Badge object">
                {BADGES.map((b) => <button key={b.id} role="radio" aria-checked={p.badge === b.id} className={`bdg ${p.badge === b.id ? "on" : ""}`} onClick={() => update({ ...p, badge: b.id })}><img src={`/exhibits/${b.id}.webp`} alt="" /><span>{b.label}</span></button>)}
              </div>
            </section>
            <section className="set">
              <h3>Age and puzzle level</h3>
              <p>Age sets where puzzles start. After that, each skill moves up when a puzzle goes smoothly and eases off after a tough one.</p>
              <div className="ages"><div>{[7, 8, 9, 10, 11, 12, 13, 14].map((a) => <button key={a} className={p.age === a ? "on" : ""} onClick={() => update({ ...p, age: a, levels: startLevels(a) }, "Age changed. Levels restarted for that age.")}>{a === 14 ? "14+" : a}</button>)}</div></div>
              <div className="lvls">
                {STRANDS.map((s) => (
                  <div key={s}>
                    <b>{STRAND_NAMES[s]}</b>
                    <div className="meter" aria-label={`Level ${p.levels[s]} of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= p.levels[s] ? "on" : ""} />)}</div>
                    <span className="stepper">
                      <button onClick={() => update({ ...p, levels: { ...p.levels, [s]: Math.max(1, p.levels[s] - 1) } })} aria-label={`Easier ${STRAND_NAMES[s]}`}>Easier</button>
                      <button onClick={() => update({ ...p, levels: { ...p.levels, [s]: Math.min(5, p.levels[s] + 1) } })} aria-label={`Harder ${STRAND_NAMES[s]}`}>Harder</button>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
        <section className="set">
          <h3>Sound</h3>
          <label className="toggle"><input type="checkbox" checked={voice} onChange={(e) => { setVoice(e.target.checked); try { localStorage.setItem("littlesolver.voice", e.target.checked ? "on" : "off"); changed(); } catch { /* optional */ } setSaved("Saved."); }} /> Read placards and hints aloud</label>
        </section>
        <section className="set">
          <h3>Privacy</h3>
          <p>No account, no email, no tracking cookies. Progress, the nickname and levels live in this browser, and on our server only if you turn on <Link href="/play/sync">family sync</Link>. When a child asks for a hint, a short description of the puzzle is sent to the AI model, never the nickname. Providers are told not to store or train on it. The website and the Android app keep anonymous counts of visits and games played, with no cookies and nothing about who is playing. <Link href="/privacy">Privacy policy</Link></p>
          {confirmErase ? (
            <div className="row"><button className="go danger" onClick={() => { clearProfile(); leave(); try { SYNC_KEYS.forEach((k) => localStorage.removeItem(k)); } catch { /* optional */ } setP(null); setConfirmErase(false); setSaved("Everything on this device was erased."); }}>Yes, erase everything</button><button className="go ghost dark" onClick={() => setConfirmErase(false)}>Keep it</button></div>
          ) : <button className="go ghost dark" onClick={() => setConfirmErase(true)}>Erase all Figurd data on this device</button>}
        </section>
        {saved && <p className="fine" role="status" style={{ margin: 0 }}>{saved}</p>}
      </div>
    </main>
  );
}
