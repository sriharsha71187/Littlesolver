"use client";
/* eslint-disable @next/next/no-img-element */
// Free play: any game, any time, with a fresh puzzle each round. It never touches today's
// visit or the streak. Puzzles are pitched at the child's current level, and results move that
// level the same way a visit does, so free play gets harder as the child gets better.
// Shuffle plays games back to back, picked at random, until the child stops: no trip back
// to the list between games. A shuffle bag means no game repeats until all have come up.
import Link from "next/link";
import { useEffect, useState } from "react";
import { buildDay, GALLERY_STRAND, nextLevels, STRAND_NAMES, startLevels, type Day, type GalleryId, type Levels } from "@/lib/daily";
import { GAMES, type GameInfo } from "@/lib/catalog";
import { isNewGame } from "@/lib/games";
import GameView from "./games";
import { loadProfile, saveProfile } from "@/lib/profile";
import { AREA_IMG } from "./Skills";
import { AskItWell, Balance, FindThemAll, PackCrate, PetsGrid, PlanBoard, Race, RememberPath, RuleMachine, Shares, Warmup } from "./exhibits";
import { PuzzleCtx } from "./parts";
import { recordResult } from "@/lib/stats";
import { outcome, track } from "@/lib/track";

const ORDER: GalleryId[] = ["solve", "ai", "challenge", "money", "warm", "core", "data", "logic", "fair", "space", "build", "world", "fake", "memory", "attention"];
// One line per room for the games list: what kind of thinking it is.
const BLURB: Record<GalleryId, string> = {
  solve: "Real problems with more than one step: plan, budget, schedule, find the best way.",
  ai: "How AI works, where it slips up, and when to use it (or not).",
  challenge: "Contest-style puzzles for sharp minds. Toughest from about age 10.",
  money: "Spending, saving and getting a good deal.",
  warm: "Good guesses: how many, how long, how far.",
  core: "Feel for numbers: share, balance, make and pay.",
  data: "Read charts, make charts, spot a sneaky one.",
  logic: "Rules, patterns and clues.",
  fair: "Chance and fairness: is it really even?",
  space: "Turn, flip, pack and picture shapes.",
  build: "Test it, fix it, make it stronger.",
  world: "Experiments: what melts, sinks, grows and rolls.",
  fake: "Is it real? Check the source before you share.",
  memory: "Remember paths, places and numbers.",
  attention: "Spot it fast and stay on task.",
};
type Run = { room: GalleryId | null; bag: string[]; played: number; solved: number };
const shuffled = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pool = (room: GalleryId | null) => GAMES.filter((g) => (room ? g.room === room : true));
const randomDate = () => new Date(Date.UTC(2026, 0, 1) + Math.floor(Math.random() * 1500) * 86400000).toISOString().slice(0, 10);

