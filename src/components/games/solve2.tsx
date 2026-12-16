"use client";
/* eslint-disable @next/next/no-img-element */
// More Problem solving screens. Every answer is built on screen: rank, seat, pour, row, plan, paint,
// pick rides, walk a route, hand out money, slide dishes on a timeline, buy tickets, search a map.
import { useMemo, useState } from "react";
import {
  cash, clubsProblem, dinnerStart, laundryEnd, lemonProfit, lostBroken, ovenOn, ridesBest, routeTime, seatsProblem, ticketsBest, ticketsCost, ticketsCover, waterProblem,
  type BillP, type ClubsP, type DinnerP, type JugsP, type LaundryP, type LemonP, type LostP, type MapP, type PaintP, type RidesP, type RiverP, type SeatsP, type TicketBuy, type TicketsP, type WaterP,
} from "@/lib/solve2";
import { hm } from "@/lib/problems";
import { SolLine } from "../parts";
import { Finish, Hint, pic, Room, type Done } from "./kit";
import { Facts, useClues } from "./solve";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export function useCheck() {
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  return { say, setSay, tries, tried: () => setTries((t) => t + 1), ok, setOk, clues, clue };
}

/* ---------- Lemonade stand ---------- */
export function LemonadeGame({ p, onDone }: { p: LemonP; onDone: Done }) {
  const c = useCheck();
  const [order, setOrder] = useState<number[]>([]);
  const profits = p.rows.map((_, i) => lemonProfit(p, i));
  const right = [...profits.keys()].sort((a, b) => profits[b] - profits[a]);
  function check() {
    c.tried();
    if (order.length < p.rows.length) return c.setSay("Rank every price.");
    const k = order.findIndex((i, j) => i !== right[j]);
    if (k < 0) return c.setOk(true);
    c.setSay(k === 0 ? "That's not the price that makes the most. Work out the money for each row." : `Your number ${k + 1} isn't right. Check the money for ${cash(p.rows[order[k]].price)} again.`);
  }
  return (
    <Room top title="Lemonade stand" line={`A higher price sells fewer cups.${p.cost ? ` Each cup costs ${cash(p.cost)} to make.` : ""}${p.fee ? ` The stall costs ${cash(p.fee)} for the day.` : ""} Tap the prices from the one that makes the most money to the least.`}
      deck={c.ok ? (
        <Finish summary={`Best price: ${cash(p.rows[right[0]].price)}, making ${cash(profits[right[0]])}. ${p.rows.map((r, i) => `${cash(r.price)}: ${cash(profits[i])}`).join(", ")}.`} situation="Ranked lemonade prices by money made." prompt="Why doesn't the highest price make the most money?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Rows ${p.rows.map((r) => `${cash(r.price)}:${r.sold}`).join(", ")}; cost ${p.cost}; fee ${p.fee}.`} idle="Money made = cups sold times what each cup earns." onClue={c.clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => { setOrder([]); c.setSay(""); }} disabled={!order.length}>Start again</button><button className="go grow" onClick={check} disabled={!order.length}>Check my ranking</button></div>
        </>
      )}>
      <ul className="rl-tasks">
        {p.rows.map((r, i) => {
          const k = order.indexOf(i);
          return (
            <li key={r.price}><button className={k >= 0 ? "on" : ""} aria-pressed={k >= 0} onClick={() => { setOrder((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i])); c.setSay(""); }}>
              <b className="n">{k >= 0 ? k + 1 : ""}</b><img src={pic("lemon")} alt="" /><span><b>{cash(r.price)} a cup</b>{r.sold} cups sold</span>
            </button></li>
          );
        })}
      </ul>
    </Room>
  );
}

/* ---------- Seat the guests ---------- */
export function SeatsGame({ p, onDone }: { p: SeatsP; onDone: Done }) {
  const c = useCheck();
  const [at, setAt] = useState<(number | null)[]>(p.kids.map(() => null));
  const tap = (i: number) => { setAt((a) => a.map((t, j) => (j === i ? (t === null ? 0 : t + 1 >= p.tables ? null : t + 1) : t))); c.setSay(""); };
  function check() { c.tried(); const bad = seatsProblem(p, at); if (bad) c.setSay(bad); else c.setOk(true); }
  return (
    <Room top title="Seat the guests" line={`${p.tables} tables, ${p.cap} seats at each. Tap a guest to move them to a table. Follow every note.`}
      deck={c.ok ? (
        <Finish summary="Everyone is seated and every note is followed." situation="Seated party guests with clues." prompt="Which note did you deal with first, and why?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <ul className="ms-notes">{p.together.map(([a, b]) => <li key={`t${a}${b}`}>{p.kids[a]} and {p.kids[b]} want to sit together.</li>)}{p.apart.map(([a, b]) => <li key={`a${a}${b}`}>{p.kids[a]} and {p.kids[b]} must sit apart.</li>)}</ul>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Seating ${at.map((t, i) => `${p.kids[i]}:${t === null ? "-" : t + 1}`).join(" ")}.`} idle="Pairs that sit together can be treated as one." onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check the seats</button></div>
        </>
      )}>
      <Facts items={Array.from({ length: p.tables }, (_, t) => [`Table ${t + 1}`, `${at.filter((x) => x === t).length} of ${p.cap}`] as [string, string])} />
      <ul className="rl-chores">
        {p.kids.map((k, i) => (
          <li key={k}><button onClick={() => tap(i)} className={at[i] === null ? "" : `k${at[i]}`} aria-label={`${k}${at[i] === null ? "" : `, table ${at[i]! + 1}`}`}>
            <img src={pic("teddy-bear")} alt="" /><span><b>{k}</b>guest</span><em>{at[i] === null ? "Tap to seat" : `Table ${at[i]! + 1}`}</em>
          </button></li>
        ))}
      </ul>
    </Room>
  );
}

