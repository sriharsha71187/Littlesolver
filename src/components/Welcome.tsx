"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { startLevels } from "@/lib/daily";
import { BADGES, saveProfile, type Profile } from "@/lib/profile";
import { today } from "@/lib/progress";
import { readAloud } from "@/lib/sol";
import { Handset, Speaker } from "./parts";

// First visit only: the front doors, a visitor badge, then meeting Sol.
export default function Welcome({ onDone }: { onDone: (p: Profile) => void }) {
  const [step, setStep] = useState<"doors" | "badge" | "sol">("doors");
  const [name, setName] = useState("");
  const [badge, setBadge] = useState<string>("");
  const [age, setAge] = useState(0);
  const [heard, setHeard] = useState(false);
  const nick = name.trim();

  if (step === "doors") {
    const line = "Welcome to the Puzzle Museum. One floor opens every day, for fifteen minutes. Everything in here is meant to be touched.";
    return (
      <main className="app">
        <div className="scene doors sign">
          <div className="marquee enter">
            <small>Open daily, 15 minutes a visit</small>
            <h1>The Puzzle<br />Museum</h1>
            <p>One floor opens every day. Everything in here is meant to be touched.</p>
            <button className="say" onClick={() => readAloud(line)} aria-label="Read this aloud"><Speaker /></button>
          </div>
          <div className="arches" aria-hidden="true">
            <div className="arch"><img src="/exhibits/pizza.webp" alt="" /></div>
            <div className="arch big"><img src="/exhibits/ice-cube.webp" alt="" /></div>
            <div className="arch"><img src="/exhibits/robot.webp" alt="" /></div>
          </div>
          <div className="deck">
            <div className="ctl">
              <button className="push" onClick={() => setStep("badge")}>Push the door</button>
              <div className="readout"><span>Ages 8 to 10. No account needed. Your visits stay on this device.</span></div>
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
          <div className="band sign simple"><b>Visitor desk</b><small>Step 1 of 2</small></div>
          <div className="stage terr top">
            <div className="placard wide">
              <span className="no">Visitor badge</span>
              <h2>Who is visiting?</h2>
              <p>A nickname is enough. Your age sets where the puzzles start.</p>
            </div>
            <label className="nick">
              <span>Nickname</span>
              <input value={name} onChange={(e) => setName(e.target.value.slice(0, 16))} placeholder="e.g. Captain Ruby" autoComplete="off" />
            </label>
            <div className="ages" role="radiogroup" aria-label="Age">
              <span>How old are you?</span>
              <div>{[7, 8, 9, 10, 11].map((a) => <button key={a} role="radio" aria-checked={age === a} className={age === a ? "on" : ""} onClick={() => setAge(a)}>{a === 11 ? "11+" : a}</button>)}</div>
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
                <div><small>Visitor</small><b>{nick || "Your name"}</b></div>
              </div>
              <button className="go" disabled={!nick || !badge || !age} onClick={() => setStep("sol")}>Clip it on</button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const hello = `Hi ${nick}. I'm Sol, your audio guide. I never tell you answers. When you've had a go, press me and I'll give you one clue.`;
  return (
    <main className="app">
      <div className="scene">
        <div className="band sign simple"><b>Visitor desk</b><small>Step 2 of 2</small></div>
        <div className="stage terr top">
          <div className="placard wide">
            <span className="no">House rules</span>
            <h2>How a visit works</h2>
            <p>Every exhibit is the same three moves.</p>
          </div>
          <ol className="rules">
            <li><b>1</b><div><strong>Guess first</strong><span>A quick hunch before you work it out.</span></div></li>
            <li><b>2</b><div><strong>Try it with your hands</strong><span>Cut, sort, drag, test. Mistakes are allowed.</span></div></li>
            <li><b>3</b><div><strong>Say why</strong><span>Tell Sol how you know. Any idea counts.</span></div></li>
          </ol>
        </div>
        <div className="deck">
          <div className="guide">
            <button className={`handset ${heard ? "" : "ping"}`} onClick={() => { setHeard(true); readAloud(hello); }} aria-label="Pick up Sol's handset"><Handset /></button>
            <div className={`line ${heard ? "" : "quiet"}`} aria-live="polite"><b>Sol, your audio guide</b>{heard ? hello : "Pick up the handset to meet me."}</div>
          </div>
          <button className="go" disabled={!heard} onClick={() => { const p = { name: nick, badge, since: today(), age, levels: startLevels(age) }; saveProfile(p); onDone(p); }}>Get my ticket</button>
        </div>
      </div>
    </main>
  );
}
