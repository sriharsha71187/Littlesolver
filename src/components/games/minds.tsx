"use client";
/* eslint-disable @next/next/no-img-element */
// Memory and focus games.
import { useEffect, useMemo, useState } from "react";
import { INKS, type ChangesP, type EchoP, type InkP, type MissingP, type PairsP, type PlacesP, type SwitchP, type TrailP } from "@/lib/games";
import { SolLine } from "../parts";
import { Finish, Hint, Marks, pic, Room, type Done } from "./kit";

/* ---------- What's missing? ---------- */
export function MissingGame({ p, onDone }: { p: MissingP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"look" | "ask" | "result">("look");
  const [choice, setChoice] = useState<string | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.rounds.length;
  const R = p.rounds[Math.min(i, p.rounds.length - 1)];
  const left = useMemo(() => {
    const rest = R.shown.filter((o) => o !== R.gone);
    return R.reshuffle ? [...rest].reverse() : rest;
  }, [R]);
  useEffect(() => {
    if (phase !== "look" || done) return;
    const t = setTimeout(() => setPhase("ask"), p.ms);
    return () => clearTimeout(t);
  }, [phase, p.ms, done, i]);
  return (
    <Room title="What's missing?" line={done ? "Three rounds done." : phase === "look" ? `Look carefully at these ${R.shown.length} things.` : phase === "ask" ? "One thing went away. Which one?" : ""}
      deck={done ? (
        <Finish summary={`You spotted ${marks.filter(Boolean).length} of ${marks.length}.`} situation="Remembered sets of objects." prompt="What trick helped you remember?" good={marks.filter(Boolean).length >= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} />
          {phase === "ask" && <div className="choices">{R.choices.map((o) => <button key={o} onClick={() => { setChoice(o); setPhase("result"); }}><img src={pic(o)} alt={o.replace("-", " ")} /></button>)}</div>}
          {phase === "result" ? <SolLine text={choice === R.gone ? `Yes, the ${R.gone.replace("-", " ")} went away.` : `It was the ${R.gone.replace("-", " ")}.`} />
            : <Hint situation={`${R.shown.length} things to remember.`} idle={phase === "look" ? "Say their names in your head." : "Tap the one that's gone."} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {phase === "look" && <button className="go grow" onClick={() => setPhase("ask")}>I&apos;m ready</button>}
            {phase === "result" && <button className="go grow" onClick={() => { setMarks([...marks, choice === R.gone]); setI(i + 1); setChoice(null); setPhase("look"); }}>{i + 1 === p.rounds.length ? "Finish" : "Next round"}</button>}
          </div>
        </>
      )}>
      <div className="objs">
        {(phase === "look" ? R.shown : left).map((o) => <img key={o} src={pic(o)} alt={o} />)}
        {phase !== "look" && <span className="gap">?</span>}
      </div>
    </Room>
  );
}

/* ---------- Find the pairs ---------- */
export function PairsGame({ p, onDone }: { p: PairsP; onDone: Done }) {
  const [open, setOpen] = useState<number[]>([]);
  const [got, setGot] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const pairs = p.cards.length / 2;
  const all = got.length === p.cards.length;
  useEffect(() => {
    if (open.length !== 2) return;
    const t = setTimeout(() => setOpen([]), 900);
    return () => clearTimeout(t);
  }, [open]);
  function flip(k: number) {
    if (open.length >= 2 || open.includes(k) || got.includes(k)) return;
    const n = [...open, k];
    if (n.length === 2) {
      setMoves(moves + 1);
      if (p.cards[n[0]] === p.cards[n[1]]) { setGot([...got, ...n]); setOpen([]); return; }
    }
    setOpen(n);
  }
  return (
    <Room title="Find the pairs" line="Flip two cards at a time. Find every matching pair." top
      deck={over ? (
        <Finish summary={`All ${pairs} pairs in ${moves} turns.`} situation={`Matching pairs with ${pairs} pairs.`} prompt="How did you remember where things were?" good={moves <= pairs * 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="readout"><b>{moves}</b><span>turns · {got.length / 2} of {pairs} pairs</span></div>
          {all ? <SolLine text="Every pair found." /> : <Hint situation={`${got.length / 2} of ${pairs} pairs found in ${moves} turns.`} idle="Flip a card you haven't seen yet." onClue={() => setClues((c) => c + 1)} />}
          {all && <div className="ctl"><button className="go grow" onClick={() => setOver(true)}>Done</button></div>}
        </>
      )}>
      <div className="mcards" style={{ gridTemplateColumns: `repeat(${p.cols},minmax(0,1fr))` }}>
        {p.cards.map((c, k) => {
          const up = open.includes(k) || got.includes(k);
          return <button key={k} className={`mcard ${up ? "up" : ""} ${got.includes(k) ? "got" : ""}`} onClick={() => flip(k)} aria-label={up ? c : `Card ${k + 1}`}>{up && <img src={pic(c)} alt="" />}</button>;
        })}
      </div>
    </Room>
  );
}

/* ---------- Put them back ---------- */
export function PlacesGame({ p, onDone }: { p: PlacesP; onDone: Done }) {
  const [phase, setPhase] = useState<"look" | "place" | "result">("look");
  const [where, setWhere] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (phase !== "look") return;
    const t = setTimeout(() => setPhase("place"), p.ms);
    return () => clearTimeout(t);
  }, [phase, p.ms]);
  const right = p.things.filter((t) => where[t.o] === t.at).length;
  function cell(i: number) {
    if (phase !== "place") return;
    const here = Object.entries(where).find(([, v]) => v === i)?.[0];
    if (sel) { const n = { ...where }; if (here) delete n[here]; n[sel] = i; setWhere(n); setSel(null); }
    else if (here) { const n = { ...where }; delete n[here]; setWhere(n); setSel(here); }
  }
  return (
    <Room title="Put them back" line={phase === "look" ? "Remember where each thing is." : phase === "place" ? "Pick a thing, then tap the square where it was." : `${right} of ${p.things.length} in the right place.`}
      deck={over ? (
        <Finish summary={`${right} of ${p.things.length} back in the right place.`} situation={`Remembered places of ${p.things.length} objects.`} prompt="Which ones were easiest to remember, and why?" good={right >= p.things.length - 1} clues={clues} onDone={onDone} />
      ) : (
        <>
          {phase === "place" && <div className="choices">{p.things.filter((t) => where[t.o] === undefined).map((t) => <button key={t.o} className={sel === t.o ? "on" : ""} onClick={() => setSel(t.o)}><img src={pic(t.o)} alt={t.o} /></button>)}</div>}
          {phase === "result" ? <SolLine text={right === p.things.length ? "Every one back home." : "The faded ones show where the others belonged."} />
            : <Hint situation={`${p.things.length} things on a ${p.size} by ${p.size} grid.`} idle={phase === "look" ? "Link things in pairs: the key is under the duck." : "Start with the ones you're sure of."} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {phase === "look" && <button className="go grow" onClick={() => setPhase("place")}>Hide them</button>}
            {phase === "place" && <button className="go grow" disabled={Object.keys(where).length < p.things.length} onClick={() => setPhase("result")}>Check</button>}
            {phase === "result" && <button className="go grow" onClick={() => setOver(true)}>Done</button>}
          </div>
        </>
      )}>
      <div className="pgrid" style={{ gridTemplateColumns: `repeat(${p.size},minmax(0,1fr))` }}>
        {Array.from({ length: p.size * p.size }, (_, i) => {
          const real = p.things.find((t) => t.at === i);
          const mine = Object.entries(where).find(([, v]) => v === i)?.[0];
          const show = phase === "look" ? real?.o : mine;
          const ghost = phase === "result" && real && where[real.o] !== i ? real.o : undefined;
          return (
            <button key={i} className={`ptile ${phase === "result" && mine ? (real?.o === mine ? "tapped" : "bad") : ""}`} onClick={() => cell(i)} aria-label={`Square ${i + 1}`}>
              {show && <img src={pic(show)} alt={show} />}
              {!show && ghost && <img src={pic(ghost)} alt="" style={{ opacity: 0.35 }} />}
            </button>
          );
        })}
      </div>
    </Room>
  );
}

/* ---------- Number echo ---------- */
export function EchoGame({ p, onDone }: { p: EchoP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"ready" | "show" | "input" | "result">("ready");
  const [shown, setShown] = useState(-1);
  const [val, setVal] = useState("");
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.rounds.length;
  const R = p.rounds[Math.min(i, p.rounds.length - 1)];
  const want = (p.backwards ? [...R].reverse() : R).join("");
  useEffect(() => {
    if (phase !== "show") return;
    let k = 0;
    const t = setInterval(() => {
      k++;
      if (k < R.length * 2) setShown(k % 2 ? -1 : R[k / 2]);
      else { clearInterval(t); setShown(-1); setPhase("input"); }
    }, 450);
    return () => clearInterval(t);
  }, [phase, R]);
  const ok = val.replace(/\D/g, "") === want;
  return (
    <Room title="Number echo" line={done ? "Three echoes done." : `Numbers appear one at a time. Then type them ${p.backwards ? "backwards, last one first" : "in the same order"}.`}
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${marks.length} echoes exactly right.`} situation={`Digit span ${p.backwards ? "backwards" : "forwards"}.`} prompt="What did you do in your head to hold on to the numbers?" good={marks.filter(Boolean).length >= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} label={(k) => `${p.rounds[k].length} numbers`} />
          {phase === "result" ? <SolLine text={ok ? "Exactly right." : `It was ${want.split("").join(" ")}.`} />
            : <Hint situation={`${R.length} numbers, ${p.backwards ? "backwards" : "forwards"}.`} idle={phase === "input" ? (p.backwards ? "Last one first." : "Same order.") : "Get ready to remember."} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {phase === "ready" && <button className="go grow" onClick={() => { setVal(""); setShown(R[0]); setPhase("show"); }}>Start</button>}
            {phase === "show" && <button className="go grow" disabled>Watch…</button>}
            {phase === "input" && <><input className="numin wide" inputMode="numeric" autoFocus value={val} placeholder={"?".repeat(R.length)} onChange={(e) => setVal(e.target.value)} aria-label="The numbers" />
              <button className="go grow" disabled={!val} onClick={() => setPhase("result")}>Check</button></>}
            {phase === "result" && <button className="go grow" onClick={() => { setMarks([...marks, ok]); setI(i + 1); setPhase("ready"); }}>{i + 1 === p.rounds.length ? "Finish" : "Next echo"}</button>}
          </div>
        </>
      )}>
      <div className="echo"><b>{shown >= 0 ? shown : ""}</b></div>
    </Room>
  );
}

/* ---------- Spot the changes ---------- */
export function ChangesGame({ p, onDone }: { p: ChangesP; onDone: Done }) {
  const [found, setFound] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const [lastMiss, setLastMiss] = useState(false);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const all = found.length === p.diffs.length;
  const shelf = (items: string[], live: boolean) => (
    <div className="shelf2" style={{ gridTemplateColumns: `repeat(${p.cols},minmax(0,1fr))` }}>
      {items.map((o, k) => live
        ? <button key={k} className={found.includes(k) ? "hit" : ""} onClick={() => { if (all || found.includes(k)) return; if (p.diffs.includes(k)) { setFound([...found, k]); setLastMiss(false); } else { setMiss(miss + 1); setLastMiss(true); } }}><img src={pic(o)} alt="" /></button>
        : <span key={k} className={over !== null && p.diffs.includes(k) ? "hit" : ""}><img src={pic(o)} alt="" /></span>)}
    </div>
  );
  return (
    <Room title="Spot the changes" top line={`The right shelf has ${p.diffs.length} changes. Tap them on the right shelf.`}
      deck={over !== null ? (
        <Finish summary={over ? `All ${p.diffs.length} found${miss ? `, with ${miss} wrong ${miss === 1 ? "tap" : "taps"}` : " with no wrong taps"}.` : `You found ${found.length} of ${p.diffs.length}. The rest are marked.`} situation="Spot the difference." prompt="How did you search so you didn't miss any?" good={!!over && miss <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="readout"><b>{found.length} / {p.diffs.length}</b><span>changes found</span></div>
          {all ? <SolLine text="Every change found." /> : lastMiss ? <SolLine text="That one is the same on both shelves. Keep looking." /> : <Hint situation={`${found.length} of ${p.diffs.length} changes found.`} idle="Go row by row, left then right." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">{all ? <button className="go grow" onClick={() => setOver(true)}>Done</button> : <button className="go ghost grow" onClick={() => { setFound(p.diffs); setOver(false); }}>Show me the rest</button>}</div>
        </>
      )}>
      <div className="twoshelves">{shelf(p.left, false)}{shelf(p.right, over === null)}</div>
    </Room>
  );
}

/* ---------- Say the colour (Stroop) ---------- */
export function InkGame({ p, onDone }: { p: InkP; onDone: Done }) {
  const [k, setK] = useState(-1);
  const [score, setScore] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const done = score.length === p.trials.length;
  const T = p.trials[Math.max(0, Math.min(k, p.trials.length - 1))];
  useEffect(() => {
    if (k < 0 || done || !p.ms) return;
    const t = setTimeout(() => { setScore((s) => [...s, false]); setK((x) => x + 1); }, p.ms);
    return () => clearTimeout(t);
  }, [k, done, p.ms]);
  function answer(c: number) { if (k < 0 || done) return; setScore([...score, c === T.ink]); setK(k + 1); }
  const right = score.filter(Boolean).length;
  return (
    <Room title="Say the colour" line={p.blocks ? "Tap the colour you see." : "Tap the colour of the ink. Don't read the word."}
      deck={over ? (
        <Finish summary={`${right} of ${p.trials.length} right.`} situation="Stroop colour test." prompt="What was hard about it, and what helped?" good={right >= 10} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="inks">{INKS.map((c, j) => <button key={c.id} disabled={k < 0 || done} style={{ background: c.c }} onClick={() => answer(j)} aria-label={c.id}><span>{c.id}</span></button>)}</div>
          {done ? <SolLine text={`${right} of ${p.trials.length} right.`} /> : <Hint situation={`Colour test, card ${Math.max(0, k) + 1} of ${p.trials.length}.`} idle={k < 0 ? `${p.trials.length} cards.${p.ms ? " Each one waits a few seconds." : ""}` : `${right} right so far.`} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {k < 0 && <button className="go grow" onClick={() => setK(0)}>Start</button>}
            {done && <button className="go grow" onClick={() => setOver(true)}>Done</button>}
          </div>
        </>
      )}>
      <div className="inkcard">
        {k >= 0 && !done && (p.blocks ? <i key={k} style={{ background: INKS[T.ink].c }} /> : <b key={k} style={{ color: INKS[T.ink].c }}>{INKS[T.word].word}</b>)}
        {k >= 0 && !done && p.ms > 0 && <span key={`t${k}`} className="timer" style={{ animationDuration: `${p.ms}ms` }} />}
        {k < 0 && <small>Ready?</small>}
        {done && <small>Done</small>}
      </div>
    </Room>
  );
}

/* ---------- Rule switch ---------- */
export function SwitchGame({ p, onDone }: { p: SwitchP; onDone: Done }) {
  const [k, setK] = useState(-1);
  const [score, setScore] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const done = score.length === p.trials.length;
  const T = p.trials[Math.max(0, Math.min(k, p.trials.length - 1))];
  const right = score.filter(Boolean).length;
  const opts = T.rule === "odd" ? [["Odd", T.n % 2 === 1], ["Even", T.n % 2 === 0]] : [["Less than 5", T.n < 5], ["More than 5", T.n > 5]];
  return (
    <Room title="Rule switch" line="Blue card: is it odd or even? Orange card: is it less or more than 5? Watch the colour."
      deck={over ? (
        <Finish summary={`${right} of ${p.trials.length} right.`} situation="Task switching game." prompt="How did you keep track of which rule to use?" good={right >= 10} clues={clues} onDone={onDone} />
      ) : (
        <>
          {k >= 0 && !done && <div className="ctl two">{opts.map(([label, good]) => <button key={String(label)} className="go ghost grow" onClick={() => { setScore([...score, Boolean(good)]); setK(k + 1); }}>{label}</button>)}</div>}
          {done ? <SolLine text={`${right} of ${p.trials.length} right.`} /> : <Hint situation={`Rule switch, card ${Math.max(0, k) + 1} of ${p.trials.length}.`} idle={k < 0 ? "Blue means odd or even. Orange means less or more than 5." : `${right} right so far.`} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {k < 0 && <button className="go grow" onClick={() => setK(0)}>Start</button>}
            {done && <button className="go grow" onClick={() => setOver(true)}>Done</button>}
          </div>
        </>
      )}>
      <div className="swcard">
        {k >= 0 && !done ? <b key={k} className={T.rule === "odd" ? "blue" : "orange"}>{T.n}<small>{T.rule === "odd" ? "odd or even?" : "less or more than 5?"}</small></b> : <small>{done ? "Done" : "Ready?"}</small>}
      </div>
    </Room>
  );
}

/* ---------- Join the dots ---------- */
export function TrailGame({ p, onDone }: { p: TrailP; onDone: Done }) {
  const [next, setNext] = useState(0);
  const [errs, setErrs] = useState(0);
  const [bad, setBad] = useState(-1);
  const [t0, setT0] = useState<number | null>(null);
  const [secs, setSecs] = useState(0);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const all = next === p.labels.length;
  useEffect(() => {
    if (t0 === null || all) return;
    const t = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(t);
  }, [t0, all]);
  function tap(k: number) {
    if (all || k < next) return;
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    if (t0 === null) setT0(now);
    if (k === next) { setNext(next + 1); setBad(-1); if (next + 1 === p.labels.length && t0) setSecs(Math.round((now - t0) / 1000)); }
    else { setErrs(errs + 1); setBad(k); }
  }
  return (
    <Room title="Join the dots" top line={`Tap ${p.labels.slice(0, 4).join(", ")}… in order, as quickly and carefully as you can.`}
      deck={over ? (
        <Finish summary={`All ${p.labels.length} in ${secs} seconds with ${errs} ${errs === 1 ? "slip" : "slips"}.`} situation="Trail making." prompt="What did your eyes do to find the next one quickly?" good={errs <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="readout"><b>{secs}s</b><span>{errs} {errs === 1 ? "slip" : "slips"} · next: {all ? "done" : p.labels[next]}</span></div>
          {all ? <SolLine text="Every dot joined." /> : <Hint situation={`Trail of ${p.labels.length}, at ${next}.`} idle="Find the next one before you tap." onClue={() => setClues((c) => c + 1)} />}
          {all && <div className="ctl"><button className="go grow" onClick={() => setOver(true)}>Done</button></div>}
        </>
      )}>
      <div className="trail">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{p.pos.slice(1, next).map((q, k) => <line key={k} x1={p.pos[k][0]} y1={p.pos[k][1]} x2={q[0]} y2={q[1]} stroke="var(--g-attention-deep)" strokeWidth=".8" />)}</svg>
        {p.pos.map(([x, y], k) => <button key={k} className={`dot ${k < next ? "done" : ""} ${bad === k ? "bad" : ""}`} style={{ left: `${x}%`, top: `${y}%` }} onClick={() => tap(k)}>{p.labels[k]}</button>)}
      </div>
    </Room>
  );
}
