"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { AiSorter, Jar, LabPick, Melt, Shares, Warmup } from "./exhibits";
import { Band, type Segment } from "./parts";
import { loadLog, saveDay, today, visitNumber, type DayLog } from "@/lib/progress";

type Scene = "map" | "warm" | "shares" | "lab" | "melt" | "ai" | "exit";
const MINUTES: Record<string, number> = { warm: 3, shares: 6, lab: 4 };
const SOUVENIRS = [
  { img: "magnifier", name: "The magnifier", line: "You looked closely today." },
  { img: "glowing-star", name: "The star", line: "Another visit in your passport." },
];

export default function Visit({ onHome }: { onHome: () => void }) {
  const [scene, setScene] = useState<Scene>("map");
  const [done, setDone] = useState<Partial<Record<Segment, boolean>>>({});
  const [visit, setVisit] = useState(1);
  const [log, setLog] = useState<DayLog>({ date: "", explained: 0 });
  const [gift, setGift] = useState(false);

  useEffect(() => {
    // Read local progress after mount so server and client render the same first frame.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisit(visitNumber());
    // Resume today's floor where the child left it; a finished day starts a fresh walk-through.
    const t = loadLog().find((d) => d.date === today());
    if (t && !t.lab) {
      setLog(t);
      const d: Partial<Record<Segment, boolean>> = {};
      if (t.warmGuess !== undefined) d.warm = true;
      if (t.sharesNoClue !== undefined) d.shares = true;
      setDone(d);
    } else setLog({ date: today(), explained: 0 });
  }, []);

  const mins = 15 - Object.keys(done).reduce((m, k) => m + (MINUTES[k] ?? 0), 0);
  const next: Segment = !done.warm ? "warm" : !done.shares ? "shares" : !done.lab ? "lab" : "exit";

  function finish(seg: Segment, patch: Partial<DayLog>) {
    const updated = { ...log, ...patch, date: today() };
    setLog(updated);
    saveDay(updated);
    setDone((d) => ({ ...d, [seg]: true }));
    setScene("map");
  }

  const toMap = () => setScene("map");
  const toLab = () => setScene("lab");

  if (scene === "map") {
    const room = (k: Segment, style: React.CSSProperties, num: number, name: string, sub: string, obj: React.ReactNode) => {
      const st = done[k] ? "done" : next === k ? "open" : "";
      const can = done[k] || next === k;
      return (
        <button className={`room ${st}`} style={style} aria-disabled={!can} onClick={() => can && setScene(k === "exit" ? "exit" : k)}>
          <b>{num}</b><span>{name}</span><em>{next === k ? "Open now" : sub}</em>{obj}
        </button>
      );
    };
    return (
      <main className="app">
        <div className="scene">
          <div className="lobby-h sign">
            <button className="back" onClick={onHome} aria-label="Back to the front desk">Desk</button>
            <div style={{ flex: 1 }}><small>Visit {visit}</small><span className="fl">Floor 2</span><small>Everyday puzzles</small></div>
            <small style={{ textAlign: "right" }}>{mins} minutes<br />4 galleries</small>
          </div>
          <div className="terr" style={{ flex: 1, display: "flex" }}>
            <div className="fp enter">
              {room("warm", { left: 0, top: 0, width: "50%", height: "40%" }, 1, "Guess the jar", "3 minutes", <Jar className="obj" />)}
              {room("shares", { left: "50%", top: 0, width: "50%", height: "40%" }, 2, "Fair shares", "6 minutes", <img src="/exhibits/pizza.webp" alt="" />)}
              {room("lab", { left: 0, top: "40%", width: "62%", height: "36%" }, 3, "Lab wing", "World or AI, you pick", <img src="/exhibits/ice-cube.webp" alt="" />)}
              {room("exit", { left: "62%", top: "40%", width: "38%", height: "36%" }, 4, "Exit", "Passport", <img src="/exhibits/gift.webp" alt="" />)}
              <div className="wv" style={{ left: "50%", top: 0, height: "28%" }} /><div className="wh" style={{ left: 0, top: "40%", width: "20%" }} />
              <div className="wh" style={{ left: "34%", top: "40%", width: "66%" }} /><div className="wv" style={{ left: "62%", top: "50%", height: "26%" }} />
              <div className="wh" style={{ left: 0, top: "76%", width: "100%" }} />
              <div style={{ position: "absolute", left: 14, top: "80%", font: "800 14px/1.3 var(--head)" }}>Lobby<br /><span style={{ font: "400 13px/1.3 var(--body)", color: "var(--muted)" }}>You are here</span></div>
              <Link className="room" href="/parent" style={{ left: "52%", top: "79%", width: "46%", height: "19%", justifyContent: "flex-end", alignItems: "flex-end", textAlign: "right", textDecoration: "none" }}>
                <em>For grown-ups</em><span>Visitor log</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const step: Segment = scene === "melt" || scene === "ai" ? "lab" : (scene as Segment);
  const inWing = scene === "melt" || scene === "ai";
  const souvenir = SOUVENIRS[visit % SOUVENIRS.length];

  return (
    <main className="app">
      <div className="scene">
        <Band step={step} done={done} mins={mins} onBack={inWing ? toLab : toMap} backLabel={inWing ? "Lab" : "Plan"} />
        {scene === "warm" && <Warmup onDone={(r) => finish("warm", { warmGuess: r.guess, warmOff: r.off, explained: log.explained + 1 })} />}
        {scene === "shares" && <Shares onDone={(r) => finish("shares", { sharesNoClue: r.noClue, idea: r.idea, explained: log.explained + 1 })} />}
        {scene === "lab" && <LabPick onPick={(w) => setScene(w)} />}
        {scene === "melt" && <Melt onDone={() => finish("lab", { lab: "melt", explained: log.explained + 1 })} />}
        {scene === "ai" && <AiSorter onDone={() => finish("lab", { lab: "ai", aiCaught: true })} />}
        {scene === "exit" && (
          <>
            <div className="stage terr" style={{ justifyContent: "flex-start", paddingTop: 16 }}>
              <div className="passport enter">
                <h3>Passport, visit {visit}</h3>
                <div className="stamps">
                  <div className="stamp"><span>Jar<small>guessed {log.warmGuess ?? "?"}</small></span></div>
                  <div className="stamp"><span>Fair shares<small>split it fairly</small></span></div>
                  <div className="stamp"><span>{log.lab === "ai" ? "AI wing" : "World wing"}<small>{log.lab === "ai" ? "caught a slip" : "melting race"}</small></span></div>
                  <div className="stamp"><span>Visit {visit}<small>days learned</small></span></div>
                </div>
              </div>
              {gift ? (
                <div className="gift enter" style={{ background: "var(--enamel)", color: "var(--ink)", boxShadow: "0 2px 0 var(--line)" }}>
                  <img src={`/exhibits/${souvenir.img}.webp`} alt="" /><div><b>Souvenir: {souvenir.name}</b><span style={{ color: "var(--muted)" }}>{souvenir.line}</span></div>
                </div>
              ) : (
                <button className="gift" onClick={() => setGift(true)}><img src="/exhibits/gift.webp" alt="" /><div><b>The gift shop has something for you</b><span>Tap to open</span></div></button>
              )}
            </div>
            <div className="deck">
              <div className="closed"><b>The museum is closed until tomorrow.</b><span>0:00</span></div>
              <div className="row">
                <button className="go grow" onClick={onHome}>Back to the front desk</button>
                <Link className="go ghost" href="/parent" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Show a grown-up</Link>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
