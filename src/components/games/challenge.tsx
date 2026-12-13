"use client";
// Challenge room screens: contest-style puzzles answered by doing, never by typing.
import { useMemo, useState } from "react";
import {
  digitsOk, gearSpins, glyphText, magicOk, matchTrue, oddDots, sayHolds, sayText, shadeHalves, stackBounds, unfoldHoles, viewsOf, weighOutcome,
  type ClockP, type DigitsP, type FoldP, type GearsP, type Glyph, type LiarsP, type MagicP, type MatchP, type NetP, type ShadeP, type StackP, type TraceP, type WeighP,
} from "@/lib/challenge";
import { rng } from "@/lib/rand";
import { SolLine } from "../parts";
import { Finish, Hint, Room, type Done } from "./kit";
import { Facts } from "./solve";
import { useCheck } from "./solve2";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const key = (e: React.KeyboardEvent, f: () => void) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };

/* ---------- Magic shapes ---------- */
export function MagicGame({ p, onDone }: { p: MagicP; onDone: Done }) {
  const c = useCheck();
  const [v, setV] = useState<(number | null)[]>(p.given);
  const [hold, setHold] = useState<number | null>(null);
  const tray = p.tiles.filter((t) => !v.includes(t));
  function slot(i: number) {
    c.setSay("");
    if (p.given[i] !== null) return;
    if (v[i] !== null) { setV(v.map((x, j) => (j === i ? null : x))); return; }
    if (hold === null) return c.setSay("Tap a tile first, then a circle.");
    setV(v.map((x, j) => (j === i ? hold : x))); setHold(null);
  }
  function check() {
    c.tried();
    if (magicOk(p, v)) return c.setOk(true);
    const bad = p.lines.find((ln) => ln.reduce((s, i) => s + (v[i] ?? 0), 0) !== p.target)!;
    c.setSay(`One ${p.kind === "sq9" ? "line" : "side"} adds up to ${bad.reduce((s, i) => s + (v[i] ?? 0), 0)}, not ${p.target}.`);
  }
  const lineSum = (ln: number[]) => (ln.every((i) => v[i] !== null) ? ln.reduce((s, i) => s + v[i]!, 0) : null);
  return (
    <Room top title={p.kind === "sq9" ? "Magic square" : "Magic triangle"} line={`Place the tiles so every ${p.kind === "sq9" ? "row, column and diagonal" : "side"} adds up to ${p.target}. Tap a tile, then a circle. Tap a placed tile to take it back.`}
      deck={c.ok ? (
        <Finish summary={`Every line makes ${p.target}.`} situation="Solved a magic number shape." prompt="What did you notice about the corners or the middle?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-tiles">{tray.map((t) => <button key={t} className={hold === t ? "on" : ""} aria-pressed={hold === t} onClick={() => setHold(hold === t ? null : t)}>{t}</button>)}{!tray.length && <small>All tiles placed</small>}</div>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Magic ${p.kind} target ${p.target}; values ${v.map((x) => x ?? "_").join(",")}.`} idle="Which places are in more than one line?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={v.some((x) => x === null)}>Check</button></div>
        </>
      )}>
      <svg className="ms-magic" viewBox="-16 -8 132 124" aria-label="Number shape">
        {p.kind !== "sq9" && p.lines.map((ln, k) => <line key={k} x1={p.slots[ln[0]][0]} y1={p.slots[ln[0]][1]} x2={p.slots[ln[ln.length - 1]][0]} y2={p.slots[ln[ln.length - 1]][1]} />)}
        {p.slots.map(([x, y], i) => (
          <g key={i} role="button" tabIndex={0} aria-label={`Circle ${i + 1}: ${v[i] ?? "empty"}`} className={`slot ${p.given[i] !== null ? "given" : ""} ${v[i] !== null ? "full" : ""}`} onClick={() => slot(i)} onKeyDown={(e) => key(e, () => slot(i))}>
            {p.kind === "sq9" ? <rect x={x - 15} y={y - 15} width="30" height="30" rx="6" /> : <circle cx={x} cy={y} r="9.5" />}
            <text x={x} y={y} dy="0.35em">{v[i] ?? ""}</text>
          </g>
        ))}
        {p.lines.map((ln, k) => {
          const sum = lineSum(ln);
          let lx: number, ly: number;
          if (p.kind === "sq9") [lx, ly] = [[109, 18], [109, 50], [109, 82], [18, 109], [50, 109], [82, 109], [109, 109], [-9, 109]][k] as [number, number];
          else { const a = p.slots[ln[0]], b = p.slots[ln[ln.length - 1]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = mx - 50, dy = my - 64, d = Math.hypot(dx, dy) || 1; [lx, ly] = [mx + (dx / d) * 21, my + (dy / d) * 21]; }
          return <text key={`s${k}`} x={lx} y={ly} dy="0.35em" className={`sum ${sum === null ? "" : sum === p.target ? "ok" : "bad"}`}>{sum === null ? "?" : sum}</text>;
        })}
      </svg>
      <small className="ms-cap">The small numbers are each {p.kind === "sq9" ? "line's" : "side's"} total so far. Every one should be {p.target}.</small>
    </Room>
  );
}

/* ---------- Matchstick maths ---------- */
const SEG: Record<string, [number, number, number, number]> = { a: [6, 4, 30, 4], b: [32, 6, 32, 32], c: [32, 38, 32, 64], d: [6, 66, 30, 66], e: [4, 38, 4, 64], f: [4, 6, 4, 32], g: [6, 35, 30, 35], h: [4, 35, 32, 35], v: [18, 21, 18, 49] };
export function MatchGame({ p, onDone }: { p: MatchP; onDone: Done }) {
  const c = useCheck();
  const [g, setG] = useState<Glyph[]>(p.glyphs);
  const [hold, setHold] = useState<[number, string] | null>(null);
  const [moved, setMoved] = useState(false);
  const text = (gs: Glyph[]) => `${gs.slice(0, p.eqAt).map(glyphText).join("")} = ${gs.slice(p.eqAt).map(glyphText).join("")}`;
  function lift(i: number, s: string) { if (moved || hold) return; setG(g.map((x, j) => (j === i ? { ...x, on: x.on.replace(s, "") } : x))); setHold([i, s]); c.setSay(""); }
  function place(i: number, s: string) {
    if (!hold) return;
    const next = g.map((x, j) => (j === i ? { ...x, on: [...(x.on + s)].sort().join("") } : x));
    setG(next); setHold(null);
    if (hold[0] === i && hold[1] === s) return; // put back where it was
    setMoved(true); c.tried();
    if (matchTrue(next, p.eqAt)) { c.setSay(""); c.setOk(true); } else c.setSay(`${text(next)} isn't true. Put it back and try another stick.`);
  }
  function reset() { setG(p.glyphs); setHold(null); setMoved(false); c.setSay(""); }
  const W = 40;
  const x0 = (i: number) => 6 + i * W + (i >= p.eqAt ? 34 : 0);
  return (
    <Room top title="Matchstick maths" line="This sum is wrong. Move exactly one matchstick to make it true. Tap a stick to pick it up, then tap one of the dashed spaces to put it down. The faint lines show where sticks can go."
      deck={c.ok ? (
        <Finish summary={`${text(g)}. True!`} situation="Fixed a matchstick sum with one move." prompt="How did you decide which stick to move?" good={c.tries <= 3 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <SolLine quiet text={hold ? "Now tap a dashed gap to put the stick there." : `Right now it says ${text(g)}.`} />}
          <Hint situation={`Matchstick sum shows ${text(p.glyphs)}.`} idle="Try changing the answer, not just the left side." onClue={c.clue} />
          <div className="ctl"><button className="go ghost grow" onClick={reset} disabled={!moved && !hold}>Put it back</button></div>
        </>
      )}>
      <svg className="ms-matches" viewBox={`0 0 ${x0(g.length) + 4} 74`} aria-label={`Matchstick sum: ${text(g)}`}>
        <g transform={`translate(${x0(p.eqAt) - 30} 0)`} className="eq"><line x1="2" y1="28" x2="22" y2="28" /><line x1="2" y1="42" x2="22" y2="42" /></g>
        {g.map((gl, i) => (
          <g key={i} transform={`translate(${x0(i)} 0)`}>
            {[...(gl.kind === "op" ? "hv" : "abcdefg")].map((s) => {
              const [x1, y1, x2, y2] = SEG[s];
              const lit = gl.on.includes(s);
              if (!lit && !hold) return <line key={s} x1={x1} y1={y1} x2={x2} y2={y2} className="slot" aria-hidden />;
              return <line key={s} x1={x1} y1={y1} x2={x2} y2={y2} className={lit ? "stick" : "gap"} role="button" tabIndex={0} aria-label={lit ? "matchstick" : "gap"}
                onClick={() => (lit ? lift(i, s) : place(i, s))} onKeyDown={(e) => key(e, () => (lit ? lift(i, s) : place(i, s)))} />;
            })}
          </g>
        ))}
      </svg>
      {hold && <small className="ms-cap">You&apos;re holding a matchstick.</small>}
    </Room>
  );
}

/* ---------- Fold the cube ---------- */
export function NetGame({ p, onDone }: { p: NetP; onDone: Done }) {
  const c = useCheck();
  const [pair, setPair] = useState<number[][]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const w = Math.max(...p.cells.map((x) => x[0])) + 1, h = Math.max(...p.cells.map((x) => x[1])) + 1;
  const pairOf = (i: number) => pair.findIndex((q) => q.includes(i));
  function tap(i: number) {
    c.setSay("");
    if (p.mode === "opposite") {
      if (i === p.star) return;
      c.tried();
      if (i === p.opp[p.star]) return c.setOk(true);
      return c.setSay("That face ends up touching the star. Try folding it again in your head.");
    }
    const k = pairOf(i);
    if (k >= 0) { setPair(pair.filter((_, j) => j !== k)); return; }
    if (sel === null) return setSel(i);
    if (sel === i) return setSel(null);
    setPair([...pair, [sel, i]]); setSel(null);
  }
  function checkPairs() {
    c.tried();
    const bad = pair.filter(([a, b]) => p.opp[a] !== b).length;
    if (!bad) return c.setOk(true);
    c.setSay(`${plural(bad, "pair")} would end up touching, not opposite.`);
  }
  const S = 52;
  return (
    <Room top title="Fold the cube" line={p.mode === "opposite" ? "This flat shape folds into a cube. Tap the face that ends up opposite the star." : "This flat shape folds into a cube. Tap two faces to pair them up: make the three pairs of opposite faces."}
      deck={c.ok ? (
        <Finish summary="Folded it right in your head." situation="Folded a cube net mentally." prompt="How did you picture the cube folding?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Cube net cells ${p.cells.map((x) => x.join(",")).join(" ")}; star at ${p.cells[p.star].join(",")}.`} idle="Opposite faces never touch once it's folded." onClue={c.clue} />}
          {p.mode === "pairs" && <div className="ctl two"><button className="go ghost" onClick={() => { setPair([]); setSel(null); }} disabled={!pair.length}>Start again</button><button className="go grow" onClick={checkPairs} disabled={pair.length < 3}>Fold it</button></div>}
        </>
      )}>
      <svg className="ms-net" viewBox={`-2 -2 ${w * S + 4} ${h * S + 4}`} aria-label="Cube net">
        {p.cells.map(([x, y], i) => {
          const k = pairOf(i);
          return (
            <g key={i} role="button" tabIndex={0} aria-label={`Face ${i + 1}${i === p.star && p.mode === "opposite" ? ", star" : ""}`} className={`face ${k >= 0 ? `k${k}` : ""} ${sel === i ? "sel" : ""}`} onClick={() => tap(i)} onKeyDown={(e) => key(e, () => tap(i))}>
              <rect x={x * S} y={y * S} width={S} height={S} />
              {i === p.star && p.mode === "opposite" ? <text x={x * S + S / 2} y={y * S + S / 2} dy="0.35em">★</text> : k >= 0 ? <text x={x * S + S / 2} y={y * S + S / 2} dy="0.35em">{"ABC"[k]}</text> : null}
            </g>
          );
        })}
      </svg>
    </Room>
  );
}

/* ---------- Find the heavy coin ---------- */
export function WeighGame({ p, onDone }: { p: WeighP; onDone: Done }) {
  const c = useCheck();
  const r = useMemo(() => rng(`weigh:${p.coins}:${p.weighs}`), [p]);
  const [side, setSide] = useState<(0 | 1 | 2)[]>(Array.from({ length: p.coins }, () => 0));
  const [cands, setCands] = useState<number[]>(Array.from({ length: p.coins }, (_, i) => i));
  const [log, setLog] = useState<string[]>([]);
  const [tilt, setTilt] = useState<"left" | "right" | "level" | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [end, setEnd] = useState<null | boolean>(null);
  const left = side.map((s, i) => (s === 1 ? i : -1)).filter((i) => i >= 0), right = side.map((s, i) => (s === 2 ? i : -1)).filter((i) => i >= 0);
  const used = log.length;
  function tap(i: number) {
    c.setSay("");
    if (pickMode) {
      const ok = cands.length === 1 && cands[0] === i;
      setEnd(ok);
      if (!ok) c.setSay(cands.length > 1 ? `It could still have been coin ${cands.find((x) => x !== i)! + 1}. With what you'd seen, you couldn't be sure yet.` : `It was coin ${cands[0] + 1}. Look back at what the scale told you.`);
      return;
    }
    setTilt(null);
    setSide(side.map((s, j) => (j === i ? (((s + 1) % 3) as 0 | 1 | 2) : s)));
  }
  function weigh() {
    if (!left.length || left.length !== right.length) return c.setSay("Put the same number of coins on each side, or the scale can't tell you anything fair.");
    const o = weighOutcome(cands, left, right, r);
    setCands(o.keep); setTilt(o.side);
    setLog([...log, `${left.map((i) => i + 1).join(",")} vs ${right.map((i) => i + 1).join(",")}: ${o.side === "level" ? "balanced" : `${o.side} side heavier`}`]);
  }
  return (
    <Room top title="Find the heavy coin" line={`One of these ${p.coins} coins is a fake: a little heavier. You can use the scale ${plural(p.weighs, "time")}. Tap coins to put them on the left or right pan.`}
      deck={end !== null ? (
        <Finish summary={end ? `Found the fake using ${plural(used, "weighing")}.` : "Not certain enough this time."} situation={`Found a heavy coin among ${p.coins} with ${p.weighs} weighings.`} prompt="Why split into three groups rather than two?" good={end && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Weighings left", String(p.weighs - used)]]} />
          {c.say ? <SolLine text={c.say} /> : pickMode ? <SolLine quiet text="Tap the fake coin." /> : <Hint situation={`Coins ${p.coins}, weighings ${log.join("; ") || "none"}.`} idle="Coins left off the scale tell you something too." onClue={c.clue} />}
          <div className="ctl two">
            {!pickMode && <button className="go ghost" onClick={weigh} disabled={used >= p.weighs}>Weigh</button>}
            <button className="go grow" onClick={() => { setPickMode(!pickMode); c.setSay(""); }}>{pickMode ? "Back to the scale" : "I know which one"}</button>
          </div>
        </>
      )}>
      <div className={`ms-scale ${tilt ?? ""}`}>
        <div className="pan l"><b>Left</b>{left.map((i) => <i key={i}>{i + 1}</i>)}</div>
        <div className="beam" aria-live="polite">{tilt === "level" ? "Balanced" : tilt ? `${tilt === "left" ? "Left" : "Right"} is heavier` : ""}</div>
        <div className="pan r"><b>Right</b>{right.map((i) => <i key={i}>{i + 1}</i>)}</div>
      </div>
      <div className="ms-coins">{side.map((s, i) => <button key={i} className={`${s === 1 ? "l" : s === 2 ? "r" : ""} ${pickMode ? "pick" : ""}`} onClick={() => tap(i)} aria-label={`Coin ${i + 1}${s === 1 ? ", on the left" : s === 2 ? ", on the right" : ""}`}>{i + 1}</button>)}</div>
      {log.length > 0 && <ol className="rl-log">{log.map((x) => <li key={x}>{x}</li>)}</ol>}
    </Room>
  );
}

/* ---------- Truth or fib island ---------- */
export function LiarsGame({ p, onDone }: { p: LiarsP; onDone: Done }) {
  const c = useCheck();
  const [t, setT] = useState<(boolean | null)[]>(p.names.map(() => null));
  function check() {
    c.tried();
    if (t.some((x) => x === null)) return c.setSay("Decide about every islander.");
    const tt = t as boolean[];
    const k = p.says.findIndex((s, i) => sayHolds(s, i, tt) !== tt[i]);
    if (k < 0) return c.setOk(true);
    c.setSay(tt[k] ? `If ${p.names[k]} tells the truth, then "${sayText(p.says[k], p.names)}" must be true. Is it, with your choices?` : `If ${p.names[k]} is a fibber, then "${sayText(p.says[k], p.names)}" must be false. Is it?`);
  }
  return (
    <Room top title="Truth or fib island" line="Everyone here either always tells the truth or always fibs. Tap each islander to mark them. Make every statement fit."
      deck={c.ok ? (
        <Finish summary={p.names.map((n, i) => `${n} ${p.truth[i] ? "tells the truth" : "fibs"}`).join(", ") + "."} situation="Solved a truth-teller and fibber logic puzzle." prompt="Which islander did you start with, and why?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Statements: ${p.says.map((s, i) => `${p.names[i]}: ${sayText(s, p.names)}`).join(" ")}`} idle="Suppose the first one tells the truth. What follows?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check</button></div>
        </>
      )}>
      <ul className="ms-island">{p.names.map((n, i) => (
        <li key={n}><button className={t[i] === null ? "" : t[i] ? "truth" : "fib"} onClick={() => { setT(t.map((x, j) => (j === i ? (x === null ? true : x ? false : null) : x))); c.setSay(""); }} aria-label={`${n}: ${t[i] === null ? "not decided" : t[i] ? "truth-teller" : "fibber"}`}>
          <b>{n}</b><em>{t[i] === null ? "?" : t[i] ? "Truth" : "Fib"}</em></button>
          <p>“{sayText(p.says[i], p.names)}”</p>
        </li>
      ))}</ul>
    </Room>
  );
}

/* ---------- Clock puzzles ---------- */
function Face({ t, mirror, label, onSet }: { t: number; mirror?: boolean; label: string; onSet?: (m: number) => void }) {
  const mAng = ((t % 60) / 60) * 360, hAng = ((t % 720) / 720) * 360;
  function tap(e: React.MouseEvent<SVGSVGElement>) {
    if (!onSet) return;
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    const m = Math.round(((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360 / 30) * 5 % 60;
    onSet(m);
  }
  return (
    <svg className={`ms-clock ${onSet ? "set" : ""}`} viewBox="-50 -50 100 100" aria-label={label} onClick={tap}>
      <g transform={mirror ? "scale(-1 1)" : undefined}>
        <circle r="46" className="rim" />
        {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * 30 * Math.PI) / 180; return <text key={i} x={Math.sin(a) * 36} y={-Math.cos(a) * 36} dy="0.35em" transform={mirror ? `scale(-1 1) translate(${-2 * Math.sin(a) * 36} 0)` : undefined}>{i + 1}</text>; })}
        <line x1="0" y1="0" x2={Math.sin((hAng * Math.PI) / 180) * 22} y2={-Math.cos((hAng * Math.PI) / 180) * 22} className="hh" />
        <line x1="0" y1="0" x2={Math.sin((mAng * Math.PI) / 180) * 33} y2={-Math.cos((mAng * Math.PI) / 180) * 33} className="mh" />
        <circle r="3" />
      </g>
    </svg>
  );
}
export function ClockGame({ p, onDone }: { p: ClockP; onDone: Done }) {
  const c = useCheck();
  const [t, setT] = useState(0);
  const mirrored = p.kind === "mirror" || p.kind === "fast" || p.kind === "mirrorAdd";
  const set = (n: number) => { setT(((n % 720) + 720) % 720); c.setSay(""); };
  function check() { c.tried(); if (t === p.answer) return c.setOk(true); c.setSay("Not that time. Check the minute hand first, then the hour hand."); }
  return (
    <Room top title="Clock puzzle" line={`${p.text} Set your clock with the buttons, or tap its dial to move the long minute hand there.`}
      deck={c.ok ? (
        <Finish summary="Right on time." situation="Solved a clock puzzle." prompt="What trick did you use?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-acts"><button className="go ghost" onClick={() => set(t - 60)}>− 1 hour</button><button className="go ghost" onClick={() => set(t - 5)}>− 5 min</button><button className="go ghost" onClick={() => set(t + 5)}>+ 5 min</button><button className="go ghost" onClick={() => set(t + 60)}>+ 1 hour</button></div>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`${p.text} Shown clock reads ${p.shown} minutes past 12${mirrored ? " in a mirror" : ""}.`} idle={mirrored ? "In a mirror, a hand pointing to 2 really points to 10." : "Count to the hour first, then the rest."} onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Set</button></div>
        </>
      )}>
      <div className="ms-clocks">
        <figure><Face t={p.shown} mirror={mirrored} label={mirrored ? "Clock seen in a mirror" : "The clock"} /><figcaption>{mirrored ? "Seen in the mirror" : p.kind === "add" ? "When the bus left" : "When the cake came out"}</figcaption></figure>
        <figure><Face t={t} label="Your clock" onSet={(m) => set(t - (t % 60) + m)} /><figcaption>Your answer: <b>{Math.floor(t / 60) || 12}:{String(t % 60).padStart(2, "0")}</b></figcaption></figure>
      </div>
    </Room>
  );
}

/* ---------- One-line drawing ---------- */
export function TraceGame({ p, onDone }: { p: TraceP; onDone: Done }) {
  const c = useCheck();
  const [path, setPath] = useState<number[]>([]);
  const usedE = (a: number, b: number) => path.some((v, k) => k > 0 && ((path[k - 1] === a && v === b) || (path[k - 1] === b && v === a)));
  const edge = (a: number, b: number) => p.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const left = p.edges.filter(([a, b]) => !usedE(a, b)).length;
  const at = path[path.length - 1];
  const stuck = path.length > 0 && left > 0 && !p.edges.some(([a, b]) => (a === at || b === at) && !usedE(a, b));
  function tap(i: number) {
    c.setSay("");
    if (!path.length) { if (!p.edges.some((e) => e.includes(i))) return; setPath([i]); return; }
    if (i === at && path.length > 1) return setPath(path.slice(0, -1));
    if (!edge(at, i)) return c.setSay("There's no line from here to that dot.");
    if (usedE(at, i)) return c.setSay("You've already drawn that line.");
    const next = [...path, i];
    setPath(next);
    if (left === 1) c.setOk(true);
  }
  const S = 80, X = (x: number) => 30 + x * S, Y = (y: number) => 30 + y * S;
  const w = Math.max(...p.pts.map((q) => q[0])), h = Math.max(...p.pts.map((q) => q[1]));
  const deg = (i: number) => p.edges.filter((e) => e.includes(i)).length;
  return (
    <Room top title="One-line drawing" line="Draw over every line exactly once without lifting your pencil. Tap a dot to start, then tap the next dot. Tap the last dot again to undo."
      deck={c.ok ? (
        <Finish summary={`Drawn in one go, starting at a dot with ${deg(path[0]) % 2 ? "an odd" : "an even"} number of lines.`} situation="Traced a figure in one stroke." prompt="Where did you start, and how did you choose?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Lines left", String(left)]]} />
          {stuck ? <SolLine text="Stuck: no unused lines from here. Start again and try a different start or route." /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`Odd dots: ${oddDots(p).length}. Path length ${path.length}.`} idle="Count the lines at each dot. Odd or even?" onClue={c.clue} />}
          <div className="ctl"><button className="go ghost grow" onClick={() => { if (path.length) c.tried(); setPath([]); c.setSay(""); }} disabled={!path.length}>Start again</button></div>
        </>
      )}>
      <svg className="ms-trace" viewBox={`0 0 ${X(w) + 30} ${Y(h) + 30}`} aria-label="Drawing">
        {p.edges.map(([a, b]) => <line key={`${a}-${b}`} x1={X(p.pts[a][0])} y1={Y(p.pts[a][1])} x2={X(p.pts[b][0])} y2={Y(p.pts[b][1])} className={usedE(a, b) ? "on" : ""} />)}
        {p.pts.map(([x, y], i) => deg(i) ? <circle key={i} cx={X(x)} cy={Y(y)} r={i === at ? 13 : 10} className={i === at ? "here" : path.includes(i) ? "seen" : ""} role="button" tabIndex={0} aria-label={`Dot ${i + 1}`} onClick={() => tap(i)} onKeyDown={(e) => key(e, () => tap(i))} /> : null)}
      </svg>
    </Room>
  );
}

