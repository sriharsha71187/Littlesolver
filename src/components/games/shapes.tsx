"use client";
/* eslint-disable @next/next/no-img-element */
// Logic and shapes-and-space games.
import { useEffect, useState } from "react";
import { FLOWERS, lightsHit, rotate, sameShape, type CubesP, type GardenP, type HeavyP, type LightsP, type MirrorP, type RouteP, type SeqP, type TurnP } from "@/lib/games";
import { SolLine } from "../parts";
import { Finish, Hint, Marks, pic, Room, Skip, type Done } from "./kit";

/* ---------- Garden rows (each plant once per row and column) ---------- */
export function GardenGame({ p, onDone }: { p: GardenP; onDone: Done }) {
  const [cells, setCells] = useState<(number | null)[]>(p.solution.map((v, i) => (p.given[i] ? v : null)));
  const [wrong, setWrong] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const [brush, setBrush] = useState(0);
  function put(i: number) {
    if (p.given[i] || over !== null) return;
    const next = [...cells];
    next[i] = next[i] === brush ? null : brush;
    setCells(next);
    setWrong(wrong.filter((w) => w !== i));
  }
  function check() {
    const bad = cells.map((v, i) => (v !== p.solution[i] ? i : -1)).filter((i) => i >= 0);
    setWrong(bad);
    setChecks(checks + 1);
    if (!bad.length) setOver(true);
  }
  const plants = FLOWERS.slice(0, p.size);
  return (
    <Room title="Garden rows" line={`Every row and every column needs one of each plant. Pick a plant, then tap a patch.`}
      deck={over !== null ? (
        <Finish summary={over ? "A perfect garden: one of each in every row and column." : "Here's the finished garden."} situation={`A ${p.size} by ${p.size} garden.`} prompt="Which patch did you fill first, and how did you know?" good={over && checks <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="brushes">{plants.map((f, k) => <button key={f} className={brush === k ? "on" : ""} onClick={() => setBrush(k)} aria-label={`Plant ${k + 1}`}><img src={pic(f)} alt="" /></button>)}</div>
          {wrong.length ? <SolLine text={`${wrong.length} ${wrong.length === 1 ? "patch needs" : "patches need"} another look. They're marked.`} />
            : <Hint situation={`Garden ${p.size} by ${p.size}, ${cells.filter((c) => c === null).length} empty patches.`} idle="Look for a row with only one gap." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            <button className="go grow" disabled={cells.some((c) => c === null)} onClick={check}>Check the garden</button>
            {checks >= 2 && <Skip onClick={() => { setCells(p.solution); setOver(false); }} />}
          </div>
        </>
      )}>
      <div className="garden" style={{ gridTemplateColumns: `repeat(${p.size},minmax(0,1fr))` }}>
        {cells.map((v, i) => (
          <button key={i} className={`patch ${p.given[i] ? "given" : ""} ${wrong.includes(i) ? "bad" : ""}`} onClick={() => put(i)} aria-label={`Patch ${i + 1}`}>
            {v !== null && <img src={pic(plants[v])} alt="" />}
          </button>
        ))}
      </div>
    </Room>
  );
}

/* ---------- Switch them on ---------- */
export function LightsGame({ p, onDone }: { p: LightsP; onDone: Done }) {
  const [on, setOn] = useState(p.start);
  const [presses, setPresses] = useState(0);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const all = on.every(Boolean);
  function tap(i: number) {
    if (all || over !== null) return;
    const next = [...on];
    for (const k of lightsHit(p.size, i)) next[k] = !next[k];
    setOn(next);
    setPresses(presses + 1);
  }
  return (
    <Room title="Switch them on" line="Tapping a bulb flips it and the bulbs above, below and beside it. Light them all."
      deck={over !== null ? (
        <Finish summary={over ? (presses <= p.best ? `All lit in ${presses} taps. That's the fewest.` : `All lit in ${presses} taps. It can be done in ${p.best}.`) : "That one's a puzzler. Try it again another day."}
          situation={`Lights puzzle ${p.size} by ${p.size}.`} prompt="What did you notice about how the bulbs flip?" good={!!over && presses <= p.best * 2 + 1} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="readout"><b>{presses}</b><span>taps so far</span></div>
          {all ? <SolLine text="Every bulb is on." /> : <Hint situation={`${on.filter((b) => !b).length} bulbs off, ${presses} taps.`} idle="Tap a bulb to see what flips." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {all ? <button className="go grow" onClick={() => setOver(true)}>Done</button> : <>
              <button className="go ghost grow" onClick={() => { setOn(p.start); setPresses(0); }}>Start over</button>
              {clues >= 2 && <Skip onClick={() => setOver(false)} />}
            </>}
          </div>
        </>
      )}>
      <div className="bulbs" style={{ gridTemplateColumns: `repeat(${p.size},minmax(0,1fr))` }}>
        {on.map((b, i) => <button key={i} className={`bulb ${b ? "on" : ""}`} onClick={() => tap(i)} aria-label={`Bulb ${i + 1} ${b ? "on" : "off"}`}><img src={pic("light-bulb")} alt="" /></button>)}
      </div>
    </Room>
  );
}

/* ---------- What comes next? ---------- */
export function SequenceGame({ p, onDone }: { p: SeqP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [a, setA] = useState(["", ""]);
  const [shown, setShown] = useState(false);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.rounds.length;
  const R = p.rounds[Math.min(i, p.rounds.length - 1)];
  const ok = Number(a[0]) === R.next[0] && Number(a[1]) === R.next[1];
  return (
    <Room title="What comes next?" line={done ? "Three patterns cracked." : "Find the pattern. Type the next two numbers."}
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${marks.length} patterns right.`} situation="Number patterns." prompt="What was a rule, in your own words?" good={marks.filter(Boolean).length >= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} label={(k) => `Pattern ${k + 1}`} />
          {shown ? <SolLine text={ok ? `Yes. The rule: ${R.rule}.` : `It was ${R.next.join(" and ")}. The rule: ${R.rule}.`} />
            : <Hint situation={`Pattern ${R.shown.join(", ")}.`} idle="Look at the jump between each pair." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {shown ? <button className="go grow" onClick={() => { setMarks([...marks, ok]); setI(i + 1); setA(["", ""]); setShown(false); }}>{i + 1 === p.rounds.length ? "Finish" : "Next pattern"}</button>
              : <button className="go grow" disabled={!a[0] || !a[1]} onClick={() => setShown(true)}>Check</button>}
          </div>
        </>
      )}>
      <div className="seq">
        {R.shown.map((v, k) => <span key={k}>{v}</span>)}
        {[0, 1].map((k) => shown
          ? <span key={`a${k}`} className={Number(a[k]) === R.next[k] ? "ok" : "bad"}>{R.next[k]}</span>
          : <input key={`a${k}`} type="number" inputMode="numeric" value={a[k]} placeholder="?" onChange={(e) => { const n = [...a]; n[k] = e.target.value; setA(n); }} aria-label={`Next number ${k + 1}`} />)}
      </div>
    </Room>
  );
}

/* ---------- Lightest to heaviest ---------- */
export function HeavyGame({ p, onDone }: { p: HeavyP; onDone: Done }) {
  const [line, setLine] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  function check() {
    const right = line.every((v, k) => v === p.order[k]);
    setTries(tries + 1);
    if (right) { setOver(true); return; }
    const bad = p.facts.findIndex(([h, l]) => line.indexOf(h) < line.indexOf(l));
    setNote(bad >= 0 ? `Scale ${bad + 1} disagrees: the ${p.items[p.facts[bad][0]]} is heavier than the ${p.items[p.facts[bad][1]]}.` : "Not quite.");
    if (tries >= 2) { setLine(p.order); setOver(false); }
  }
  return (
    <Room title="Lightest to heaviest" top line="Each scale tips down on the heavier side. Tap the things in order, lightest first."
      deck={over !== null ? (
        <Finish summary={over ? "Right order. Every scale agrees." : "Here's the right order. Check it against each scale."} situation="Ordered things by weight from scale clues." prompt="How did you find the lightest one?" good={!!over && tries <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="lineup">
            {p.items.map((_, k) => <button key={k} className="hslot" onClick={() => setLine(line.filter((_, j) => j !== k))} disabled={line[k] === undefined}>{line[k] !== undefined ? <img src={pic(p.items[line[k]])} alt={p.items[line[k]]} /> : <small>{k === 0 ? "lightest" : k === p.items.length - 1 ? "heaviest" : ""}</small>}</button>)}
          </div>
          {note ? <SolLine text={note} /> : <Hint situation={`${p.items.length} things, ${p.facts.length} scales.`} idle="Which thing never sinks on any scale?" onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl"><button className="go grow" disabled={line.length < p.items.length} onClick={check}>Check the order</button></div>
        </>
      )}>
      <div className="scales">
        {p.facts.map(([h, l], k) => (
          <div key={k} className="scale">
            <small>{k + 1}</small>
            <div className="beam" style={{ rotate: "-9deg" }}><img src={pic(p.items[l])} alt={p.items[l]} /><img src={pic(p.items[h])} alt={p.items[h]} /></div>
            <span className="post" />
          </div>
        ))}
      </div>
      <div className="pickrow">{p.items.map((it, k) => <button key={it} disabled={line.includes(k) || over !== null} onClick={() => { setLine([...line, k]); setNote(null); }}><img src={pic(it)} alt={it} /></button>)}</div>
    </Room>
  );
}

/* ---------- Mirror it ---------- */
export function MirrorGame({ p, onDone }: { p: MirrorP; onDone: Done }) {
  const mirrorOf = (i: number) => { const y = Math.floor(i / p.w), x = i % p.w; return p.axis === "v" ? y * p.w + (p.w - 1 - x) : (p.h - 1 - y) * p.w + x; };
  const source = (i: number) => (p.axis === "v" ? i % p.w < p.w / 2 : Math.floor(i / p.w) < p.h / 2);
  const [paint, setPaint] = useState<boolean[]>(p.cells.map(() => false));
  const [wrong, setWrong] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  function check() {
    const bad = p.cells.map((_, i) => i).filter((i) => !source(i) && paint[i] !== p.cells[mirrorOf(i)]);
    setWrong(bad);
    setChecks(checks + 1);
    if (!bad.length) setOver(true);
    else if (checks >= 2) { setPaint(p.cells.map((_, i) => !source(i) && p.cells[mirrorOf(i)])); setOver(false); }
  }
  return (
    <Room title="Mirror it" line={`Finish the picture so both sides match, like a reflection in the ${p.axis === "v" ? "line down the middle" : "line across the middle"}.`}
      deck={over !== null ? (
        <Finish summary={over ? "A perfect reflection." : "Here's the reflection. See how each square has a twin."} situation="Mirror symmetry grid." prompt="How did you know where each twin square went?" good={!!over && checks <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          {wrong.length ? <SolLine text={`${wrong.length} ${wrong.length === 1 ? "square is" : "squares are"} not quite right yet. They're marked.`} />
            : <Hint situation={`Mirror grid ${p.w} by ${p.h}, ${p.cells.filter(Boolean).length} squares to reflect.`} idle="Tap squares on the empty side." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check</button></div>
        </>
      )}>
      <div className={`mgrid ${p.axis}`} style={{ gridTemplateColumns: `repeat(${p.w},minmax(0,1fr))` }}>
        {p.cells.map((c, i) => {
          const src = source(i);
          const on = src ? c : paint[i];
          return <button key={i} disabled={src} className={`mcell ${on ? "on" : ""} ${src ? "src" : ""} ${wrong.includes(i) ? "bad" : ""}`}
            onClick={() => { if (over === null) { const n = [...paint]; n[i] = !n[i]; setPaint(n); setWrong(wrong.filter((w) => w !== i)); } }} aria-label={`Square ${i + 1}`} />;
        })}
      </div>
    </Room>
  );
}

/* ---------- Turn it ---------- */
export function TurnGame({ p, onDone }: { p: TurnP; onDone: Done }) {
  const N = 5;
  const [paint, setPaint] = useState<boolean[]>(Array(N * N).fill(false));
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const goal = rotate(p.cells, p.turn);
  const ext = Math.max(...p.cells.flat()) + 1;
  const words = p.turn === 2 ? "a half turn" : p.turn === 1 ? "a quarter turn clockwise ↻" : "a quarter turn anticlockwise ↺";
  function check() {
    const mine = paint.map((v, i) => (v ? [Math.floor(i / N), i % N] as [number, number] : null)).filter((c): c is [number, number] => c !== null);
    setTries(tries + 1);
    if (mine.length && sameShape(mine, goal)) { setOver(true); return; }
    setNote(mine.length !== goal.length ? `The shape has ${goal.length} squares. You painted ${mine.length}.` : sameShape(mine, p.cells) ? "That's the shape before turning. Now turn it." : "Not that way round yet. Follow one square as it turns.");
    if (tries >= 2) { const g = Array(N * N).fill(false); for (const [y, x] of goal) g[(y + 1) * N + x + 1] = true; setPaint(g); setOver(false); }
  }
  return (
    <Room title="Turn it" line={`Paint the shape after ${words}. Anywhere on the grid is fine.`}
      deck={over !== null ? (
        <Finish summary={over ? "Turned just right." : "Here it is turned. Compare it with the first shape."} situation={`Turned a shape ${words}.`} prompt="Which square did you follow to make the turn?" good={!!over && tries <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          {note ? <SolLine text={note} /> : <Hint situation={`Shape of ${p.cells.length} squares, turning ${words}.`} idle="Pick one square and follow where it goes." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            <button className="go ghost" onClick={() => { setPaint(Array(N * N).fill(false)); setNote(null); }}>Clear</button>
            <button className="go grow" disabled={!paint.some(Boolean)} onClick={check}>Check</button>
          </div>
        </>
      )}>
      <div className="turnrow">
        <div className="mini" style={{ gridTemplateColumns: `repeat(${ext},1fr)`, gridTemplateRows: `repeat(${Math.max(...p.cells.map((c) => c[0])) + 1},1fr)` }}>
          {p.cells.map(([y, x], k) => <i key={k} style={{ gridRow: y + 1, gridColumn: x + 1 }} />)}
        </div>
        <span className="turnarrow" aria-hidden="true">{p.turn === 2 ? "↻↻" : p.turn === 1 ? "↻" : "↺"}</span>
        <div className="mgrid" style={{ gridTemplateColumns: `repeat(${N},minmax(0,1fr))` }}>
          {paint.map((v, i) => <button key={i} className={`mcell ${v ? "on" : ""}`} onClick={() => { if (over === null) { const n = [...paint]; n[i] = !n[i]; setPaint(n); setNote(null); } }} aria-label={`Square ${i + 1}`} />)}
        </div>
      </div>
    </Room>
  );
}

/* ---------- Robot route ---------- */
const ARROWS = [{ k: "U", t: "↑", d: 0 }, { k: "R", t: "→", d: 1 }, { k: "D", t: "↓", d: 2 }, { k: "L", t: "←", d: 3 }];
const REL = [{ k: "F", t: "Forward" }, { k: "TL", t: "Turn left" }, { k: "TR", t: "Turn right" }];
const MOVE = [[-1, 0], [0, 1], [1, 0], [0, -1]];
export function RouteGame({ p, onDone }: { p: RouteP; onDone: Done }) {
  const [prog, setProg] = useState<string[]>([]);
  const [bot, setBot] = useState({ at: p.start, dir: 1 });
  const [step, setStep] = useState(-1);
  const [runs, setRuns] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const [won, setWon] = useState(false);
  useEffect(() => {
    if (step < 0) return;
    const t = setTimeout(() => {
      if (step >= prog.length) { setStep(-1); setNote(bot.at === p.goal ? null : "The robot stopped before the star. Add more moves."); return; }
      const c = prog[step];
      let { at, dir } = bot;
      if (c === "TL") dir = (dir + 3) % 4;
      else if (c === "TR") dir = (dir + 1) % 4;
      else {
        const d = c === "F" ? dir : ARROWS.find((a) => a.k === c)!.d;
        dir = d;
        const y = Math.floor(at / p.size) + MOVE[d][0], x = (at % p.size) + MOVE[d][1];
        const to = y * p.size + x;
        if (y < 0 || x < 0 || y >= p.size || x >= p.size || p.rocks.includes(to)) { setStep(-1); setNote(`Bump! Move ${step + 1} hits ${p.rocks.includes(to) ? "a rock" : "the wall"}. Fix that move.`); return; }
        at = to;
      }
      setBot({ at, dir });
      if (at === p.goal) { setStep(-1); setWon(true); return; }
      setStep(step + 1);
    }, 380);
    return () => clearTimeout(t);
  }, [step, prog, bot, p]);
  const running = step >= 0;
  function run() { setBot({ at: p.start, dir: 1 }); setNote(null); setRuns(runs + 1); setStep(0); }
  const keys = p.relative ? REL : ARROWS;
  return (
    <Room title="Robot route" line={p.relative ? "Build a program to get the robot to the star. It starts facing right. Turning doesn't move it." : "Build a program of moves to get the robot to the star. Avoid the rocks."}
      deck={over !== null ? (
        <Finish summary={over ? `Star reached${runs === 1 ? " on the first run" : ` in ${runs} runs`}. Testing and fixing is what programmers do.` : "Tricky route. Have a look where it went wrong."} situation="Programmed a robot route." prompt="How did you find the bug when the robot went wrong?" good={!!over && runs <= 3} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="prog" aria-label="Your program">{prog.length ? prog.map((c, k) => <button key={k} className={k === step ? "now" : ""} disabled={running} onClick={() => { setProg(prog.filter((_, j) => j !== k)); setNote(null); }}>{(p.relative ? REL.find((r) => r.k === c)?.t : ARROWS.find((a) => a.k === c)?.t)}</button>) : <small>Your program is empty. Add moves below.</small>}</div>
          <div className="keys">{keys.map((k) => <button key={k.k} disabled={running || prog.length >= 24} onClick={() => { setProg([...prog, k.k]); setNote(null); }}>{k.t}</button>)}</div>
          {won ? <SolLine text="The robot reached the star." /> : note ? <SolLine text={note} /> : <Hint situation={`Robot route on a ${p.size} grid, program ${prog.length} moves.`} idle="Add moves, then run it." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {won ? <button className="go grow" onClick={() => setOver(true)}>Done</button> : <>
              <button className="go ghost" disabled={running || !prog.length} onClick={() => { setProg(prog.slice(0, -1)); setNote(null); }}>Undo</button>
              <button className="go grow" disabled={running || !prog.length} onClick={run}>Run it</button>
              {runs >= 4 && <Skip onClick={() => setOver(false)} />}
            </>}
          </div>
        </>
      )}>
      <div className="rgrid" style={{ gridTemplateColumns: `repeat(${p.size},minmax(0,1fr))` }}>
        {Array.from({ length: p.size * p.size }, (_, i) => (
          <div key={i} className="rcell">
            {p.rocks.includes(i) && <img src={pic("rock")} alt="rock" />}
            {i === p.goal && <img src={pic("star")} alt="star" />}
            {i === bot.at && <img className="bot" src={pic("robot")} alt="robot" style={{ rotate: p.relative ? `${(bot.dir - 1) * 90}deg` : undefined }} />}
          </div>
        ))}
      </div>
    </Room>
  );
}

/* ---------- Count the cubes ---------- */
function Stack({ w, d, heights }: { w: number; d: number; heights: number[] }) {
  const a = 22, b = 12, c = 24;
  const P = (gx: number, gz: number, gy: number) => `${(gx - gz) * a},${(gx + gz) * b - gy * c}`;
  const cubes: [number, number, number][] = [];
  for (let gz = 0; gz < d; gz++) for (let gx = 0; gx < w; gx++) for (let gy = 0; gy < heights[gz * w + gx]; gy++) cubes.push([gx, gz, gy]);
  cubes.sort((p, q) => p[0] + p[1] - (q[0] + q[1]) || p[2] - q[2]);
  const minX = -d * a - 4, maxX = w * a + 4, minY = -5 * c - 4, maxY = (w + d) * b + 4;
  return (
    <svg className="cubes" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="img" aria-label="A stack of cubes">
      {/* the floor, so you can see where every tower stands and which spots are empty */}
      {Array.from({ length: w * d }, (_, k) => { const x = k % w, z = Math.floor(k / w); return <polygon key={`f${k}`} points={`${P(x, z, 0)} ${P(x + 1, z, 0)} ${P(x + 1, z + 1, 0)} ${P(x, z + 1, 0)}`} fill="var(--paper-3)" stroke="var(--rule)" strokeWidth="1" />; })}
      {cubes.map(([x, z, y], k) => (
        <g key={k} stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points={`${P(x, z, y + 1)} ${P(x + 1, z, y + 1)} ${P(x + 1, z + 1, y + 1)} ${P(x, z + 1, y + 1)}`} fill="oklch(90% 0.06 20)" />
          <polygon points={`${P(x, z + 1, y + 1)} ${P(x + 1, z + 1, y + 1)} ${P(x + 1, z + 1, y)} ${P(x, z + 1, y)}`} fill="oklch(74% 0.12 20)" />
          <polygon points={`${P(x + 1, z, y + 1)} ${P(x + 1, z + 1, y + 1)} ${P(x + 1, z + 1, y)} ${P(x + 1, z, y)}`} fill="oklch(64% 0.13 20)" />
        </g>
      ))}
    </svg>
  );
}
export function CubesGame({ p, onDone }: { p: CubesP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [val, setVal] = useState("");
  const [shown, setShown] = useState(false);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.rounds.length;
  const R = p.rounds[Math.min(i, p.rounds.length - 1)];
  const total = R.heights.reduce((x, y) => x + y, 0);
  const ok = Number(val) === total;
  return (
    <Room title="Count the cubes" line={done ? "Both stacks counted." : "How many cubes are in the stack? Every cube sits on the floor or on another cube."}
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${marks.length} stacks exactly right.`} situation="Counted cubes in stacks." prompt="How did you count the cubes you couldn't see?" good={marks.every(Boolean)} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} label={(k) => `Stack ${k + 1}`} />
          {shown ? <SolLine text={ok ? `Exactly ${total}.` : `There are ${total}. Towers from the back: ${R.heights.filter((h) => h > 0).join(" + ")}.`} />
            : <Hint situation={`A stack on a ${R.w} by ${R.d} floor.`} idle="Count each tower from the floor up." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {shown ? <button className="go grow" onClick={() => { setMarks([...marks, ok]); setI(i + 1); setVal(""); setShown(false); }}>{i + 1 === p.rounds.length ? "Finish" : "Next stack"}</button> : <>
              <input className="numin" type="number" inputMode="numeric" value={val} placeholder="?" onChange={(e) => setVal(e.target.value)} aria-label="How many cubes" />
              <button className="go grow" disabled={!val} onClick={() => setShown(true)}>Count</button>
            </>}
          </div>
        </>
      )}>
      <Stack {...R} />
    </Room>
  );
}
