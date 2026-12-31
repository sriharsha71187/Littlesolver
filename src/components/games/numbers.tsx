"use client";
/* eslint-disable @next/next/no-img-element */
// Estimating and number-sense games.
import { useEffect, useMemo, useRef, useState } from "react";
import { COIN_VALUES, fewestCoins, type CoinsP, type FillP, type FlashP, type FrogP, type LineP, type RibbonP, type TargetP, type WallP } from "@/lib/games";
import { rng } from "@/lib/rand";
import { SolLine } from "../parts";
import { Finish, Hint, Marks, pic, Room, Skip, type Done } from "./kit";

const pct = (x: number) => `${Math.round(x * 100)}%`;

/* ---------- Where does it go? (number line) ---------- */
export function LineGame({ p, onDone }: { p: LineP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [pos, setPos] = useState<number | null>(null);
  const [placed, setPlaced] = useState(false);
  const [errs, setErrs] = useState<number[]>([]);
  const [clues, setClues] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const t = p.targets[i];
  const done = errs.length === p.targets.length;
  function tap(e: React.PointerEvent) {
    if (placed || done || !track.current) return;
    const b = track.current.getBoundingClientRect();
    setPos(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)));
  }
  const err = pos === null ? 0 : Math.abs(pos - t / p.max);
  return (
    <Room title="Where does it go?" line={done ? "All three placed." : `Tap the line where ${t} belongs. The ends are 0 and ${p.max}.`}
      deck={done ? (
        <Finish summary={`On average you were ${pct(errs.reduce((a, b) => a + b, 0) / errs.length)} of the line away.`} situation={`Placed numbers on a 0 to ${p.max} line.`}
          prompt="How did you decide where to tap?" good={errs.reduce((a, b) => a + b, 0) / errs.length <= 0.07} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={errs.map((e) => e <= 0.07)} total={p.targets.length} label={(k) => String(p.targets[k])} />
          {placed ? <SolLine text={err <= 0.03 ? "Right on it." : err <= 0.07 ? "Very close." : `The real spot is marked. You were ${pct(err)} of the line away.`} />
            : <Hint situation={`Placing ${t} on a 0 to ${p.max} line.`} idle={pos === null ? "Tap anywhere on the line." : "Happy with it? Place it."} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {placed ? <button className="go grow" onClick={() => { setErrs([...errs, err]); setI(i + 1); setPos(null); setPlaced(false); }}>{i + 1 === p.targets.length ? "Finish" : "Next number"}</button>
              : <button className="go grow" disabled={pos === null} onClick={() => setPlaced(true)}>Place {t}</button>}
          </div>
        </>
      )}>
      <div className="nline" ref={track} onPointerDown={tap}>
        <div className="nl-bar" />
        <span className="nl-end" style={{ left: 0 }}>0</span><span className="nl-end" style={{ left: "100%" }}>{p.max}</span>
        {pos !== null && <i className="nl-pin" style={{ left: pct(pos) }}><b>{t}</b></i>}
        {placed && <i className="nl-true" style={{ left: pct(t / p.max) }} />}
      </div>
    </Room>
  );
}