/* ---------- Digit tiles ---------- */
export function DigitsGame({ p, onDone }: { p: DigitsP; onDone: Done }) {
  const c = useCheck();
  const n = p.tiles.length;
  const [fill, setFill] = useState<(number | null)[]>(Array(n).fill(null));
  const [hold, setHold] = useState<number | null>(null); // index into tiles
  const used = fill.filter((x) => x !== null) as number[];
  const [tileOf, setTileOf] = useState<(number | null)[]>(Array(n).fill(null));
  function slot(k: number) {
    c.setSay("");
    if (fill[k] !== null) { setFill(fill.map((x, j) => (j === k ? null : x))); setTileOf(tileOf.map((x, j) => (j === k ? null : x))); return; }
    if (hold === null) return c.setSay("Tap a tile first, then a box.");
    setFill(fill.map((x, j) => (j === k ? p.tiles[hold] : x))); setTileOf(tileOf.map((x, j) => (j === k ? hold : x))); setHold(null);
  }
  function check() { c.tried(); if (digitsOk(p, fill as number[])) return c.setOk(true); c.setSay("That sum isn't true yet. Start with the ones column."); }
  let k = 0;
  const row = (s: string) => [...s].map((ch, i) => { if (ch !== "_") return <span key={i} className="fix">{ch}</span>; const kk = k++; return <button key={i} className={fill[kk] !== null ? "full" : ""} onClick={() => slot(kk)} aria-label={`Box ${kk + 1}: ${fill[kk] ?? "empty"}`}>{fill[kk] ?? ""}</button>; });
  const width = Math.max(p.a.length, p.b.length + 1, p.c.length);
  const pad = (s: string, by: number) => Array.from({ length: by - s.length }, (_, i) => <span key={`p${i}`} />);
  return (
    <Room top title="Digit tiles" line="Put every tile in a box so the sum is true. Tap a tile, then a box. Tap a filled box to take the tile back."
      deck={c.ok ? (
        <Finish summary="The sum works." situation="Placed digit tiles to make a true sum." prompt="Which box did you fill first, and why?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-tiles">{p.tiles.map((t, i) => tileOf.includes(i) ? null : <button key={i} className={hold === i ? "on" : ""} aria-pressed={hold === i} onClick={() => setHold(hold === i ? null : i)}>{t}</button>)}{used.length === n && <small>All tiles placed</small>}</div>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`${p.a} ${p.op} ${p.b} = ${p.c}; tiles ${p.tiles.join(",")}.`} idle="Start with the ones column. Is there a carry?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={used.length < n}>Check</button></div>
        </>
      )}>
      <div className="ms-sum" style={{ gridTemplateColumns: `repeat(${width + 1}, 44px)` }}>
        <span />{pad(p.a, width)}{row(p.a)}
        <span className="op">{p.op}</span>{pad(p.b, width)}{row(p.b)}
        <i className="rule" style={{ gridColumn: `1 / span ${width + 1}` }} />
        <span />{pad(p.c, width)}{row(p.c)}
      </div>
    </Room>
  );
}

