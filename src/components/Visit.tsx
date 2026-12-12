"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildDay, nextLevels, type Strand } from "@/lib/daily";
import { saveProfile, type Profile } from "@/lib/profile";
import { loadLog, saveDay, today, visitNumber, type DayLog } from "@/lib/progress";
import { AskItWell, Balance, Jar, LabPick, PlanBoard, Race, RuleMachine, Shares, Warmup, type Result } from "./exhibits";
import { Band, PuzzleCtx, type Segment } from "./parts";

type Scene = "map" | "warm" | "core" | "lab" | "world" | "ai" | "exit";
const MINUTES: Record<string, number> = { warm: 3, shares: 6, lab: 4 };

export default function Visit({ profile, onProfile, onHome }: { profile: Profile; onProfile: (p: Profile) => void; onHome: () => void }) {
  const [scene, setScene] = useState<Scene>("map");
  const [done, setDone] = useState<Partial<Record<Segment, boolean>>>({});
  const [visit, setVisit] = useState(1);
  const [log, setLog] = useState<DayLog>({ date: "", explained: 0 });
  const [gift, setGift] = useState(false);
  const [date, setDate] = useState("");
  // The floor is built from the levels at the start of the visit, so it does not shift mid-visit.
  const [levels] = useState(profile.levels);
  const day = useMemo(() => (date ? buildDay(date, levels) : null), [date, levels]);

  useEffect(() => {
    // Read the date and local progress after mount so server and client render the same first frame.
    const t = today();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(t);
    setVisit(visitNumber());
    const prev = loadLog().find((d) => d.date === t);
    if (prev && !prev.lab) {
      setLog(prev);
      const d: Partial<Record<Segment, boolean>> = {};
      if (prev.warmGuess !== undefined) d.warm = true;
      if (prev.sharesNoClue !== undefined) d.shares = true;
      setDone(d);
    } else setLog({ date: t, explained: 0 });
  }, []);

  if (!day) return <main className="app" />;
  const mins = 15 - Object.keys(done).reduce((m, k) => m + (MINUTES[k] ?? 0), 0);
  const next: Segment = !done.warm ? "warm" : !done.shares ? "shares" : !done.lab ? "lab" : "exit";

  function finish(seg: Segment, strand: Strand, r: Result, patch: Partial<DayLog>) {
    const updated: DayLog = { ...log, ...patch, date, explained: log.explained + 1, clues: (log.clues ?? 0) + r.clues };
    setLog(updated);
    saveDay(updated);
    const p = { ...profile, levels: nextLevels(profile.levels, { strand, clues: r.clues, good: r.good }) };
    saveProfile(p);
    onProfile(p);
    setDone((d) => ({ ...d, [seg]: true }));
    setScene("map");
  }

  const ctxLevel = scene === "warm" ? levels.estimate : scene === "core" ? levels.number : scene === "world" ? levels.world : levels.ai;
  const coreImg = day.core.kind === "shares" ? (day.core.food === "pizza" ? "pizza" : "cookie") : day.core.kind === "rules" ? "gear" : "balance-scale";
  const coreName = day.core.kind === "shares" ? "Fair shares" : day.core.kind === "rules" ? "The rule machine" : "Level the scale";

  if (scene === "map") {
    const room = (k: Segment, style: React.CSSProperties, num: number, name: string, sub: string, obj: React.ReactNode) => {
      const st = done[k] ? "done" : next === k ? "open" : "";
      const can = done[k] || next === k;
      const to: Scene = k === "shares" ? "core" : k;
      return (
        <button className={`room ${st}`} style={style} aria-disabled={!can} onClick={() => can && !done[k] && setScene(to)}>
          <b>{num}</b><span>{name}</span><em>{next === k ? "Open now" : sub}</em>{obj}
        </button>
      );
    };
    return (
      <main className="app">
        <div className="scene">
          <div className="lobby-h sign">
            <button className="back" onClick={onHome} aria-label="Back to the front desk">Desk</button>
            <div style={{ flex: 1 }}><small>Visit {visit}</small><span className="fl">Floor {day.floor}</span><small>{day.floorName}</small></div>
            <small style={{ textAlign: "right" }}>{mins} minutes<br />4 galleries</small>
          </div>
          <div className="terr" style={{ flex: 1, display: "flex" }}>
            <div className="fp enter">
              {room("warm", { left: 0, top: 0, width: "50%", height: "40%" }, 1, day.warm.title, "3 minutes", day.warm.kind === "jar" ? <Jar className="obj" count={40} seed={date} /> : <img src="/exhibits/seedling.webp" alt="" />)}
              {room("shares", { left: "50%", top: 0, width: "50%", height: "40%" }, 2, coreName, "6 minutes", <img src={`/exhibits/${coreImg}.webp`} alt="" />)}
              {room("lab", { left: 0, top: "40%", width: "62%", height: "36%" }, 3, "Lab wing", "World or AI, you pick", <img src={`/exhibits/${day.world.object}.webp`} alt="" />)}
              {room("exit", { left: "62%", top: "40%", width: "38%", height: "36%" }, 4, "Exit", "Passport", <img src="/exhibits/gift.webp" alt="" />)}
              <div className="wv" style={{ left: "50%", top: 0, height: "28%" }} /><div className="wh" style={{ left: 0, top: "40%", width: "20%" }} />
              <div className="wh" style={{ left: "34%", top: "40%", width: "66%" }} /><div className="wv" style={{ left: "62%", top: "50%", height: "26%" }} />
              <div className="wh" style={{ left: 0, top: "76%", width: "100%" }} />
              <div style={{ position: "absolute", left: 14, top: "80%", font: "800 14px/1.3 var(--head)" }}>Lobby<br /><span style={{ font: "400 13px/1.3 var(--body)", color: "var(--muted)" }}>You are here</span></div>
              <Link className="room" href="/play/parent" style={{ left: "52%", top: "79%", width: "46%", height: "19%", justifyContent: "flex-end", alignItems: "flex-end", textAlign: "right", textDecoration: "none" }}>
                <em>For grown-ups</em><span>Visitor log</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const step: Segment = scene === "world" || scene === "ai" ? "lab" : scene === "core" ? "shares" : (scene as Segment);
  const inWing = scene === "world" || scene === "ai";

  return (
    <PuzzleCtx.Provider value={{ date, level: ctxLevel }}>
      <main className={`app g-${scene}`}>
        <div className="scene">
          <Band step={step} done={done} mins={mins} onBack={inWing ? () => setScene("lab") : () => setScene("map")} backLabel={inWing ? "Lab" : "Plan"} />
          {scene === "warm" && <Warmup p={day.warm} date={date} onDone={(r) => finish("warm", "estimate", r, { warmGuess: r.guess, warmOff: r.off })} />}
          {scene === "core" && day.core.kind === "shares" && <Shares p={day.core} onDone={(r) => finish("shares", "number", r, { sharesNoClue: r.clues === 0, idea: r.idea, coreKind: "shares" })} />}
          {scene === "core" && day.core.kind === "balance" && <Balance p={day.core} onDone={(r) => finish("shares", "number", r, { sharesNoClue: r.clues === 0, idea: r.idea, coreKind: "balance" })} />}
          {scene === "core" && day.core.kind === "rules" && <RuleMachine p={day.core} onDone={(r) => finish("shares", "number", r, { sharesNoClue: r.clues === 0, idea: r.idea, coreKind: "rules" })} />}
          {scene === "lab" && <LabPick world={day.world} ai={day.ai} onPick={(w) => setScene(w)} />}
          {scene === "world" && <Race p={day.world} onDone={(r) => finish("lab", "world", r, { lab: "world", worldGood: r.good })} />}
          {scene === "ai" && day.ai.kind === "plan" && <PlanBoard p={day.ai} onDone={(r) => finish("lab", "ai", r, { lab: "ai", aiKind: "plan", aiGood: r.good })} />}
          {scene === "ai" && day.ai.kind === "ask" && <AskItWell p={day.ai} date={date} onDone={(r) => finish("lab", "ai", r, { lab: "ai", aiKind: "ask", aiGood: r.good })} />}
          {scene === "exit" && (
            <>
              <div className="stage terr" style={{ justifyContent: "flex-start", paddingTop: 16 }}>
                <div className="passport enter">
                  <h3>Passport, visit {visit}</h3>
                  <div className="stamps">
                    <div className="stamp"><span>{day.warm.title}<small>guessed {log.warmGuess ?? "?"}</small></span></div>
                    <div className="stamp"><span>{day.core.kind === "shares" ? "Fair shares" : day.core.kind === "rules" ? "Rule machine" : "Level scale"}<small>{day.core.kind === "shares" ? "split it fairly" : day.core.kind === "rules" ? "cracked the rule" : "balanced it"}</small></span></div>
                    <div className="stamp"><span>{log.lab === "ai" ? "AI wing" : "World wing"}<small>{log.lab === "ai" ? (day.ai.kind === "plan" ? "picked the right helpers" : "asked AI clearly") : day.world.title.replace("The ", "")}</small></span></div>
                    <div className="stamp"><span>Floor {day.floor}<small>{day.floorName}</small></span></div>
                  </div>
                </div>
                {gift ? (
                  <div className="gift enter" style={{ background: "var(--enamel)", color: "var(--ink)", boxShadow: "0 2px 0 var(--line)" }}>
                    <img src={`/exhibits/${day.souvenir.img}.webp`} alt="" /><div><b>Souvenir: {day.souvenir.name}</b><span style={{ color: "var(--muted)" }}>{day.souvenir.line}</span></div>
                  </div>
                ) : (
                  <button className="gift" onClick={() => setGift(true)}><img src="/exhibits/gift.webp" alt="" /><div><b>The gift shop has something for you</b><span>Tap to open</span></div></button>
                )}
              </div>
              <div className="deck">
                <div className="closed"><b>Tomorrow a new floor opens.</b></div>
                <div className="row">
                  <button className="go grow" onClick={onHome}>Back to the front desk</button>
                  <Link className="go ghost" href="/play/parent" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Show a grown-up</Link>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </PuzzleCtx.Provider>
  );
}