/* ---------- How long is the ribbon? ---------- */
const U = 22;
export function RibbonGame({ p, onDone }: { p: RibbonP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [val, setVal] = useState("");
  const [shown, setShown] = useState(false);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.rounds.length;
  const R = p.rounds[Math.min(i, p.rounds.length - 1)];
  const a = R.bend ? Math.ceil(R.clips * 0.6) : R.clips, b = R.clips - a;
  const guess = Number(val);
  const ok = Math.abs(guess - R.clips) <= Math.max(1, Math.round(R.clips * 0.15));
  const clipsAlong: [number, number, boolean][] = [];
  for (let k = 0; k < a; k++) clipsAlong.push([20 + k * U, 130, false]);
  for (let k = 0; k < b; k++) clipsAlong.push([20 + a * U, 130 + k * U, true]);
  return (
    <Room title="How long is the ribbon?" line={done ? "Both ribbons measured." : "One paper clip is shown at the top. About how many clips long is the ribbon?"}
      deck={done ? (
        <Finish summary={`You were close on ${marks.filter(Boolean).length} of ${marks.length}.`} situation="Estimated ribbon lengths in paper clips." prompt="What trick did you use to measure without a ruler?"
          good={marks.filter(Boolean).length === marks.length} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} />
          {shown ? <SolLine text={ok ? `Close. It's ${R.clips} clips long.` : `It's ${R.clips} clips long. The clips are laid along it now.`} />
            : <Hint situation={`A ribbon ${R.bend ? "that bends" : "lying straight"}.`} idle="Picture the clip laid along the ribbon, again and again." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {shown ? <button className="go grow" onClick={() => { setMarks([...marks, ok]); setI(i + 1); setVal(""); setShown(false); }}>{i + 1 === p.rounds.length ? "Finish" : "Next ribbon"}</button> : (
              <>
                <input className="numin" type="number" inputMode="numeric" value={val} placeholder="?" onChange={(e) => setVal(e.target.value)} aria-label="How many clips long" />
                <button className="go grow" disabled={!val} onClick={() => setShown(true)}>Measure</button>
              </>
            )}
          </div>
        </>
      )}>
      <svg className="ribbon" viewBox={`0 0 ${Math.max(340, 40 + a * U)} ${R.bend ? 150 + b * U : 170}`} role="img" aria-label="A ribbon and one paper clip">
        <g transform="translate(200 40)"><rect x="0" y="-7" width={U} height="14" rx="7" fill="none" stroke="var(--shade)" strokeWidth="3" /><rect x="4" y="-3" width={U - 8} height="6" rx="3" fill="none" stroke="var(--shade)" strokeWidth="2.5" /></g>
        <text x="200" y="74" className="svg-cap">1 clip</text>
        <path d={`M20 130 H${20 + a * U}${b ? ` V${130 + b * U}` : ""}`} fill="none" stroke="var(--sauce)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        {shown && clipsAlong.map(([x, y, v], k) => <rect key={k} x={v ? x - 6 : x + 1} y={v ? y + 1 : y - 6} width={v ? 12 : U - 2} height={v ? U - 2 : 12} rx="6" fill="none" stroke="var(--ink)" strokeWidth="1.5" opacity=".7" />)}
      </svg>
    </Room>
  );
}

/* ---------- Quick look (dots flash) ---------- */
export function FlashGame({ p, onDone }: { p: FlashP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"ready" | "show" | "input" | "result">("ready");
  const [val, setVal] = useState("");
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.rounds.length;
  const R = p.rounds[Math.min(i, p.rounds.length - 1)];
  const dots = useMemo(() => {
    const r = rng(`flash:${R.seed}`);
    const out: [number, number][] = [];
    if (p.groups) {
      for (let g = 0; out.length < R.n; g++) {
        const cx = 40 + (g % 4) * 75 + r() * 10, cy = 45 + Math.floor(g / 4) * 90 + r() * 10;
        const k = Math.min(5, R.n - out.length);
        const shape: [number, number][] = [[0, 0], [24, 0], [0, 24], [24, 24], [12, 12]];
        for (let j = 0; j < k; j++) out.push([cx + shape[j][0], cy + shape[j][1]]);
      }
      return out;
    }
    for (let guard = 0; out.length < R.n && guard < 9000; guard++) {
      const x = 16 + r() * 288, y = 16 + r() * 168;
      if (out.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > 220)) out.push([x, y]);
    }
    return out;
  }, [R, p.groups]);
  useEffect(() => {
    if (phase !== "show") return;
    const t = setTimeout(() => setPhase("input"), p.ms);
    return () => clearTimeout(t);
  }, [phase, p.ms]);
  const guess = Number(val);
  const ok = Math.abs(guess - R.n) <= Math.max(1, Math.round(R.n * 0.2));
  return (
    <Room title="Quick look" line={done ? "Four looks done." : "The dots appear for a moment. Guess how many you saw."}
      deck={done ? (
        <Finish summary={`Close on ${marks.filter(Boolean).length} of ${marks.length}.`} situation="Estimated flashed dot counts." prompt="How did you guess without counting every dot?"
          good={marks.filter(Boolean).length >= 3} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} label={(k) => `Look ${k + 1}`} />
          {phase === "result" ? <SolLine text={ok ? `Close. There were ${R.n}.` : `There were ${R.n}. Have another look.`} />
            : <Hint situation={`Look ${i + 1}.`} idle={phase === "input" ? "How many do you think?" : "Get ready. No time to count one by one."} onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {phase === "ready" && <button className="go grow" onClick={() => setPhase("show")}>Show me</button>}
            {phase === "show" && <button className="go grow" disabled>Look!</button>}
            {phase === "input" && <><input className="numin" type="number" inputMode="numeric" autoFocus value={val} placeholder="?" onChange={(e) => setVal(e.target.value)} aria-label="How many dots" />
              <button className="go grow" disabled={!val} onClick={() => setPhase("result")}>That many</button></>}
            {phase === "result" && <button className="go grow" onClick={() => { setMarks([...marks, ok]); setI(i + 1); setVal(""); setPhase("ready"); }}>{i + 1 === p.rounds.length ? "Finish" : "Next look"}</button>}
          </div>
        </>
      )}>
      <svg className="flashbox" viewBox="0 0 320 200" role="img" aria-label="A box of dots">
        <rect x="2" y="2" width="316" height="196" rx="16" fill="var(--paper)" />
        {(phase === "show" || phase === "result") && dots.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="7" fill="var(--g-warm-deep)" />)}
        {phase === "ready" && <text x="160" y="106" textAnchor="middle" className="svg-cap">Ready?</text>}
        {phase === "input" && <text x="160" y="106" textAnchor="middle" className="svg-cap">Gone!</text>}
      </svg>
    </Room>
  );
}

