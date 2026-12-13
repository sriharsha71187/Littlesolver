"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildDay, GALLERY_STRAND, nextLevels, roomInfo, ROOM_MINUTES, type GalleryId } from "@/lib/daily";
import { saveProfile, type Profile } from "@/lib/profile";
import { loadLog, saveDay, today, visitNumber, type DayLog } from "@/lib/progress";
import { AskItWell, Balance, FindThemAll, Jar, PackCrate, PetsGrid, PlanBoard, Race, RememberPath, RuleMachine, Shares, Warmup, type Result } from "./exhibits";
import { Band, PuzzleCtx } from "./parts";
import GameView from "./games";
import { GAME } from "@/lib/catalog";
import { isNewGame } from "@/lib/games";
import { recordResult } from "@/lib/stats";
import { outcome, track } from "@/lib/track";

// What a newer game writes into the day's log, so the visitor log can report on each room.
function patchFor(g: GalleryId, id: string, r: Result): Partial<DayLog> {
  if (g === "solve") return { solveKind: id, solveGood: r.good, idea: r.idea };
  if (g === "core") return { sharesNoClue: r.clues === 0, idea: r.idea };
  if (g === "logic") return { logicGood: r.good, idea: r.idea };
  if (g === "space") return { spaceGood: r.good };
  if (g === "memory") return { memoryGood: r.good };
  if (g === "attention") return { attentionGood: r.good };
  if (g === "world") return { worldGood: r.good, idea: r.idea };
  if (g === "ai") return { aiKind: id, aiGood: r.good };
  if (g === "money" || g === "data" || g === "fair" || g === "build" || g === "fake" || g === "challenge") return { [`${g}Good`]: r.good, idea: r.idea };
  return { idea: r.idea };
}

type Scene = "map" | GalleryId | "exit";
const STAMP: Record<GalleryId, (day: ReturnType<typeof buildDay>, log: DayLog) => string> = {
  solve: () => "solved it",
  warm: (_, log) => `guessed ${log.warmGuess ?? "?"}`,
  core: (day) => (day.core.kind === "shares" ? "split it fairly" : "balanced it"),
  logic: (day) => (day.logic.kind === "rules" ? "cracked the rule" : "matched every pet"),
  space: () => "no gaps left",
  memory: () => "remembered the path",
  attention: () => "found them all",
  world: (day) => `ran the ${day.world.title.replace("The ", "").toLowerCase()}`,
  ai: (day) => (day.ai.kind === "plan" ? "picked the right helpers" : "asked AI clearly"),
  money: () => "made a money choice",
  data: () => "read the data",
  fair: () => "made it fair",
  build: () => "built and tested",
  fake: () => "checked before believing",
  challenge: () => "cracked a challenge",
};
// Where each of today's three rooms sits on the floor plan.