/* ---------- Fold and punch ---------- */
// One step of the folding, drawn on the full-size sheet: the part that stays, the flap that moves
// over it (with an arrow), and the fold line. The last picture shows the punched holes.
function Paper({ from, to, fold, holes, size, label }: { from: [number, number]; to: [number, number]; fold?: "v" | "h"; holes: [number, number][]; size: number; label: string }) {
  const S = 120 / size;
  const [fw, fh] = from, [tw, th] = to;
  return (
    <svg className="ms-paper" viewBox="-6 -6 132 132" aria-label={label}>
      <rect x="0" y="0" width="120" height="120" className="ghost" />
      {fold && <rect x={fold === "v" ? tw * S : 0} y={fold === "h" ? th * S : 0} width={fold === "v" ? (fw - tw) * S : fw * S} height={fold === "h" ? (fh - th) * S : fh * S} className="flap" />}
      <rect x="0" y="0" width={tw * S} height={th * S} className="sheet" />
      {fold === "v" && <><line x1={tw * S} y1={-4} x2={tw * S} y2={fh * S + 4} className="crease" /><path d={`M${(tw + (fw - tw) / 2) * S} ${fh * S * 0.5} Q${tw * S} ${fh * S * 0.5 - 22} ${(tw / 2) * S} ${fh * S * 0.5}`} className="arrow" markerEnd="url(#fold-tip)" /></>}
      {fold === "h" && <><line x1={-4} y1={th * S} x2={fw * S + 4} y2={th * S} className="crease" /><path d={`M${fw * S * 0.5} ${(th + (fh - th) / 2) * S} Q${fw * S * 0.5 + 22} ${th * S} ${fw * S * 0.5} ${(th / 2) * S}`} className="arrow" markerEnd="url(#fold-tip)" /></>}
      {holes.map(([x, y]) => <circle key={`${x},${y}`} cx={x * S + S / 2} cy={y * S + S / 2} r={Math.max(3, S * 0.28)} />)}
      <defs><marker id="fold-tip" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" className="tip" /></marker></defs>
    </svg>
  );
}
export function FoldGame({ p, onDone }: { p: FoldP; onDone: Done }) {
  const c = useCheck();
  const [marks, setMarks] = useState<Set<string>>(new Set());
  const dims: [number, number][] = [[p.size, p.size]];
  for (const f of p.folds) { const [w, h] = dims[dims.length - 1]; dims.push(f === "v" ? [w / 2, h] : [w, h / 2]); }
  const holes = unfoldHoles(p.size, p.folds, p.punched);
  function check() {
    c.tried();
    const want = new Set(holes.map(([x, y]) => `${x},${y}`));
    const miss = [...want].filter((k) => !marks.has(k)).length, extra = [...marks].filter((k) => !want.has(k)).length;
    if (!miss && !extra) return c.setOk(true);
    c.setSay(miss && extra ? "Some holes are in the wrong places." : miss ? `${plural(miss, "hole")} still missing.` : `${plural(extra, "hole")} too many.`);
  }
  const [lw, lh] = dims[dims.length - 1];
  return (
    <Room top title="Fold and punch" line="Follow the pictures: the paper is folded, then holes are punched through all the layers. Tap the squares on the big sheet where the holes will be once it's opened out flat."
      deck={c.ok ? (
        <Finish summary={`${plural(holes.length, "hole")} when opened.`} situation="Unfolded a punched paper in my head." prompt="How did you work out where the copies went?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Folds ${p.folds.join(",")}; punched ${p.punched.map((q) => q.join(",")).join(" ")}.`} idle="Unfold one fold at a time, starting with the last." onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={!marks.size}>Open it out</button></div>
        </>
      )}>
      <div className="ms-folds">
        {p.folds.map((f, i) => <figure key={i}><Paper from={dims[i]} to={dims[i + 1]} fold={f} holes={[]} size={p.size} label={`Fold ${i + 1}`} /><figcaption>{i + 1}. {f === "v" ? "Fold the right half over to the left" : "Fold the bottom half up"}</figcaption></figure>)}
        <figure><Paper from={[lw, lh]} to={[lw, lh]} holes={p.punched} size={p.size} label="Punched" /><figcaption>{p.folds.length + 1}. Punch {plural(p.punched.length, "hole")} through every layer</figcaption></figure>
      </div>
      <div className="ms-grid" style={{ gridTemplateColumns: `repeat(${p.size}, 1fr)` }}>
        {Array.from({ length: p.size * p.size }, (_, i) => { const k = `${i % p.size},${Math.floor(i / p.size)}`; return <button key={k} className={marks.has(k) ? "on" : ""} aria-pressed={marks.has(k)} aria-label={`Square ${i + 1}`} onClick={() => { const s = new Set(marks); if (s.has(k)) s.delete(k); else s.add(k); setMarks(s); c.setSay(""); }} />; })}
      </div>
    </Room>
  );
}

