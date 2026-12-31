"use client";
/* eslint-disable @next/next/no-img-element */
// Science: 25 labs, each a real problem solved by trying things out in a small 3D scene.
// A lab opens with a three-picture explainer the first time (it can be skipped), then the scene.
// Every lab shares one Science level, moved by results the same way as the games.
// The lab on screen is in the address (#rocket), so the phone's Back button returns to the list.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "@/app/labs.css";
import { IDEAS } from "@/labs/ideas";
import { LAB, LABS, labKey, TOPICS, type Lab } from "@/labs/info";
import { nextLevels, startLevels, type Levels } from "@/lib/daily";
import { loadLabs, markLab, type LabLog } from "@/lib/labs";
import { loadProfile, saveProfile } from "@/lib/profile";
import { readAloud } from "@/lib/sol";
import { pointsFor, recordResult } from "@/lib/stats";
import { outcome, track } from "@/lib/track";
import { Speaker } from "./parts";

const ORDER = TOPICS.flatMap((t) => LABS.filter((l) => l.topic === t.id));
const here = () => { const id = window.location.hash.slice(1); return Object.hasOwn(LAB, id) ? id : null; };
const goTo = (id: string) => { window.location.hash = id; };
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = () => window.innerWidth < 900;

export default function Science() {
  const [at, setAt] = useState<string | null>(null);
  const [log, setLog] = useState<LabLog | null>(null);
  const [levels, setLevels] = useState<Levels | null>(null);
  const [again, setAgain] = useState(false); // the explainer was asked for
  const [round, setRound] = useState(0);
  useEffect(() => {
    const show = () => { setAt(here()); setAgain(false); window.scrollTo(0, 0); };
    // Saved progress and the address are read after mount so the server render stays stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    show(); setLog(loadLabs()); setLevels(loadProfile()?.levels ?? startLevels(9));
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, []);
  if (!log || !levels) return <main className="app" />;

  const list = () => { if (window.location.hash) goTo("all"); else setAt(null); };
  if (!at) return <List log={log} level={levels.science} />;
  const lab = LAB[at];
  if (again || !log.seen.includes(at)) return <Idea key={at} id={at} onBack={list} onDone={() => { setLog(markLab("seen", at)); setAgain(false); setRound((r) => r + 1); }} />;
  const finish = (good: boolean, clues: number) => {
    recordResult({ game: labKey(at), area: "science", good, clues, level: levels.science, free: true });
    track("Game finished", { game: labKey(at), outcome: outcome({ good, clues }) });
    const next = nextLevels(levels, { strand: "science", clues, good });
    setLevels(next); setLog(markLab("done", at));
    const p = loadProfile();
    if (p) saveProfile({ ...p, levels: next });
  };
  const i = ORDER.findIndex((l) => l.id === at), after = [...ORDER.slice(i + 1), ...ORDER.slice(0, i)];
  const next = (after.find((l) => !log.done.includes(l.id)) ?? after[0]).id;
  return <Bench key={`${at}:${round}`} lab={lab} level={levels.science} onBack={list} onIdea={() => setAgain(true)} onAgain={() => setRound((r) => r + 1)} onDone={finish} onNext={() => goTo(next)} />;
}

function List({ log, level }: { log: LabLog; level: number }) {
  const found = ORDER.filter((l) => log.done.includes(l.id));
  return (
    <main className="app g-science">
      <div className="scene">
        <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
          <Link className="back" href="/play" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Home</Link>
          <span style={{ font: "700 17px/1.2 var(--head)", textAlign: "right" }}>Science labs</span>
        </div>
        <div className="gl">
          <section className="sci-head">
            <h2>Science labs</h2>
            <p>Real problems you solve by trying things out. Solve one, and you&apos;ll see why it works.</p>
            <span className="gl-meta"><span className="gl-level">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= level ? "on" : ""} />)}</span>Level {level} of 5 · {found.length} of {LABS.length} solved</span>
          </section>
          {TOPICS.map((t) => {
            const labs = LABS.filter((l) => l.topic === t.id);
            return (
              <section className="lab-topic" key={t.id} aria-label={t.name}>
                <h3>{t.name} <small>{labs.length} labs</small></h3>
                <div className="labs">
                  {labs.map((l) => (
                    <button className="lab-card" key={l.id} onClick={() => goTo(l.id)}>
                      <img src={`/labs/${l.id}.webp`} alt="" loading="lazy" width={400} height={250} />
                      <span><b>{l.name}</b><small>{l.card}</small>{log.done.includes(l.id) && <span className="gl-meta"><span className="ok">✓ Solved</span></span>}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          <section className="found">
            <h3>What you&apos;ve found out</h3>
            {found.length ? <ul>{found.map((l) => <li key={l.id}>{l.why[0]}</li>)}</ul> : <p>Each lab you solve adds one true thing about the world here.</p>}
          </section>
        </div>
      </div>
    </main>
  );
}

// The idea behind the lab in three pictures, each with one thing to press.
function Idea({ id, onBack, onDone }: { id: string; onBack: () => void; onDone: () => void }) {
  const idea = IDEAS[id], n = idea.steps.length;
  const [at, setAt] = useState(0);
  const [st, setSt] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const s = idea.steps[at];
  const move = (to: number) => { setAt(to); setSt(0); head.current?.focus({ preventScroll: true }); };
  return (
    <main className="app g-science">
      <div className="scene">
        <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
          <button className="back" onClick={onBack}>All labs</button>
          <small style={{ font: "600 14px/1.2 var(--body)", color: "var(--muted)", textAlign: "center" }}>{idea.title}</small>
          <button className="back" onClick={onDone}>Skip</button>
        </div>
        <div className="stage terr top">
          <div className="idea-card">
            <div className={`idea-art ${s.cls ?? ""}`} data-s={st} key={at} dangerouslySetInnerHTML={{ __html: s.svg }} />
            <div className="idea-txt">
              <h2 ref={head} tabIndex={-1}>{s.t}</h2>
              <button className="say" aria-label="Read this aloud" onClick={() => readAloud(`${s.t}. ${s.p[st]}`)}><Speaker /></button>
              <p aria-live="polite">{s.p[st]}</p>
            </div>
          </div>
        </div>
        <div className="deck">
          <button className="touch" onClick={() => setSt((st + 1) % s.p.length)}>{s.b[st]}</button>
          <div className="steps" role="img" aria-label={`Step ${at + 1} of ${n}`}>{idea.steps.map((_, i) => <i key={i} className={i <= at ? "on" : ""} />)}</div>
          <div className="idea-nav">
            {at > 0 && <button className="go ghost" onClick={() => move(at - 1)}>Back</button>}
            <button className="go" onClick={() => (at === n - 1 ? onDone() : move(at + 1))}>{at === n - 1 ? "Start the lab" : "Next"}</button>
          </div>
        </div>
      </div>
    </main>
  );
}

type Win = { text: string; good: boolean; clues: number };
type Ui = { box: HTMLElement; under: HTMLElement; put: (...els: HTMLElement[]) => void; used: () => void; say: (t: string) => void; win: (text: string, good: boolean) => void };

// One lab. React draws the frame; the scene (src/labs/*.js) fills the picture and its controls.
function Bench({ lab, level: now, onBack, onIdea, onAgain, onDone, onNext }: { lab: Lab; level: number; onBack: () => void; onIdea: () => void; onAgain: () => void; onDone: (good: boolean, clues: number) => void; onNext: () => void }) {
  const [level] = useState(now); // finishing moves the saved level, which must not change this lab
  const [line, setLine] = useState("");
  const [clues, setClues] = useState(0);
  const [hint, setHint] = useState(false);
  const [state, setState] = useState<"wait" | "on" | "none">("wait");
  const [won, setWon] = useState<Win | null>(null);
  const box = useRef<HTMLDivElement>(null), under = useRef<HTMLDivElement>(null), knobs = useRef<HTMLDivElement>(null), main = useRef<HTMLDivElement>(null), deck = useRef<HTMLDivElement>(null);
  const used = useRef(0), finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });
  useEffect(() => {
    const b = box.current!, u = under.current!, k = knobs.current!, m = main.current!;
    let live: { stop: () => void } | null = null, gone = false, over = false, timer = 0;
    const ui: Ui = {
      box: b, under: u,
      put: (...els) => { k.append(...els.slice(0, -1)); m.append(els[els.length - 1]); },
      used: () => { if (narrow()) b.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); },
      say: (t) => { setHint(false); setLine(t); },
      win: (text, good) => {
        if (over || gone) return;
        over = true;
        const r = { text, good: good && used.current < 2, clues: used.current };
        finish.current(r.good, r.clues);
        timer = window.setTimeout(() => setWon(r), 700);
      },
    };
    track("Game started", { game: labKey(lab.id), level });
    (async () => {
      try {
        const { openLab } = await import("@/labs");
        const mount = await openLab(lab.id);
        if (gone) return;
        if (!mount) { setState("none"); return; }
        live = mount(ui, level);
        setState("on");
      } catch {
        if (!gone) setState("none");
      }
    })();
    return () => { gone = true; clearTimeout(timer); live?.stop(); for (const n of [u, k, m]) n.replaceChildren(); };
  }, [lab.id, level]);
  useEffect(() => {
    if (!won) return;
    deck.current?.querySelector<HTMLButtonElement>(".next")?.focus({ preventScroll: true });
    if (narrow()) deck.current?.scrollIntoView({ block: "end", behavior: still() ? "auto" : "smooth" });
  }, [won]);
  const ask = () => { const t = lab.hint[clues % lab.hint.length]; used.current = clues + 1; setClues(clues + 1); setHint(true); setLine(t); readAloud(t); };
  const goal = lab.goal(level);
  return (
    <main className="app g-science">
      <div className="scene">
        <div className="band sign" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
          <button className="back" onClick={onBack}>All labs</button>
          <small style={{ font: "600 14px/1.2 var(--body)", color: "var(--muted)", textAlign: "center" }}>Science · level {level} of 5</small>
          <button className="back" onClick={onAgain}>Start again</button>
        </div>
        <div className="stage terr top">
          <div className="placard">
            <span className="no">Science lab</span>
            <h2>{lab.name}</h2>
            <button className="say" aria-label="Read this label aloud" onClick={() => readAloud([lab.name, lab.story, goal, lab.how].join(" "))}><Speaker /></button>
            <p className="story">{lab.story}</p>
            <p>{goal}</p>
            <div className="how"><span aria-hidden="true">👉</span><b>{lab.how}</b></div>
            {!won && <button className="again" onClick={onIdea}>See the idea again</button>}
          </div>
          <div className="plinth lab">
            <div className="gl-box" ref={box} hidden={state === "none"}>{state === "wait" && <span className="lab-wait">Setting up the lab…</span>}</div>
            {state === "none" && <p className="no3d">This lab needs 3D graphics, and they didn&apos;t start on this device. Check your connection and tap Start again, or try another browser.</p>}
            <div ref={under} />
          </div>
        </div>
        <div className="deck" ref={deck}>
          <div className="lab-ctl" ref={knobs} hidden={!!won} />
          <div className="foot" hidden={!!won || state === "none"}>
            <div className="hintrow">
              <div className={`line ${hint ? "hint" : line ? "" : "quiet"}`} aria-live="polite">{line || "Have a go. You can't break anything."}</div>
              <button className="hintbtn" onClick={ask}>{clues ? "Another hint" : "Hint"}</button>
            </div>
            <div ref={main} />
          </div>
          {won && (
            <div className="won">
              <div className="line" aria-live="polite">{won.text}</div>
              <p className="why"><b>{lab.why[0]}</b>{lab.why[1]}</p>
              <div className="pts"><b>+{pointsFor(won.good, won.clues)}</b> science points{won.good && !won.clues && <em>Solved without a hint</em>}</div>
              <details className="tryit"><summary>Try it at home</summary><p>{lab.home}</p></details>
              <div className="row"><button className="go ghost" onClick={onAgain}>{now > level ? `Try level ${now}` : "Play again"}</button><button className="go next" onClick={onNext}>Next lab</button></div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
