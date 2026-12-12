"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import { applyRule, clueText, draw, rotateCells, type AttentionPuzzle, type Cell, type CratePuzzle, type MemoryPuzzle, type PetsPuzzle, JOB_MISS, JOB_OK, OWNERS, readRequest, rng, THINGS, type AskPuzzle, type BalancePuzzle, type Card, type CardKey, type Lane, type Owner, type PlanPuzzle, type RulePuzzle, type SharesPuzzle, type WarmPuzzle, type WorldPuzzle } from "@/lib/daily";
import { Explain, Guide, NAMES, NextRoom, Placard, SolLine } from "./parts";

const img = (n: string) => `/exhibits/${n}.webp`;
export type Result = { clues: number; good: boolean; idea?: string; guess?: number; off?: number };
const PALETTES = [
  ["var(--orange)", "var(--brass)", "var(--sauce)", "var(--wall)", "var(--cheese)"],
  ["var(--wall)", "var(--shade)", "var(--enamel)", "var(--ok)", "var(--brass)"],
  ["var(--sauce)", "var(--cheese)", "var(--orange-d)", "var(--crust)", "var(--enamel)"],
  ["var(--ok)", "var(--brass)", "var(--wall)", "var(--orange)", "var(--shade)"],
];

/* ---------- Gallery 1: estimation ---------- */
export function Jar({ count = 87, palette = 0, className = "jar", seed = "jar" }: { count?: number; palette?: number; className?: string; seed?: string }) {
  const balls = useMemo(() => {
    const r = rng(seed);
    const perRow = count < 60 ? 8 : count < 130 ? 10 : count < 220 ? 12 : 14;
    const rad = Math.min(6.4, 66 / perRow);
    const step = rad * 2.05;
    const cols = PALETTES[palette % PALETTES.length];
    const out: { x: number; y: number; c: string }[] = [];
    for (let row = 0, n = 0; n < count; row++)
      for (let k = 0; k < perRow && n < count; k++, n++)
        out.push({ x: 120 - (perRow - 1) * step / 2 + k * step + (row % 2 ? step / 4 : -step / 4) + (r() * 2 - 1), y: 232 - rad - row * step * 0.92 + (r() * 2 - 1), c: cols[Math.floor(r() * 5)] });
    return { out, rad };
  }, [count, palette, seed]);
  return (
    <svg className={className} viewBox="0 0 240 250" role="img" aria-label="A glass jar full of small round things">
      <rect x="44" y="40" width="152" height="202" rx="20" fill="var(--glass)" stroke="var(--ink)" strokeWidth="3" />
      {balls.out.map((m, i) => <g key={i}><circle cx={m.x} cy={m.y} r={balls.rad} fill={m.c} /><circle cx={m.x - balls.rad / 3} cy={m.y - balls.rad / 3} r={balls.rad / 4} fill="var(--enamel)" opacity=".7" /></g>)}
      <rect x="66" y="22" width="108" height="22" fill="var(--brass)" /><rect x="66" y="38" width="108" height="6" fill="var(--brass-d)" />
      <rect x="56" y="58" width="9" height="160" rx="4.5" fill="var(--enamel)" opacity=".75" />
    </svg>
  );
}

function Tray({ count, palette, seed }: { count: number; palette: number; seed: string }) {
  const dots = useMemo(() => {
    const r = rng(seed);
    const cols = PALETTES[palette % PALETTES.length];
    const out: { x: number; y: number; c: string; s: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < 20000) {
      const x = 22 + r() * 236, y = 22 + r() * 156;
      if (out.every((d) => (d.x - x) ** 2 + (d.y - y) ** 2 > 60)) out.push({ x, y, c: cols[Math.floor(r() * 5)], s: 3 + r() * 1.6 });
    }
    return out;
  }, [count, palette, seed]);
  return (
    <svg className="jar" viewBox="0 0 280 200" role="img" aria-label="A tray covered in small things">
      <rect x="6" y="6" width="268" height="188" rx="14" fill="var(--crust)" stroke="var(--ink)" strokeWidth="3" />
      <rect x="16" y="16" width="248" height="168" rx="8" fill="var(--enamel)" />
      {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={d.c} stroke="var(--ink)" strokeWidth=".6" />)}
    </svg>
  );
}

