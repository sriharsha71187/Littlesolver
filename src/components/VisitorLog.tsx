"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buildDay, STRAND_NAMES, STRANDS, startLevels, type Levels } from "@/lib/daily";
import { loadProfile } from "@/lib/profile";
import { loadLog, today, type DayLog } from "@/lib/progress";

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
  const [data, setData] = useState<{ log: DayLog[]; days: string[]; t: string; levels: Levels; name: string; age: number } | null>(null);
  // Dates and local storage are read after mount, never during prerender.
  useEffect(() => {
    const p = loadProfile();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData({ log: loadLog(), days: weekDays(), t: today(), levels: p?.levels ?? startLevels(9), name: p?.name ?? "Your child", age: p?.age ?? 9 });
  }, []);
  if (!data) return <main className="app" style={{ background: "var(--enamel)" }} />;
  const { log, days, t, levels, name, age } = data;
  const dinner = buildDay(t, levels).dinner;
  const start = startLevels(age);
  const week = log.filter((d) => days.includes(d.date));
  const jars = week.filter((d) => d.warmOff !== undefined);
  const close = jars.filter((d) => (d.warmOff ?? 99) <= 9).length;
  const noClue = week.filter((d) => d.sharesNoClue).length;
  const ai = week.filter((d) => d.lab === "ai" || d.aiKind);
  const worldDays = week.filter((d) => d.lab === "world" || d.lab === "melt" || d.worldGood !== undefined);
  const explained = week.filter((d) => d.explained > 0).length;
  const puzzles = week.filter((d) => d.logicGood !== undefined || d.spaceGood !== undefined).length;
  const mind = week.filter((d) => d.memoryGood !== undefined || d.attentionGood !== undefined).length;
  const lastIdea = [...week].reverse().find((d) => d.idea)?.idea;
  const label = new Date(days[0] + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric" });

  return (
    <main className="app" style={{ background: "var(--enamel)" }}>
      <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
        <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Museum</Link>
        <span style={{ font: "800 15px/1.2 var(--head)", textAlign: "right" }}>For grown-ups</span>
      </div>
      <div className="log enter">
        <h2>{name}&apos;s visitor log</h2>
        <p className="fine" style={{ margin: "-8px 0 0" }}>Week of {label}</p>
        <div className="week">
          {days.map((d, i) => {
            const v = week.some((w) => w.date === d);
            return <div key={d} className={v ? "v" : ""}><i>{"MTWTFSS"[i]}</i>{v ? "Visit" : d > t ? "Open" : "Rest"}</div>;
          })}
        </div>
        {week.length === 0 ? (
          <p style={{ margin: 0 }}>No visits yet this week. The museum opens again whenever your child is ready, and missed days never reset anything.</p>
        ) : (
          <div className="lines">
            <div><b>Estimating<span>Jar guesses within 10</span></b><em>{close} of {jars.length}</em></div>
            <div><b>Number puzzles<span>Solved without asking Sol for a clue</span></b><em>{noClue} {noClue === 1 ? "day" : "days"}</em></div>
            <div><b>Logic and space<span>Solved a logic grid, rule machine or packing puzzle</span></b><em>{puzzles} {puzzles === 1 ? "time" : "times"}</em></div>
            <div><b>Memory and focus<span>Held a path in mind or searched a busy picture</span></b><em>{mind} {mind === 1 ? "time" : "times"}</em></div>
            <div><b>How the world works<span>Ran a prediction race</span></b><em>{worldDays.length} {worldDays.length === 1 ? "time" : "times"}</em></div>
            <div><b>AI skills<span>Chose who should do each job, or asked an AI clearly</span></b><em>{ai.length} {ai.length === 1 ? "time" : "times"}</em></div>
            <div><b>Explaining<span>Gave a reason in their own words</span></b><em>{explained} of {week.length}</em></div>
          </div>
        )}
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
        <p className="fine" style={{ margin: 0 }}>Everything here stays on this device. Visits never reset, and rest days are part of the plan.</p>
      </div>
    </main>
  );
}
