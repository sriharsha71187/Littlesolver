"use client";
/* eslint-disable @next/next/no-img-element */
// Playing the games for the day: one after another, starting from the one the child tapped.
// Each finished game is saved straight away, so leaving halfway keeps what was done.
import Link from "next/link";
import { useEffect, useState } from "react";
import { DAILY_COUNT, GALLERY_STRAND, nextLevels, STRAND_NAMES } from "@/lib/daily";
import { GAME } from "@/lib/catalog";
import { saveProfile, type Profile } from "@/lib/profile";
import { dayCount, loadLog, saveDay, type DayLog } from "@/lib/progress";
import { recordResult } from "@/lib/stats";
import { outcome, track } from "@/lib/track";
import type { Result } from "./exhibits";
import { PuzzleCtx } from "./parts";
import PlayGame from "./PlayGame";

export default function Today({ profile, date, games, start, onProfile, onHome }: {
  profile: Profile; date: string; games: string[]; start: string; onProfile: (p: Profile) => void; onHome: () => void;
}) {
  const [log, setLog] = useState<DayLog>(() => loadLog().find((d) => d.date === date) ?? { date, explained: 0 });
  const [at, setAt] = useState<string | null>(start);
  const done = log.games ?? [];
  const solved = log.solved ?? [];
  const day = dayCount();

  useEffect(() => {
    if (!done.length) track("Day started", { day });
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (at) track("Game started", { game: at, level: profile.levels[GALLERY_STRAND[GAME[at].room]] });
    // Counted once per game opened; the level read here is the one the game starts at.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  function finish(id: string, r: Result) {
    const info = GAME[id], strand = GALLERY_STRAND[info.room];
    track("Game finished", { game: id, outcome: outcome(r) });
    recordResult({ game: id, area: strand, good: r.good, clues: r.clues, level: profile.levels[strand] });
    const nowDone = done.includes(id) ? done : [...done, id];
    const updated: DayLog = {
      ...log, date, games: nowDone, solved: r.good && !solved.includes(id) ? [...solved, id] : solved,
      complete: games.every((g) => nowDone.includes(g)), explained: log.explained + 1, clues: (log.clues ?? 0) + r.clues,
      ...(r.idea ? { idea: r.idea } : {}),
    };
    setLog(updated);
    saveDay(updated);
    const p = { ...profile, levels: nextLevels(profile.levels, { strand, clues: r.clues, good: r.good }) };
    saveProfile(p);
    onProfile(p);
    if (updated.complete && !log.complete) track("Day finished", { day, games: games.length });
    // On to the next game not played yet, after this one in the list, then wrapping round.
    const i = games.indexOf(id);
    setAt([...games.slice(i + 1), ...games.slice(0, i)].find((g) => !nowDone.includes(g)) ?? null);
  }

  if (!at) {
    return (
      <main className="app">
        <div className="scene">
          <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
            <button className="back" onClick={onHome}>Home</button>
            <span style={{ font: "700 17px/1.2 var(--head)", textAlign: "right" }}>Today&apos;s games</span>
          </div>
          <div className="stage terr" style={{ justifyContent: "flex-start", paddingTop: 16 }}>
            <section className="today-end enter" aria-label="All done">
              <h2>All {games.length} done</h2>
              <p>{solved.length === games.length ? "You solved every one." : `You solved ${solved.length} of ${games.length}.`} New games tomorrow.</p>
              <ol className="today-games">
                {games.map((id) => (
                  <li key={id} className="done">
                    <img src={`/exhibits/${GAME[id].img}.webp`} alt="" />
                    <span><b>{GAME[id].name}</b><small>{STRAND_NAMES[GALLERY_STRAND[GAME[id].room]]}</small></span>
                    <i aria-label={solved.includes(id) ? "Solved" : "Played"}>{solved.includes(id) ? "✓" : "·"}</i>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <div className="deck">
            <div className="row">
              <button className="go grow" onClick={onHome}>Back home</button>
              <Link className="go ghost" href="/play/games" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Play more games</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const game = GAME[at];
  const n = games.indexOf(at);
  const left = games.filter((g) => !done.includes(g) && g !== at).length;
  return (
    <PuzzleCtx.Provider value={{ date, level: profile.levels[GALLERY_STRAND[game.room]], room: n + 1, of: games.length, last: left === 0, game: at, seed: `${date}:${at}` }}>
      <main className={`app g-${game.room}`} key={at}>
        <div className="scene">
          <div className="band sign">
            <button className="back" onClick={onHome}>Home</button>
            <div>
              <div className="track" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${games.length}, 1fr)` }}>
                {games.map((g) => <i key={g} className={done.includes(g) ? "d" : g === at ? "on" : ""} />)}
              </div>
              <small>Game {n + 1} of {games.length}</small>
            </div>
            <div className="mins">{done.length}<small>of {DAILY_COUNT} done</small></div>
          </div>
          <PlayGame game={game} date={date} seed={`${date}:${at}`} levels={profile.levels} onDone={(r) => finish(at, r)} />
        </div>
      </main>
    </PuzzleCtx.Provider>
  );
}
