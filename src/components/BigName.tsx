"use client";
// The top of the website: the name in giant letters with puzzle pieces living in them.
// The i has lost its dot, and dragging it back (or a tap, or Enter) is the visitor's first puzzle.
import Link from "next/link";
import { PlayStore } from "./PlayStore";
import { useEffect, useRef, useState } from "react";

const NAME = "M14.81 101.34L14.81 71.80L14.81 41.99Q14.81 36.16 18.20 32.77Q21.58 29.39 27.41 29.39L72.53 29.39Q73.48 30.88 74.22 33.32Q74.97 35.76 74.97 38.60Q74.97 43.61 72.73 45.99Q70.50 48.36 66.70 48.36L38.25 48.36L38.25 63.67L67.92 63.67Q68.87 65.16 69.69 67.53Q70.50 69.90 70.50 72.75Q70.50 77.76 68.26 80.06Q66.03 82.37 62.23 82.37L38.52 82.37L38.52 111.36Q37.03 111.77 33.91 112.18Q30.80 112.58 27.54 112.58Q20.50 112.58 17.65 110.08Q14.81 107.57 14.81 101.34M84.45 101.74L84.45 76.68L84.45 45.92Q85.95 45.51 88.72 45.10Q91.50 44.70 94.75 44.70Q101.53 44.70 104.51 46.93Q107.49 49.17 107.49 55.54L107.49 111.36Q106 111.77 103.22 112.18Q100.44 112.58 97.19 112.58Q90.55 112.58 87.50 110.28Q84.45 107.98 84.45 101.74M149.36 108.79Q141.23 108.79 134.32 105.67Q127.41 102.56 123.28 95.44Q119.14 88.33 119.14 76.68Q119.14 65.84 123.48 58.45Q127.81 51.07 135.74 47.34Q143.67 43.61 154.24 43.61Q161.96 43.61 168.53 45.65Q175.10 47.68 178.63 49.98Q181.34 51.74 182.90 54.18Q184.45 56.62 184.45 60.28L184.45 110.55Q184.45 120.04 179.85 126.20Q175.24 132.37 167.45 135.35Q159.66 138.33 150.04 138.33Q142.86 138.33 137.23 137.18Q131.61 136.03 128.36 133.86Q123.48 130.61 123.48 124.64Q123.48 121.53 124.77 118.95Q126.05 116.38 127.68 115.16Q131.61 117.33 136.55 118.82Q141.50 120.31 146.92 120.31Q154.10 120.31 158.44 117.87Q162.77 115.43 162.77 110.01L162.77 106.49Q161.01 107.16 158.98 107.71Q154.91 108.79 149.36 108.79M162.37 89.14L162.37 63.26Q161.01 62.58 159.39 62.11Q157.76 61.64 155.19 61.64Q149.36 61.64 145.70 65.23Q142.04 68.82 142.04 76.81Q142.04 85.35 145.36 88.47Q148.68 91.58 153.69 91.58Q157.76 91.58 160.47 90.09Q161.42 89.68 162.37 89.14M198.68 85.35L198.68 45.92Q200.17 45.51 202.95 45.10Q205.73 44.70 208.98 44.70Q215.75 44.70 218.73 46.93Q221.72 49.17 221.72 55.54L221.72 85.35Q221.72 90.77 224.49 93.21Q227.27 95.65 232.28 95.65Q235.40 95.65 237.43 95.10Q239.47 94.56 240.41 94.02L240.41 45.92Q241.91 45.51 244.68 45.10Q247.46 44.70 250.71 44.70Q257.49 44.70 260.47 46.93Q263.45 49.17 263.45 55.54L263.45 97.41Q263.45 100.80 262.03 103.30Q260.60 105.81 257.76 107.57Q253.02 110.55 246.44 112.11Q239.87 113.67 232.15 113.67Q222.39 113.67 214.81 110.75Q207.22 107.84 202.95 101.61Q198.68 95.38 198.68 85.35M300.58 65.02L300.58 111.36Q299.09 111.77 296.31 112.18Q293.53 112.58 290.28 112.58Q283.64 112.58 280.59 110.28Q277.54 107.98 277.54 101.74L277.54 61.50Q277.54 57.57 279.64 54.66Q281.74 51.74 285.13 49.58Q289.87 46.73 296.24 45.24Q302.61 43.75 309.38 43.75Q324.15 43.75 324.15 54.18Q324.15 56.62 323.48 58.72Q322.80 60.82 321.85 62.31Q320.50 62.04 318.60 61.91Q316.70 61.77 314.40 61.77Q311.01 61.77 307.22 62.58Q303.42 63.40 300.58 65.02M372.66 45.10L372.66 23.15Q374.15 22.75 376.93 22.34Q379.71 21.93 382.96 21.93Q389.74 21.93 392.72 24.17Q395.70 26.41 395.70 32.77L395.70 97Q395.70 100.39 394.28 102.83Q392.85 105.27 389.74 107.16Q385.81 109.74 379.57 111.70Q373.34 113.67 365.35 113.67Q353.56 113.67 345.16 109.74Q336.76 105.81 332.28 98.02Q327.81 90.23 327.81 78.84Q327.81 66.92 332.42 59.13Q337.03 51.34 344.95 47.48Q352.88 43.61 362.64 43.61Q367.38 43.61 370.90 44.56Q371.85 44.83 372.66 45.10M372.80 93.75L372.80 63.13Q372.53 62.99 372.26 62.86Q369.41 61.64 365.89 61.64Q361.28 61.64 357.96 63.53Q354.64 65.43 352.88 69.22Q351.12 73.02 351.12 78.84Q351.12 87.38 354.84 91.45Q358.57 95.51 365.21 95.51Q367.65 95.51 369.68 94.90Q371.71 94.29 372.80 93.75";
const HOME = { x: 95.97, y: 18.7 }, REST = { x: 292, y: 146 }; // where the dot belongs, and where it starts
const FROM = { x: 252, y: 45 }, TO = { x: 384, y: 23 }; // the string of flags, from the u to the d
const FLAGS = ["var(--h-brick)", "var(--h-sun)", "var(--teal)", "var(--h-wall)"];
const MARBLES = [[226, 92], [235.6, 91], [230, 83.4], [239, 82.2], [224.8, 75.4], [234.4, 73.8], [227.6, 66.6], [237.6, 64.8]];
const MARBLE = ["var(--h-brick)", "#d9412f", "#7ec8d3", "var(--h-sun)"];
const sag = (t: number) => ({ x: FROM.x + (TO.x - FROM.x) * t, y: FROM.y + (TO.y - FROM.y) * t + 64 * t * (1 - t) });
const n1 = (n: number) => n.toFixed(1); // same text on the server and in the browser

