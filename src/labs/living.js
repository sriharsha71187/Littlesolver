// Living things: bees and pollen, camouflage, a heart at work, and joints.
import { C, S, T, V, calm, ease, el, facts, link, mix, paint, plan, rod, tree, tryIt, tweens } from "./kit";
import { bee, heart, hide, joints } from "./rules";

const PETAL = [0xe0483a, 0xfffaf0, 0x5b6fd6], P2 = [0x2a2a30, 0xf3bd4b, 0x3c4aa8], LET = "ABCDEFG";
function mountBee(ui, lv) {
  const L = bee.levels[lv - 1], route = [], at = (x, z, y = 0) => V((x - 3.5) * 1.15, y, (z - 2.5) * 1.05);
  const d = S.stage(ui.box, { label: "A meadow seen from above, with a beehive and flowers", target: [0, 0.2, 0.1], dist: 11.6, pitch: 0.82, bg: 0xd9edf5, turn: 0.4, fit: 1.35 }), tw = tweens(d), show = facts(ui);
  d.ground(10.4, 7.6, C.grass); [[-4.8, -3.2], [4.7, -3.3], [4.9, 3.2]].forEach(([x, z]) => tree(d, null, x, z, 0.9));
  const hive = d.group(); hive.position.copy(at(...L.hive)); [0.5, 0.56, 0.46, 0.3].forEach((r, i) => d.put(hive, d.cyl(r * 0.92, r, 0.24, i % 2 ? 0xe5ab3c : C.gold), 0, 0.15 + i * 0.24, 0)); d.put(hive, d.sph(0.13, C.ink), 0, 0.34, 0.5).scale.z = 0.4; d.tag(hive, "Hive", 1.5);
  const fl = L.f.map(([x, z, k, need], i) => {
    const g = d.group(); g.position.copy(at(x, z)); d.put(g, d.cyl(0.04, 0.05, 0.75, C.leaf), 0, 0.37, 0); const lf = d.put(g, d.sph(0.2, C.leaf, null, 12), 0.18, 0.25, 0); lf.scale.set(1.1, 0.25, 0.5); lf.rotation.z = 0.5;
    const h = d.group(g); h.position.y = 0.78; h.rotation.x = 0.45; const n = [5, 9, 6][k];
    for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, p = d.sph(k === 1 ? 0.13 : 0.19, PETAL[k], null, 12); p.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24); p.scale.set(k === 1 ? 1.5 : 1.15, 0.35, 0.75); p.rotation.y = -a; h.add(p); } d.put(h, d.sph(0.13, P2[k], null, 12), 0, 0.05, 0);
    if (need) { const r = d.mesh(new T.TorusGeometry(0.5, 0.055, 8, 40), C.orange); r.rotation.x = Math.PI / 2; r.position.y = 0.05; r.castShadow = false; g.add(r); }
    const seed = d.group(g); seed.visible = false; for (let j = 0; j < 5; j++) d.put(seed, d.sph(0.09, C.gold, null, 10), Math.cos(j * 1.26) * 0.14, 1.0, Math.sin(j * 1.26) * 0.14);
    d.tag(g, `${LET[i]}`, 1.55); return { g, h, seed };
  });
  const b = d.group(), body = d.group(b); [[-0.14, C.gold], [0.02, C.ink], [0.17, C.gold]].forEach(([x, c], i) => (d.put(body, d.sph(0.2 - i * 0.02, c, null, 16), x, 0, 0).scale.x = 0.62)); d.put(body, d.sph(0.13, C.ink, null, 14), 0.33, 0.02, 0);
  const wings = [-1, 1].map((s) => { const w = d.put(body, d.sph(0.2, d.mat(0xffffff, { transparent: true, opacity: 0.7 }), null, 12), 0, 0.2, 0.17 * s); w.scale.set(0.6, 0.14, 1.1); return w; }), dust = d.put(body, d.sph(0.1, C.gold, null, 10), 0.02, -0.2, 0); b.scale.setScalar(1.25);
  const home = at(...L.hive, 1.15), over = (i) => at(L.f[i][0], L.f[i][1], 1.25), lines = Array.from({ length: 10 }, () => { const r = rod(d, 0.025, d.mat(0x8a6d2f)); r.castShadow = false; return r; });
  function pose() {
    fl.forEach((f) => (f.seed.visible = false)); b.position.copy(home); dust.visible = false; lines.forEach((l) => (l.visible = false)); let p = home, len = 0; route.forEach((i, k) => { const q = over(i); if (lines[k]) link(lines[k], p, q); const f = L.f[i], f0 = k ? L.f[route[k - 1]] : L.hive; len += Math.hypot(f[0] - f0[0], f[1] - f0[1]); p = q; });
    if (L.home && route.length) { const f = L.f[route[route.length - 1]]; len += Math.hypot(f[0] - L.hive[0], f[1] - L.hive[1]); }
    show([["Energy for", `${L.max * 10} m`], [L.home ? "This route and home" : "This route", `${Math.round(len * 10)} m`]]);
  }
  const flyTo = (q, s) => { const a = b.position.clone(); body.rotation.y = Math.atan2(-(q.z - a.z), q.x - a.x); return tw.to(s, (k) => { b.position.lerpVectors(a, q, ease(k)); b.position.y += Math.sin(Math.PI * k) * 0.35; wings.forEach((w, i) => (w.rotation.x = Math.sin(k * 60) * 0.5 * (i ? 1 : -1))); }); };
  const pl = plan(L.f.map((_, i) => LET[i]), 9, route, () => { pose(); d.draw(); }, { noRepeat: true, bare: true }), rt = el("p", "route"); rt.setAttribute("aria-live", "polite");
  const say = () => (rt.textContent = route.length ? `Hive → ${route.map((i) => LET[i]).join(" → ")}${L.home ? " → Hive" : ""}` : "Tap flowers to plan her route."), old = pose;
  d.onTap(() => fl.map((f) => f.g), (h) => { const i = fl.findIndex((f) => f.g === d.owner(h, fl.map((q) => q.g))); if (i >= 0) pl.els[0].children[i].click(); });
  return tryIt(ui, lv, bee, d, { go: "Fly!", tw, state: route, extra: [rt, ...pl.els], lock: pl.lock, pose() { old(); say(); },
    async run(_, r) { for (const st of r.steps) { await flyTo(over(st.i), 0.55); if (st.set) { const s = fl[st.i].seed; s.visible = true; await tw.to(0.25, (k) => s.scale.setScalar(k)); } dust.visible = true; dust.material = d.mat(P2[st.has] === 0x2a2a30 ? PETAL[0] : P2[st.has]); } if (r.ok && L.home) await flyTo(home, 0.6); if (r.out) await tw.to(0.5, (k) => (b.position.y = 1.25 - 1.1 * k)); if (!r.ok) await tw.to(0.5, () => {}); } });
}