export default function FreePlay() {
  const [levels, setLevels] = useState<Levels | null>(null);
  const [game, setGame] = useState<GameInfo | null>(null);
  const [seed, setSeed] = useState("");
  const [day, setDay] = useState<Day | null>(null);
  const [round, setRound] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [last, setLast] = useState<Run | null>(null);
  const [only, setOnly] = useState<GalleryId | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLevels(loadProfile()?.levels ?? startLevels(9));
  }, []);
  if (!levels) return <main className="app" />;

  function start(g: GameInfo, lv: Levels = levels!) {
    const date = randomDate();
    setGame(g);
    setDay(buildDay(date, lv, { [g.room]: g.id }));
    setSeed(`free:${date}:${round}`);
    setRound((r) => r + 1);
    track("Game started", { game: g.id, level: lv[GALLERY_STRAND[g.room]] });
  }
  const back = () => { setGame(null); setDay(null); };
  // Takes the next game from the bag, refilling it (without repeating the game just played).
  function draw(r: Run, after?: string, lv?: Levels): Run {
    let bag = r.bag;
    if (!bag.length) {
      bag = shuffled(pool(r.room).map((x) => x.id));
      if (bag.length > 1 && bag[0] === after) bag.push(bag.shift()!);
    }
    const [id, ...rest] = bag;
    start(GAMES.find((x) => x.id === id)!, lv);
    return { ...r, bag: rest };
  }
  function shuffle(room: GalleryId | null) {
    setLast(null);
    track("Shuffle started", { room: room ?? "all" });
    setRun(draw({ room, bag: [], played: 0, solved: 0 }));
  }
  function stop(r: Run | null = run) {
    setLast(r && r.played ? r : null);
    if (r) track("Shuffle stopped", { played: r.played, solved: r.solved });
    setRun(null);
    back();
  }

  if (!game || !day) {
    return (
      <main className="app">
        <div className="scene">
          <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
            <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Desk</Link>
            <span style={{ font: "700 17px/1.2 var(--head)", textAlign: "right" }}>Play any game</span>
          </div>
          <div className="gl enter">
            <section className="gl-hero">
              <div>
                <p className="gl-kicker">Free play</p>
                <h2>{GAMES.length} games, any time</h2>
                <p>{last ? `Nice run: ${last.played} ${last.played === 1 ? "game" : "games"}, ${last.solved} solved. Go again?` : "Pick a game for a fresh puzzle at your level, or shuffle to play them back to back. Free play doesn't change today's visit or your streak."}</p>
              </div>
              <button className="go" onClick={() => shuffle(null)}>Shuffle all {GAMES.length}</button>
            </section>
            <nav className={`gl-rooms ${more ? "open" : ""}`} aria-label="Rooms">
              <button className={only === null ? "on" : ""} aria-pressed={only === null} onClick={() => setOnly(null)}>All rooms<small>{GAMES.length}</small></button>
              {ORDER.map((room, i) => (
                <button key={room} className={`g-${room} ${only === room ? "on" : ""} ${i >= 3 ? "extra" : ""}`} aria-pressed={only === room} onClick={() => setOnly(only === room ? null : room)}>
                  <img src={`/exhibits/${AREA_IMG[GALLERY_STRAND[room]]}.webp`} alt="" />{STRAND_NAMES[GALLERY_STRAND[room]]}<small>{pool(room).length}</small>
                </button>
              ))}
              <button className="more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Fewer rooms" : `${ORDER.length - 3} more rooms`}</button>
            </nav>
            {ORDER.filter((room) => only === null || only === room).map((room) => {
              const name = STRAND_NAMES[GALLERY_STRAND[room]], lv = levels[GALLERY_STRAND[room]];
              return (
                <section key={room} className={`gl-room g-${room}`}>
                  <header>
                    <img src={`/exhibits/${AREA_IMG[GALLERY_STRAND[room]]}.webp`} alt="" />
                    <h3>{name}</h3>
                    <div className="gl-txt">
                      <p>{BLURB[room]}</p>
                      <span className="gl-meta">{pool(room).length} games · <span className="gl-level" aria-label={`Your level: ${lv} of 5`}>{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= lv ? "on" : ""} />)} Level {lv}</span></span>
                    </div>
                    <button className="arc-shuffle" onClick={() => shuffle(room)} aria-label={`Shuffle ${name}`}>Shuffle</button>
                  </header>
                  <div className="gl-games">
                    {pool(room).map((g) => (
                      <button key={g.id} aria-label={g.name} onClick={() => start(g)}>
                        <img src={`/exhibits/${g.img}.webp`} alt="" />
                        <span><b>{g.name}</b><small>{g.line}</small></span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  const g = game.room;
  const done = (r: { good: boolean; clues: number }) => {
    recordResult({ game: game.id, area: GALLERY_STRAND[g], good: r.good, clues: r.clues, level: levels[GALLERY_STRAND[g]], free: true });
    track("Game finished", { game: game.id, outcome: outcome(r) });
    const next = nextLevels(levels, { strand: GALLERY_STRAND[g], clues: r.clues, good: r.good });
    setLevels(next);
    const prof = loadProfile();
    if (prof) saveProfile({ ...prof, levels: next });
    if (run) setRun(draw({ ...run, played: run.played + 1, solved: run.solved + (r.good ? 1 : 0) }, game.id, next));
    else back();
  };
  return (
    <PuzzleCtx.Provider value={{ date: day.date, level: levels[GALLERY_STRAND[g]], room: 1, last: true, free: true, shuffle: !!run, game: game.id, seed }}>
      <main className={`app g-${g}`} key={round}>
        <div className="scene">
          <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
            {run ? <>
              <button className="back" onClick={() => stop()}>Stop</button>
              <small className="run-count" aria-live="polite">Shuffle · {run.played === 0 ? "first game" : `${run.played} done`}<br />level {levels[GALLERY_STRAND[g]]} of 5</small>
              <button className="back" onClick={() => setRun(draw(run, game.id))}>Skip</button>
            </> : <>
              <button className="back" onClick={back}>All games</button>
              <small style={{ font: "600 14px/1.2 var(--body)", color: "var(--muted)" }}>Free play · level {levels[GALLERY_STRAND[g]]} of 5</small>
              <button className="back" onClick={() => start(game)}>New puzzle</button>
            </>}
          </div>
          {isNewGame(game.id) && <GameView id={game.id} seed={seed} level={levels[GALLERY_STRAND[g]]} onDone={done} />}
          {!isNewGame(game.id) && <>
          {g === "warm" && <Warmup p={day.warm} date={day.date} onDone={done} />}
          {g === "core" && day.core.kind === "shares" && <Shares p={day.core} onDone={done} />}
          {g === "core" && day.core.kind === "balance" && <Balance p={day.core} onDone={done} />}
          {g === "logic" && day.logic.kind === "rules" && <RuleMachine p={day.logic} onDone={done} />}
          {g === "logic" && day.logic.kind === "pets" && <PetsGrid p={day.logic} onDone={done} />}
          {g === "space" && <PackCrate p={day.space} onDone={done} />}
          {g === "memory" && <RememberPath p={day.memory} onDone={done} />}
          {g === "attention" && <FindThemAll p={day.attention} onDone={done} />}
          {g === "world" && <Race p={day.world} onDone={done} />}
          {g === "ai" && day.ai.kind === "plan" && <PlanBoard p={day.ai} onDone={done} />}
          {g === "ai" && day.ai.kind === "ask" && <AskItWell p={day.ai} date={day.date} onDone={done} />}
          </>}
        </div>
      </main>
    </PuzzleCtx.Provider>
  );
}
