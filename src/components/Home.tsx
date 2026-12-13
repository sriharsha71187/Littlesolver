"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { GAMES } from "@/lib/catalog";
import { useEffect, useState } from "react";
import { buildDay, roomInfo, type Day } from "@/lib/daily";
import { deskStats, type Desk, type Profile } from "@/lib/profile";
import { loadLog, today } from "@/lib/progress";
import { areaStats, badges, loadResults, overallRank } from "@/lib/stats";
import { STRANDS, type Strand } from "@/lib/daily";


function untilMidnight() {
  const n = new Date();
  const m = new Date(n); m.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((m.getTime() - n.getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
}

// The front desk: today's ticket, the streak, and the souvenir shelf. The child's home screen.
export default function Home({ profile, onEnter, onReset }: { profile: Profile; onEnter: () => void; onReset: () => void }) {
  const [desk, setDesk] = useState<Desk | null>(null);
  const [date, setDate] = useState("");
  const [left, setLeft] = useState("");
  const [day, setDay] = useState<Day | null>(null);
  const [sk, setSk] = useState<{ total: number; top: Strand[]; got: number; of: number } | null>(null);
  useEffect(() => {
    // Dates and local progress are read after mount so the server render stays stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDesk(deskStats());
    setDate(new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }));
    setLeft(untilMidnight());
    setDay(buildDay(today(), profile.levels, {}, profile.age >= 10));
    const res = loadResults(), st = areaStats(res), bs = badges(res);
    setSk({ total: STRANDS.reduce((n, a) => n + st[a].points, 0), top: [...STRANDS].filter((a) => st[a].points > 0).sort((a, b) => st[b].points - st[a].points).slice(0, 3), got: bs.filter((b) => b.got).length, of: bs.length });
  }, [profile.levels, profile.age]);
  if (!desk || !day) return <main className="app" />;

  const played = loadLog().find((d) => d.date === today())?.played ?? [];
  const rooms = day.order.map((g) => ({ g, ...roomInfo(day, g), done: played.includes(g) }));
  const next = rooms.findIndex((r) => !r.done);
  const cta = desk.doneToday ? "Walk through again" : desk.startedToday && next > 0 ? `Continue: room ${next + 1} of 3` : "Start today's visit";
  return (
    <main className="app">
      <div className="scene">
        <div className="desk-h sign">
          <img src={`/exhibits/${profile.badge}.webp`} alt="" />
          <div><small>{date}</small><b>Hi, {profile.name}</b></div>
          <div className="streak" aria-label={`${desk.streak} days in a row`}><b>{desk.streak}</b><small>{desk.streak === 1 ? "day" : "days"} in a row</small></div>
        </div>
        <div className="home terr">
          <section className={`today enter ${desk.doneToday ? "done" : ""}`} aria-label="Today's visit">
            <h2>{desk.doneToday ? "All done for today" : "Today's visit"}</h2>
            <p className="today-sub">{desk.doneToday ? `A new floor opens in ${left}.` : "3 rooms, about 15 minutes. Do them in order."}</p>
            <ol className="today-rooms">
              {rooms.map((r, i) => (
                <li key={r.g} className={r.done ? "done" : i === next ? "next" : ""}>
                  <i aria-hidden="true">{r.done ? "✓" : i + 1}</i>
                  {r.img === "jar" ? <span className="mini-jar" aria-hidden="true" /> : <img src={`/exhibits/${r.img}.webp`} alt="" />}
                  <span><b>{r.name}</b><small>{r.done ? "Done" : r.line}</small></span>
                </li>
              ))}
            </ol>
            <button className={`go today-go ${desk.doneToday ? "ghost" : ""}`} onClick={onEnter}>{cta}</button>
          </section>

          <div className="home-links">
            <Link href="/play/games" className="card arc-link">
              <img src="/exhibits/dice.webp" alt="" />
              <span><b>Play any game</b><small>{GAMES.length} games, as often as you like</small></span>
            </Link>
            {sk && (
              <Link href="/play/skills" className="card arc-link">
                <img src="/exhibits/glowing-star.webp" alt="" />
                <span><b>My skills</b><small>{overallRank(sk.total).name} · {sk.total} points · {sk.got} of {sk.of} badges</small></span>
              </Link>
            )}
          </div>

          <div className="desk-links">
            <Link href="/play/parent">For grown-ups</Link>
            <Link href="/play/settings">Settings</Link>
            <Link href="/play/sync">Sync devices</Link>
            <button onClick={onReset}>Not {profile.name}?</button>
          </div>
        </div>
      </div>
    </main>
  );
}