/* ---------- Club timetable ---------- */
export function ClubsGame({ p, onDone }: { p: ClubsP; onDone: Done }) {
  const c = useCheck();
  const [day, setDay] = useState<(number | null)[]>(p.clubs.map(() => null));
  const tap = (i: number) => { setDay((a) => a.map((t, j) => (j === i ? (t === null ? 0 : t + 1 >= p.days.length ? null : t + 1) : t))); c.setSay(""); };
  function check() { c.tried(); const bad = clubsProblem(p, day); if (bad) c.setSay(bad); else c.setOk(true); }
  return (
    <Room top title="Club timetable" line={`Give each club a day: ${p.days.join(", ")}. Nobody can be at two clubs on the same day.${p.fixed ? ` ${p.clubs[p.fixed.club].name} can only be on ${p.days[p.fixed.day]}.` : ""}`}
      deck={c.ok ? (
        <Finish summary="A timetable with no clashes." situation="Made a club timetable with no clashes." prompt="How did you know which clubs could share a day?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <ul className="ms-notes">{p.kids.map((k) => <li key={k.name}>{k.name}: {k.in.map((i) => p.clubs[i].name).join(" and ")}</li>)}</ul>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Days ${day.map((d, i) => `${p.clubs[i].name}:${d === null ? "-" : p.days[d]}`).join(" ")}.`} idle="Two clubs that share a child need different days." onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check the timetable</button></div>
        </>
      )}>
      <ul className="rl-chores">
        {p.clubs.map((k, i) => (
          <li key={k.name}><button onClick={() => tap(i)} className={day[i] === null ? "" : `k${day[i]}`} aria-label={`${k.name}${day[i] === null ? "" : `, ${p.days[day[i]!]}`}`}>
            <img src={pic(k.img)} alt="" /><span><b>{k.name}</b>club</span><em>{day[i] === null ? "Tap for a day" : p.days[day[i]!]}</em>
          </button></li>
        ))}
      </ul>
    </Room>
  );
}