export default function BigName() {
  const svg = useRef<SVGSVGElement>(null);
  const world = useRef<SVGGElement>(null);
  const dot = useRef<SVGGElement>(null);
  const pos = useRef({ ...REST });
  const grab = useRef<{ dx: number; dy: number; moved: number } | null>(null);
  const frame = useRef(0);
  const [solved, setSolved] = useState(false);
  const [time, setTime] = useState<{ h: number; m: number } | null>(null);

  useEffect(() => {
    const tick = () => { const n = new Date(); setTime({ h: (n.getHours() % 12) * 30 + n.getMinutes() / 2, m: n.getMinutes() * 6 }); };
    tick();
    const id = setInterval(tick, 20000);
    return () => { clearInterval(id); cancelAnimationFrame(frame.current); };
  }, []);

  // The small logo in the top bar only shows once the big name has scrolled away.
  useEffect(() => {
    const site = svg.current?.closest(".site");
    if (!site || !svg.current) return;
    const io = new IntersectionObserver(([e]) => site.classList.toggle("at-top", e.isIntersecting), { rootMargin: "-68px 0px 0px" });
    io.observe(svg.current);
    return () => io.disconnect();
  }, []);

  function put(x: number, y: number) {
    pos.current = { x, y };
    dot.current?.setAttribute("transform", `translate(${x} ${y})`);
  }
  function glide(to: { x: number; y: number }, ms: number, arc: number, end?: () => void) {
    cancelAnimationFrame(frame.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { put(to.x, to.y); end?.(); return; }
    const from = { ...pos.current }, t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3;
      put(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - arc * 4 * k * (1 - k));
      if (k < 1) frame.current = requestAnimationFrame(step); else end?.();
    };
    frame.current = requestAnimationFrame(step);
  }
  const toggle = () => { if (solved) { setSolved(false); glide(REST, 500, 20); } else glide(HOME, 620, 26, () => setSolved(true)); };
  function point(e: React.PointerEvent) {
    const m = world.current?.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  function down(e: React.PointerEvent<SVGGElement>) {
    cancelAnimationFrame(frame.current);
    const p = point(e);
    grab.current = { dx: p.x - pos.current.x, dy: p.y - pos.current.y, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent) {
    const g = grab.current;
    if (!g) return;
    const p = point(e), x = p.x - g.dx, y = Math.min(p.y - g.dy, 166);
    g.moved += Math.hypot(x - pos.current.x, y - pos.current.y);
    if (g.moved > 5 && solved) setSolved(false);
    put(x, y);
  }
  function up() {
    const g = grab.current;
    if (!g) return;
    grab.current = null;
    if (g.moved <= 5) toggle();
    else if (Math.hypot(pos.current.x - HOME.x, pos.current.y - HOME.y) < 34) glide(HOME, 140, 0, () => setSolved(true));
    else glide(REST, 420, 8);
  }

  return (
    <section className={`big ${solved ? "won" : ""}`}>
      <svg ref={svg} className="big-word" viewBox="0 0 402 218" role="group" aria-label="Figurd, in big letters with puzzle pieces living in them">
        <g ref={world} transform="translate(-4 34)">
          <rect x="-3000" y="106" width="6400" height="3000" fill="var(--h-grass)" />
          <g transform="translate(46 30) scale(.86)" aria-hidden="true">
            <path d="M-13 0L-8-56H8L13 0z" fill="var(--h-wall)" /><path d="M2 0V-56H8L13 0z" fill="#f3dfba" />
            <path d="M-10-56H10L0-69z" fill="var(--h-brick)" /><rect x="-4" y="-13" width="8" height="13" rx="2" fill="var(--teal-2)" /><rect x="-3" y="-30.8" width="6" height="8" rx="2" fill="#8fb9c4" />
            <g transform="translate(0 -56)">
              <g className="big-sail">{[20, 110, 200, 290].map((a) => <g key={a} transform={`rotate(${a})`}><rect x="-1" y="-30" width="2" height="30" fill="#9d6a33" /><rect x="1" y="-30" width="7" height="20" rx="1" fill="var(--h-wall)" stroke="#b9b2a2" /></g>)}</g>
              <circle r="2.6" fill="var(--h-ink)" />
            </g>
          </g>
          <path d={NAME} fill="#1B1B3A" />
          <g aria-hidden="true">
            <path d={`M${FROM.x} ${FROM.y}Q318 66 ${TO.x} ${TO.y}`} fill="none" stroke="var(--h-ink)" strokeWidth="1.2" />
            {Array.from({ length: 9 }, (_, i) => { const a = sag((i + 0.6) / 9.2), b = sag((i + 1.25) / 9.2); return <path key={i} d={`M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}L${n1((a.x + b.x) / 2 - 1)} ${n1((a.y + b.y) / 2 + 10)}z`} fill={FLAGS[i % 4]} />; })}
            <circle cx="152.2" cy="76.8" r="18" fill="var(--h-sky)" />
            <g transform="translate(152.2 76.6)"><g className="big-cog">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="-2" y="-12.8" width="4" height="5" rx="1" transform={`rotate(${a})`} fill="var(--h-sun)" />)}
              <circle r="10" fill="var(--h-sun)" /><circle r="3.8" fill="#1B1B3A" />
            </g></g>
            <circle cx="362" cy="78.6" r="20" fill="var(--h-wall)" />
            <g transform="translate(362 78.6)" stroke="var(--h-ink)" strokeLinecap="round">
              {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? "M0-15V-13.8" : "M0-15V-12.8"} strokeWidth="1.4" transform={`rotate(${i * 30})`} />)}
              {time && <><path d="M0 0V-7.5" strokeWidth="2.4" transform={`rotate(${time.h})`} /><path d="M0 0V-12" strokeWidth="1.7" transform={`rotate(${time.m})`} /></>}
              <circle r="1.8" fill="var(--h-brick)" stroke="none" />
            </g>
            {MARBLES.map(([x, y], i) => <g key={i} className="big-mb" style={{ animationDelay: `${i * 45}ms` }}><circle cx={x} cy={y} r="4.7" fill={MARBLE[(i * 3) % 4]} /><circle cx={x - 1.5} cy={y - 1.5} r="1.2" fill="#fff" opacity=".7" /></g>)}
            {!solved && <circle cx={HOME.x} cy={HOME.y} r="16" fill="none" stroke="#1B1B3A" strokeWidth="1.8" strokeDasharray="4 4.4" strokeLinecap="round" />}
          </g>
          <g ref={dot} className="big-dot" transform={`translate(${REST.x} ${REST.y})`} tabIndex={0} role="button" aria-label={solved ? "Take the dot off the i" : "Put the dot back on the i"}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { if (grab.current) { grab.current = null; glide(REST, 300, 0); } }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}>
            <circle r="26" fill="transparent" />
            <circle className="big-ball" r="17" fill="#FF8A3D" />
            <circle cx="-5.1" cy="-6.46" r="3.57" fill="#fefdf9" /><circle cx="-6.29" cy="-7.36" r="1.87" fill="#141b24" /><circle cx="5.1" cy="-6.46" r="3.57" fill="#fefdf9" /><circle cx="3.91" cy="-7.36" r="1.87" fill="#141b24" />
          </g>
        </g>
      </svg>
      <div className="big-under">
        <p className="big-tell" aria-live="polite">{solved ? "That's how Figurd works. You move things to solve them." : "The i lost its dot. Drag it back."}</p>
        <h1>Five new puzzle games every day</h1>
        <Link href="/play" className="s-btn">Play today&apos;s games</Link>
        <p className="big-meta">Ages 7 to 14+. Over 100 games. 25 science labs. Free, with no account.</p>
        <PlayStore />
      </div>
    </section>
  );
}
