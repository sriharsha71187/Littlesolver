// Earth and materials: a hill in the rain, the water cycle, rock layers, and melting points.
import { C, S, T, V, ease, el, facts, house, link, mix, plan, rod, tree, tryIt, tweens } from "./kit";
import { fossils, melt, mud, rain } from "./rules";

// falling drops, shared by the two rain labs
function drops(d, n, color = 0x5aa9d6) { const m = new T.InstancedMesh(new T.CylinderGeometry(0.018, 0.018, 0.3, 5), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }), n), o = new T.Object3D(), r = S.rng(5), P = Array.from({ length: n }, () => [r(), r(), r()]); m.frustumCulled = false; m.visible = false; d.scene.add(m);
  m.fall = (t, x0, x1, y0, y1, z0, z1) => { P.forEach((p, i) => { o.position.set(mix(x0, x1, p[0]), mix(y1, y0, (p[1] + t) % 1), mix(z0, z1, p[2])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; return m; }

function mountMud(ui, lv) {
  const L = mud.levels[lv - 1], plants = [], d = S.stage(ui.box, { label: "A bare hillside with gullies running down to a house", target: [0, 1.15, 0.75], dist: 12.8, pitch: 0.58, bg: 0xcfe0ea, turn: 0.4, fit: 1.3 }), tw = tweens(d), show = facts(ui);
  const pos = (r, c, up = 0) => V((c - 2) * 1.35, 3.1 - r * 0.8 + up, -2.3 + r * 1.35);
  d.ground(10, 9, C.grass).position.y = -0.25; const soil = [0xa9764a, 0x9c6b42];
  const cells = Array.from({ length: 20 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5, p = pos(r, c), b = d.put(null, d.box(1.33, p.y + 0.2, 1.36, d.mat(soil[(r + c) % 2])), p.x, p.y / 2 - 0.1, p.z); b.userData.i = i; return b; });
  const blue = d.mat(0x6f8fa8), brown = d.mat(0x6b3f1d), gully = [], run = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const a = pos(r, c, 0.06), b = r < 3 ? pos(r + 1, L.to[r][c], 0.06) : V(a.x, 0.05, a.z + 1.5), mid = V(mix(a.x, b.x, 0.5), a.y, a.z + 0.66), low = V(mid.x, b.y, mid.z + 0.05);
    [[a, mid], [mid, low], [low, b]].forEach(([p, q], k) => { const g = rod(d, 0.055, blue); g.castShadow = false; link(g, p, q); gully.push(g); const f = rod(d, 1, brown); f.visible = false; f.castShadow = false; run.push({ m: f, p, q, i: r * 5 + c, k }); }); }
  L.home.forEach((c, i) => { const h = house(d, null, [0xf2c9a4, 0xdfe8f0][i], C.teal, 1.0); h.position.set((c - 2) * 1.35, 0, 3.75); });
  const bush = Array.from({ length: 20 }, (_, i) => { const g = d.group(); g.position.copy(pos(Math.floor(i / 5), i % 5)); [[0, 0.3, 0, 0.34], [-0.26, 0.2, 0.1, 0.24], [0.26, 0.22, -0.05, 0.26], [0.02, 0.2, 0.28, 0.2]].forEach(([x, y, z, q]) => d.put(g, d.sph(q, q > 0.3 ? 0x3f8f4c : C.leaf, null, 12), x, y, z)); g.visible = false; return g; });
  const wet = drops(d, 160), hid = el("div", "sr-only lab-cells"), clear = () => run.forEach((q) => (q.m.visible = false));
  const pick = (i) => { if (locked) return; const k = plants.indexOf(i); if (k >= 0) plants.splice(k, 1); else if (plants.length < L.n) plants.push(i); else { ui.say(`You only have ${L.n} plants. Tap one to dig it up.`); return; } pose(); d.draw(); }; let locked = false;
  const bs = cells.map((_, i) => { const b = el("button", "", `Row ${Math.floor(i / 5) + 1}, patch ${(i % 5) + 1}`); b.onclick = () => pick(i); hid.append(b); return b; }); ui.under.append(hid);
  function pose() { clear(); bush.forEach((b, i) => { b.visible = plants.includes(i); bs[i].setAttribute("aria-pressed", b.visible); }); show([["Plants left", `${L.n - plants.length} of ${L.n}`], [L.home.length > 1 ? "Each house can take" : "The house can take", `${L.lim} ${L.lim === 1 ? "bucket" : "buckets"} of mud`]]); }
  d.onTap(() => [...cells, ...bush.filter((b) => b.visible)], (h) => { if (!h) return; const o = d.owner(h, [...cells, ...bush]); pick(cells.includes(o) ? cells.indexOf(o) : bush.indexOf(o)); });
  return tryIt(ui, lv, mud, d, { go: "Make it rain", tw, state: plants, lock: (v) => { locked = v; }, free: 4, pose,
    async run(_, r) { clear(); wet.visible = true; await tw.to(1.9, (k) => { wet.fall(k * 3, -3.6, 3.6, 0.5, 6, -3, 3); run.forEach((q) => { const row = Math.floor(q.i / 5), w = r.g[row][q.i % 5]; const on = k * 5.5 - row * 1 - q.k * 0.3; if (w > 0 && on > 0) { const e = Math.min(1, on); link(q.m, q.p, q.p.clone().lerp(q.q, e)); const t = 0.05 + Math.sqrt(w) * 0.055; q.m.scale.x = q.m.scale.z = t; } }); }); wet.visible = false; } });
}

function mountRain(ui, lv) {
  const L = rain.levels[lv - 1], X = (i) => -3.1 + i * 0.86, d = S.stage(ui.box, { label: "The sea on the left and ten fields running inland", target: [0.1, 1.55, 0], dist: 11.8, pitch: 0.26, bg: 0xcfe9f5, turn: 0.35, fit: 1.5 }), tw = tweens(d);
  const sea = d.put(null, d.box(2.6, 0.4, 4.2, d.mat(0x3f93cc, { roughness: 0.2 })), -4.85, -0.22, 0); sea.castShadow = false;
  const dry = d.mat(0xcdb27a), wetM = d.mat(0x77b85c), hayM = d.mat(0xe3c25a); Array.from({ length: 10 }, (_, i) => { const farm = L.farm.includes(i); const f = d.put(null, d.box(0.84, 0.4, 4.2, farm ? d.mat(0x9c6b42) : d.mat(C.grass)), X(i), -0.2, 0); f.castShadow = false; return f; });
  const crops = L.farm.map((i) => { const g = d.group(); g.position.x = X(i); for (let a = 0; a < 2; a++) for (let b = 0; b < 6; b++) d.put(g, d.cone(0.13, 0.42, dry, null, 7), -0.2 + a * 0.4, 0.2, -1.6 + b * 0.64); return g; });
  L.dry.forEach((i) => [-1, 0.6].forEach((z) => { const h = d.cyl(0.32, 0.32, 0.55, hayM); h.rotation.z = Math.PI / 2; h.position.set(X(i), 0.32, z); d.scene.add(h); }));
  if (L.farm.length) { const g = d.group(); g.position.set(X(L.farm[0]) + (L.farm.length - 1) * 0.43, 0, 2); d.tag(g, "Farm", 0.75); } L.dry.forEach((i) => { const g = d.group(); g.position.set(X(i), 0, -1.6); d.tag(g, "Hay", 1); });
  if (L.hill != null) for (const [x, z, s] of [[0.5, 0, 1.25], [0.2, -1.4, 1], [0.7, 1.3, 0.95]]) { d.put(null, d.cone(1.05 * s, 2.7 * s, 0x7d8a86, null, 7), X(L.hill) + x, 1.35 * s, z); d.put(null, d.cone(0.42 * s, 1.09 * s, 0xf6fafc, null, 7), X(L.hill) + x, 2.17 * s, z); }
  [[1, -1.7], [2, 1.5], [9, -1.5]].forEach(([i, z]) => { if (!L.farm.includes(i) && !L.dry.includes(i) && !(L.hill != null && i >= L.hill)) tree(d, null, X(i), z, 0.7); });
  const sun = d.group(); sun.position.set(-5.2, 4.0, -1); sun.add(new T.Mesh(new T.SphereGeometry(0.55, 28, 14), new T.MeshBasicMaterial({ color: 0xffc63d }))); const halo = S.glow(0xffb02e, 3); sun.add(halo);
  const cm = d.mat(0xffffff, { roughness: 1 }), cloud = d.group(), puffs = Array.from({ length: 3 }, (_, k) => { const g = d.group(cloud); g.position.x = k * 0.86; [[0, 0, 0, 0.55], [-0.35, -0.1, 0.35, 0.4], [0.35, -0.08, -0.3, 0.42], [0.05, 0.1, 0.75, 0.42], [0, 0.05, -0.8, 0.44]].forEach(([x, y, z, q]) => d.put(g, d.sph(q, cm, null, 16), x, y, z)); return g; });
  const wet = drops(d, 130), vap = drops(d, 40, 0xffffff), W = d.group(); W.position.set(-1.6, 4.1, 0); const wt = d.tag(W, "", 0); let S0 = null; const sunOf = (s) => s.sun ?? L.sun;
  const pose = (s) => { S0 = s; const k = sunOf(s); sun.scale.setScalar(0.8 + k * 0.28); halo.material.opacity = 0.35 + k * 0.3; wt.textContent = `Wind ${"›".repeat(s.wind + 1)}`; cloud.visible = false; cm.color.set(0xffffff); crops.forEach((c) => c.children.forEach((q) => { q.material = dry; q.scale.y = 1; })); }; void S0;
  return tryIt(ui, lv, rain, d, { go: "Start the day", tw, pose,
    async run(s, r) { pose(s); vap.visible = true; cloud.visible = true; puffs.forEach((p, i) => (p.visible = i < r.size)); const y = 3.1; cloud.position.set(-4.9, y, 0);
      await tw.to(1.0, (k) => { vap.fall(1 - ((k * 1.5) % 1), -5.6, -4.2, 0.2, y - 0.4, -1.5, 1.5); cloud.scale.setScalar(Math.max(0.02, ease(k))); }); vap.visible = false;
      const end = X(r.from); await tw.to(0.6 + Math.abs(end + 4.9) * 0.16, (k) => { cloud.position.x = mix(-4.9, end, k); cm.color.setScalar(1 - 0.42 * k); }); wet.visible = true;
      await tw.to(1.3, (k) => { wet.fall(k * 3, end - 0.4, end + (r.size - 1) * 0.86 + 0.4, 0, y - 0.4, -1.4, 1.4); L.farm.forEach((f, i) => { if (r.f.includes(f)) crops[i].children.forEach((q) => { q.material = wetM; q.scale.y = 1 + k * 0.9; }); }); }); wet.visible = false; } });
}

const ROCK = [0x8a6f5a, 0xb9925f, 0xc9a77a, 0x9aa07a, 0xb7796a, 0xcfc3ab, 0x86808f];
export function fossil(d, parent, k) {
  const g = d.group(parent), b = d.mat(0xfaf2df, { roughness: 0.6 }), put = (m, x, y, z = 0) => d.put(g, m, x, y, z);
  if (k === 0) { put(d.sph(0.3, b, null, 18), 0, 0).scale.set(0.8, 1.1, 0.35); for (let i = 0; i < 5; i++) put(d.box(0.5 - i * 0.05, 0.045, 0.1, d.mat(0xcdb98f)), 0, 0.1 - i * 0.09, 0.08); put(d.sph(0.2, b, null, 14), 0, 0.24).scale.set(1.25, 0.6, 0.45); }
  if (k === 1) { const s = put(d.cyl(0.02, 0.03, 0.72, b), 0, 0); s.rotation.z = 0.15; for (let i = 0; i < 6; i++) [-1, 1].forEach((q) => { const l = put(d.sph(0.13 - i * 0.012, b, null, 10), q * (0.15 - i * 0.015) - (i * 0.1 - 0.25) * 0.15, -0.25 + i * 0.1); l.scale.set(1.2, 0.35, 0.3); l.rotation.z = q * 0.6; }); }
  if (k === 2) { put(d.sph(0.26, b, null, 18), 0.05, 0).scale.set(1.35, 0.6, 0.35); const t = put(d.cone(0.2, 0.28, b, null, 3), -0.38, 0); t.rotation.z = -Math.PI / 2; t.scale.z = 0.35; put(d.sph(0.04, C.ink, null, 8), 0.26, 0.05, 0.08); for (let i = 0; i < 4; i++) put(d.box(0.025, 0.2 - i * 0.03, 0.06, d.mat(0xcdb98f)), 0.1 - i * 0.1, 0, 0.09); }
  if (k === 3) for (let i = 0; i < 26; i++) { const a = i * 0.48, q = 0.05 + i * 0.0105; put(d.sph(0.045 + i * 0.0032, b, null, 10), Math.cos(a) * q, Math.sin(a) * q).scale.z = 0.7; }
  if (k === 4) { for (let i = 0; i < 9; i++) { const a = 0.3 + i * 0.26; put(d.sph(0.15 - i * 0.014, b, null, 12), Math.cos(a) * 0.3, Math.sin(a) * 0.3 - 0.1).scale.z = 0.6; } }
  if (k === 5) for (let i = 0; i < 12; i++) { const a = 3.3 + i * 0.2; put(d.sph(0.11 - i * 0.006, b, null, 12), Math.cos(a) * 0.42, Math.sin(a) * 0.36 + 0.18).scale.z = 0.7; }
  return g;
}
function mountFossils(ui, lv) {
  const L = fossils.levels[lv - 1], ids = fossils.all(lv), order = [], n = L.c.length, w = n === 1 ? 4.6 : n === 2 ? 2.9 : n === 3 ? 2.1 : 1.75;
  const d = S.stage(ui.box, { label: "Cliffs cut open to show layers of rock with a fossil in each", target: [0, 1.7, 0], dist: 9.4, pitch: 0.16, bg: 0xcfe9f5, turn: 0.5, fit: 1.45 }), tw = tweens(d); d.ground(13, 6, 0xe2d3a8); const dig = [];
  const lay = (k) => ROCK[(k * 3 + 1) % 7];
  L.c.forEach((c, i) => { const g = d.group(); g.position.set((i - (n - 1) / 2) * (w + 0.35), 0, 0); const t = d.group(g); t.rotation.z = (L.tilt || 0) * (i % 2 ? -1 : 1); if (L.tilt) t.position.y = -0.1; const h = c.length > 3 ? 0.84 : 0.98;
    if (L.tilt) d.put(t, d.box(w, 0.8, 1.6, 0x6f6257), 0, -0.4, 0);
    c.forEach((f, k) => { d.put(t, d.box(w, h - 0.02, 1.6 - k * 0.06, lay(f)), 0, h * (k + 0.5), 0); const m = fossil(d, t, f); m.position.set((k % 2 ? 0.22 : -0.22) * w * 0.8, h * (k + 0.5), 0.86); m.scale.setScalar(n > 2 ? 1.05 : 1.25); const tg = d.tag(m, fossils.FOS[f], -0.35, "low"); tg.hidden = true; dig.push({ m, f, i, k, y: m.position.y, z: m.position.z }); });
    d.put(t, d.box(w, 0.16, 1.62 - c.length * 0.06, 0x7fb069), 0, h * c.length + 0.08, 0); if (n > 1) d.tag(t, `Cliff ${"ABCD"[i]}`, h * c.length + 0.75); });
  const pl = plan(ids.map((f) => fossils.FOS[f]), ids.length, order, () => { mark(); d.draw(); sync(); }, { ids, once: true, slot: (k) => (k === 0 ? "Oldest" : k === ids.length - 1 ? "Newest" : `${k + 1}`) }), sync = () => { if (d.btn) d.btn.disabled = order.length < ids.length; };
  const mark = () => dig.forEach((q) => { q.m.position.z = order.includes(q.f) ? q.z + 0.14 : q.z; }); d.onTap(() => dig.map((q) => q.m), (h) => { const m = d.owner(h, dig.map((q) => q.m)); if (m) pl.els[1].children[ids.indexOf(dig.find((q) => q.m === m).f)].click(); });
  const out = tryIt(ui, lv, fossils, d, { go: "Check the order", tw, state: order, extra: pl.els, lock: (v) => { pl.lock(v); setTimeout(sync); }, pose: mark,
    async run(_, r) { const hop = (f, i) => dig.filter((q) => q.f === f && (i == null || q.i === i)); if (r.ok) { for (const f of order) { await tw.to(0.32, (k) => hop(f).forEach((q) => { q.m.position.z = q.z + 0.14 + Math.sin(k * Math.PI) * 0.6; q.m.rotation.y = k * Math.PI * 2; })); } } else await tw.to(0.8, (k) => r.pair.forEach((f) => hop(f, r.cliff).forEach((q) => (q.m.rotation.z = Math.sin(k * 25) * 0.25 * (1 - k))))); } });
  sync(); return out;
}

const HUE = { ice: 0x9fd4ee, choc: 0x6b3f24, wax: 0xf0c04c, sugar: 0xffffff, tin: 0xc3cbd3, lead: 0x6d7684, zinc: 0x9fb4c4, water: 0x3f93cc, alc: 0xe58fb4 };
function mountMelt(ui, lv) {
  const L = melt.levels[lv - 1], n = L.j.length, d = S.stage(ui.box, { label: L.cool ? "Mixed gases going through two coolers" : `Jars of ${L.j.map((x) => melt.M[x][0]).join(", ")} on a hotplate`, target: [0, 1.25, 0], dist: 8.4, pitch: 0.22, bg: C.bg, turn: 0.5, fit: 1.35 }), tw = tweens(d), show = facts(ui), o = new T.Object3D();
  const info = L.j.map((x) => { const m = melt.M[x]; return L.cool ? [m[0], `turns to liquid below ${m[2]}°C`, x === "water" ? ", freezes at 0°C" : ""] : [m[0], `melts at ${m[1]}°C`, x === "water" ? ", boils at 100°C" : ""]; }); show(info);
  d.put(null, d.box(8, 0.3, 3.4, C.wood), 0, -0.55, 0); const glass = new T.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.28, roughness: 0.05, side: T.DoubleSide, depthWrite: false });
  const plate = d.mat(0x3a3f48, { emissive: 0xff4a10, emissiveIntensity: 0 }); const w = 1.75, boxes = [];
  // a glass jar of particles: 0 neat rows that shiver, 1 a sloshing pool, 2 flying about
  function jar(x, y, ids, h = 2.1) {
    const g = d.group(); g.position.set(x, y, 0); const m = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, h, 36, 1, true), glass); m.position.y = h / 2; m.renderOrder = 3; g.add(m); const N = 48;
    const sets = ids.map((id, q) => { const im = new T.InstancedMesh(new T.IcosahedronGeometry(0.12, 1), d.mat(HUE[id]), N); im.castShadow = false; im.frustumCulled = false; g.add(im); const r = S.rng(9 + q * 7); return { im, id, st: 0, P: Array.from({ length: N }, (_, i) => ({ s: V((i % 4) * 0.235 - 0.35, 0.12 + Math.floor(i / 16) * 0.235, (Math.floor(i / 4) % 4) * 0.235 - 0.35), a: r() * 6.28, q: Math.sqrt(r()) * 0.66, u: r(), v: r(), p: null })) }; });
    const place = (t, k) => sets.forEach((s) => { s.P.forEach((p, i) => { const a = p.a + t * (0.25 + p.v * 0.4) * (p.u > 0.5 ? 1 : -1), z = s.st === 0 ? p.s.clone().add(V(Math.sin(t * 20 + i) * 0.012, 0, Math.cos(t * 23 + i * 2) * 0.012)) : s.st === 1 ? V(Math.cos(a) * p.q, 0.12 + p.u * 0.48 + Math.sin(t * 3 + i) * 0.03, Math.sin(a) * p.q) : V(Math.cos(a * 3) * p.q, 0.15 + (h - 0.3) * Math.abs(((p.u * 2 + t * (0.4 + p.v * 0.5)) % 2) - 1), Math.sin(a * 3) * p.q); if (!p.p) p.p = z; p.p.lerp(z, k); o.position.copy(p.p); o.scale.setScalar(s.hide ? 0.001 : 1); o.updateMatrix(); s.im.setMatrixAt(i, o.matrix); }); s.im.instanceMatrix.needsUpdate = true; });
    const b = { g, sets, place }; boxes.push(b); return b;
  }
  let clock = 0; d.lively = !S.reduced(); d.frame = (dt) => { clock += dt; boxes.forEach((b) => b.place(clock, dt ? Math.min(1, dt * 5) : S.reduced() ? 1 : 0.0)); };
  if (L.cool) {
    const src = jar(-2.5, 0.35, L.j); src.sets.forEach((s) => (s.st = 2)); const hot = d.put(null, d.cyl(0.95, 1.0, 0.7, plate), -2.5, -0.05, 0); void hot; plate.emissiveIntensity = 0.8; const cups = [0, 1].map((i) => { const c = jar(0.35 + i * 2.35, -0.38, L.j, 1.5); c.sets.forEach((s) => { s.hide = true; s.st = 1; }); return c; });
    const pipe = d.mat(C.steel, { metalness: 0.4, roughness: 0.3 }), coils = [0, 1].map((i) => { const g = d.group(); g.position.set(0.35 + i * 2.35, 1.95, 0); const m = d.mat(0x5aa9d6); for (let k = 0; k < 4; k++) { const t = d.mesh(new T.TorusGeometry(0.42, 0.07, 8, 28), m); t.rotation.x = Math.PI / 2; t.position.y = 0.3 - k * 0.2; g.add(t); } d.tag(g, i ? "Second cooler" : "First cooler", 1.1); return { g, m }; });
    [[-2.5, 2.75, 0.35], [0.35, 2.75, 2.7]].forEach(([a, y, b]) => { const p = rod(d, 0.09, pipe); link(p, V(a, y, 0), V(b, y, 0)); }); [[-2.5, 2.4], [0.35, 2.3], [2.7, 2.3]].forEach(([x, y]) => link(rod(d, 0.09, pipe), V(x, 2.75, 0), V(x, y, 0)));
    const tint = (m, t) => m.color.setRGB(mix(0.2, 0.85, t / 120), mix(0.55, 0.35, t / 120), mix(0.9, 0.2, t / 120));
    return tryIt(ui, lv, melt, d, { go: "Open the tap", tw, free: 4, pose(s) { tint(coils[0].m, s.a); tint(coils[1].m, s.b); cups.forEach((c) => c.sets.forEach((q) => (q.hide = true))); src.sets.forEach((q) => (q.hide = false)); },
      async run(_, r) { await tw.to(0.8, () => {}); const at = r.first[0] === 2 ? [null, null] : [0, r.first[1] === 1 ? 0 : null]; cups[0].sets.forEach((q, i) => { q.hide = at[i] !== 0; q.st = r.first[i] === 0 ? 0 : 1; }); src.sets.forEach((q, i) => { if (at[i] === 0) q.hide = true; }); await tw.to(0.9, () => {}); if (r.first[0] !== 0) { cups[1].sets.forEach((q, i) => { q.hide = at[i] === 0 || r.second[i] === 2; q.st = r.second[i] === 0 ? 0 : 1; if (!q.hide) src.sets[i].hide = true; }); await tw.to(0.8, () => {}); } } });
  }
  d.put(null, d.box(n * w + 0.7, 0.3, 2.1, plate), 0, -0.24, 0); const js = L.j.map((x, i) => { const b = jar((i - (n - 1) / 2) * w * 1.08, -0.06, [x]); d.tag(b.g, melt.M[x][0], 2.45); return b; });
  const heat = (t) => { const k = (t - L.t[0]) / (L.t[1] - L.t[0]); plate.emissiveIntensity = k * k * 1.1; }, th = d.group(); th.position.set(-(n * w) / 2 - 0.75, -0.4, 0.6); d.put(th, d.cyl(0.1, 0.1, 2.3, d.mat(0xffffff, { roughness: 0.2 })), 0, 1.35, 0); d.put(th, d.sph(0.2, C.red), 0, 0.2, 0); const merc = d.put(th, d.cyl(0.06, 0.06, 1, C.red), 0, 0.6, 0.06), level = (k) => { merc.scale.y = 0.1 + k * 2; merc.position.y = 0.25 + (0.1 + k * 2) / 2; };
  return tryIt(ui, lv, melt, d, { go: "Heat it up", tw, pose(s) { js.forEach((b, i) => (b.sets[0].st = Math.min(melt.state(L.j[i], L.t[0]), 1))); level((s.t - L.t[0]) / (L.t[1] - L.t[0])); heat(L.t[0]); },
    async run(s, r) { await tw.to(1.7, (k) => { const t = mix(L.t[0], s.t, k); heat(t); js.forEach((b, i) => (b.sets[0].st = k === 1 ? r.st[i] : melt.state(L.j[i], t))); }); await tw.to(0.9, () => {}); } });
}
const scenes = { mud: mountMud, rain: mountRain, fossils: mountFossils, melt: mountMelt };
export default scenes;
