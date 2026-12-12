"use client";
/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from "react";
import { rng, type AiPuzzle, type BalancePuzzle, type FactPuzzle, type Lane, type SharesPuzzle, type SorterPuzzle, type WarmPuzzle, type WorldPuzzle } from "@/lib/daily";
import { Explain, Guide, NAMES, Placard, SolLine } from "./parts";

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
              onSaved={() => {}} done={<button className="go" onClick={() => onDone({ guess, off, good: close, clues })}>Next gallery</button>} />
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
              onSaved={setIdea} done={<button className="go" onClick={() => onDone({ clues, good: true, idea })}>Next gallery</button>} />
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
              onSaved={setIdea} done={<button className="go" onClick={() => onDone({ clues, good: true, idea })}>Next gallery</button>} />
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

/* ---------- Gallery 3: lab wing ---------- */
export function LabPick({ world, ai, onPick }: { world: WorldPuzzle; ai: AiPuzzle; onPick: (w: "world" | "ai") => void }) {
  const aiObj = ai.kind === "sorter" ? ai.bImg : "robot";
  return (
    <>
      <div className="stage terr">
        <Placard no="Gallery 3" title="Pick a door" line="No points in here. Just finding out." />
        <div className="doors enter" style={{ marginBottom: 18 }}>
          <button className="door" onClick={() => onPick("world")}><div className="arch"><img src={img(world.object)} alt="" /><span className="tag2">World wing</span></div><b>{world.door}</b><span>{world.doorLine}</span></button>
          <button className="door" onClick={() => onPick("ai")}><div className="arch"><img src={img(aiObj)} alt="" /><span className="tag2">AI wing</span></div><b>{ai.kind === "sorter" ? "Teach the sorter" : "Check the chatbot"}</b><span>{ai.kind === "sorter" ? "It's very sure. Is it right?" : "It sounds smart. Is it right?"}</span></button>
        </div>
      </div>
      <div className="deck"><SolLine text="Pick the one you're curious about. Tomorrow both doors change." quiet /></div>
    </>
  );
}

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
            onSaved={() => {}} done={<button className="go" onClick={() => onDone({ clues, good: order[0] === winner.id })}>Leave the lab</button>} />
        ) : ranked ? <button className="go ghost" onClick={() => { setOrder([]); setT(0); }}>Change my order</button>
          : <Guide exhibit="world" onClue={() => setClues((c) => c + 1)} situation={`The child has ranked ${order.length} of ${n}.`} idle="Make your prediction first." />}
      </div>
    </>
  );
}

