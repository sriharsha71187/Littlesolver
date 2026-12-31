"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buildDay, STRAND_NAMES, STRANDS, startLevels, type Levels } from "@/lib/daily";
import { loadProfile } from "@/lib/profile";
import { loadLog, today, type DayLog } from "@/lib/progress";
import { areaStats, loadResults, trend, type AreaStats, type Result } from "@/lib/stats";
import type { Strand } from "@/lib/daily";

function weekDays(): string[] {
  const d = new Date();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday);
    x.setDate(monday.getDate() + i);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  });
}

export default function VisitorLog() {
  const [data, setData] = useState<{ log: DayLog[]; days: string[]; t: string; levels: Levels; name: string; age: number; res: Result[] } | null>(null);
  // Dates and local storage are read after mount, never during prerender.
  useEffect(() => {
    const p = loadProfile();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData({ log: loadLog(), days: weekDays(), t: today(), levels: p?.levels ?? startLevels(9), name: p?.name ?? "Your child", age: p?.age ?? 9, res: loadResults() });
  }, []);
  if (!data) return <main className="app" style={{ background: "var(--enamel)" }} />;
  const { log, days, t, levels, name, age, res } = data;
  const stats = areaStats(res);
  const dinner = buildDay(t, levels).dinner;
  const start = startLevels(age);
  const week = log.filter((d) => days.includes(d.date));
  const lastIdea = [...week].reverse().find((d) => d.idea)?.idea;
  const label = new Date(days[0] + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric" });

  return (
    <main className="app" style={{ background: "var(--enamel)" }}>
      <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
        <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Home</Link>
        <span style={{ font: "800 15px/1.2 var(--head)", textAlign: "right" }}>For grown-ups</span>
      </div>
      <div className="log enter">
        <h2>{name}&apos;s week</h2>
        <p className="fine" style={{ margin: "-8px 0 0" }}>Week of {label}</p>
        <div className="week">
          {days.map((d, i) => {
            const v = week.some((w) => w.date === d);
            return <div key={d} className={v ? "v" : ""}><i>{"MTWTFSS"[i]}</i>{v ? "Played" : d > t ? "" : "Rest"}</div>;
          })}
        </div>
        {week.length === 0 && <p style={{ margin: 0 }}>Nothing played yet this week. Five new games are waiting every day, and missed days never reset anything.</p>}
        <Areas stats={stats} total={res.length} name={name} />
        <section className="set">
          <h3>Where the puzzles are pitched</h3>
          <p>Levels go from 1 to 5. Each one moves a step after a smooth or a tough day, so puzzles stay just hard enough. You can adjust them in <Link href="/play/settings">settings</Link>.</p>
          <div className="lvls">
            {STRANDS.map((s) => (
              <div key={s}>
                <b>{STRAND_NAMES[s]}</b>
                <div className="meter" aria-label={`Level ${levels[s]} of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= levels[s] ? "on" : ""} />)}</div>
                <span className="fine" style={{ gridColumn: 2, gridRow: "1/3" }}>{levels[s] > start[s] ? `up ${levels[s] - start[s]}` : levels[s] < start[s] ? `eased ${start[s] - levels[s]}` : "starting level"}</span>
              </div>
            ))}
          </div>
        </section>
        {lastIdea && <div className="ask"><b>In their words</b>“{lastIdea}”</div>}
        <div className="ask"><b>Ask at dinner</b>“{dinner}”</div>
        <p className="fine" style={{ margin: 0 }}>Everything here stays on this device. Progress never resets, and rest days are part of the plan.</p>
      </div>
    </main>
  );
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
function Areas({ stats, total, name }: { stats: Record<Strand, AreaStats>; total: number; name: string }) {
  const rows = STRANDS.map((s) => stats[s]);
  const played = rows.filter((r) => r.played);
  const solved = rows.reduce((n, r) => n + r.solved, 0);
  const free = rows.reduce((n, r) => n + r.hintFree, 0);
  const strong = played.filter((r) => r.played >= 3).sort((a, b) => b.solved / b.played - a.solved / a.played)[0];
  const practise = [...rows].sort((a, b) => a.played - b.played || a.solved / Math.max(1, a.played) - b.solved / Math.max(1, b.played))[0];
  return (
    <section className="set areas">
      <h3>Thinking skills</h3>
      {total === 0 ? <p>Results appear here after {name} finishes a game, from today&apos;s games, free play or the science labs.</p> : <>
        <div className="kpis">
          <div><b>{total}</b><span>games finished</span></div>
          <div><b>{pct(solved, total)}%</b><span>solved</span></div>
          <div><b>{pct(free, total)}%</b><span>solved with no hints</span></div>
        </div>
        <p>{strong ? `Strongest so far: ${STRAND_NAMES[strong.area]}. ` : ""}{practise ? `Worth more practice: ${STRAND_NAMES[practise.area]}${practise.played ? "" : " (not tried yet)"}.` : ""}</p>
        <div className="abars" role="table" aria-label="Share of games solved in each thinking area">
          <div className="abar-h" role="row"><span role="columnheader">Area</span><span role="columnheader">Solved</span><span role="columnheader">This week</span></div>
          {rows.map((r) => {
            const tr = trend(r);
            return (
              <div className="abar" role="row" key={r.area} title={`${STRAND_NAMES[r.area]}: ${r.solved} of ${r.played} solved, ${r.hintFree} with no hints, ${r.games} different games`}>
                <span role="cell"><b>{STRAND_NAMES[r.area]}</b><small>{r.played ? `${r.solved} of ${r.played} · ${r.hintFree} no hints` : "Not tried yet"}</small></span>
                <span role="cell" className="abar-track"><i style={{ width: `${pct(r.solved, r.played)}%` }} /><em>{r.played ? `${pct(r.solved, r.played)}%` : "–"}</em></span>
                <span role="cell" className="abar-tr">{tr === null ? (r.recent ? `${r.recent} played` : "–") : tr > 0.1 ? "↑ Better" : tr < -0.1 ? "↓ Harder" : "Steady"}</span>
              </div>
            );
          })}
        </div>
        <p className="fine" style={{ margin: 0 }}>Solved means the answer was right. Puzzles get harder as your child improves, so a steady rate while the level rises is good progress.</p>
      </>}
    </section>
  );
}