export default function Visit({ profile, onProfile, onHome }: { profile: Profile; onProfile: (p: Profile) => void; onHome: () => void }) {
  const [scene, setScene] = useState<Scene>("map");
  const [played, setPlayed] = useState<GalleryId[]>([]);
  const [visit, setVisit] = useState(1);
  const [log, setLog] = useState<DayLog>({ date: "", explained: 0 });
  const [gift, setGift] = useState(false);
  const [date, setDate] = useState("");
  // The floor is built from the levels at the start of the visit, so it does not shift mid-visit.
  const [levels] = useState(profile.levels);
  const day = useMemo(() => (date ? buildDay(date, levels, {}, profile.age >= 10) : null), [date, levels, profile.age]);

  useEffect(() => {
    // Read the date and local progress after mount so server and client render the same first frame.
    const t = today();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(t);
    const n = visitNumber();
    setVisit(n);
    const prev = loadLog().find((d) => d.date === t);
    const done = prev && !prev.complete && !prev.lab ? prev.played ?? [] : [];
    if (prev && !prev.complete && !prev.lab) {
      setLog(prev);
      setPlayed(done);
    } else setLog({ date: t, explained: 0 });
    if (!done.length) track("Visit started", { visit: n });
    // Start in the next open room: the front desk's button already said which one.
    const first = buildDay(t, levels, {}, profile.age >= 10).order.find((g) => !done.includes(g));
    if (first) setScene(first);
  }, [levels, profile.age]);

  // Count each room as it opens. The page path tells a daily visit apart from free play.
  const opened = day && scene !== "map" && scene !== "exit" ? day.picks[scene] : null;
  useEffect(() => {
    if (opened && scene !== "map" && scene !== "exit") track("Game started", { game: opened, level: levels[GALLERY_STRAND[scene]] });
  }, [opened, scene, levels]);

  if (!day) return <main className="app" />;
  const order = day.order;
  const next = order.find((g) => !played.includes(g)) ?? "exit";
  const mins = order.filter((g) => !played.includes(g)).reduce((m, g) => m + ROOM_MINUTES[g], 0);

  function finish(g: GalleryId, r: Result, patch: Partial<DayLog>) {
    track("Game finished", { game: day!.picks[g], outcome: outcome(r) });
    recordResult({ game: day!.picks[g], area: GALLERY_STRAND[g], good: r.good, clues: r.clues, level: levels[GALLERY_STRAND[g]] });
    const nowPlayed = [...played, g];
    const updated: DayLog = { ...log, ...patch, date, played: nowPlayed, complete: order.every((x) => nowPlayed.includes(x)), explained: log.explained + 1, clues: (log.clues ?? 0) + r.clues };
    setLog(updated);
    saveDay(updated);
    const p = { ...profile, levels: nextLevels(profile.levels, { strand: GALLERY_STRAND[g], clues: r.clues, good: r.good }) };
    saveProfile(p);
    onProfile(p);
    setPlayed(nowPlayed);
    if (updated.complete) track("Visit finished", { visit, rooms: order.length });
    setScene(order.find((x) => !nowPlayed.includes(x)) ?? "exit");
  }

  if (scene === "map") {
    const room = (k: GalleryId | "exit", num: number, name: string, sub: string, obj: React.ReactNode) => {
      const isDone = k !== "exit" && played.includes(k);
      const st = isDone ? "done" : next === k ? "open" : "";
      const can = next === k;
      return (
        <button key={k} className={`room ${st}`} aria-disabled={!can} onClick={() => can && setScene(k)}>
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
            <small style={{ textAlign: "right" }}>{mins} minutes<br />{order.length} rooms today</small>
          </div>
          <div className="terr" style={{ flex: 1, display: "flex", overflowY: "auto", minHeight: 0 }}>
            <div className="fp enter">
              {order.map((g, i) => {
                const info = roomInfo(day, g);
                return room(g, i + 1, info.name, `${ROOM_MINUTES[g]} minutes`, info.img === "jar" ? <Jar className="obj" count={40} seed={date} /> : <img src={`/exhibits/${info.img}.webp`} alt="" />);
              })}
              {room("exit", 4, "Exit", "Passport", <img src="/exhibits/gift.webp" alt="" />)}
              <div className="fp-here">Lobby<small>You are here</small></div>
              <Link className="room fp-log" href="/play/parent">
                <em>For grown-ups</em><span>Visitor log</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const at = scene === "exit" ? order.length : order.indexOf(scene);
  const ctxLevel = scene === "exit" ? 3 : levels[GALLERY_STRAND[scene]];
  const steps = order.map((g) => ({ id: g, mins: ROOM_MINUTES[g], done: played.includes(g) }));

  return (
    <PuzzleCtx.Provider value={{ date, level: ctxLevel, room: at + 1, last: at === order.length - 1, game: scene === "exit" ? undefined : day.picks[scene], seed: scene === "exit" ? undefined : `${date}:${day.picks[scene]}` }}>
      <main className={`app g-${scene}`}>
        <div className="scene">
          {scene !== "exit" && <Band steps={steps} at={at} onBack={() => setScene("map")} />}
          {scene !== "exit" && isNewGame(day.picks[scene]) && (() => {
            const id = day.picks[scene];
            return isNewGame(id) && <GameView id={id} seed={`${date}:${id}`} level={ctxLevel} onDone={(r) => finish(scene, r, patchFor(scene, id, r))} />;
          })()}
          {scene !== "exit" && !isNewGame(day.picks[scene]) && <>
          {scene === "warm" && <Warmup p={day.warm} date={date} onDone={(r) => finish("warm", r, { warmGuess: r.guess, warmOff: r.off })} />}
          {scene === "core" && day.core.kind === "shares" && <Shares p={day.core} onDone={(r) => finish("core", r, { sharesNoClue: r.clues === 0, idea: r.idea, coreKind: "shares" })} />}
          {scene === "core" && day.core.kind === "balance" && <Balance p={day.core} onDone={(r) => finish("core", r, { sharesNoClue: r.clues === 0, idea: r.idea, coreKind: "balance" })} />}
          {scene === "logic" && day.logic.kind === "rules" && <RuleMachine p={day.logic} onDone={(r) => finish("logic", r, { logicGood: r.good, idea: r.idea })} />}
          {scene === "logic" && day.logic.kind === "pets" && <PetsGrid p={day.logic} onDone={(r) => finish("logic", r, { logicGood: r.good })} />}
          {scene === "space" && <PackCrate p={day.space} onDone={(r) => finish("space", r, { spaceGood: r.good })} />}
          {scene === "memory" && <RememberPath p={day.memory} onDone={(r) => finish("memory", r, { memoryGood: r.good })} />}
          {scene === "attention" && <FindThemAll p={day.attention} onDone={(r) => finish("attention", r, { attentionGood: r.good })} />}
          {scene === "world" && <Race p={day.world} onDone={(r) => finish("world", r, { worldGood: r.good })} />}
          {scene === "ai" && day.ai.kind === "plan" && <PlanBoard p={day.ai} onDone={(r) => finish("ai", r, { aiKind: "plan", aiGood: r.good })} />}
          {scene === "ai" && day.ai.kind === "ask" && <AskItWell p={day.ai} date={date} onDone={(r) => finish("ai", r, { aiKind: "ask", aiGood: r.good })} />}
          </>}
          {scene === "exit" && (
            <>
              <div className="stage terr" style={{ justifyContent: "flex-start", paddingTop: 16 }}>
                <div className="passport enter">
                  <h3>Passport, visit {visit}</h3>
                  <div className="stamps">
                    {order.map((g) => <div className="stamp" key={g}><span>{roomInfo(day, g).name}<small>{GAME[day.picks[g]]?.isNew ? "played it through" : STAMP[g](day, log)}</small></span></div>)}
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