const HEX = ["#dcbf86", "#96653a", "#9aa1a6", "#6da34d", "#33322f"];
function skin(base, mark, pat, seed) {
  return paint(256, (g, n) => { const r = S.rng(seed); g.fillStyle = HEX[base]; g.fillRect(0, 0, n, n); for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.07)"; g.beginPath(); g.arc(r() * n, r() * n, 1.5 + r() * 2.5, 0, 7); g.fill(); } g.fillStyle = HEX[mark];
    if (pat === 1) for (let i = 0; i < 34; i++) { const x = (i % 6) * 44 + (Math.floor(i / 6) % 2) * 22 + r() * 12, y = Math.floor(i / 6) * 44 + r() * 14, q = 9 + r() * 7; for (const dx of [0, n]) { g.beginPath(); g.ellipse(x - dx + (dx ? 0 : 0), y, q * 1.2, q, r() * 3, 0, 7); g.fill(); } }
    if (pat === 2) for (let i = 0; i < 8; i++) { const x = i * 32 + 4; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= n; y += 16) g.lineTo(x + Math.sin(y / 26 + i) * 4, y); for (let y = n; y >= 0; y -= 16) g.lineTo(x + 13 + Math.sin(y / 30 + i * 2) * 4, y); g.fill(); } });
}
function mountHide(ui, lv) {
  const L = hide.levels[lv - 1], n = L.at.length, w = n === 1 ? 6.4 : n === 2 ? 4.1 : 3.1, X = (i) => (i - (n - 1) / 2) * (w + 0.25);
  const d = S.stage(ui.box, { label: `A gecko sitting on ${L.at.map((a) => a.n).join(", ")}`, target: [0, 0.2, 0], dist: n === 1 ? 8 : 9.6, pitch: 0.95, bg: 0xd9edf5, turn: 0.35, fit: 1.45 }), tw = tweens(d);
  const slabs = L.at.map((a, i) => { const t = skin(a.c[0], a.c[1] ?? a.c[0], a.p, 7 + i); const m = d.put(null, d.box(w, 0.35, 5, d.mat(0xffffff, { map: t, roughness: 0.95 })), X(i), -0.18, 0); if (n > 1) { const e = d.group(); e.position.set(X(i), 0, 2.2); d.tag(e, a.n[0].toUpperCase() + a.n.slice(1), 0.35); } return m; });
  const mat = d.mat(0xffffff, { roughness: 0.85 });
  const geckos = L.at.map((_, i) => { const g = d.group(); g.position.set(X(i), 0, 0); g.scale.setScalar(n === 1 ? 1.15 : n === 2 ? 0.95 : 0.8); g.rotation.y = 0.5;
    const b = d.put(g, d.sph(0.52, mat, null, 28), 0, 0.2, 0); b.scale.set(0.8, 0.42, 1.65); const h = d.put(g, d.sph(0.38, mat, null, 24), 0, 0.22, 1.08); h.scale.set(1, 0.55, 1.1); [-0.24, 0.24].forEach((x) => { d.put(g, d.sph(0.09, C.gold, null, 12), x, 0.38, 1.22); d.put(g, d.sph(0.05, C.ink, null, 10), x * 1.12, 0.41, 1.27); });
    for (let k = 0; k < 9; k++) { const s = d.put(g, d.sph(0.26 * (1 - k * 0.095), mat, null, 12), Math.sin(k * 0.5) * 0.28, 0.14, -0.85 - k * 0.17); s.scale.y = 0.6; }
    [[-1, 0.55], [1, 0.55], [-1, -0.5], [1, -0.5]].forEach(([s, z]) => { const l = d.mesh(new T.CapsuleGeometry(0.09, 0.5, 4, 8), mat); l.position.set(s * 0.58, 0.1, z + 0.1); l.rotation.set(Math.PI / 2, 0, s * 0.9); g.add(l); for (let k = -1; k < 2; k++) d.put(g, d.sph(0.06, mat, null, 8), s * 0.84 + k * 0.05, 0.05, z - 0.13 + k * 0.09); }); return g; });
  const hawk = d.group(), hb = d.put(hawk, d.sph(0.34, 0x7a4b2a, null, 18), 0, 0, 0); hb.scale.set(0.8, 0.7, 1.7); d.put(hawk, d.sph(0.2, 0xf3ecdf, null, 14), 0, 0.08, 0.62); const bk = d.put(hawk, d.cone(0.08, 0.2, C.gold), 0, 0.04, 0.85); bk.rotation.x = Math.PI / 2; const wg = [-1, 1].map((s) => { const p = d.group(hawk); const m = d.put(p, d.box(1.5, 0.06, 0.62, 0x8f5a33), s * 0.8, 0, 0); m.rotation.y = s * 0.2; return p; }); d.put(hawk, d.box(0.42, 0.05, 0.6, 0x8f5a33), 0, 0, -0.75); hawk.rotation.y = Math.PI / 2; hawk.visible = false;
  const bang = d.group(); d.put(bang, d.cyl(0.13, 0.07, 0.6, C.red), 0, 0.6, 0); d.put(bang, d.sph(0.11, C.red, null, 12), 0, 0.12, 0); bang.visible = false; void slabs;
  return tryIt(ui, lv, hide, d, { go: "Send the hawk over", tw,
    pose(s) { mat.map?.dispose(); const m = s.m ?? L.m ?? s.c; mat.map = skin(s.c, lv === 1 ? s.c : m, s.p ?? 0, 3); mat.needsUpdate = true; bang.visible = false; geckos.forEach((g) => (g.position.y = 0)); },
    async run(_, r) { hawk.visible = true; const end = r.bad < 0 ? 7.5 : X(r.bad); await tw.to(1.6, (k) => { hawk.position.set(mix(-7.5, end, r.bad < 0 ? k : ease(k)), 2.7 - (r.bad < 0 ? 0 : 0.9 * k), 0); wg.forEach((w, i) => (w.rotation.z = Math.sin(k * 14) * 0.35 * (i ? 1 : -1))); }); if (r.bad >= 0) { bang.visible = true; bang.position.set(X(r.bad), 0.6, 0); const g = geckos[r.bad]; await tw.to(0.7, (k) => { g.position.y = Math.abs(Math.sin(k * 9)) * 0.25 * (1 - k); }); } hawk.visible = false; } });
}