/* ---------- Exactly right (two jugs) ---------- */
function Jug({ cap, has, max }: { cap: number; has: number; max: number }) {
  return (
    <div className="ms-jug" style={{ height: `${40 + (cap / max) * 110}px` }} aria-label={`${cap} litre jug with ${has} litres`}>
      <i style={{ height: `${(has / cap) * 100}%` }} /><b>{has} L</b><small>{cap} L jug</small>
    </div>
  );
}
export function JugsGame({ p, onDone }: { p: JugsP; onDone: Done }) {
  const c = useCheck();
  const [v, setV] = useState<[number, number]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const won = v[0] === p.target || v[1] === p.target;
  const act = (n: [number, number]) => { if (won) return; setV(n); setMoves((m) => m + 1); };
  const [a, b] = v;
  const ab = Math.min(a, p.b - b), ba = Math.min(b, p.a - a);
  return (
    <Room top title="Exactly right" line={`You need exactly ${p.target} litres of ${p.what}. You have a ${p.a} L jug and a ${p.b} L jug with no marks, and a tap.`}
      deck={c.ok ? (
        <Finish summary={`${p.target} litres in ${plural(moves, "move")}. The fewest possible is ${p.best}.`} situation={`Measured ${p.target} L with ${p.a} L and ${p.b} L jugs.`} prompt="Which move was the clever one?" good={moves <= p.best + 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Moves", String(moves)], ["Need", `${p.target} L`]]} />
          {won ? <SolLine text={`Exactly ${p.target} litres.`} /> : <Hint situation={`Jugs ${a}/${p.a} and ${b}/${p.b}, ${moves} moves.`} idle="Pouring until one jug is full leaves an exact amount behind." onClue={c.clue} />}
          <div className="ms-acts">
            <button className="go ghost" disabled={won || a === p.a} onClick={() => act([p.a, b])}>Fill {p.a} L</button>
            <button className="go ghost" disabled={won || b === p.b} onClick={() => act([a, p.b])}>Fill {p.b} L</button>
            <button className="go ghost" disabled={won || !a} onClick={() => act([0, b])}>Empty {p.a} L</button>
            <button className="go ghost" disabled={won || !b} onClick={() => act([a, 0])}>Empty {p.b} L</button>
            <button className="go ghost" disabled={won || !ab} onClick={() => act([a - ab, b + ab])}>Pour {p.a} L into {p.b} L</button>
            <button className="go ghost" disabled={won || !ba} onClick={() => act([a + ba, b - ba])}>Pour {p.b} L into {p.a} L</button>
          </div>
          <div className="ctl two"><button className="go ghost" onClick={() => { setV([0, 0]); setMoves(0); }} disabled={won || !moves}>Start again</button><button className="go grow" disabled={!won} onClick={() => c.setOk(true)}>Done</button></div>
        </>
      )}>
      <div className="ms-jugs"><Jug cap={p.a} has={a} max={p.b} /><Jug cap={p.b} has={b} max={p.b} /></div>
    </Room>
  );
}

/* ---------- Across the river ---------- */
export function RiverGame({ p, onDone }: { p: RiverP; onDone: Done }) {
  const c = useCheck();
  const [far, setFar] = useState<boolean[]>(p.items.map(() => false));
  const [me, setMe] = useState(false); // false: start bank
  const [boat, setBoat] = useState<number[]>([]);
  const [trips, setTrips] = useState(0);
  const [past, setPast] = useState<{ far: boolean[]; me: boolean }[]>([]);
  const done = far.every(Boolean) && !boat.length;
  const name = (i: number) => p.items[i].name.toLowerCase();
  const rules = p.conflicts.map(([x, y]) => `the ${name(x)} alone with the ${name(y)}`).join(", or ");
  function load(i: number) {
    c.setSay("");
    if (boat.includes(i)) return setBoat(boat.filter((x) => x !== i));
    if (far[i] !== me) return;
    if (boat.length >= p.cap) return c.setSay(`The boat only holds you and ${p.cap === 1 ? "one thing" : "two things"}.`);
    setBoat([...boat, i]);
  }
  function row() {
    const left = p.items.map((_, i) => i).filter((i) => far[i] === me && !boat.includes(i));
    const bad = p.conflicts.find(([x, y]) => left.includes(x) && left.includes(y));
    if (bad) {
      c.tried();
      const how = boat.length ? `with the ${boat.map(name).join(" and the ")}` : "alone";
      return c.setSay(`Wait! If you row across ${how}, the ${name(bad[0])} is left alone with the ${name(bad[1])}, and ${bad[2]}. Take a different one in the boat.`);
    }
    setPast([...past, { far, me }]);
    setFar(far.map((f, i) => (boat.includes(i) ? !me : f)));
    setBoat([]); setMe(!me); setTrips((t) => t + 1); c.setSay("");
  }
  function undo() {
    const last = past[past.length - 1];
    if (!last) return;
    setPast(past.slice(0, -1)); setFar(last.far); setMe(last.me); setBoat([]); setTrips((t) => t - 1); c.setSay("");
  }
  const bank = (side: boolean) => p.items.map((it, i) => ({ it, i })).filter(({ i }) => far[i] === side && !boat.includes(i));
  return (
    <Room top title="Across the river" line={`Get everything across. The boat holds you and ${p.cap === 1 ? "one thing" : "two things"}. Never leave ${rules}. Tap things to load them, then row.`}
      deck={c.ok ? (
        <Finish summary={`Everyone across in ${plural(trips, "crossing")}. The fewest is ${p.best}.`} situation="Solved a river crossing puzzle." prompt="When did you have to bring something back, and why?" good={trips <= p.best + 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Crossings", String(trips)], ["You are", me ? "on the far side" : "on the near side"]]} />
          {done ? <SolLine text="Everyone is safely across." /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`Far side: ${p.items.filter((_, i) => far[i]).map((x) => x.name).join(", ") || "nothing"}; you are ${me ? "far" : "near"}; boat: ${boat.map((i) => p.items[i].name).join(", ")}.`} idle="You can bring something back with you." onClue={c.clue} />}
          <div className={`ctl ${!done && past.length ? "two" : ""}`}>{done ? <button className="go grow" onClick={() => c.setOk(true)}>Done</button> : <>{past.length > 0 && <button className="go ghost" onClick={undo}>Undo</button>}<button className="go grow" onClick={row}>Row {me ? "back" : "across"}{boat.length ? ` with ${boat.map((i) => p.items[i].name).join(" and ")}` : " alone"}</button></>}</div>
        </>
      )}>
      <div className="ms-river">
        {[false, true].map((side) => (
          <div key={String(side)} className={`ms-bank ${me === side ? "here" : ""}`}>
            <b>{side ? "Far side" : "Near side"}</b>
            {bank(side).map(({ it, i }) => <button key={it.name} onClick={() => load(i)} disabled={me !== side}><img src={pic(it.img)} alt="" />{it.name}</button>)}
            {me === side && boat.length > 0 && <div className="ms-boat">{boat.map((i) => <button key={i} onClick={() => load(i)}><img src={pic(p.items[i].img)} alt="" />{p.items[i].name}</button>)}<small>in the boat</small></div>}
          </div>
        ))}
      </div>
    </Room>
  );
}

/* ---------- Holiday watering ---------- */
export function WaterGame({ p, onDone }: { p: WaterP; onDone: Done }) {
  const c = useCheck();
  const [vis, setVis] = useState<number[]>([]);
  function check() {
    c.tried();
    const bad = waterProblem(p, vis);
    if (bad) return c.setSay(bad);
    if (vis.length > p.best) return c.setSay(`It works with ${plural(vis.length, "visit")}. Can you do it with fewer? Your neighbour would be glad.`);
    c.setOk(true);
  }
  return (
    <Room top title="Holiday watering" line={`You water everything the day you leave and the day you're back (after day ${p.days}). Tap the days your neighbour should come. Fewest visits wins.`}
      deck={c.ok ? (
        <Finish summary={`Every plant survives with ${plural(vis.length, "visit")}.`} situation="Planned the fewest watering visits." prompt="Why did only one plant really matter?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <ul className="ms-notes">{p.plants.map((x) => <li key={x.name}><img src={pic(x.img)} alt="" />{x.name}: water at least every {plural(x.every, "day")}</li>)}</ul>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Visits on days ${vis.join(",")}; busy ${p.busy.join(",")}.`} idle="Which plant gets thirsty first?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check the plan</button></div>
        </>
      )}>
      <div className="ms-cal">
        <span className="ms-day fixed">You water<small>day 0</small></span>
        {Array.from({ length: p.days }, (_, i) => i + 1).map((d) => {
          const busy = p.busy.includes(d), on = vis.includes(d);
          return <button key={d} className={`ms-day ${on ? "on" : ""} ${busy ? "busy" : ""}`} disabled={busy} aria-pressed={on} onClick={() => { setVis((v) => (v.includes(d) ? v.filter((x) => x !== d) : [...v, d])); c.setSay(""); }}>Day {d}<small>{busy ? "busy" : on ? "visit" : ""}</small></button>;
        })}
        <span className="ms-day fixed">You&apos;re back<small>day {p.days + 1}</small></span>
      </div>
    </Room>
  );
}

/* ---------- Paint the room ---------- */
export function PaintGame({ p, onDone }: { p: PaintP; onDone: Done }) {
  const c = useCheck();
  const [painted, setPainted] = useState<Set<string>>(new Set());
  const [tins, setTins] = useState(0);
  const [stage, setStage] = useState<"paint" | "buy">("paint");
  const cells = p.walls.flatMap((wl, k) => Array.from({ length: wl.w * wl.h }, (_, i) => ({ k, x: i % wl.w, y: Math.floor(i / wl.w), hole: k === 0 && p.holeCells.some(([hx, hy]) => hx === i % wl.w && hy === Math.floor(i / wl.w)) })));
  const paintable = cells.filter((x) => !x.hole).length;
  function nextStage() { if (painted.size < paintable) return c.setSay("Some of the wall is still bare."); c.setSay(""); setStage("buy"); }
  function check() {
    c.tried();
    if (tins * p.cover < p.area) return c.setSay(`${plural(tins, "tin")} covers ${tins * p.cover} m². You need to cover ${p.coats > 1 ? `${paintable} m², twice` : `${p.area} m²`}.`);
    if (tins > p.tins) return c.setSay("That's enough paint, but one tin would be left over unopened. Could you buy fewer?");
    c.setOk(true);
  }
  return (
    <Room top title="Paint the room" line={stage === "paint" ? `Tap every square metre of wall you'll paint${p.holes.length ? ` (not the ${p.holes[0].name})` : ""}.` : `Each tin covers ${p.cover} m².${p.coats > 1 ? " You're doing two coats." : ""} Put the right number of tins in the trolley.`}
      deck={c.ok ? (
        <Finish summary={`${p.area} m² of painting needs ${plural(p.tins, "tin")}${p.area % p.cover ? ", with a little left over" : ""}.`} situation="Worked out wall area and tins of paint." prompt="Why do you round up for paint?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {stage === "buy" && <div className="ms-trolley" aria-label={`${tins} tins in the trolley`}>{Array.from({ length: tins }, (_, i) => <img key={i} src={pic("crayon")} alt="" />)}{!tins && <small>Trolley is empty</small>}</div>}
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Walls ${p.walls.map((w) => `${w.w}x${w.h}`).join(" + ")}${p.holes.length ? ` minus ${p.holes[0].name} ${p.holes[0].w}x${p.holes[0].h}` : ""}, coats ${p.coats}, tin covers ${p.cover}.`} idle={stage === "paint" ? "Every square is one square metre." : "Part of a tin still means buying a whole one."} onClue={c.clue} />}
          {stage === "paint" ? <div className="ctl"><button className="go grow" onClick={nextStage}>Off to the shop</button></div>
            : <div className="ctl two"><button className="go ghost" onClick={() => { setTins(Math.max(0, tins - 1)); c.setSay(""); }} disabled={!tins}>Take a tin out</button><button className="go ghost" onClick={() => { setTins(tins + 1); c.setSay(""); }}>Add a tin</button><button className="go grow" onClick={check} disabled={!tins}>Pay</button></div>}
        </>
      )}>
      <div className="ms-walls">
        {p.walls.map((wl, k) => (
          <div key={k} className="ms-wall" style={{ gridTemplateColumns: `repeat(${wl.w}, 1fr)` }} aria-label={`Wall ${k + 1}`}>
            {cells.filter((x) => x.k === k).map((x) => {
              const id = `${k}:${x.x}:${x.y}`;
              return x.hole ? <i key={id} className="hole" aria-hidden /> : <button key={id} className={painted.has(id) ? "on" : ""} disabled={stage !== "paint"} aria-label="square metre" aria-pressed={painted.has(id)} onClick={() => { setPainted((was) => { const s = new Set(was); if (s.has(id)) s.delete(id); else s.add(id); return s; }); c.setSay(""); }} />;
            })}
          </div>
        ))}
      </div>
      {p.holes.length > 0 && <small className="ms-cap">The grey part is the {p.holes[0].name}.</small>}
    </Room>
  );
}

/* ---------- Theme park day ---------- */
export function RidesGame({ p, onDone }: { p: RidesP; onDone: Done }) {
  const c = useCheck();
  const [on, setOn] = useState<number[]>([]);
  const used = on.reduce((s, i) => s + p.rides[i].min, 0), stars = on.reduce((s, i) => s + p.rides[i].stars, 0);
  const best = useMemo(() => ridesBest(p), [p]);
  function check() {
    c.tried();
    if (used > p.time) return c.setSay(`That takes ${used} minutes, but the park closes in ${p.time}.`);
    if (stars < p.need) return c.setSay(`${stars} stars. You can fit in more fun: try swapping a long ride for shorter ones.`);
    c.setOk(true);
  }
  return (
    <Room top title="Theme park day" line={`The park closes in ${p.time} minutes. Each ride shows its wait-and-ride time and how many fun stars it's worth. Pick rides to get at least ${p.need} stars.`}
      deck={c.ok ? (
        <Finish summary={`${stars} stars in ${used} minutes.${stars === best ? " That's the most possible!" : ` The best possible was ${best}.`}`} situation="Planned a theme park day in limited time." prompt="Did you pick the rides with the most stars? Why or why not?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Time used", `${used} of ${p.time} min`], ["Stars", String(stars)]]} />
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Picked ${on.map((i) => p.rides[i].name).join(", ")}: ${used} min, ${stars} stars.`} idle="Compare stars for the minutes they cost." onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={!on.length}>That&apos;s my day</button></div>
        </>
      )}>
      <div className="rl-items">{p.rides.map((x, i) => <button key={x.name} className={on.includes(i) ? "on" : ""} aria-pressed={on.includes(i)} onClick={() => { setOn((o) => (o.includes(i) ? o.filter((y) => y !== i) : [...o, i])); c.setSay(""); }}><img src={pic(x.img)} alt="" /><b>{x.name}</b><span>{x.min} min · {"★".repeat(x.stars)}</span></button>)}</div>
    </Room>
  );
}

/* ---------- Shortest way ---------- */
export function MapGame({ p, onDone }: { p: MapP; onDone: Done }) {
  const c = useCheck();
  const [path, setPath] = useState<number[]>([p.from]);
  const last = path[path.length - 1];
  const road = (a: number, b: number) => p.roads.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const t = routeTime(p, path);
  function tap(i: number) {
    c.setSay("");
    if (i === last && path.length > 1) return setPath(path.slice(0, -1));
    if (!road(last, i)) return c.setSay("There's no road straight there from where you are.");
    setPath([...path, i]);
  }
  function check() {
    c.tried();
    if (last !== p.to) return c.setSay("Your route has to end at School.");
    if (p.via !== null && !path.includes(p.via)) return c.setSay(`You need to stop at the ${p.places[p.via].name} on the way.`);
    if (t > p.best) return c.setSay(`That takes ${t} minutes. There's a faster way.`);
    c.setOk(true);
  }
  const X = (x: number) => 44 + x * 116, Y = (y: number) => 30 + y * 124;
  return (
    <Room top title="Shortest way" line={`Walk from Home to School${p.via !== null ? `, stopping at the ${p.places[p.via].name}` : ""}, as fast as you can. The numbers are minutes. Tap places to walk there; tap the last one again to go back.`}
      deck={c.ok ? (
        <Finish summary={`${t} minutes: the fastest way.`} situation="Found the shortest route on a map." prompt="How did you know there wasn't a faster way?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Route", path.map((i) => p.places[i].name).join(" → ")], ["Time", `${t} min`]]} />
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Route ${path.map((i) => p.places[i].name).join(">")} ${t} min.`} idle="Fewest roads isn't always fastest. Add up the minutes." onClue={c.clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => { setPath([p.from]); c.setSay(""); }} disabled={path.length < 2}>Start again</button><button className="go grow" onClick={check} disabled={path.length < 2}>Walk it</button></div>
        </>
      )}>
      <svg className="ms-map" viewBox="0 0 320 320" role="group" aria-label="Town map">
        {p.roads.map(([a, b, w]) => {
          const A = p.places[a], B = p.places[b];
          const on = path.some((v, k) => k > 0 && ((path[k - 1] === a && v === b) || (path[k - 1] === b && v === a)));
          return <g key={`${a}-${b}`}><line x1={X(A.x)} y1={Y(A.y)} x2={X(B.x)} y2={Y(B.y)} className={on ? "on" : ""} /><g className="w"><circle cx={(X(A.x) + X(B.x)) / 2} cy={(Y(A.y) + Y(B.y)) / 2} r="12" /><text x={(X(A.x) + X(B.x)) / 2} y={(Y(A.y) + Y(B.y)) / 2} dy="4">{w}</text></g></g>;
        })}
        {p.places.map((pl, i) => (
          <g key={pl.name} role="button" aria-label={pl.name} tabIndex={0} className={`ms-place ${path.includes(i) ? "on" : ""} ${i === last ? "here" : ""}`} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === "Enter") tap(i); }}>
            <circle cx={X(pl.x)} cy={Y(pl.y)} r="24" />
            <image href={pic(pl.img)} x={X(pl.x) - 13} y={Y(pl.y) - 18} width="26" height="26" />
            <text x={X(pl.x)} y={Y(pl.y) + 38}>{pl.name}</text>
          </g>
        ))}
      </svg>
    </Room>
  );
}

/* ---------- Split the bill ---------- */
const MONEY = [1000, 500, 100, 50];
export function BillGame({ p, onDone }: { p: BillP; onDone: Done }) {
  const c = useCheck();
  const [who, setWho] = useState(0);
  const [piles, setPiles] = useState<number[][]>(p.friends.map(() => []));
  const tot = piles.map((x) => x.reduce((s, v) => s + v, 0));
  const coins = p.owes.some((o) => o % 100) ? MONEY : MONEY.slice(0, 3);
  function check() {
    c.tried();
    const k = tot.findIndex((x, i) => x !== p.owes[i]);
    if (k < 0) return c.setOk(true);
    c.setSay(`${p.friends[k]}'s amount isn't right yet. All together the bill is ${cash(p.owes.reduce((s, v) => s + v, 0))}.`);
  }
  const sharedTotal = p.shared.reduce((s, x) => s + x.price, 0);
  return (
    <Room top title="Split the bill" line={`Shared food is split evenly${p.own.some(Boolean) ? "; everyone pays for their own drink" : ""}${p.coupon ? `. A coupon takes ${cash(p.coupon)} off the shared food` : ""}. Tap a friend, then tap money to give them what they owe.`}
      deck={c.ok ? (
        <Finish summary={`${p.friends.map((f, i) => `${f} ${cash(p.owes[i])}`).join(", ")}. Fair!`} situation="Split a restaurant bill fairly." prompt="How can you check everyone's amounts add up to the bill?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-money">{coins.map((v) => <button key={v} className={v >= 500 ? "note" : ""} onClick={() => { setPiles(piles.map((x, i) => (i === who ? [...x, v] : x))); c.setSay(""); }}>{cash(v)}</button>)}</div>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Shared ${cash(sharedTotal)}, own ${p.own.map(cash).join(",")}, given ${tot.map(cash).join(",")}.`} idle="Share the shared food first, then add each person's drink." onClue={c.clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => setPiles(piles.map((x, i) => (i === who ? x.slice(0, -1) : x)))} disabled={!piles[who].length}>Take one back</button><button className="go grow" onClick={check}>Everyone pays</button></div>
        </>
      )}>
      <div className="ms-receipt"><b>Bill</b>{p.shared.map((x) => <span key={x.name}>{x.name} (shared)<i>{cash(x.price)}</i></span>)}{p.own.map((o, i) => (o ? <span key={i}>{p.friends[i]}&apos;s drink<i>{cash(o)}</i></span> : null))}{p.coupon ? <span>Coupon<i>−{cash(p.coupon)}</i></span> : null}</div>
      <div className="ms-friends">{p.friends.map((f, i) => <button key={f} className={who === i ? "on" : ""} aria-pressed={who === i} onClick={() => setWho(i)}><b>{f}</b><span>{cash(tot[i])}</span></button>)}</div>
    </Room>
  );
}

