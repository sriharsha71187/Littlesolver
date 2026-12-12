"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { GAMES } from "@/lib/catalog";
import { useEffect, useState } from "react";
import { buildDay, roomInfo, type Day } from "@/lib/daily";
import { deskStats, type Desk, type Profile } from "@/lib/profile";
import { today } from "@/lib/progress";

const SOUVENIRS = ["magnifier", "glowing-star", "compass", "light-bulb", "puzzle", "books"];
function galleries(day: Day) {
  return [...day.order.map((g) => roomInfo(day, g)), { img: "gift", name: "Exit" }];
}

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
  useEffect(() => {
    // Dates and local progress are read after mount so the server render stays stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDesk(deskStats());
    setDate(new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }));
    setLeft(untilMidnight());
    setDay(buildDay(today(), profile.levels));
  }, [profile.levels]);
  if (!desk || !day) return <main className="app" />;

  const shelf = Array.from({ length: Math.max(6, desk.souvenirs + 1) }, (_, i) => (i < desk.souvenirs ? SOUVENIRS[i % SOUVENIRS.length] : null)).slice(-6);
  return (
    <main className="app">
      <div className="scene">
        <div className="desk-h sign">
          <img src={`/exhibits/${profile.badge}.webp`} alt="" />
          <div><small>Front desk</small><b>Hi, {profile.name}</b></div>
          <div className="streak" aria-label={`${desk.streak} days in a row`}><b>{desk.streak}</b><small>{desk.streak === 1 ? "day" : "days"} in a row</small></div>
        </div>
        <div className="home terr">
          <section className={`ticket enter ${desk.doneToday ? "used" : ""}`} aria-label="Today's ticket">
            <div className="tk-main">
              <small>Admit one, {date}</small>
              <h2>Floor {day.floor}<span>{day.floorName}</span></h2>
              <ul>
                {galleries(day).map((g, i) => (
                  <li key={g.name}>
                    {g.img === "jar" ? <span className="mini-jar" aria-hidden="true" /> : <img src={`/exhibits/${g.img}.webp`} alt="" />}
                    <span>{i + 1}. {g.name}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="tk-stub">
              <b>15</b><small>minutes</small>
              {desk.doneToday && <em className="punched">Visited</em>}
            </div>
          </section>

          <section className="card">
            <h3>This week</h3>
            <div className="week-s">
              {desk.week.map((d) => (
                <div key={d.date} className={`${d.visited ? "v" : ""} ${d.isToday ? "t" : ""}`}>
                  <i>{d.visited ? "★" : ""}</i><small>{d.label}</small>
                </div>
              ))}
            </div>
            <p>{desk.streak > 0 ? `Come back tomorrow to make it ${desk.streak + 1}.` : "Finish today's floor to start a streak."}</p>
          </section>

          <section className="card">
            <h3>Souvenir shelf <span>{desk.souvenirs} collected</span></h3>
            <div className="shelf">
              {shelf.map((s, i) => <div key={i} className={s ? "" : "empty"}>{s && <img src={`/exhibits/${s}.webp`} alt="" />}</div>)}
            </div>
            <p>{desk.explained > 0 ? `You have told Sol your reasons ${desk.explained} ${desk.explained === 1 ? "time" : "times"}.` : "Every visit ends at the gift shop."}</p>
          </section>

          <Link href="/play/games" className="card arc-link">
            <h3>Play any game <span>{GAMES.length} games</span></h3>
            <div className="arc-icons" aria-hidden="true">
              {["gear", "dog", "basket", "brain", "fish", "ice-cube", "robot"].map((i) => <img key={i} src={`/exhibits/${i}.webp`} alt="" />)}
            </div>
            <p>Practise any game you like, as often as you like. It won&apos;t change today&apos;s floor.</p>
          </Link>

          <div className="desk-links">
            <Link href="/play/parent">For grown-ups: visitor log</Link>
            <Link href="/play/settings">Settings</Link>
            <button onClick={onReset}>Not {profile.name}? New badge</button>
          </div>
        </div>
        <div className="deck">
          {desk.doneToday ? (
            <div className="ctl">
              <div className="closed grow"><b>Today&apos;s floor is done. New day opens in</b><span>{left}</span></div>
              <button className="go ghost" onClick={onEnter}>Walk through again</button>
            </div>
          ) : (
            <div className="ctl">
              <button className="push" onClick={onEnter}>{desk.startedToday ? "Keep going" : "Enter"}</button>
              <div className="readout"><span>{desk.startedToday ? "You started today's floor. Pick up where you left off." : "Today's floor is open. Three rooms, about 15 minutes."}</span></div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