/* ---------- Build from views ---------- */
function View({ hs, label, ends }: { hs: number[]; label: string; ends: [string, string] }) {
  return (
    <figure className="ms-view">
      <div>{hs.map((x, i) => <span key={i}>{Array.from({ length: x }, (_, k) => <i key={k} />)}</span>)}</div>
      <p className="ends"><span>{ends[0]}</span><span>{ends[1]}</span></p>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
export function StackGame({ p, onDone }: { p: StackP; onDone: Done }) {
  const c = useCheck();
  const [h, setH] = useState<number[]>(Array(p.n * p.n).fill(0));
  const total = h.reduce((a, b) => a + b, 0);
  const b = stackBounds(p.front, p.side);
  function check() {
    c.tried();
    const v = viewsOf(p.n, h);
    if (v.front.join() !== p.front.join()) return c.setSay("From the front it doesn't look right. Check the tallest tower in each column.");
    if (v.side.join() !== p.side.join()) return c.setSay("From the side it doesn't look right. Check the tallest tower in each row.");
    if (p.goal === "fewest" && total > b.fewest) return c.setSay(`Both views match with ${total} cubes. You can do it with fewer.`);
    if (p.goal === "most" && total < b.most) return c.setSay(`Both views match with ${total} cubes. You can squeeze in more.`);
    c.setOk(true);
  }
  return (
    <Room top title="Build from views" line={`Build towers so the view from the front and the view from the right side look like the pictures. Tap a square to add a cube (up to 3, then it empties)${p.goal === "fewest" ? " using as few cubes as possible" : p.goal === "most" ? " using as many cubes as possible" : ""}.`}
      deck={c.ok ? (
        <Finish summary={`Both views match with ${total} cubes.`} situation="Built a cube stack from front and side views." prompt="How did you check both views at once?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Cubes", String(total)]]} />
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Front ${p.front.join(",")}, side ${p.side.join(",")}, built ${h.join(",")}.`} idle="The front view shows the tallest tower in each column." onClue={c.clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => setH(Array(p.n * p.n).fill(0))} disabled={!total}>Clear</button><button className="go grow" onClick={check} disabled={!total}>Check the views</button></div>
        </>
      )}>
      <div className="ms-stack">
        <div className="ms-views">
          <View hs={p.front} label="Looking from the front" ends={["left", "right"]} />
          {/* standing on the right and looking left, the front row is on your left */}
          <View hs={[...p.side].reverse()} label="Looking from the right side" ends={["front", "back"]} />
        </div>
        <div className="ms-plan">
          <div className="ms-top" style={{ gridTemplateColumns: `repeat(${p.n}, 1fr)` }} aria-label="Your build, seen from above">
            {h.map((x, i) => <button key={i} className={`h${x}`} onClick={() => { setH(h.map((y, j) => (j === i ? (y + 1) % 4 : y))); c.setSay(""); }} aria-label={`Row ${Math.floor(i / p.n) + 1}, column ${(i % p.n) + 1}: ${x} cubes`}>{x || ""}</button>)}
          </div>
          <b className="side">Right side</b>
          <b className="front">Front</b>
          <small>Your build, seen from above. Each number is how tall that tower is.</small>
        </div>
      </div>
    </Room>
  );
}

/* ---------- Gears ---------- */
export function GearsGame({ p, onDone }: { p: GearsP; onDone: Done }) {
  const c = useCheck();
  const [d, setD] = useState<(number | null)[]>(p.gears.map((_, i) => (i === 0 ? 1 : null)));
  const truth = useMemo(() => gearSpins(p), [p]);
  function check(jam: boolean) {
    c.tried();
    if (jam) return p.jammed ? c.setOk(true) : c.setSay("These gears can turn. Follow the chain from gear 1.");
    if (p.jammed) return c.setSay("Look again: two gears would be pushed opposite ways at once.");
    if (d.some((x) => x === null)) return c.setSay("Mark every gear.");
    const k = d.findIndex((x, i) => x !== truth.spin[i]);
    if (k < 0) return c.setOk(true);
    c.setSay(`Gear ${k + 1} turns the other way. Follow the chain to it.`);
  }
  const S = 100, X = (x: number) => 60 + x * S, Y = (y: number) => 60 + y * S;
  return (
    <Room top title="Which way?" line={`Gear 1 turns clockwise ↻. Tap each other gear to mark which way it turns (tap again to flip it).${p.links.some((l) => l[2] !== "mesh") ? " A belt turns both wheels the same way; a crossed belt turns them opposite ways." : ""}${p.canJam ? " If two routes would push a gear opposite ways, press It's jammed." : ""}`}
      deck={c.ok ? (
        <Finish summary={p.jammed ? "Jammed! One gear would be pushed both ways at once, so nothing can turn." : "Every gear marked right."} situation="Worked out which way gears turn." prompt="How did you work out the last gear?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Gears ${p.gears.length}, links ${p.links.map(([a, b, k]) => `${a + 1}-${b + 1} ${k}`).join(", ")}.`} idle="Gears that touch turn opposite ways." onClue={c.clue} />}
          <div className={p.canJam ? "ctl two" : "ctl"}>{p.canJam && <button className="go ghost" onClick={() => check(true)}>It&apos;s jammed!</button>}<button className="go grow" onClick={() => check(false)}>Turn the handle</button></div>
        </>
      )}>
      <svg className="ms-gears" viewBox={`0 0 ${X(Math.max(...p.gears.map((g) => g.x))) + 60} 220`} aria-label="Gears">
        {p.links.filter((l) => l[2] !== "mesh").map(([a, b, k]) => {
          const A = p.gears[a], B = p.gears[b], y = Y(A.y), R = 30;
          return k === "belt"
            ? <g key={`${a}-${b}`} className="gbelt"><line x1={X(A.x)} y1={y - R} x2={X(B.x)} y2={y - R} /><line x1={X(A.x)} y1={y + R} x2={X(B.x)} y2={y + R} /></g>
            : <g key={`${a}-${b}`} className="gbelt"><line x1={X(A.x)} y1={y - R} x2={X(B.x)} y2={y + R} /><line x1={X(A.x)} y1={y + R} x2={X(B.x)} y2={y - R} /></g>;
        })}
        {p.gears.map((g, i) => {
          const tap = () => { if (i === 0) return; setD(d.map((x, j) => (j === i ? (x === null ? 1 : x === 1 ? -1 : 1) : x))); c.setSay(""); };
          return (
            <g key={i} className={`gear ${i === 0 ? "first" : ""}`} role="button" tabIndex={i === 0 ? -1 : 0} aria-label={`Gear ${i + 1}: ${d[i] === 1 ? "clockwise" : d[i] === -1 ? "anticlockwise" : "not marked"}`} onClick={tap} onKeyDown={(e) => key(e, tap)}>
              <circle cx={X(g.x)} cy={Y(g.y)} r={50} className="teeth" />
              <circle cx={X(g.x)} cy={Y(g.y)} r={40} />
              <text x={X(g.x)} y={Y(g.y) - 8} className="n">{i + 1}</text>
              <text x={X(g.x)} y={Y(g.y) + 16} className="dir">{d[i] === 1 ? "↻" : d[i] === -1 ? "↺" : "?"}</text>
            </g>
          );
        })}
      </svg>
      <small className="ms-cap">Gears whose teeth overlap are touching.{p.links.some((l) => l[2] !== "mesh") ? " The orange bands are belts." : ""}</small>
    </Room>
  );
}