/* ---------- Dinner at six ---------- */
export function DinnerGame({ p, onDone }: { p: DinnerP; onDone: Done }) {
  const c = useCheck();
  const first = p.serve - 4 * 60;
  const [st, setSt] = useState<number[]>(p.dishes.map(() => p.serve - 120));
  const [oven, setOven] = useState(p.serve - 150);
  const span = 4 * 60;
  const pct = (m: number) => `${((m - first) / span) * 100}%`;
  const move = (i: number, d: number) => { setSt(st.map((v, j) => (j === i ? Math.min(p.serve - 5, Math.max(first, v + d)) : v))); c.setSay(""); };
  function check() {
    c.tried();
    const k = p.dishes.findIndex((_, i) => st[i] !== dinnerStart(p, i));
    if (k >= 0) { const end = st[k] + p.dishes[k].cook + p.dishes[k].rest; return c.setSay(`${p.dishes[k].name} would be ready at ${hm(end)}, not ${hm(p.serve)}.`); }
    if (p.preheat && oven !== ovenOn(p)) return c.setSay(oven > ovenOn(p) ? "The oven isn't hot yet when the first dish goes in." : "The oven's on too early. That wastes energy.");
    c.setOk(true);
  }
  return (
    <Room top title="Dinner at six" line={`Everything must be ready at ${hm(p.serve)}. Slide each dish so it finishes right on time${p.dishes.some((d) => d.rest) ? " (some must rest after cooking)" : ""}${p.preheat ? `. Turn the oven on ${p.preheat} minutes before the first oven dish goes in` : ""}.`}
      deck={c.ok ? (
        <Finish summary={`All ready at ${hm(p.serve)}: ${p.dishes.map((d, i) => `${d.name} in at ${hm(dinnerStart(p, i))}`).join(", ")}.`} situation="Timed a dinner so everything is ready together." prompt="Why does working backwards help here?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Serve ${hm(p.serve)}; starts ${st.map(hm).join(",")}.`} idle="Count back from dinner time." onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Start cooking</button></div>
        </>
      )}>
      <div className="ms-time">
        <div className="ms-axis">{[0, 60, 120, 180, 240].map((m) => <span key={m} style={{ left: pct(first + m) }}>{hm(first + m)}</span>)}<i className="serve" style={{ left: pct(p.serve) }} /></div>
        {p.dishes.map((d, i) => (
          <div key={d.name} className="ms-row">
            <span className="lab"><img src={pic(d.img)} alt="" />{d.name}<small>{d.cook} min{d.rest ? ` + rest ${d.rest}` : ""}{d.oven ? " · oven" : ""}</small></span>
            <div className="mlane"><i className="bar" style={{ left: pct(st[i]), width: `${(d.cook / span) * 100}%` }}>{hm(st[i])}</i>{d.rest ? <i className="rest" style={{ left: pct(st[i] + d.cook), width: `${(d.rest / span) * 100}%` }} /> : null}<i className="serve" style={{ left: pct(p.serve) }} /></div>
            <span className="nudge"><button aria-label={`${d.name} 30 minutes earlier`} onClick={() => move(i, -30)}>«</button><button aria-label={`${d.name} 5 minutes earlier`} onClick={() => move(i, -5)}>‹</button><button aria-label={`${d.name} 5 minutes later`} onClick={() => move(i, 5)}>›</button><button aria-label={`${d.name} 30 minutes later`} onClick={() => move(i, 30)}>»</button></span>
          </div>
        ))}
        {p.preheat > 0 && (
          <div className="ms-row">
            <span className="lab"><img src={pic("thermometer")} alt="" />Oven on<small>heats in {p.preheat} min</small></span>
            <div className="mlane"><i className="bar oven" style={{ left: pct(oven), width: "3%" }}>{hm(oven)}</i><i className="serve" style={{ left: pct(p.serve) }} /></div>
            <span className="nudge"><button aria-label="Oven 30 minutes earlier" onClick={() => setOven(Math.max(first, oven - 30))}>«</button><button aria-label="Oven 5 minutes earlier" onClick={() => setOven(Math.max(first, oven - 5))}>‹</button><button aria-label="Oven 5 minutes later" onClick={() => setOven(Math.min(p.serve, oven + 5))}>›</button><button aria-label="Oven 30 minutes later" onClick={() => setOven(Math.min(p.serve, oven + 30))}>»</button></span>
          </div>
        )}
      </div>
    </Room>
  );
}