function mountHeart(ui, lv) {
  const L = heart.levels[lv - 1], p = [], d = S.stage(ui.box, { label: "A beating heart", target: [0, 0.1, 0], dist: 7.2, pitch: 0.12, bg: 0xf7e4e0, turn: 0.7, fit: 1.4 }), tw = tweens(d);
  const s = new T.Shape(); s.moveTo(0, -1.25); s.bezierCurveTo(-0.6, -0.7, -1.5, -0.1, -1.5, 0.6); s.bezierCurveTo(-1.5, 1.25, -0.55, 1.45, 0, 0.72); s.bezierCurveTo(0.55, 1.45, 1.5, 1.25, 1.5, 0.6); s.bezierCurveTo(1.5, -0.1, 0.6, -0.7, 0, -1.25);
  const h = d.group(); h.add(d.mesh(new T.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.38, bevelSize: 0.28, bevelSegments: 8, curveSegments: 24 }).center(), d.mat(0xd64545, { roughness: 0.35 }))); h.rotation.z = -0.12;
  const pipe = (x, r, c, z, len = 1) => { const m = d.mesh(new T.CapsuleGeometry(r, len, 6, 16), c); m.position.set(x, 1.45, 0); m.rotation.z = z; h.add(m); }; pipe(0.15, 0.24, 0xe06a5c, -0.25); pipe(-0.55, 0.2, 0x5577c0, 0.3, 0.9); pipe(0.75, 0.16, 0x5577c0, -0.7, 0.6);
  let rate = 70, ph = 0; d.lively = true;
  d.frame = (dt) => { if (calm()) return; ph += (dt * rate) / 60; const q = ph % 1, k = q < 0.14 ? Math.sin((q / 0.14) * Math.PI) : q < 0.34 ? Math.sin(((q - 0.14) / 0.2) * Math.PI) * 0.4 : 0; h.scale.setScalar(1 + k * 0.085); };
  const chart = el("div", "beats"), N = L.n, y = (v) => 118 - ((v - 60) / 130) * 108; ui.under.append(chart); let shown = [];
  const draw = () => { const w = 320 / N; chart.innerHTML = `<svg viewBox="0 0 360 138" role="img" aria-label="Heart rate each minute. The green zone is ${L.zone[0]} to ${L.zone[1]} beats a minute.${shown.length ? ` Minutes: ${shown.join(", ")}.` : ""}"><rect x="36" y="${y(L.zone[1])}" width="322" height="${y(L.zone[0]) - y(L.zone[1])}" class="z"/>${L.end ? `<path d="M${36 + w * (N - 1)} ${y(L.end)}H358" class="e"/>${shown.length < N ? `<text x="354" y="${y(L.end) - 4}" text-anchor="end">end below ${L.end}</text>` : ""}` : ""}${[70, 100, L.zone[0], L.zone[1], 180].filter((v, i, a) => a.findIndex((q) => Math.abs(q - v) < 10) === i).map((v) => `<text x="30" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")}<path d="M36 118H358" class="ax"/>${shown.map((v, i) => `<rect x="${38 + i * w}" y="${y(v)}" width="${w - 6}" height="${118 - y(v)}" rx="4" class="${v >= L.zone[0] && v <= L.zone[1] ? "in" : ""}"/><text x="${38 + i * w + (w - 6) / 2}" y="${y(v) - 4}" text-anchor="middle" class="v">${v}</text>`).join("")}${Array.from({ length: N }, (_, i) => `<text x="${38 + i * w + (w - 6) / 2}" y="133" text-anchor="middle">${i + 1}</text>`).join("")}</svg>`; };
  const pl = plan(heart.MOVE.map((m) => m[0]), N, p, () => { shown = []; rate = 70; draw(); sync(); }), sync = () => { if (d.btn) d.btn.disabled = p.length < N; };
  const out = tryIt(ui, lv, heart, d, { go: "Start the workout", tw, state: p, extra: pl.els, free: 4, lock: (v) => { pl.lock(v); setTimeout(sync); }, pose: draw,
    async run(_, r) { shown = []; for (let i = 0; i < r.b.length; i++) { pl.show(i); const a = rate; await tw.to(0.55, (k) => (rate = mix(a, r.b[i], k))); shown.push(r.b[i]); draw(); } } });
  sync(); return out;
}

