"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { startLevels } from "@/lib/daily";
import { BADGES, saveProfile, type Profile } from "@/lib/profile";
import { today } from "@/lib/progress";
import { readAloud } from "@/lib/sol";
import { Speaker } from "./parts";
import { track } from "@/lib/track";

// First time only: a hello, a nickname and badge, then how a game works.
export default function Welcome({ onDone }: { onDone: (p: Profile) => void }) {
  const [step, setStep] = useState<"doors" | "badge" | "sol">("doors");
  const [name, setName] = useState("");
  const [badge, setBadge] = useState<string>("");
  const [age, setAge] = useState(0);
  const nick = name.trim();

  if (step === "doors") {
    // Spoken as "Figured" so text-to-speech says the name right; it is written Figurd.
    const line = "Welcome to Figured. Every day there are five new games to play, over a hundred more whenever you like, and 25 science labs. Every puzzle is hands-on: you move things around to solve it.";
    return (
      <main className="app">
        <div className="scene doors sign">
          <div className="marquee enter">
            <small>5 new games every day</small>
            <h1>Figurd</h1>
            <p>Five new games every day, over a hundred more whenever you like, and 25 science labs. Every puzzle is hands-on: you move things around to solve it.</p>
            <button className="say" onClick={() => readAloud(line)} aria-label="Read this aloud"><Speaker /></button>
          </div>
          <div className="arches" aria-hidden="true">
            <div className="arch"><img src="/exhibits/pizza.webp" alt="" /></div>
            <div className="arch big"><img src="/exhibits/ice-cube.webp" alt="" /></div>
            <div className="arch"><img src="/exhibits/robot.webp" alt="" /></div>
          </div>
          <div className="deck">
            <div className="ctl">
              <button className="push" onClick={() => setStep("badge")}>Let&apos;s go</button>
              <div className="readout"><span>Ages 7 to 14+. No account needed. Your progress stays on this device.</span></div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (step === "badge") {
    return (
      <main className="app">
        <div className="scene">
          <div className="band sign simple"><b>Getting started</b><small>Step 1 of 2</small></div>
          <div className="stage terr top">
            <div className="placard wide">
              <span className="no">Your badge</span>
              <h2>Who is playing?</h2>
              <p>Make up a nickname, not your real name. Your age sets where the puzzles start.</p>
            </div>
            <label className="nick">
              <span>Nickname</span>
              <input value={name} onChange={(e) => setName(e.target.value.slice(0, 16))} placeholder="e.g. Captain Ruby" autoComplete="off" />
            </label>
            <div className="ages" role="radiogroup" aria-label="Age">
              <span>How old are you?</span>
              <div>{[7, 8, 9, 10, 11, 12, 13, 14].map((a) => <button key={a} role="radio" aria-checked={age === a} className={age === a ? "on" : ""} onClick={() => setAge(a)}>{a === 14 ? "14+" : a}</button>)}</div>
            </div>
            <div className="badges" role="radiogroup" aria-label="Badge object">
              {BADGES.map((b) => (
                <button key={b.id} role="radio" aria-checked={badge === b.id} className={`bdg ${badge === b.id ? "on" : ""}`} onClick={() => setBadge(b.id)}>
                  <img src={`/exhibits/${b.id}.webp`} alt="" /><span>{b.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="deck">
            <div className="ctl">
              <div className={`badge-card ${badge ? "" : "empty"}`}>
                {badge ? <img src={`/exhibits/${badge}.webp`} alt="" /> : <i />}
                <div><small>Player</small><b>{nick || "Your name"}</b></div>
              </div>
              <button className="go" disabled={!nick || !badge || !age} onClick={() => setStep("sol")}>Clip it on</button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="app">
      <div className="scene">
        <div className="band sign simple"><b>Getting started</b><small>Step 2 of 2</small></div>
        <div className="stage terr top">
          <div className="placard wide">
            <span className="no">How to play</span>
            <h2>How a game works</h2>
            <p>Every game is the same three moves.</p>
          </div>
          <ol className="rules">
            <li><b>1</b><div><strong>Guess first</strong><span>A quick hunch before you work it out.</span></div></li>
            <li><b>2</b><div><strong>Try it with your hands</strong><span>Cut, sort, drag, test. Mistakes are allowed.</span></div></li>
            <li><b>3</b><div><strong>Stuck? Tap Hint</strong><span>You get one small clue at a time, never the answer.</span></div></li>
          </ol>
        </div>
        <div className="deck">
          <button className="go" onClick={() => { const p = { name: nick, badge, since: today(), age, levels: startLevels(age) }; saveProfile(p); track("Age picked", { age }); onDone(p); }}>Start playing</button>
        </div>
      </div>
    </main>
  );
}