/* ---------- Cheapest tickets ---------- */
export function TicketsGame({ p, onDone }: { p: TicketsP; onDone: Done }) {
  const c = useCheck();
  const [b, setB] = useState<TicketBuy>({ adult: 0, child: 0, family: 0, group: 0 });
  const best = useMemo(() => ticketsBest(p), [p]);
  const kinds = ([["adult", `Adult`, p.adult, "1 adult"], ["child", "Child", p.child, "1 child"], ["family", "Family", p.family, "2 adults + 2 children"], ["group", "Group", p.group, "any 6 people"]] as const).filter(([k]) => (k === "family" ? p.family < 999 : k === "group" ? p.group > 0 : true));
  const cost = ticketsCost(p, b);
  function check() {
    c.tried();
    if (!ticketsCover(p, b)) return c.setSay("Someone in the family still can't get in.");
    if (cost > best) return c.setSay(`Everyone gets in for $${cost}. There's a cheaper way.`);
    c.setOk(true);
  }
  return (
    <Room top title="Cheapest tickets" line={`${plural(p.adults, "adult")} and ${plural(p.kids, "child").replace("childs", "children")} are going to ${p.place}. Tap tickets to buy them. Get everyone in for the least money.`}
      deck={c.ok ? (
        <Finish summary={`Everyone in for $${cost}, the cheapest way.`} situation="Found the cheapest mix of tickets." prompt="How did you know you'd found the cheapest way?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-basket">{kinds.flatMap(([k, name]) => Array.from({ length: b[k] }, (_, i) => <button key={`${k}${i}`} onClick={() => { setB({ ...b, [k]: b[k] - 1 }); c.setSay(""); }} aria-label={`Remove a ${name} ticket`}>{name} ✕</button>))}{!cost && <small>No tickets yet</small>}</div>
          <Facts items={[["Total", `$${cost}`]]} />
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Bought ${JSON.stringify(b)}; $${cost}.`} idle="Work out what single tickets would cost first." onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={!cost}>Pay</button></div>
        </>
      )}>
      <div className="ms-family">{Array.from({ length: p.adults }, (_, i) => <img key={`a${i}`} src={pic("adult")} alt="adult" />)}{Array.from({ length: p.kids }, (_, i) => <img key={`k${i}`} className="kid" src={pic("teddy-bear")} alt="child" />)}</div>
      <div className="rl-items">{kinds.map(([k, name, price, who]) => <button key={k} onClick={() => { setB({ ...b, [k]: b[k] + 1 }); c.setSay(""); }}><b>{name} ticket</b><span>${price} · {who}</span></button>)}</div>
    </Room>
  );
}

/* ---------- Find the lost dog ---------- */
export function LostGame({ p, onDone }: { p: LostP; onDone: Done }) {
  const c = useCheck();
  const [mode, setMode] = useState<"cross" | "search">("cross");
  const [crossed, setCrossed] = useState<Set<number>>(new Set());
  const [found, setFound] = useState(false);
  const [wrong, setWrong] = useState(0);
  function tap(r: number, col: number) {
    const k = r * p.cols + col;
    if (mode === "cross") { const s = new Set(crossed); if (s.has(k)) s.delete(k); else s.add(k); setCrossed(s); c.setSay(""); return; }
    if (r === p.dog[0] && col === p.dog[1]) { setFound(true); return; }
    setWrong((w) => w + 1);
    setCrossed(new Set(crossed).add(k));
    c.setSay(`Not there. That square breaks this clue: "${lostBroken(p, r, col)}"`);
  }
  return (
    <Room top title="Find the lost dog" line="Read the clues. Cross out squares the dog can't be in, then search the one that's left. The dog isn't on a landmark."
      deck={c.ok ? (
        <Finish summary={wrong ? `Found after ${plural(wrong, "wrong search")}.` : "Found it on the first search!"} situation="Used clues on a map to find a lost dog." prompt="Which clue helped you most, and why?" good={wrong === 0 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <ol className="ms-notes">{p.clues.map((k) => <li key={k.text}>{k.text}</li>)}</ol>
          {found ? <SolLine text="Woof! Found the dog." /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`Park ${p.rows}x${p.cols}; landmarks ${p.marks.map((m) => `${m.name}@${m.r},${m.c}`).join(" ")}; crossed ${crossed.size}.`} idle="Use one clue at a time to cross out squares." onClue={c.clue} />}
          {found ? <div className="ctl"><button className="go grow" onClick={() => c.setOk(true)}>Done</button></div>
            : <div className="seg" role="group" aria-label="What a tap does"><button className={mode === "cross" ? "on" : ""} onClick={() => setMode("cross")}>Cross out</button><button className={mode === "search" ? "on" : ""} onClick={() => setMode("search")}>Search here</button></div>}
        </>
      )}>
      <div className="ms-park" style={{ gridTemplateColumns: `repeat(${p.cols}, 1fr)` }}>
        {Array.from({ length: p.rows * p.cols }, (_, k) => {
          const r = Math.floor(k / p.cols), col = k % p.cols;
          const m = p.marks.find((x) => x.r === r && x.c === col);
          if (m) return <div key={k} className="mark"><img src={pic(m.img)} alt={m.name} /><small>{m.name}</small></div>;
          const dog = found && r === p.dog[0] && col === p.dog[1];
          return <button key={k} className={`${crossed.has(k) ? "x" : ""} ${dog ? "dog" : ""}`} disabled={found} aria-label={`Row ${r + 1}, column ${col + 1}${crossed.has(k) ? ", crossed out" : ""}`} onClick={() => tap(r, col)}>{dog ? <img src={pic("dog")} alt="dog" /> : crossed.has(k) ? "✕" : ""}</button>;
        })}
      </div>
    </Room>
  );
}

/* ---------- Laundry line-up ---------- */
export function LaundryGame({ p, onDone }: { p: LaundryP; onDone: Done }) {
  const c = useCheck();
  const [order, setOrder] = useState<number[]>([]);
  const end = order.length ? laundryEnd(p, order) : 0;
  // timeline for what's been ordered so far
  let w = 0, d = 0;
  const bars = order.map((i) => { const ws = w; w += p.loads[i].wash; const ds = Math.max(d, w); d = ds + p.loads[i].dry; return { i, ws, we: w, ds, de: d }; });
  const span = Math.max(p.best + 40, end);
  function check() {
    c.tried();
    if (order.length < p.loads.length) return c.setSay("Put every load in the line-up.");
    if (end > p.best) return c.setSay(`Everything's dry after ${end} minutes. It can be done ${end - p.best} minutes sooner.`);
    c.setOk(true);
  }
  return (
    <Room top title="Laundry line-up" line="One washer, one dryer. Each load is washed, then dried. Tap the loads in the order they go in, so everything is dry as soon as possible."
      deck={c.ok ? (
        <Finish summary={`All dry in ${end} minutes: the quickest order.`} situation="Ordered laundry loads to finish soonest." prompt="Which load did you put first, and why?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["All dry after", order.length === p.loads.length ? `${end} min` : "–"]]} />
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Loads ${p.loads.map((l) => `${l.name} w${l.wash} d${l.dry}`).join("; ")}; order ${order.join(",")}.`} idle="The dryer waits for the first wash. Which load should go first?" onClue={c.clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => { setOrder([]); c.setSay(""); }} disabled={!order.length}>Start again</button><button className="go grow" onClick={check} disabled={!order.length}>Start the machines</button></div>
        </>
      )}>
      <ul className="rl-tasks">
        {p.loads.map((x, i) => {
          const k = order.indexOf(i);
          return <li key={x.name}><button className={k >= 0 ? "on" : ""} aria-pressed={k >= 0} onClick={() => { setOrder((o) => (o.includes(i) ? o.filter((y) => y !== i) : [...o, i])); c.setSay(""); }}><b className="n">{k >= 0 ? k + 1 : ""}</b><img src={pic(x.img)} alt="" /><span><b>{x.name}</b>wash {x.wash} min · dry {x.dry} min</span></button></li>;
        })}
      </ul>
      {order.length > 0 && (
        <div className="ms-gantt" aria-hidden>
          {(["Washer", "Dryer"] as const).map((m) => (
            <div key={m}><span>{m}</span><div className="mlane">{bars.map((b) => <i key={b.i} className={`k${b.i % 3}`} style={{ left: `${((m === "Washer" ? b.ws : b.ds) / span) * 100}%`, width: `${(((m === "Washer" ? b.we - b.ws : b.de - b.ds)) / span) * 100}%` }}>{p.loads[b.i].name.split(" ")[0]}</i>)}</div></div>
          ))}
        </div>
      )}
    </Room>
  );
}