export function AiSorter({ p, onDone }: { p: SorterPuzzle; onDone: (r: Result) => void }) {
  const slips = p.items.map((it, i) => (it.says !== it.truth ? i : -1)).filter((i) => i >= 0);
  const [caught, setCaught] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const [fed, setFed] = useState(0);
  const [trained, setTrained] = useState(false);
  const [clues, setClues] = useState(0);
  const allCaught = caught.length === slips.length;
  const cols = p.items.length;
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 3" title={trained ? "Test it again" : allCaught ? "Teach it" : "Spot the slip"}
          line={trained ? "Your examples changed its answers." : allCaught ? "Give it more examples to learn from." : `The sorter is wrong ${slips.length === 1 ? "once" : "twice"}. Tap ${slips.length === 1 ? "it" : "them"}.`} />
        <div className="plinth enter"><div className="belt"><div className="items" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))` }}>
          {p.items.map((it, i) => {
            const isSlip = slips.includes(i);
            const label = trained && isSlip ? it.truth : it.says;
            const pct = trained && isSlip ? p.fixedPct : it.pct;
            return (
              <button key={i} className={`item ${caught.includes(i) && !trained ? "slip" : ""} ${trained && isSlip ? "fixed" : ""}`} aria-label={`Sorter says ${label}, ${pct} percent sure`}
                onClick={() => { if (allCaught || trained) return; if (isSlip) { if (!caught.includes(i)) setCaught([...caught, i]); } else setMiss((m) => m + 1); }}>
                <span className="tag3">{label}<small>{pct}%</small></span>
                <img className={it.tint ? "red" : ""} src={img(it.img)} alt="" style={{ width: cols > 3 ? 62 : 78, height: cols > 3 ? 62 : 78 }} />
              </button>
            );
          })}
        </div></div></div>
      </div>
      <div className="deck">
        {trained ? (
          <><SolLine text="Very sure, and still wrong. Sure is not the same as right." /><button className="go" onClick={() => onDone({ clues, good: miss === 0 })}>Leave the lab</button></>
        ) : allCaught ? (
          <>
            <div className="bins"><div className="bin"><b>{p.examples[0]}</b><span>{p.a} examples</span></div><div className="bin"><b>{p.examples[1] + fed}</b><span>{p.b} examples</span></div></div>
            <div className="feed">{[0, 1, 2].map((i) => (
              <button key={i} disabled={fed > i} onClick={() => setFed((f) => Math.min(3, f + 1))} aria-label={`Add a ${p.b} example`}>
                <img src={img(p.bImg)} alt="" className={i === 1 ? "red" : ""} />
              </button>
            ))}</div>
            <button className="go" disabled={fed < 3} onClick={() => setTrained(true)}>Retrain the sorter</button>
          </>
        ) : miss > 0 && caught.length === 0 ? <SolLine text="That one looks right. Look for a label that doesn't match." />
          : <Guide exhibit="ai" onClue={() => setClues((c) => c + 1)} situation={`The child has found ${caught.length} of ${slips.length} wrong labels.`} idle="Find it yourself first." />}
      </div>
    </>
  );
}

export function FactCheck({ p, onDone }: { p: FactPuzzle; onDone: (r: Result) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [fix, setFix] = useState(0);
  const [fixed, setFixed] = useState(false);
  const [clues, setClues] = useState(0);
  const wrong = p.claims.findIndex((c) => !c.ok);
  const w = p.claims[wrong];
  return (
    <>
      <div className="stage terr top">
        <Placard no="Exhibit 3" title="Check the chatbot" line={fixed ? "You fixed it. Now it knows." : picked === wrong ? "What is the right number?" : "It sounds sure about everything. One is wrong. Tap it."} />
        <div className="chat enter">
          <div className="bot"><img src={img("robot")} alt="" /><b>HelperBot</b><small>Always 100% sure</small></div>
          {p.claims.map((c, i) => (
            <button key={i} className={`bubble ${i === picked ? "picked" : ""} ${fixed && i === wrong ? "fixed" : ""}`} onClick={() => { if (picked === wrong) return; if (i === wrong) setPicked(i); else setMisses((m) => m + 1); }}>
              {fixed && i === wrong ? c.text.replace(/\d+/, String(w.right)) : c.text}
            </button>
          ))}
        </div>
      </div>
      <div className="deck">
        {fixed ? (
          <Explain exhibit="ai" situation="The child found and fixed the chatbot's wrong fact." prompt="How did you know that one was wrong?" placeholder="I know because..."
            onSaved={() => {}} done={<button className="go" onClick={() => onDone({ clues, good: misses === 0 })}>Leave the lab</button>} />
        ) : picked === wrong ? (
          <>
            <div className="ctl">
              <input className="numin" type="number" inputMode="numeric" min={0} value={fix || ""} placeholder="?" onChange={(e) => setFix(Math.max(0, Math.floor(+e.target.value || 0)))} aria-label={`The right number of ${w.unit}`} />
              <span className="unit">{w.unit}</span>
            </div>
            {fix > 0 && fix !== w.right && <SolLine text={fix < (w.right ?? 0) ? "Hmm, check again. Is it more?" : "Hmm, check again. Is it fewer?"} />}
            <button className="go" disabled={fix !== w.right} onClick={() => setFixed(true)}>Correct the chatbot</button>
            <Guide exhibit="ai" onClue={() => setClues((c) => c + 1)} situation="The child found the wrong claim and is choosing the right number." idle="Picture the real thing. Press me if you're stuck." />
          </>
        ) : misses > 0 ? <SolLine text="That one is true. Which one would you double-check?" />
          : <Guide exhibit="ai" onClue={() => setClues((c) => c + 1)} situation="Three chatbot claims on screen; one is wrong." idle="Read them all first." />}
      </div>
    </>
  );
}
