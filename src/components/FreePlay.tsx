"use client";
/* eslint-disable @next/next/no-img-element */
// Free play: any game, any time, with a fresh puzzle each round. It never touches today's
// visit, the streak or the levels; puzzles are pitched at the child's current level.
import Link from "next/link";
import { useEffect, useState } from "react";
import { buildDay, GALLERY_STRAND, STRAND_NAMES, startLevels, type Day, type GalleryId, type Levels } from "@/lib/daily";
import { loadProfile } from "@/lib/profile";
import { AskItWell, Balance, FindThemAll, PackCrate, PetsGrid, PlanBoard, Race, RememberPath, RuleMachine, Shares, Warmup } from "./exhibits";
import { PuzzleCtx } from "./parts";

type Game = { id: string; name: string; img: string; room: GalleryId; fits: (d: Day) => boolean };
const GAMES: Game[] = [
  { id: "jar", name: "Guess the jar", img: "magnifier", room: "warm", fits: (d) => d.warm.kind === "jar" },
  { id: "tray", name: "The busy tray", img: "seedling", room: "warm", fits: (d) => d.warm.kind === "tray" },
  { id: "shares", name: "Fair shares", img: "pizza", room: "core", fits: (d) => d.core.kind === "shares" },
  { id: "balance", name: "Level the scale", img: "balance-scale", room: "core", fits: (d) => d.core.kind === "balance" },
  { id: "rules", name: "The rule machine", img: "gear", room: "logic", fits: (d) => d.logic.kind === "rules" },
  { id: "pets", name: "Who has which pet?", img: "dog", room: "logic", fits: (d) => d.logic.kind === "pets" },
  { id: "crate", name: "Pack the crate", img: "basket", room: "space", fits: () => true },
  { id: "path", name: "Remember the path", img: "brain", room: "memory", fits: () => true },
  { id: "spot", name: "Find them all", img: "fish", room: "attention", fits: () => true },
  { id: "melt", name: "The melting race", img: "ice-cube", room: "world", fits: (d) => d.world.race === "melt" },
  { id: "dry", name: "The drying race", img: "droplet", room: "world", fits: (d) => d.world.race === "dry" },
  { id: "sprout", name: "The sprouting race", img: "seedling", room: "world", fits: (d) => d.world.race === "sprout" },
  { id: "plan", name: "Who should do it?", img: "robot", room: "ai", fits: (d) => d.ai.kind === "plan" },
  { id: "ask", name: "Ask it well", img: "speech-balloon", room: "ai", fits: (d) => d.ai.kind === "ask" },
];
const ORDER: GalleryId[] = ["warm", "core", "logic", "space", "memory", "attention", "world", "ai"];

// Find a random date whose puzzle is this game, so every round is a fresh puzzle.
function freshDay(g: Game, levels: Levels): Day {
  const base = Date.UTC(2026, 0, 1);
  for (let k = 0; k < 400; k++) {
    const date = new Date(base + Math.floor(Math.random() * 1500) * 86400000).toISOString().slice(0, 10);
    const day = buildDay(date, levels);
    if (g.fits(day)) return day;
  }
  return buildDay("2026-06-01", levels);
}

export default function FreePlay() {
  const [levels, setLevels] = useState<Levels | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [day, setDay] = useState<Day | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLevels(loadProfile()?.levels ?? startLevels(9));
  }, []);
  if (!levels) return <main className="app" />;

  function start(g: Game) {
    setGame(g);
    setDay(freshDay(g, levels!));
    setRound((r) => r + 1);
  }
  const back = () => { setGame(null); setDay(null); };

  if (!game || !day) {
    return (
      <main className="app">
        <div className="scene">
          <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
            <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Desk</Link>
            <span style={{ font: "700 17px/1.2 var(--head)", textAlign: "right" }}>Play any game</span>
          </div>
          <div className="arcade enter">
            <p className="fine" style={{ margin: 0 }}>Pick any game for a fresh puzzle. Free play doesn&apos;t change today&apos;s visit or your streak.</p>
            {ORDER.map((room) => (
              <section key={room} className={`arc-room g-${room}`}>
                <h3>{STRAND_NAMES[GALLERY_STRAND[room]]}</h3>
                <div className="arc-games">
                  {GAMES.filter((g) => g.room === room).map((g) => (
                    <button key={g.id} onClick={() => start(g)}><img src={`/exhibits/${g.img}.webp`} alt="" /><span>{g.name}</span></button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
    );
  }

  const g = game.room;
  const done = () => back();
  return (
    <PuzzleCtx.Provider value={{ date: day.date, level: levels[GALLERY_STRAND[g]], room: 1, last: true, free: true }}>
      <main className={`app g-${g}`} key={round}>
        <div className="scene">
          <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
            <button className="back" onClick={back}>All games</button>
            <small style={{ font: "600 14px/1.2 var(--body)", color: "var(--muted)" }}>Free play</small>
            <button className="back" onClick={() => start(game)}>New puzzle</button>
          </div>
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
        </div>
      </main>
    </PuzzleCtx.Provider>
  );
}