/* ---------- Shade the fraction ---------- */
export function ShadeGame({ p, onDone }: { p: ShadeP; onDone: Done }) {
  const c = useCheck();
  const [on, setOn] = useState<Set<string>>(new Set());
  const halves = [...on].reduce((s, k) => s + (k.endsWith("s") ? 2 : 1), 0);
  const want = shadeHalves(p);
  function check() { c.tried(); if (halves === want) return c.setOk(true); c.setSay(halves > want ? "That's more than the fraction. Take some away." : "Not enough shaded yet."); }
  const tog = (k: string) => { const s = new Set(on); if (s.has(k)) s.delete(k); else s.add(k); setOn(s); c.setSay(""); };
  const S = 50;
  return (
    <Room top title="Shade the fraction" line={`Shade exactly ${p.text} of the whole shape. Triangles are half a square.`}
      deck={c.ok ? (
        <Finish summary={`${p.text} of ${p.w * p.h} squares is ${want / 2} squares.`} situation="Shaded a fraction of a shape." prompt="How did you work out how many squares to shade?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Shape ${p.w}x${p.h}; target ${p.text}; shaded ${halves / 2} squares.`} idle="How many squares is the whole shape?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={!halves}>Check</button></div>
        </>
      )}>
      <svg className="ms-shade" viewBox={`-2 -2 ${p.w * S + 4} ${p.h * S + 4}`} aria-label="Shape to shade">
        {Array.from({ length: p.w * p.h }, (_, i) => {
          const x = (i % p.w) * S, y = Math.floor(i / p.w) * S;
          if (!p.split[i]) return <rect key={i} x={x} y={y} width={S} height={S} className={on.has(`${i}s`) ? "on" : ""} role="button" tabIndex={0} aria-label={`Square ${i + 1}`} onClick={() => tog(`${i}s`)} onKeyDown={(e) => key(e, () => tog(`${i}s`))} />;
          return (
            <g key={i}>
              <path d={`M${x} ${y} L${x + S} ${y} L${x} ${y + S} Z`} className={on.has(`${i}a`) ? "on" : ""} role="button" tabIndex={0} aria-label={`Triangle ${i + 1}a`} onClick={() => tog(`${i}a`)} onKeyDown={(e) => key(e, () => tog(`${i}a`))} />
              <path d={`M${x + S} ${y} L${x + S} ${y + S} L${x} ${y + S} Z`} className={on.has(`${i}b`) ? "on" : ""} role="button" tabIndex={0} aria-label={`Triangle ${i + 1}b`} onClick={() => tog(`${i}b`)} onKeyDown={(e) => key(e, () => tog(`${i}b`))} />
            </g>
          );
        })}
      </svg>
    </Room>
  );
}