/* ---------- Fill the glass ---------- */
const FRAC_WORDS: Record<string, string> = { "1/2": "half", "1/4": "a quarter", "3/4": "three quarters", "1/3": "a third", "2/3": "two thirds", "1/5": "a fifth", "2/5": "two fifths", "3/5": "three fifths", "4/5": "four fifths", "3/8": "three eighths", "5/8": "five eighths", "3/10": "three tenths", "7/10": "seven tenths" };
export function FillGame({ p, onDone }: { p: FillP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [level, setLevel] = useState(0);
  const [shown, setShown] = useState(false);
  const [errs, setErrs] = useState<number[]>([]);
  const [clues, setClues] = useState(0);
  const done = errs.length === p.targets.length;
  const [n, d] = p.targets[Math.min(i, p.targets.length - 1)];
  const goal = n / d;
  const err = Math.abs(level / 100 - goal);
  const word = FRAC_WORDS[`${n}/${d}`] ?? `${n}/${d}`;
  const H = 220, top = 20;
  return (
    <Room title="Fill the glass" line={done ? "Three glasses poured." : `Pour until the glass is ${word} full (${n}/${d}). There are no marks to help.`}
      deck={done ? (
        <Finish summary={`On average you were ${pct(errs.reduce((a, b) => a + b, 0) / errs.length)} away from the line.`} situation="Poured to fractions of a glass." prompt="How did you find the right height with no marks?"
          good={errs.reduce((a, b) => a + b, 0) / errs.length <= 0.06} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={errs.map((e) => e <= 0.06)} total={p.targets.length} label={(k) => `${p.targets[k][0]}/${p.targets[k][1]}`} />
          {shown ? <SolLine text={err <= 0.03 ? "Right on the line." : err <= 0.06 ? "Very close." : `The dashed line shows ${n}/${d}. You were ${pct(err)} away.`} />
            : <Hint situation={`Pouring to ${n}/${d} of the glass.`} idle="Slide to pour. Find half way first." onClue={() => setClues((c) => c + 1)} />}
          {!shown && <input type="range" min={0} max={100} value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="Water level" />}
          <div className="ctl">
            {shown ? <button className="go grow" onClick={() => { setErrs([...errs, err]); setI(i + 1); setLevel(0); setShown(false); }}>{i + 1 === p.targets.length ? "Finish" : "Next glass"}</button>
              : <button className="go grow" disabled={level === 0} onClick={() => setShown(true)}>That&apos;s {word}</button>}
          </div>
        </>
      )}>
      <svg className="glass" viewBox="0 0 200 260" role="img" aria-label={`A glass ${level}% full`}>
        <rect x="50" y={top + H * (1 - level / 100)} width="100" height={H * level / 100} fill="oklch(78% 0.09 230)" />
        <rect x="50" y={top} width="100" height={H} rx="6" fill="none" stroke="var(--ink)" strokeWidth="3" />
        {shown && <line x1="36" x2="164" y1={top + H * (1 - goal)} y2={top + H * (1 - goal)} stroke="var(--action-deep)" strokeWidth="3" strokeDasharray="6 5" />}
      </svg>
    </Room>
  );
}

/* ---------- Make the number ---------- */
type Tok = { tile: number } | { op: string };
export function TargetGame({ p, onDone }: { p: TargetP; onDone: Done }) {
  const [expr, setExpr] = useState<Tok[]>([]);
  const [clues, setClues] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const used = expr.flatMap((t) => ("tile" in t ? [t.tile] : []));
  const wantTile = expr.length === 0 || "op" in expr[expr.length - 1];
  let value: number | null = null;
  for (const t of expr) {
    if ("tile" in t) {
      const v = p.tiles[t.tile];
      const prev = expr[expr.indexOf(t) - 1];
      if (value === null) value = v;
      else if (prev && "op" in prev) value = prev.op === "+" ? value + v : prev.op === "−" ? value - v : prev.op === "×" ? value * v : value / v;
    }
  }
  const hit = value === p.target && !wantTile;
  function addTile(k: number) {
    if (!wantTile || used.includes(k) || hit) return;
    const last = expr[expr.length - 1];
    const v = p.tiles[k];
    if (last && "op" in last && value !== null) {
      if (last.op === "−" && value - v < 0) { setNote("That would go below zero. Try another tile."); return; }
      if (last.op === "÷" && value % v !== 0) { setNote("That doesn't share out evenly. Try another tile."); return; }
    }
    setNote(null);
    setExpr([...expr, { tile: k }]);
  }
  const text = expr.map((t) => ("tile" in t ? p.tiles[t.tile] : t.op)).join(" ");
  if (hit || skipped) return (
    <Room title="Make the number" line={hit ? `You made ${p.target}.` : "On to the next one."} deck={
      <Finish summary={hit ? `${text} = ${p.target}. Nice working.` : "Tricky one. A hint can help next time."} situation={`Made ${p.target} from tiles ${p.tiles.join(", ")}.`} prompt="Tell Sol the steps you used." good={hit} clues={clues} onDone={onDone} />}>
      <div className="tgt"><b>{p.target}</b><span>{text}</span></div>
    </Room>
  );
  return (
    <Room title="Make the number" line={`Use the tiles to make ${p.target}. Work left to right. You don't need every tile.`}
      deck={<>
        {note ? <SolLine text={note} /> : <Hint situation={`Target ${p.target}, tiles ${p.tiles.join(", ")}, so far: ${text || "nothing"}.`} idle={wantTile ? "Tap a tile." : "Now tap a sign, or check your total."} onClue={() => setClues((c) => c + 1)} />}
        <div className="opbar">{p.ops.map((o) => <button key={o} disabled={wantTile} onClick={() => setExpr([...expr, { op: o }])}>{o}</button>)}</div>
        <div className="ctl">
          <button className="go ghost" onClick={() => { setExpr(expr.slice(0, -1)); setNote(null); }} disabled={!expr.length}>Undo</button>
          <button className="go ghost" onClick={() => { setExpr([]); setNote(null); }} disabled={!expr.length}>Clear</button>
          {clues >= 2 && <Skip onClick={() => setSkipped(true)} />}
        </div>
      </>}>
      <div className="tgt"><small>Make</small><b>{p.target}</b><span>{text || " "}{value !== null && !wantTile ? ` = ${value}` : ""}</span></div>
      <div className="tiles">{p.tiles.map((v, k) => <button key={k} className="ntile" disabled={used.includes(k) || !wantTile} onClick={() => addTile(k)}>{v}</button>)}</div>
    </Room>
  );
}

/* ---------- Pay exactly ---------- */
export function CoinsGame({ p, onDone }: { p: CoinsP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [tray, setTray] = useState<number[]>([]);
  const [paid, setPaid] = useState<number[]>([]);
  const [clues, setClues] = useState(0);
  const done = paid.length === p.prices.length;
  const price = p.prices[Math.min(i, p.prices.length - 1)];
  const total = tray.reduce((a, b) => a + b, 0);
  const best = fewestCoins(price);
  const Coin = ({ v }: { v: number }) => <span className={`coin c${v}`}>{v}</span>;
  if (done) return (
    <Room title="Pay exactly" line="Both paid." deck={
      <Finish summary={paid.every((n, k) => n === fewestCoins(p.prices[k])) ? "Exact, and with the fewest coins. Like a shopkeeper." : `Exact both times. The fewest coins would have been ${p.prices.map(fewestCoins).join(" and ")}.`}
        situation={`Paid ${p.prices.join(" and ")} cents.`} prompt="How did you choose your coins?" good clues={clues} onDone={onDone} />}>
      <div className="shopitems">{p.item.map((it) => <img key={it} src={pic(it)} alt="" />)}</div>
    </Room>
  );
  return (
    <Room title="Pay exactly" line={`The ${p.item[i]} costs ${price}¢. Tap coins to pay exactly. No change in this shop.`}
      deck={<>
        <div className="coinbar">{COIN_VALUES.map((v) => <button key={v} onClick={() => setTray([...tray, v])} aria-label={`${v} cent coin`}><Coin v={v} /></button>)}</div>
        {total === price ? <SolLine text={tray.length === best ? `Exactly ${price}¢ with ${tray.length} coins. That's the fewest possible.` : `Exactly ${price}¢ with ${tray.length} coins. Could it be done with fewer?`} />
          : total > price ? <SolLine text={`That's ${total}¢, ${total - price}¢ too much. Tap a coin in the tray to take it back.`} />
          : <Hint situation={`Paying ${price}¢, ${total}¢ in the tray.`} idle={`${price - total}¢ still to pay.`} onClue={() => setClues((c) => c + 1)} />}
        <div className="ctl">
          <button className="go grow" disabled={total !== price} onClick={() => { setPaid([...paid, tray.length]); setI(i + 1); setTray([]); }}>Pay</button>
        </div>
      </>}>
      <div className="shop"><img src={pic(p.item[i])} alt={p.item[i]} /><b>{price}¢</b></div>
      <div className="ctray" aria-label="Coins in the tray">
        {tray.length ? tray.map((v, k) => <button key={k} onClick={() => setTray(tray.filter((_, j) => j !== k))} aria-label={`Take back ${v}`}><Coin v={v} /></button>) : <small>Tray is empty</small>}
        <em>{total}¢</em>
      </div>
    </Room>
  );
}

/* ---------- The number wall ---------- */
export function WallGame({ p, onDone }: { p: WallP; onDone: Done }) {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const keys = p.rows.flatMap((row, y) => row.map((_, x) => `${y}-${x}`)).filter((k) => { const [y, x] = k.split("-").map(Number); return p.hidden[y][x]; });
  function check() {
    const bad = keys.filter((k) => { const [y, x] = k.split("-").map(Number); return Number(vals[k]) !== p.rows[y][x]; });
    setWrong(bad);
    setChecked(checked + 1);
    if (!bad.length) setOver(true);
  }
  return (
    <Room title="The number wall" line="Each brick is the two bricks under it added together. Fill the empty bricks."
      deck={over !== null ? (
        <Finish summary={over ? "Every brick fits. The wall stands." : "Here's the finished wall. Walls get easier with practice."} situation="Filled a number wall." prompt="Which brick did you solve first, and why that one?" good={over && checked <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          {wrong.length ? <SolLine text={`${wrong.length} ${wrong.length === 1 ? "brick doesn't" : "bricks don't"} fit yet. They're marked.`} />
            : <Hint situation={`Number wall with ${keys.length} empty bricks.`} idle="Find an empty brick you can work out right now." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            <button className="go grow" disabled={keys.some((k) => !vals[k])} onClick={check}>Check the wall</button>
            {checked >= 2 && <Skip onClick={() => { setOver(false); setVals(Object.fromEntries(keys.map((k) => { const [y, x] = k.split("-").map(Number); return [k, String(p.rows[y][x])]; }))); }} />}
          </div>
        </>
      )}>
      <div className="wall">
        {[...p.rows].map((row, y) => ({ row, y })).reverse().map(({ row, y }) => (
          <div className="wrow" key={y}>
            {row.map((v, x) => {
              const k = `${y}-${x}`;
              return p.hidden[y][x]
                ? <input key={k} className={`brick in ${wrong.includes(k) ? "bad" : ""}`} type="number" inputMode="numeric" value={vals[k] ?? ""} onChange={(e) => { setVals({ ...vals, [k]: e.target.value }); setWrong(wrong.filter((w) => w !== k)); }} aria-label={`Brick row ${y + 1}`} />
                : <span key={k} className="brick">{v}</span>;
            })}
          </div>
        ))}
      </div>
    </Room>
  );
}

/* ---------- Frog hops ---------- */
export function FrogGame({ p, onDone }: { p: FrogP; onDone: Done }) {
  const [path, setPath] = useState<number[]>([0]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const at = path[path.length - 1];
  const hops = path.length - 1;
  const there = at === p.goal;
  const W = 320, x = (v: number) => 16 + (v / p.end) * (W - 32);
  return (
    <Room title="Frog hops" line={`The frog can hop forward ${p.a} or back ${p.b}. Get it to the lily pad on ${p.goal}.`}
      deck={over ? (
        <Finish summary={hops <= p.best ? `${hops} hops. That's the fewest possible.` : `${hops} hops. It can be done in ${p.best}.`} situation={`Frog +${p.a} or back ${p.b} to ${p.goal}.`} prompt="How did you plan the hops?" good={hops <= p.best + 1} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="readout"><b>{hops}</b><span>{hops === 1 ? "hop" : "hops"} so far</span></div>
          {there ? <SolLine text={`On the lily pad in ${hops} hops.`} /> : <Hint situation={`Frog on ${at}, lily pad on ${p.goal}, ${hops} hops.`} idle="Plan before you hop. Going past and back is allowed." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {there ? <button className="go grow" onClick={() => setOver(true)}>Done</button> : <>
              <button className="go grow" disabled={at + p.a > p.end} onClick={() => setPath([...path, at + p.a])}>Hop +{p.a}</button>
              <button className="go grow" disabled={at - p.b < 0} onClick={() => setPath([...path, at - p.b])}>Back −{p.b}</button>
              <button className="go ghost" disabled={hops === 0} onClick={() => setPath(path.slice(0, -1))}>Undo</button>
            </>}
          </div>
        </>
      )}>
      <svg className="frogline" viewBox={`0 0 ${W} 120`} role="img" aria-label={`Frog on ${at}`}>
        <line x1="16" x2={W - 16} y1="90" y2="90" stroke="var(--ink)" strokeWidth="2.5" />
        {Array.from({ length: p.end + 1 }, (_, v) => <g key={v}><line x1={x(v)} x2={x(v)} y1="84" y2="96" stroke="var(--ink)" strokeWidth="1.5" />{(p.end <= 20 || v % 5 === 0) && <text x={x(v)} y="113" textAnchor="middle" className="svg-tick">{v}</text>}</g>)}
        <ellipse cx={x(p.goal)} cy="90" rx="13" ry="6" fill="var(--good)" />
        {path.slice(1).map((v, k) => { const u = path[k]; return <path key={k} d={`M${x(u)} 84 Q${(x(u) + x(v)) / 2} ${60 - Math.abs(x(v) - x(u)) / 4} ${x(v)} 84`} fill="none" stroke="var(--g-core-deep)" strokeWidth="1.5" strokeDasharray="3 3" />; })}
        <image href="/exhibits/frog.webp" x={x(at) - 16} y="50" width="32" height="32" />
      </svg>
    </Room>
  );
}