const JC = [0x6b7280, C.orange, C.blue, 0x9b6bd0];
function mountJoints(ui, lv) {
  const L = joints.levels[lv - 1], d = S.stage(ui.box, { label: "A robot with its joints showing", target: [0.1, 2.25, 0], dist: 10.2, pitch: 0.1, yaw: 0.35, bg: C.bg, turn: 0.8, fit: 1.25 }), tw = tweens(d), show = facts(ui), shell = 0xf1efe8;
  d.ground(9, 6, C.floor); const r = d.group(), J = {}, tag = {};
  const joint = (parent, id, x, y, z, rad = 0.24) => { const g = d.group(parent); g.position.set(x, y, z); const m = d.mesh(new T.SphereGeometry(rad, 20, 12), JC[0]); g.add(m); const move = d.group(g); J[id] = { g, m, move }; if (L.p.includes(id)) { const at = d.group(g); at.position.x = id === "back" ? -1.1 : id === "hip" || id === "knee" ? -1.05 : id === "neck" ? 1.35 : 1.15; tag[id] = d.tag(at, joints.PART[id].n, -0.15); } return move; };
  d.put(r, d.box(1.5, 1.6, 0.9, shell), 0, 2.5, 0); d.put(r, d.box(1.0, 0.7, 0.05, C.teal), 0, 2.6, 0.47); [-0.25, 0, 0.25].forEach((x, i) => d.put(r, d.sph(0.08, [C.red, C.gold, C.leaf][i], null, 10), x, 2.75, 0.52)); d.put(r, d.box(1.2, 0.35, 0.8, 0x6b7280), 0, 1.6, 0);
  const head = joint(r, "neck", 0, 3.42, 0); d.put(head, d.box(1.1, 0.85, 0.85, shell), 0, 0.62, 0); [-0.24, 0.24].forEach((x) => d.put(head, d.sph(0.13, C.ink, null, 14), x, 0.68, 0.43)); d.put(head, d.box(0.4, 0.06, 0.05, C.ink), 0, 0.4, 0.44); d.put(head, d.cyl(0.03, 0.03, 0.35, C.steel), 0, 1.2, 0); d.put(head, d.sph(0.09, C.orange, null, 12), 0, 1.42, 0);
  const arm = (side, live) => { const x = side * 0.95, up = live ? joint(r, "shoulder", x, 3.05, 0) : (() => { const g = d.group(r); g.position.set(x, 3.05, 0); d.put(g, d.sph(0.24, 0x6b7280), 0, 0, 0); return g; })(); d.put(up, d.cyl(0.16, 0.16, 0.8, shell), side * 0.08, -0.55, 0); const lo = live ? joint(up, "elbow", side * 0.08, -1.05, 0, 0.2) : d.group(up); if (!live) { lo.position.set(side * 0.08, -1.05, 0); d.put(lo, d.sph(0.2, 0x6b7280), 0, 0, 0); } d.put(lo, d.cyl(0.14, 0.14, 0.7, shell), 0, -0.48, 0); const w = live ? joint(lo, "wrist", 0, -0.92, 0, 0.16) : d.group(lo); if (!live) w.position.y = -0.92; d.put(w, d.box(0.3, 0.26, 0.2, C.orange), 0, -0.24, 0); [-0.09, 0.09].forEach((q) => d.put(w, d.box(0.09, 0.22, 0.14, C.orange), q, -0.45, 0)); return w; };
  const hand = arm(1, true); arm(-1, false); const cup = d.put(hand, d.cyl(0.13, 0.1, 0.26, C.red), 0, -0.62, 0.02);
  const leg = (side, live) => { const top = live ? joint(r, "hip", side * 0.42, 1.42, 0) : d.group(r); if (!live) top.position.set(side * 0.42, 1.42, 0); d.put(top, d.cyl(0.18, 0.18, 0.5, shell), 0, -0.35, 0); const lo = live ? joint(top, "knee", 0, -0.68, 0, 0.2) : d.group(top); if (!live) { lo.position.y = -0.68; d.put(lo, d.sph(0.2, 0x6b7280), 0, 0, 0); } d.put(lo, d.cyl(0.15, 0.15, 0.4, shell), 0, -0.35, 0); d.put(lo, d.box(0.36, 0.18, 0.62, C.ink), 0, -0.64, 0.12); }; leg(-1, true); leg(1, false);
  const plate = joint(r, "back", -0.55, 2.5, -0.5, 0.14); d.put(plate, d.box(1.1, 1.2, 0.08, C.gold), 0.5, 0, -0.06); if (!L.p.includes("back")) J.back.g.visible = false;
  const jobs = el("ul", "jobs"); L.p.forEach((p) => jobs.append(el("li", "", `<b>${joints.PART[p].n}</b> must ${joints.PART[p].job}`))); ui.under.append(jobs); const ball = d.put(null, d.sph(0.24, C.red), -0.45, 0.24, 1.0); ball.visible = L.p.includes("knee"); cup.visible = L.p.includes("elbow");
  const AX = { elbow: [-2.1, "x", "y"], neck: [0.5, "x", "y"], shoulder: [-1.5, "x", "z"], knee: [-1.3, "x", "z"], wrist: [-0.7, "x", "y"], hip: [-0.8, "x", "z"], back: [0.5, "y", "x"] };
  return tryIt(ui, lv, joints, d, { go: "Test the robot", tw, free: 4,
    pose(s) { for (const p of L.p) { J[p].m.material = d.mat(JC[s[p]]); J[p].move.rotation.set(0, 0, 0); } r.rotation.z = 0; show([["Budget", `${L.b} coins`], ["Cost", `${joints.cost(s)} coins`], ...joints.JT.map((j) => [j[0], j[1]])]); },
    async run(s, res) {
      for (const p of L.p) { const [amt, a, b] = AX[p], c = joints.CAN[s[p]], need = joints.PART[p].need, m = J[p].move, t = tag[p]; t?.classList.add("hot"); const bend = c[0] && (need[0] || res.part === p), turn = c[1] && (need[1] || res.part === p);
        await tw.to(1.0, (k) => { const w = Math.sin(k * Math.PI), z = Math.sin(k * Math.PI * 2); m.rotation[a] = bend ? amt * (need[1] && need[0] ? w * 0.6 + 0.2 * z : w) : 0; m.rotation[b] = turn ? 0.75 * z : 0; if (p === "knee" && bend) { ball.position.z = 1 + Math.max(0, k - 0.5) * 5; } if (res.part === p && !bend && !turn) m.rotation.z = Math.sin(k * 50) * 0.03; });
        m.rotation.set(0, 0, 0); ball.position.z = 1; t?.classList.remove("hot"); if (res.part === p) { if (joints.PART[p].load && p === "knee" && s[p] === 3) await tw.to(0.7, (k) => (r.rotation.z = -k * k * 1.2)); break; } }
    } });
}
const scenes = { bee: mountBee, hide: mountHide, heart: mountHeart, joints: mountJoints };
export default scenes;