export function Warmup({ p, date, onDone }: { p: WarmPuzzle; date: string; onDone: (r: Result) => void }) {
  const [guess, setGuess] = useState(Math.round(p.max / 3));
  const [locked, setLocked] = useState(false);
  const [clues, setClues] = useState(0);
  const off = Math.abs(guess - p.count);
  const close = off <= Math.max(5, Math.round(p.count * 0.15));
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 1" title={p.title} line={p.line} />
        <div className="plinth enter">{p.kind === "jar" ? <Jar count={p.count} palette={p.palette} seed={`${date}:jar`} /> : <Tray count={p.count} palette={p.palette} seed={`${date}:tray`} />}</div>
      </div>
      <div className="deck">
        {!locked ? (
          <>
            <div className="ctl">
              <button className="push" onClick={() => setLocked(true)}>Lock it in</button>
              <div className="readout" style={{ flex: 1 }}>
                <b>{guess}</b>
                <input type="range" min={5} max={p.max} value={guess} onChange={(e) => setGuess(+e.target.value)} aria-label="Your guess" />
              </div>
            </div>
            <Guide exhibit="warm" onClue={() => setClues((c) => c + 1)} situation={`${p.brief} The child has not locked a guess yet.`} idle="Guess first. Press me if you want a trick." />
          </>
        ) : (
          <>
            <div className="flaps" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
              <div className="flap"><b>{guess}</b><span>Your guess</span></div>
              <div className="flap"><b>{p.count}</b><span>Real count</span></div>
            </div>
            <Explain exhibit="warm" situation={`The child guessed ${guess}; the real count is ${p.count}.`}
              prompt={`${close ? "Really close. Sharp guess." : `Off by ${off}.`} How did you decide?`} placeholder="I counted one part, then..."
              onSaved={() => {}} done={<NextRoom onClick={() => onDone({ guess, off, good: close, clues })} />} />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Gallery 2: number sense ---------- */
function Round({ cut, slices, food }: { cut: boolean; slices: number; food: "pizza" | "pie" }) {
  const top = food === "pizza" ? "var(--sauce)" : "var(--crust-d)";
  return (
    <svg viewBox="-40 -40 80 80" aria-hidden="true">
      <circle r="37" fill="var(--crust-d)" /><circle r="36" cy="-1" fill="var(--crust)" /><circle r="29" fill={top} />
      {food === "pizza" ? <><circle r="27" fill="var(--cheese)" opacity=".5" /><circle cx="-11" cy="-9" r="5" fill="var(--sauce)" /><circle cx="12" cy="-3" r="4.5" fill="var(--sauce)" /><circle cx="-1" cy="13" r="5" fill="var(--sauce)" /></>
        : <path d="M-22 -6 h44 M-24 6 h48 M-6 -24 v48 M6 -24 v48" stroke="var(--crust)" strokeWidth="4" />}
      {cut && Array.from({ length: slices / 2 }, (_, i) => {
        const a = (i * 2 * Math.PI) / slices, x = Math.cos(a) * 36, y = Math.sin(a) * 36;
        return <line key={i} x1={-x} y1={-y} x2={x} y2={y} stroke="var(--ink)" strokeWidth="2" opacity=".6" />;
      })}
    </svg>
  );
}

export function Shares({ p, onDone }: { p: SharesPuzzle; onDone: (r: Result) => void }) {
  const [cut, setCut] = useState<boolean[]>(Array(p.items).fill(false));
  const [plates, setPlates] = useState<number[]>(Array(p.friends).fill(0));
  const [clues, setClues] = useState(0);
  const [idea, setIdea] = useState("");
  const total = cut.filter(Boolean).length * p.slices;
  const left = total - plates.reduce((a, b) => a + b, 0);
  const allCut = cut.every(Boolean);
  const stuck = allCut && left < plates.length; // answer key: equal plates and fewer leftovers than friends
  const names = NAMES.slice(0, p.friends);
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 2" title="Fair shares" line={`${p.items} ${p.food}s, ${p.friends} friends. Can everyone get the same?`} />
        <div className="plinth enter">
          <div className="case-row">
            {cut.map((c, i) => (
              <button key={i} className="pzb" style={{ width: p.items > 3 ? 70 : 92, height: p.items > 3 ? 70 : 92 }} onClick={() => setCut(cut.map((v, j) => (j === i ? true : v)))} aria-label={c ? `${p.food} cut into ${p.slices}` : `Cut ${p.food} ${i + 1}`}><Round cut={c} slices={p.slices} food={p.food} /></button>
            ))}
          </div>
          <div className="plates" style={{ gridTemplateColumns: `repeat(${Math.min(p.friends, 4)},minmax(0,1fr))` }}>
            {plates.map((n, i) => (
              <div className="plate" key={i}>
                <div className="dish" aria-label={`${names[i]} has ${n} slices`}>
                  {Array.from({ length: Math.min(n, 6) }, (_, k) => <img key={k} src={img("pizza")} alt="" style={{ left: 8 + (k % 3) * 7, top: 6 + Math.floor(k / 3) * 14, filter: p.food === "pie" ? "hue-rotate(-30deg) saturate(.7)" : undefined }} />)}
                  {n > 6 && <b className="more">{n}</b>}
                </div>
                <small>{names[i]}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="deck">
        {stuck ? (
          <>
            <div className="flaps" style={{ gridTemplateColumns: `repeat(${Math.min(p.friends, 8)},minmax(0,1fr))` }}>{plates.map((n, i) => <div className="flap" key={i}><b>{n}</b><span>{names[i]}</span></div>)}</div>
            <Explain exhibit="core" situation={`All cut; each of ${p.friends} friends has ${plates[0]} slices and ${left} slices are left.`}
              prompt={`Everyone has ${plates[0]}, and ${left} ${left === 1 ? "is" : "are"} left. What should they do?`} placeholder="They could..."
              onSaved={setIdea} done={<NextRoom onClick={() => onDone({ clues, good: true, idea })} />} />
          </>
        ) : (
          <>
            <div className="ctl">
              <button className="push" onClick={() => {
                if (!allCut) { const i = cut.indexOf(false); setCut(cut.map((v, j) => (j === i ? true : v))); }
                else setPlates(plates.map((n) => n + 1));
              }}>{allCut ? "Deal a round" : `Cut a ${p.food}`}</button>
              <div className="readout"><b>{allCut ? left : total}</b><span>{allCut ? "slices left in the case" : "slices cut"}</span></div>
            </div>
            <Guide exhibit="core" onClue={() => setClues((c) => c + 1)}
              situation={allCut ? `All cut, ${left} slices left, plates have ${plates[0]} each.` : `${cut.filter(Boolean).length} of ${p.items} cut so far.`}
              idle="Try it first. Press me if you get stuck." />
          </>
        )}
      </div>
    </>
  );
}

export function Balance({ p, onDone }: { p: BalancePuzzle; onDone: (r: Result) => void }) {
  const [pan, setPan] = useState<number[]>([]);
  const [ways, setWays] = useState<string[]>([]);
  const [clues, setClues] = useState(0);
  const [idea, setIdea] = useState("");
  const sum = pan.reduce((a, b) => a + b, 0);
  const tilt = Math.max(-12, Math.min(12, (p.target - sum) * 2.5)); // positive = left side heavier
  const level = sum === p.target;
  const key = [...pan].sort((a, b) => b - a).join("+");
  const finished = ways.length >= p.ways;
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 2" title="Level the scale" line={p.ways > 1 && ways.length === 1 ? "Now find a different way to make it level." : `Put weights on the right until the scale is level.`} />
        <div className="plinth enter">
          <svg className="jar" viewBox="0 0 280 200" role="img" aria-label={level ? "The scale is level" : sum < p.target ? "The left side is heavier" : "The right side is heavier"}>
            <rect x="132" y="60" width="16" height="120" fill="var(--brass-d)" /><rect x="96" y="176" width="88" height="14" fill="var(--ink)" />
            <g style={{ transform: `rotate(${-tilt}deg)`, transformOrigin: "140px 62px", transition: "transform 300ms var(--ease)" }}>
              <rect x="30" y="58" width="220" height="8" rx="4" fill="var(--brass)" />
              <g transform="translate(60 66)"><line x1="0" y1="0" x2="-26" y2="46" stroke="var(--ink)" strokeWidth="2" /><line x1="0" y1="0" x2="26" y2="46" stroke="var(--ink)" strokeWidth="2" /><rect x="-36" y="46" width="72" height="8" fill="var(--ink)" />
                {p.leftBlocks.map((b, i) => <g key={i} transform={`translate(${-30 + i * 32} 16)`}><rect width="28" height="30" fill="var(--wall)" /><text x="14" y="21" textAnchor="middle" fill="var(--enamel)" style={{ font: "800 14px var(--head)" }}>{b}</text></g>)}
              </g>
              <g transform="translate(220 66)"><line x1="0" y1="0" x2="-26" y2="46" stroke="var(--ink)" strokeWidth="2" /><line x1="0" y1="0" x2="26" y2="46" stroke="var(--ink)" strokeWidth="2" /><rect x="-36" y="46" width="72" height="8" fill="var(--ink)" />
                {pan.slice(0, 8).map((w, i) => <g key={i} transform={`translate(${-34 + (i % 4) * 17} ${30 - Math.floor(i / 4) * 16})`}><rect width="16" height="15" rx="3" fill="var(--orange)" stroke="var(--ink)" /><text x="8" y="11.5" textAnchor="middle" style={{ font: "800 10px var(--head)" }}>{w}</text></g>)}
              </g>
            </g>
          </svg>
        </div>
      </div>
      <div className="deck">
        {finished ? (
          <>
            <div className="flaps" style={{ gridTemplateColumns: `repeat(${ways.length},minmax(0,1fr))` }}>{ways.map((w) => <div className="flap" key={w}><b style={{ fontSize: 18 }}>{w}</b><span>a level way</span></div>)}</div>
            <Explain exhibit="core" situation={`The child balanced ${p.target} as ${ways.join(" and ")}.`} prompt="How did you know which weights to try?" placeholder="I started with..."
              onSaved={setIdea} done={<NextRoom onClick={() => onDone({ clues, good: true, idea })} />} />
          </>
        ) : (
          <>
            <div className="feed">
              {p.weights.map((w) => <button key={w} className="wt" onClick={() => setPan([...pan, w])} aria-label={`Add a ${w} weight`}><b>{w}</b></button>)}
              <button className="wt undo" disabled={!pan.length} onClick={() => setPan(pan.slice(0, -1))} aria-label="Take the last weight off">Undo</button>
            </div>
            <div className="ctl">
              <button className="push" disabled={!level || ways.includes(key)} onClick={() => { setWays([...ways, key]); setPan([]); }}>{level ? (ways.includes(key) ? "Same way" : "It's level") : "Not level"}</button>
              <div className="readout"><b>{pan.length ? pan.join("+") : "0"}</b><span>{level ? "Balanced." : sum < p.target ? "The left side is heavier." : "Too heavy on the right."}</span></div>
            </div>
            <Guide exhibit="core" onClue={() => setClues((c) => c + 1)} situation={`Right pan holds ${pan.join("+") || "nothing"}.`} idle="Try some weights first." />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- World: prediction races ---------- */
function LaneIcon({ icon }: { icon: string }) {
  if (icon === "salt") return <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><rect x="12" y="10" width="16" height="26" rx="4" fill="var(--salt)" stroke="var(--ink)" strokeWidth="2.5" /><rect x="12" y="4" width="16" height="8" fill="var(--muted)" /></svg>;
  if (icon === "shade") return <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><path d="M4 22 A16 16 0 0 1 36 22 Z" fill="var(--shade)" /><path d="M20 22 V38" stroke="var(--ink)" strokeWidth="2.5" /></svg>;
  if (icon === "towel") return <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true"><rect x="6" y="10" width="28" height="22" rx="3" fill="var(--orange)" /><path d="M6 16h28M6 26h28" stroke="var(--enamel)" strokeWidth="2" /></svg>;
  return <img src={img(icon)} alt="" />;
}

export function Race({ p, onDone }: { p: WorldPuzzle; onDone: (r: Result) => void }) {
  const [order, setOrder] = useState<string[]>([]);
  const [t, setT] = useState(0);
  const [clues, setClues] = useState(0);
  const n = p.lanes.length;
  const ranked = order.length === n;
  const end = Math.ceil(Math.max(...p.lanes.map((l) => l.rate)));
  const winner = [...p.lanes].sort((a, b) => a.rate - b.rate)[0];
  const last = [...p.lanes].sort((a, b) => b.rate - a.rate)[0];
  const scale = (l: Lane) => Math.max(0.05, 1 - t / l.rate);
  const fx = p.race === "sprout" ? (l: Lane) => `scale(${(1.05 - scale(l)).toFixed(2)})` : (l: Lane) => `scale(${scale(l).toFixed(2)})`;
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 3" title={p.title} line={ranked ? "Turn the clock to run the race." : "Tap them in the order you think they'll finish."} />
        <div className="plinth enter"><div className="race" style={{ gridTemplateColumns: `repeat(${n},minmax(0,1fr))` }}>
          {p.lanes.map((l) => (
            <button key={l.id} className="lane" aria-disabled={ranked} onClick={() => !ranked && !order.includes(l.id) && setOrder([...order, l.id])}>
              <div className="sky"><LaneIcon icon={l.icon} /></div>
              <div className="cube"><img src={img(p.object)} alt="" style={{ transform: fx(l), width: n > 3 ? 60 : 76, height: n > 3 ? 60 : 76 }} /></div>
              <div className="tray" style={{ width: n > 3 ? 66 : 86 }} /><span>{l.label}</span><b>{order.includes(l.id) ? order.indexOf(l.id) + 1 : ""}</b>
            </button>
          ))}
        </div></div>
      </div>
      <div className="deck">
        {ranked ? <div className="readout"><b>{t} {p.unit}</b><input type="range" min={0} max={end} value={t} onChange={(e) => setT(+e.target.value)} aria-label="Time on the clock" /></div>
          : <div className="readout"><b>{order.length} of {n}</b><span>ranked</span></div>}
        {ranked && t >= end ? (
          <Explain exhibit="world" situation={`Race over: ${winner.label} finished first and ${last.label} last.`}
            prompt={`${order[0] === winner.id ? "Your first pick won." : `"${winner.label}" won.`} ${p.question}`} placeholder="I think..."
            onSaved={() => {}} done={<NextRoom onClick={() => onDone({ clues, good: order[0] === winner.id })} />} />
        ) : ranked ? <button className="go ghost" onClick={() => { setOrder([]); setT(0); }}>Change my order</button>
          : <Guide exhibit="world" onClue={() => setClues((c) => c + 1)} situation={`The child has ranked ${order.length} of ${n}.`} idle="Make your prediction first." />}
      </div>
    </>
  );
}

/* ---------- Gallery 2: the rule machine ---------- */
export function RuleMachine({ p, onDone }: { p: RulePuzzle; onDone: (r: Result) => void }) {
  const f = (x: number) => applyRule(p.m, p.b, x);
  const [fed, setFed] = useState<{ x: number; y: number }[]>([{ x: p.first, y: f(p.first) }]);
  const [input, setInput] = useState("");
  const [spin, setSpin] = useState(0);
  const [phase, setPhase] = useState<"explore" | "test" | "done">("explore");
  const [answers, setAnswers] = useState<string[]>(p.tests.map(() => ""));
  const [wrong, setWrong] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [clues, setClues] = useState(0);
  const [idea, setIdea] = useState("");
  const left = p.feeds - (fed.length - 1);
  const last = fed[fed.length - 1];
  const x = input === "" ? NaN : Math.floor(+input);
  const canFeed = phase === "explore" && left > 0 && Number.isFinite(x) && x >= p.min && x <= 99;
  function feed() {
    if (!canFeed) return;
    setFed([...fed.filter((e) => e.x !== x), { x, y: f(x) }]);
    setSpin((s) => s + 1);
    setInput("");
  }
  function check() {
    const bad = p.tests.map((t, i) => (Number(answers[i]) === f(t) && answers[i] !== "" ? -1 : i)).filter((i) => i >= 0);
    setWrong(bad);
    setChecks((c) => c + 1);
    if (bad.length === 0) setPhase("done");
  }
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 2" title="The rule machine"
          line={phase === "explore" ? "Feed it numbers. Work out its secret rule." : phase === "test" ? "Now you be the machine. What comes out?" : "You cracked it."} />
        <div className="plinth enter">
          <div className="machine" aria-live="polite">
            <div className="slot"><small>In</small><b>{phase === "explore" ? last.x : "?"}</b></div>
            <img key={spin} className="cog spin" src={img("gear")} alt="" />
            <div className="slot out"><small>Out</small><b>{phase === "explore" ? last.y : "?"}</b></div>
          </div>
          <ol className="tape" aria-label="Numbers you fed in and what came out">
            {fed.map((e) => <li key={e.x}><span>{e.x}</span><i aria-hidden="true">→</i><b>{e.y}</b></li>)}
          </ol>
        </div>
      </div>
      <div className="deck">
        {phase === "explore" ? (
          <>
            <div className="ctl">
              <input className="numin" type="number" inputMode="numeric" min={p.min} max={99} value={input} placeholder="?" onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && feed()} aria-label="Number to feed the machine" />
              <button className="push" disabled={!canFeed} onClick={feed}>Feed it</button>
            </div>
            <div className="row">
              <span className="fine grow">{left > 0 ? `${left} ${left === 1 ? "number" : "numbers"} left to try${p.min > 0 ? `, from ${p.min} up` : ""}` : "No more tries. Time to use the rule."}</span>
              <button className="go ghost" disabled={fed.length < 3 && left > 0} onClick={() => setPhase("test")}>I know the rule</button>
            </div>
            <Guide exhibit="logic" onClue={() => setClues((c) => c + 1)} situation={`The child has fed in ${fed.map((e) => `${e.x} (out ${e.y})`).join(", ")}.`} idle="Feed it a few numbers first. Press me if you get stuck." />
          </>
        ) : phase === "test" ? (
          <>
            <div className="tests">
              {p.tests.map((t, i) => (
                <label key={t} className={wrong.includes(i) ? "off" : ""}>
                  <span>{t}</span><i aria-hidden="true">→</i>
                  <input className="numin" type="number" inputMode="numeric" value={answers[i]} placeholder="?" aria-label={`What comes out for ${t}`}
                    onChange={(e) => { setAnswers(answers.map((a, j) => (j === i ? e.target.value : a))); setWrong(wrong.filter((w) => w !== i)); }} />
                </label>
              ))}
            </div>
            {wrong.length > 0 && <SolLine text={`${wrong.length === 1 ? "One is" : `${wrong.length} are`} not what the machine would say. ${left > 0 ? "Want to feed it more numbers?" : "Look at your list again."}`} />}
            <div className="row">
              {left > 0 && <button className="go ghost" onClick={() => setPhase("explore")}>Feed it more</button>}
              <button className="go grow" disabled={answers.some((a) => a === "")} onClick={check}>Check my answers</button>
            </div>
          </>
        ) : (
          <>
            <div className="flaps" style={{ gridTemplateColumns: `repeat(${p.tests.length},minmax(0,1fr))` }}>
              {p.tests.map((t) => <div className="flap" key={t}><b>{f(t)}</b><span>{t} in</span></div>)}
            </div>
            <Explain exhibit="logic" situation={`The child predicted every output; the rule is: ${p.rule}.`} prompt="All three right. What is the secret rule, in your words?" placeholder="It takes the number and..."
              onSaved={setIdea} done={<>
                <SolLine text={`The rule was: ${p.rule}. You found it from examples, which is how an AI learns too.`} />
                <NextRoom onClick={() => onDone({ clues, good: checks === 1, idea })} />
              </>} />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Gallery 3b: who should do it? ---------- */
export function PlanBoard({ p, onDone }: { p: PlanPuzzle; onDone: (r: Result) => void }) {
  const [owner, setOwner] = useState<Record<string, Owner | undefined>>({});
  const [ran, setRan] = useState<Record<string, boolean>>({}); // job id -> went well, after a run
  const [runs, setRuns] = useState(0);
  const [clues, setClues] = useState(0);
  const given = p.jobs.filter((j) => owner[j.id]).length;
  const ok = (id: string) => ran[id] === true;
  const allOk = runs > 0 && p.jobs.every((j) => ok(j.id));
  const misses = p.jobs.filter((j) => ran[j.id] === false);
  const pending = p.jobs.some((j) => owner[j.id] && ran[j.id] === undefined);
  function run() {
    const next: Record<string, boolean> = {};
    for (const j of p.jobs) next[j.id] = JOB_OK[j.kind].includes(owner[j.id] as Owner);
    setRan(next);
    setRuns((n) => n + 1);
  }
  function give(id: string, o: Owner) {
    if (ok(id)) return;
    setOwner({ ...owner, [id]: o });
    setRan((r) => { const c = { ...r }; delete c[id]; return c; });
  }
  return (
    <>
      <div className="stage terr top scroll">
        <Placard no="Exhibit 3" title={p.title} line={allOk ? "The whole plan worked." : runs ? "Move the jobs that went wrong, then run it again." : p.line} />
        <ul className="jobs enter">
          {p.jobs.map((j) => {
            const o = owner[j.id];
            const state = ran[j.id] === true ? "ok" : ran[j.id] === false ? "miss" : "";
            return (
              <li key={j.id} className={`job ${state}`}>
                <p>{j.text}</p>
                <div className="owners" role="group" aria-label={`Who should ${j.text.toLowerCase()}?`}>
                  {OWNERS.map((w) => (
                    <button key={w.id} aria-pressed={o === w.id} disabled={state === "ok" && o !== w.id} onClick={() => give(j.id, w.id)}>
                      <img src={img(w.img)} alt="" /><span>{w.name}</span>
                    </button>
                  ))}
                </div>
                {state === "ok" && <small className="res">{j.good}</small>}
                {state === "miss" && o && <small className="res">{JOB_MISS[j.kind][o] ?? "That didn't quite work. Who else could do it?"}</small>}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="deck">
        {allOk ? (
          <Explain exhibit="ai" situation={`The child planned "${p.title}" and every job went well after ${runs} ${runs === 1 ? "run" : "runs"}.`}
            prompt="Every job went well. Which job did you keep for yourself, and why?" placeholder="I kept... because..."
            onSaved={() => {}} done={<NextRoom onClick={() => onDone({ clues, good: runs === 1 })} />} />
        ) : (
          <>
            <div className="ctl">
              <div className="readout"><b>{given} of {p.jobs.length}</b><span>{runs && !pending ? `${misses.length} ${misses.length === 1 ? "job" : "jobs"} to move` : "jobs given out"}</span></div>
              <button className="push" disabled={given < p.jobs.length || (runs > 0 && !pending)} onClick={run}>{runs ? "Run it again" : "Run the plan"}</button>
            </div>
            <Guide exhibit="ai" onClue={() => setClues((c) => c + 1)}
              situation={runs ? `After a run, ${misses.length} jobs went badly: ${misses.map((j) => j.text).join("; ")}.` : `The child has given out ${given} of ${p.jobs.length} jobs.`}
              idle={runs ? "Move the orange jobs to a better helper, then run it again." : "Give every job a helper, then run the plan and see."} />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Gallery 3b: ask it well ---------- */
const KEY_NAMES: Record<CardKey, string> = { thing: "What", count: "How many", place: "Where", time: "Day or night", size: "Big or small" };
const PLACE_GROUND: Record<string, [string, string]> = {
  sea: ["oklch(62% 0.12 235)", "oklch(40% 0.09 245)"],
  park: ["oklch(72% 0.14 145)", "oklch(46% 0.09 150)"],
  desert: ["oklch(84% 0.1 80)", "oklch(58% 0.08 70)"],
  snow: ["oklch(97% 0.01 240)", "oklch(82% 0.02 250)"],
};
function describe(c: Card, k: CardKey) {
  const th = THINGS.find((t) => t.id === c.thing)!;
  return k === "thing" ? th.many : k === "count" ? String(c.count) : k === "place" ? c.place : k === "time" ? c.time : c.size;
}

export function Postcard({ card, guessed = [], label }: { card: Card; guessed?: CardKey[]; label: string }) {
  const th = THINGS.find((t) => t.id === card.thing)!;
  const night = card.time === "night";
  const [g1, g2] = PLACE_GROUND[card.place];
  const s = card.size === "big" ? 42 : 26;
  const n = card.count;
  const perRow = Math.min(n, 5);
  const gap = Math.min(s + 6, 180 / perRow);
  return (
    <figure className="pcard">
      <svg viewBox="0 0 200 140" role="img" aria-label={`${label}: ${card.count} ${card.size} ${th.many} at the ${card.place}, ${night ? "at night" : "in the day"}`}>
        <rect width="200" height="140" fill={night ? "oklch(30% 0.06 265)" : "oklch(88% 0.06 225)"} />
        {night ? <><circle cx="168" cy="26" r="13" fill="oklch(95% 0.04 95)" /><circle cx="162" cy="22" r="12" fill="oklch(30% 0.06 265)" />{[[24, 20], [60, 34], [110, 16], [140, 44], [86, 52]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="oklch(95% 0.03 95)" />)}</>
          : <image href={img("sun")} x="152" y="8" width="36" height="36" />}
        <path d={card.place === "sea" ? "M0 92 q12 -6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V140 H0Z" : card.place === "desert" ? "M0 96 q50 -22 100 0 t100 0 V140 H0Z" : "M0 94 H200 V140 H0Z"} fill={night ? g2 : g1} />
        {Array.from({ length: n }, (_, i) => {
          const row = Math.floor(i / perRow), col = i % perRow, inRow = Math.min(perRow, n - row * perRow);
          const x = 100 - ((inRow - 1) * gap) / 2 + col * gap - s / 2;
          const y = 112 - s - row * (s * 0.95) + (card.thing === "rocket" || card.thing === "star" ? -18 : 0);
          return <image key={i} href={img(th.img)} x={x} y={y} width={s} height={s} />;
        })}
      </svg>
      <figcaption>{label}</figcaption>
      {guessed.length > 0 && <div className="guessed"><span>AI guessed: {guessed.map((k) => KEY_NAMES[k].toLowerCase()).join(", ")}</span></div>}
    </figure>
  );
}

const WORD_HELP = ["2", "3", "4", "5", "6", ...THINGS.map((t) => t.many), "by the sea", "in a park", "in the desert", "in the snow", "at night", "in the day", "big", "small"];

export function AskItWell({ p, date, onDone }: { p: AskPuzzle; date: string; onDone: (r: Result) => void }) {
  const [text, setText] = useState("");
  const [tries, setTries] = useState<{ card: Card; guessed: CardKey[] }[]>([]);
  const [help, setHelp] = useState(false);
  const [clues, setClues] = useState(0);
  const last = tries[tries.length - 1];
  const misses = last ? p.checks.filter((k) => last.card[k] !== p.target[k]) : p.checks;
  const won = !!last && misses.length === 0;
  const guessedMiss = last ? misses.filter((k) => last.guessed.includes(k)) : [];
  function askAi() {
    if (!text.trim()) return;
    setTries([...tries, draw(readRequest(text), p.target, `${date}:draw:${tries.length}:${text}`)]);
  }
  return (
    <>
      <div className="stage terr top scroll">
        <Placard no="Exhibit 3" title="Ask it well" line={won ? "The AI drew exactly what you wanted." : `Get the picture AI to draw this postcard for ${p.who}. Anything you leave out, it guesses.`} />
        <div className="plinth enter">
          <div className="cards">
            <Postcard card={p.target} label="The postcard you want" />
            {last ? <Postcard card={last.card} guessed={last.guessed} label={`What the AI drew, try ${tries.length}`} />
              : <figure className="pcard empty"><div>Nothing yet.<br />Write your request below.</div><figcaption>What the AI drew</figcaption></figure>}
          </div>
          <ul className="checks" aria-label="Details that matter">
            {p.checks.map((k) => <li key={k} className={!last ? "" : misses.includes(k) ? "miss" : "ok"}>{KEY_NAMES[k]}{last && <b>{misses.includes(k) ? "not yet" : "matches"}</b>}</li>)}
          </ul>
        </div>
      </div>
      <div className="deck">
        {won ? (
          <Explain exhibit="ai" situation={`The child got the picture AI to draw the postcard on try ${tries.length}.`}
            prompt={`It matched on try ${tries.length}. What did you add that made it work?`} placeholder="I said how many and..."
            onSaved={() => {}} done={<>
              <SolLine text="AI fills every gap with a guess. The more clearly you ask, the less it guesses." />
              <NextRoom onClick={() => onDone({ clues, good: tries.length <= 2 })} />
            </>} />
        ) : (
          <>
            {last && <SolLine text={guessedMiss.length ? `You didn't say ${guessedMiss.map((k) => KEY_NAMES[k].toLowerCase()).join(" or ")}, so the AI guessed. Add it and ask again.` : `You asked for ${misses.map((k) => describe(last.card, k)).join(" and ")}. Look at the postcard again.`} />}
            <div className="text short">
              <textarea value={text} onChange={(e) => setText(e.target.value)} aria-label="Your request to the picture AI" placeholder="Draw..." maxLength={160} />
              {help && <div className="chips">{WORD_HELP.map((w) => <button key={w} onClick={() => setText((t) => `${t.trim()} ${w}`.trim())}>{w}</button>)}</div>}
              <div className="row">
                <button className="go ghost" onClick={() => setHelp(!help)} aria-expanded={help}>{help ? "Hide words" : "Word help"}</button>
                <button className="go grow" disabled={!text.trim()} onClick={askAi}>{tries.length ? "Ask again" : "Ask the AI"}</button>
              </div>
            </div>
            {!last && <Guide exhibit="ai" onClue={() => setClues((c) => c + 1)} situation="No request written yet." idle="Look closely at the postcard, then describe it." />}
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Logic: who has which pet ---------- */
export function PetsGrid({ p, onDone }: { p: PetsPuzzle; onDone: (r: Result) => void }) {
  const n = p.kids.length;
  const [marks, setMarks] = useState<string[][]>(() => p.kids.map(() => p.pets.map(() => "")));
  const [used, setUsed] = useState<number[]>([]);
  const [wrongRows, setWrongRows] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [solved, setSolved] = useState(false);
  const [clues, setClues] = useState(0);
  const ready = marks.every((row) => row.filter((m) => m === "yes").length === 1);
  function tap(k: number, j: number) {
    if (solved) return;
    setMarks(marks.map((row, a) => row.map((m, b) => (a === k && b === j ? (m === "" ? "no" : m === "no" ? "yes" : "") : m))));
    setWrongRows(wrongRows.filter((w) => w !== k));
  }
  function check() {
    const bad = p.kids.map((_, k) => (p.pets[marks[k].indexOf("yes")] === p.answer[k] ? -1 : k)).filter((k) => k >= 0);
    setWrongRows(bad);
    setChecks((c) => c + 1);
    if (!bad.length) setSolved(true);
  }
  return (
    <>
      <div className="stage terr top scroll">
        <Placard title="Who has which pet?" line={solved ? "Every pet is with the right owner." : "Each child has one pet. Use the clues. Tap a box once for ✗, twice for ✓."} />
        <ol className="clues enter">
          {p.clues.map((c, i) => <li key={i}><button className={used.includes(i) ? "used" : ""} onClick={() => setUsed(used.includes(i) ? used.filter((u) => u !== i) : [...used, i])}>{clueText(p, c)}</button></li>)}
        </ol>
        <div className="plinth">
          <div className="lgrid" style={{ gridTemplateColumns: `minmax(56px,auto) repeat(${n},minmax(0,1fr))` }} role="grid" aria-label="Logic grid">
            <span />
            {p.pets.map((pet) => <span key={pet} className="lhead"><img src={img(pet)} alt="" /><small>{pet}</small></span>)}
            {p.kids.map((kid, k) => (
              <div key={kid} className={`lrow ${wrongRows.includes(k) ? "off" : ""}`} style={{ display: "contents" }}>
                <b className="lkid">{kid}</b>
                {p.pets.map((pet, j) => (
                  <button key={pet} className={`lcell ${marks[k][j]}`} onClick={() => tap(k, j)} aria-label={`${kid} and the ${pet}: ${marks[k][j] === "yes" ? "yes" : marks[k][j] === "no" ? "no" : "not marked"}`}>
                    {marks[k][j] === "yes" ? "✓" : marks[k][j] === "no" ? "✗" : ""}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="deck">
        {solved ? (
          <Explain exhibit="logic" situation="The child solved the pet logic grid." prompt="Solved. Which clue did you use first, and why that one?" placeholder="I started with..."
            onSaved={() => {}} done={<NextRoom onClick={() => onDone({ clues, good: checks === 1 })} />} />
        ) : (
          <>
            {wrongRows.length > 0 && <SolLine text={`${wrongRows.map((k) => p.kids[k]).join(" and ")} ${wrongRows.length === 1 ? "doesn't" : "don't"} fit every clue yet. Read the clues about ${wrongRows.length === 1 ? "them" : "those two"} again.`} />}
            <button className="go" disabled={!ready} onClick={check}>{ready ? "Check my answer" : "Give each child one ✓"}</button>
            <Guide exhibit="logic" onClue={() => setClues((c) => c + 1)} situation={`A ${n} by ${n} pet logic grid, ${marks.flat().filter(Boolean).length} boxes marked.`} idle="Cross off what the clues rule out first." />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Space: pack the crate ---------- */
const PIECE_COLORS = ["var(--g-core-deep)", "var(--action)", "var(--good)", "var(--brass-deep)", "oklch(60% 0.15 330)", "var(--teal)", "oklch(62% 0.14 280)", "var(--sauce)"];
function Shape({ cells, color, unit = 22 }: { cells: Cell[]; color: string; unit?: number }) {
  const w = Math.max(...cells.map((c) => c[0])) + 1, h = Math.max(...cells.map((c) => c[1])) + 1;
  return (
    <svg width={w * unit} height={h * unit} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x + 0.05} y={y + 0.05} width=".9" height=".9" rx=".15" fill={color} />)}
    </svg>
  );
}
export function PackCrate({ p, onDone }: { p: CratePuzzle; onDone: (r: Result) => void }) {
  const [shapes, setShapes] = useState<Record<number, Cell[]>>(() => Object.fromEntries(p.pieces.map((pc) => [pc.id, pc.cells])));
  const [placed, setPlaced] = useState<Record<number, Cell[]>>({}); // piece id -> board cells
  const [sel, setSel] = useState<number | null>(p.pieces[0].id);
  const [bumps, setBumps] = useState(0);
  const [clues, setClues] = useState(0);
  const owner = (x: number, y: number) => Object.entries(placed).find(([, cs]) => cs.some((c) => c[0] === x && c[1] === y))?.[0];
  const done = Object.keys(placed).length === p.pieces.length;
  const colorOf = (id: number) => PIECE_COLORS[id % PIECE_COLORS.length];
  function tapCell(x: number, y: number) {
    const o = owner(x, y);
    if (o !== undefined) { const c = { ...placed }; delete c[+o]; setPlaced(c); setSel(+o); return; }
    if (sel === null) return;
    const cs = shapes[sel];
    const [ax, ay] = cs[0];
    const target = cs.map(([cx, cy]) => [cx - ax + x, cy - ay + y] as Cell);
    const fitsIn = target.every(([tx, ty]) => tx >= 0 && ty >= 0 && tx < p.w && ty < p.h && owner(tx, ty) === undefined);
    if (!fitsIn) { setBumps((b) => b + 1); return; }
    const next = { ...placed, [sel]: target };
    setPlaced(next);
    setSel(p.pieces.find((pc) => next[pc.id] === undefined)?.id ?? null);
  }
  const left = p.pieces.filter((pc) => !placed[pc.id]);
  return (
    <>
      <div className="stage terr">
        <Placard title="Pack the crate" line={done ? "Packed tight. Not a single gap." : `Fit every piece in the crate with no gaps. Pick a piece, then tap where its first square goes.${p.rotate ? " You can turn pieces." : ""}`} />
        <div className="plinth enter">
          <div className="crate" style={{ gridTemplateColumns: `repeat(${p.w},minmax(0,1fr))`, aspectRatio: `${p.w}/${p.h}` }}>
            {Array.from({ length: p.w * p.h }, (_, i) => {
              const x = i % p.w, y = Math.floor(i / p.w), o = owner(x, y);
              return <button key={i} className={`slot2 ${o !== undefined ? "full" : ""}`} style={o !== undefined ? { background: colorOf(+o) } : undefined} onClick={() => tapCell(x, y)} aria-label={o !== undefined ? `Filled. Tap to take this piece out` : `Empty square, row ${y + 1} column ${x + 1}`} />;
            })}
          </div>
        </div>
      </div>
      <div className="deck">
        {done ? (
          <Explain exhibit="space" situation={`The child packed a ${p.w} by ${p.h} crate.`} prompt="Packed. Which piece was hardest to place, and how did you find its spot?" placeholder="The hardest one was..."
            onSaved={() => {}} done={<NextRoom onClick={() => onDone({ clues, good: bumps <= 2 })} />} />
        ) : (
          <>
            <div className="tray2" role="radiogroup" aria-label="Pieces left">
              {left.map((pc) => (
                <button key={pc.id} role="radio" aria-checked={sel === pc.id} className={sel === pc.id ? "on" : ""} onClick={() => setSel(pc.id)} aria-label={`Piece of ${pc.cells.length} squares`}>
                  <Shape cells={shapes[pc.id]} color={colorOf(pc.id)} />
                </button>
              ))}
            </div>
            {p.rotate && sel !== null && <button className="go ghost" onClick={() => setShapes({ ...shapes, [sel]: rotateCells(shapes[sel]) })}>Turn this piece</button>}
            {bumps > 0 && <SolLine text="That spot is too small or off the edge. The first square of the piece goes where you tap." />}
            <Guide exhibit="space" onClue={() => setClues((c) => c + 1)} situation={`${Object.keys(placed).length} of ${p.pieces.length} pieces placed.`} idle="Try the oddest-shaped piece first." />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Memory: remember the path ---------- */
export function RememberPath({ p, onDone }: { p: MemoryPuzzle; onDone: (r: Result) => void }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"ready" | "show" | "input" | "result">("ready");
  const [lit, setLit] = useState(-1);
  const [taps, setTaps] = useState<number[]>([]);
  const [score, setScore] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const seq = p.rounds[round];
  const finished = score.length === p.rounds.length;
  useEffect(() => {
    if (phase !== "show") return;
    let i = 0;
    const tick = setInterval(() => {
      if (i < seq.length) { setLit(seq[i]); i++; }
      else { clearInterval(tick); setLit(-1); setPhase("input"); }
    }, 750);
    return () => clearInterval(tick);
  }, [phase, seq]);
  function tap(t: number) {
    if (phase !== "input") return;
    const next = [...taps, t];
    setTaps(next);
    const wrong = next.some((v, i) => v !== seq[i]);
    if (wrong || next.length === seq.length) { setScore([...score, !wrong]); setPhase("result"); }
  }
  return (
    <>
      <div className="stage terr">
        <Placard title="Remember the path" line={finished ? "All three paths done." : phase === "show" ? "Watch the path..." : phase === "input" ? "Now tap the same path, in order." : `Path ${round + 1} of ${p.rounds.length}: ${seq.length} steps. Watch it, then tap it back.`} />
        <div className="plinth enter">
          <div className="pgrid" style={{ gridTemplateColumns: `repeat(${p.size},minmax(0,1fr))` }}>
            {Array.from({ length: p.size * p.size }, (_, t) => {
              const tapped = taps.indexOf(t);
              const bad = phase === "result" && tapped >= 0 && seq[tapped] !== t;
              return <button key={t} className={`ptile ${lit === t ? "lit" : ""} ${tapped >= 0 ? "tapped" : ""} ${bad ? "bad" : ""}`} onClick={() => tap(t)} aria-label={`Tile ${t + 1}`}>{tapped >= 0 ? tapped + 1 : ""}</button>;
            })}
          </div>
        </div>
      </div>
      <div className="deck">
        <div className="flaps" style={{ gridTemplateColumns: `repeat(${p.rounds.length},minmax(0,1fr))` }}>
          {p.rounds.map((r, i) => <div className="flap" key={i}><b>{score[i] === undefined ? "–" : score[i] ? "✓" : "✗"}</b><span>{r.length} steps</span></div>)}
        </div>
        {finished ? (
          <Explain exhibit="memory" situation={`The child repeated ${score.filter(Boolean).length} of ${p.rounds.length} paths.`} prompt={`You got ${score.filter(Boolean).length} of ${p.rounds.length}. What trick helped you remember?`} placeholder="I remembered it by..."
            onSaved={() => {}} done={<NextRoom onClick={() => onDone({ clues, good: score.filter(Boolean).length >= 2 })} />} />
        ) : phase === "ready" ? (
          <button className="go" onClick={() => { setTaps([]); setPhase("show"); }}>Show me path {round + 1}</button>
        ) : phase === "result" ? (
          <>
            <SolLine text={score[score.length - 1] ? "Exactly right." : `Not quite. The path was ${seq.length} steps; you were right for ${taps.findIndex((v, i) => v !== seq[i])} of them.`} />
            <button className="go" onClick={() => { setRound(round + 1); setTaps([]); setPhase("ready"); }}>Next path</button>
          </>
        ) : (
          <Guide exhibit="memory" onClue={() => setClues((c) => c + 1)} situation={`Path ${round + 1}, ${seq.length} steps.`} idle={phase === "show" ? "Watch closely." : "Tap the tiles in the same order."} />
        )}
      </div>
    </>
  );
}

/* ---------- Attention: find them all ---------- */
export function FindThemAll({ p, onDone }: { p: AttentionPuzzle; onDone: (r: Result) => void }) {
  const [found, setFound] = useState<number[]>([]);
  const [misses, setMisses] = useState<number[]>([]);
  const [shy, setShy] = useState(false);
  const [checks, setChecks] = useState(0);
  const [clues, setClues] = useState(0);
  const all = found.length === p.targets && shy === false && checks > 0;
  function tap(i: number) {
    if (all || found.includes(i)) return;
    if (p.items[i].target) setFound([...found, i]);
    else if (!misses.includes(i)) setMisses([...misses, i]);
  }
  return (
    <>
      <div className="stage terr">
        <Placard title="Find them all" line={all ? "You found every one." : p.ask} />
        <div className="plinth enter">
          <div className="field">
            {p.items.map((it, i) => (
              <button key={i} className={`critter ${found.includes(i) ? "got" : ""} ${misses.includes(i) ? "nope" : ""}`} style={{ left: `${it.x * 100}%`, top: `${it.y * 100}%` }} onClick={() => tap(i)} aria-label={`${it.img}${it.flip ? " facing right" : " facing left"}`}>
                <img src={img(it.img)} alt="" style={{ transform: `rotate(${it.rot}deg) scaleX(${it.flip ? -1 : 1})` }} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="deck">
        {all ? (
          <Explain exhibit="attention" situation={`The child found all ${p.targets} with ${misses.length} wrong taps.`} prompt="All found. How did you make sure you didn't miss any?" placeholder="I looked..."
            onSaved={() => {}} done={<NextRoom onClick={() => onDone({ clues, good: misses.length === 0 && checks === 1 })} />} />
        ) : (
          <>
            <div className="ctl">
              <div className="readout"><b>{found.length}</b><span>found{misses.length ? `, ${misses.length} not quite` : ""}</span></div>
              <button className="push" disabled={found.length === 0} onClick={() => { setChecks((c) => c + 1); setShy(found.length < p.targets); }}>I found them all</button>
            </div>
            {shy && <SolLine text="Some are still hiding. Try searching row by row." />}
            {!shy && misses.length > 0 && <SolLine text={`The orange ones don't match. Read it again: ${p.ask.toLowerCase()}`} />}
            {!shy && misses.length === 0 && <Guide exhibit="attention" onClue={() => setClues((c) => c + 1)} situation={`${found.length} found so far.`} idle="Search slowly. Check each one." />}
          </>
        )}
      </div>
    </>
  );
}
