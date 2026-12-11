"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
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
  const [data, setData] = useState<{ log: DayLog[]; days: string[]; t: string } | null>(null);
  // Dates and local storage are read after mount, never during prerender.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setData({ log: loadLog(), days: weekDays(), t: today() }), []);
  if (!data) return <main className="app" style={{ background: "var(--enamel)" }} />;
  const { log, days, t } = data;
  const week = log.filter((d) => days.includes(d.date));
  const jars = week.filter((d) => d.warmOff !== undefined);
  const close = jars.filter((d) => (d.warmOff ?? 99) <= 9).length;
  const noClue = week.filter((d) => d.sharesNoClue).length;
  const ai = week.filter((d) => d.lab === "ai");
  const explained = week.filter((d) => d.explained > 0).length;
  const lastIdea = [...week].reverse().find((d) => d.idea)?.idea;
  const label = new Date(days[0] + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric" });

  return (
    <main className="app" style={{ background: "var(--enamel)" }}>
      <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
        <Link className="back" href="/" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Museum</Link>
        <span style={{ font: "800 15px/1.2 var(--head)", textAlign: "right" }}>For grown-ups</span>
      </div>
      <div className="log enter">
        <h2>Visitor log, week of {label}</h2>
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
            <div><b>Fair shares<span>Found the leftovers without a clue</span></b><em>{noClue} {noClue === 1 ? "day" : "days"}</em></div>
            <div><b>AI skills<span>Caught the sorter’s slip and retrained it</span></b><em>{ai.length} {ai.length === 1 ? "time" : "times"}</em></div>
            <div><b>Explaining<span>Gave a reason in their own words</span></b><em>{explained} of {week.length}</em></div>
          </div>
        )}
        {lastIdea && <div className="ask"><b>In their words</b>“{lastIdea}”</div>}
        <div className="ask"><b>Ask at dinner</b>“If 5 of us share 3 pizzas, what do we do with the extra slices?”</div>
        <p className="fine" style={{ margin: 0 }}>Everything here stays on this device. Visits never reset, and rest days are part of the plan.</p>
      </div>
    </main>
  );
}
