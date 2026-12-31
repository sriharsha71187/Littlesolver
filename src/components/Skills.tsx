"use client";
/* eslint-disable @next/next/no-img-element */
// The child's skills page: points and a rank in each thinking area, plus badges to collect.
import Link from "next/link";
import { useEffect, useState } from "react";
import { STRAND_NAMES, STRANDS, startLevels, type Levels, type Strand } from "@/lib/daily";
import "@/app/labs.css";
import { loadProfile } from "@/lib/profile";
import { areaStats, badges, loadResults, overallRank, rankOf, type AreaStats, type Badge } from "@/lib/stats";

export const AREA_IMG: Record<Strand, string> = {
  solve: "light-bulb", estimate: "magnifier", number: "coin", logic: "gear", space: "puzzle",
  memory: "brain", attention: "eagle", world: "globe", ai: "robot",
  money: "coin", data: "books", fair: "dice", build: "tool", fake: "magnifier", challenge: "crown", science: "test-tube",
};
export const AREA_ROOM: Record<Strand, string> = {
  solve: "solve", estimate: "warm", number: "core", logic: "logic", space: "space", memory: "memory", attention: "attention", world: "world", ai: "ai",
  money: "money", data: "data", fair: "fair", build: "build", fake: "fake", challenge: "challenge", science: "science",
};

export default function Skills() {
  const [data, setData] = useState<{ stats: Record<Strand, AreaStats>; badges: Badge[]; levels: Levels; name: string } | null>(null);
  useEffect(() => {
    const p = loadProfile();
    const r = loadResults();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData({ stats: areaStats(r), badges: badges(r), levels: p?.levels ?? startLevels(9), name: p?.name ?? "Player" });
  }, []);
  if (!data) return <main className="app" />;
  const { stats, levels, name } = data;
  const total = STRANDS.reduce((s, a) => s + stats[a].points, 0);
  const all = overallRank(total);
  const got = data.badges.filter((b) => b.got).length;
  const order = [...STRANDS].sort((a, b) => stats[b].points - stats[a].points);

  return (
    <main className="app">
      <div className="scene">
        <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
          <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Desk</Link>
          <span style={{ font: "700 17px/1.2 var(--head)", textAlign: "right" }}>My skills</span>
        </div>
        <div className="skills enter">
          <section className="sk-hero">
            <div>
              <small>{name}, overall rank</small>
              <h2>{all.name}</h2>
              <p>{total} skill points{all.next ? ` · ${all.toNext * 4} more to ${all.next}` : " · top rank"}</p>
            </div>
            <div className="sk-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(all.progress * 100)} aria-label={`Progress to ${all.next ?? "top rank"}`}><i style={{ width: `${all.progress * 100}%` }} /></div>
            <ol className="sk-ranks" aria-hidden="true">{["Starter", "Explorer", "Tinkerer", "Inventor", "Expert", "Master"].map((r, i) => <li key={r} className={i <= all.index ? "on" : ""}>{r}</li>)}</ol>
          </section>

          <h3 className="sk-h">Thinking areas <span>Points for finishing, more for getting it right, most for no hints</span></h3>
          <div className="sk-areas">
            {order.map((a) => {
              const s = stats[a], rk = rankOf(s.points);
              return (
                <div key={a} className={`sk-area g-${AREA_ROOM[a]} ${s.played ? "" : "new"}`}>
                  <img src={`/exhibits/${AREA_IMG[a]}.webp`} alt="" />
                  <div className="sk-top"><b>{STRAND_NAMES[a]}</b><em>{s.played ? rk.name : "Not tried yet"}</em></div>
                  <div className="sk-bar small" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(rk.progress * 100)} aria-label={`${STRAND_NAMES[a]} progress`}><i style={{ width: `${rk.progress * 100}%` }} /></div>
                  <small>{s.points} pts{rk.next ? ` · ${rk.toNext} to ${rk.next}` : ""}</small>
                  <small className="sk-lvl">{s.solved} solved · level {levels[a]}</small>
                </div>
              );
            })}
          </div>

          <h3 className="sk-h">Badges <span>{got} of {data.badges.length}</span></h3>
          <div className="sk-badges">
            {data.badges.map((b) => (
              <div key={b.id} className={b.got ? "got" : ""}>
                <img src={`/exhibits/${b.img}.webp`} alt="" />
                <b>{b.name}</b>
                <small>{b.got ? "Earned" : b.how}</small>
                {!b.got && b.progress && b.progress[1] > 1 && <span className="sk-prog">{b.progress[0]} / {b.progress[1]}</span>}
              </div>
            ))}
          </div>
          <Link className="go" href="/play/games" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Play a game to earn points</Link>
        </div>
      </div>
    </main>
  );
}
