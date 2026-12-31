"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { GAME, GAMES } from "@/lib/catalog";
import { useEffect, useState } from "react";
import { GALLERY_STRAND, STRAND_NAMES, STRANDS, type Strand } from "@/lib/daily";
import "@/app/labs.css";
import { LABS } from "@/labs/info";
import { loadLabs } from "@/lib/labs";
import { deskStats, type Desk, type Profile } from "@/lib/profile";
import { loadLog } from "@/lib/progress";
import { areaStats, badges, loadResults, overallRank } from "@/lib/stats";

function untilMidnight() {
  const n = new Date();
  const m = new Date(n); m.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((m.getTime() - n.getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
}

// The child's home screen: today's 5 games, the streak, and the way into free play.
export default function Home({ profile, date, games, onPlay, onReset }: { profile: Profile; date: string; games: string[]; onPlay: (id: string) => void; onReset: () => void }) {
  const [desk, setDesk] = useState<Desk | null>(null);
  const [label, setLabel] = useState("");
  const [left, setLeft] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [labs, setLabs] = useState(0);
  const [sk, setSk] = useState<{ total: number; got: number; of: number } | null>(null);
  useEffect(() => {
    // Dates and local progress are read after mount so the server render stays stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDesk(deskStats());
    setLabel(new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }));
    setLeft(untilMidnight());
    const day = loadLog().find((d) => d.date === date);
    setDone(day?.games ?? []);
    setSkipped(day?.skipped ?? []);
    setLabs(loadLabs().done.length);
    const res = loadResults(), st = areaStats(res), bs = badges(res);
    setSk({ total: STRANDS.reduce((n, a: Strand) => n + st[a].points, 0), got: bs.filter((b) => b.got).length, of: bs.length });
  }, [date]);
  if (!desk) return <main className="app" />;

  const next = games.find((g) => !done.includes(g) && !skipped.includes(g));
  const all = !next;
  const cta = done.length ? `Keep going: ${done.length} of ${games.length} done` : "Play";
  return (
    <main className="app">
      <div className="scene">
        <div className="desk-h sign">
          <img src={`/exhibits/${profile.badge}.webp`} alt="" />
          <div><small>{label}</small><b>Hi, {profile.name}</b></div>
          <div className="streak" aria-label={`${desk.streak} days in a row`}><b>{desk.streak}</b><small>{desk.streak === 1 ? "day" : "days"} in a row</small></div>
        </div>
        <div className="home terr">
          <section className={`today enter ${all ? "done" : ""}`} aria-label="Today's games">
            <h2>{!all ? "Today's games" : skipped.length ? `${done.length} of ${games.length} done today` : "All done for today"}</h2>
            <p className="today-sub">{all ? `${skipped.length ? `You skipped ${skipped.length}: tap ${skipped.length === 1 ? "it" : "one"} to have another go. ` : ""}${games.length} new games in ${left}. Free play is always open.` : `${games.length} games picked at random, each a different kind of thinking. Play them in any order.`}</p>
            <ol className="today-games">
              {games.map((id) => {
                const g = GAME[id], isDone = done.includes(id), isSkipped = skipped.includes(id);
                return (
                  <li key={id} className={isDone ? "done" : id === next ? "next" : ""}>
                    <button onClick={() => onPlay(id)} aria-label={`${g.name}${isDone ? ", done" : isSkipped ? ", skipped" : ""}`}>
                      <img src={`/exhibits/${g.img}.webp`} alt="" />
                      <span><b>{g.name}</b><small>{isSkipped ? "Skipped. Try again" : STRAND_NAMES[GALLERY_STRAND[g.room]]}</small></span>
                      <i aria-hidden="true">{isDone ? "✓" : "›"}</i>
                    </button>
                  </li>
                );
              })}
            </ol>
            {all
              ? <Link className="go today-go ghost" href="/play/games">Play more games</Link>
              : <button className="go today-go" onClick={() => onPlay(next)}>{cta}</button>}
          </section>

          <div className="home-links">
            <Link href="/play/science" className="card arc-link sci">
              <i className="sci-pics" aria-hidden="true">{["rocket", "magnets", "bee"].map((id) => <img key={id} src={`/labs/${id}.webp`} alt="" />)}</i>
              <span><b>Science labs</b><small>{labs ? `${labs} of ${LABS.length} solved. Pick your next one` : `Build it, launch it, light it up. ${LABS.length} labs to solve`}</small></span>
            </Link>
            <Link href="/play/games" className="card arc-link">
              <img src="/exhibits/dice.webp" alt="" />
              <span><b>Free play</b><small>All {GAMES.length} games, as often as you like</small></span>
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
