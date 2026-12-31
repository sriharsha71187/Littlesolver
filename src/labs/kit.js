// Pieces the labs share: Figurd's own controls, a small animation queue, and the
// "set it up, try it, see what happened" loop that most labs run on.
import * as T from "three";
import * as S from "./stage";

export const C = { bg: 0xe3f1f4, floor: 0xf3ecdf, wood: 0xc99a62, woodD: 0x8f6237, teal: 0x0b6a68, orange: 0xf58536, ink: 0x2a3140, cream: 0xfbf7ee, steel: 0x9aa6b2, leaf: 0x4fa65a, gold: 0xf3bd4b, blue: 0x5aa9d6, red: 0xd8432f, grass: 0xb9d6a2, space: 0x1a2140 };
export const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
export const calm = () => S.reduced();
export const mix = (a, b, k) => a + (b - a) * k;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

// a labelled segmented picker
export function seg(label, opts, cur, onPick) {
  const row = el("div"), s = el("div", "seg"); row.append(el("span", "", label), s);
  s.setAttribute("role", "group"); s.setAttribute("aria-label", label);
  const bs = opts.map((o, i) => { const b = el("button", "", o.replace(/(\d) (kg|cm)/g, "$1\u00a0$2")); b.onclick = () => { pick(i); onPick(i); }; s.append(b); return b; });
  const pick = (i) => bs.forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i); });
  pick(cur); row.lock = (v) => bs.forEach((b) => (b.disabled = v)); return row;
}
// a slider with step buttons either side, so small steps are easy on a phone
export function dial(k, cur, onPick) {
  const row = el("div", "lab-dial"), lab = el("span", "", k.label), out = el("output"), wrap = el("div"), less = el("button", "", "−"), more = el("button", "", "+"), r = el("input");
  Object.assign(r, { type: "range", min: k.min, max: k.max, step: k.step, value: cur }); r.setAttribute("aria-label", k.label); less.setAttribute("aria-label", `${k.label}: less`); more.setAttribute("aria-label", `${k.label}: more`);
  const set = (v) => { const n = k.wrap ? (v > k.max ? k.min : v < k.min ? k.max : v) : Math.min(k.max, Math.max(k.min, v)); r.value = n; show(); onPick(+r.value); };
  const show = () => { out.textContent = k.unit ? `${+r.value}${k.unit}` : ""; r.style.setProperty("--at", `${((r.value - k.min) / (k.max - k.min)) * 100}%`); };
  r.oninput = () => { show(); onPick(+r.value); }; less.onclick = () => set(+r.value - k.step); more.onclick = () => set(+r.value + k.step);
  wrap.append(less, r, more); row.append(lab, out, wrap); show(); row.set = (v) => { r.value = v; show(); }; row.lock = (v) => [less, r, more].forEach((b) => (b.disabled = v)); return row;
}
// the one orange button
export function go(text, on) { const c = el("div", "ctl"), b = el("button", "go grow", text); b.onclick = on; c.append(b); c.b = b; return c; }

// Steps through an animation in seconds; with reduced motion it jumps to the end.
export function tweens(d) {
  const run = [];
  d.busy = () => run.length > 0 || !!d.lively;
  return { tick(dt) { for (const t of [...run]) { t.k = Math.min(1, t.k + dt / t.s); t.fn(t.k); if (t.k >= 1) { run.splice(run.indexOf(t), 1); t.res(); } } },
    to(s, fn) { if (calm()) { fn(1); d.draw(); return new Promise((r) => setTimeout(r, 40)); } return new Promise((res) => run.push({ s, fn, k: 0, res })); } };
}
export const facts = (ui) => { const n = el("div", "facts"); ui.under.append(n); return (rows) => (n.innerHTML = rows.map(([a, b, c = ""]) => `<span>${a} <b>${b}</b>${c}</span>`).join("")); };

// The loop: choose, press the button, watch, read what happened, change something.
//   pose(s) shows the choices; run(s, r, tw) acts out the result r; go is the button's words
export function tryIt(ui, lv, R, d, o) {
  const s = o.state ?? { ...R.start(lv) }, tw = o.tw ?? tweens(d); let busy = false, tries = 0;
  const ks = R.knobs ? R.knobs(lv).map((k) => { const on = (v) => { s[k.k] = v; o.pose(s, k.k); d.draw(); }; return k.opts ? seg(k.label, k.opts, s[k.k], on) : dial({ ...k, wrap: o.wrap }, s[k.k], on); }) : [];
  const box = el("div", "rl-knobs"); box.append(...ks); if (ks.length > 3) box.classList.add("many");
  const lock = (v) => { ks.forEach((k) => k.lock(v)); o.lock?.(v); btn.b.disabled = v; };
  const btn = go(o.go, async () => {
    if (busy) return; busy = true; tries++; lock(true); ui.used();
    const r = R.check(lv, s); await o.run(s, r, tw);
    busy = false; lock(false); d.draw();
    if (r.ok) ui.win(r.say, tries <= (o.free ?? 3)); else { ui.say(r.say); if (o.after) o.after(s, r); }
  });
  ui.put(...(ks.length ? [box] : []), ...(o.extra ?? []), btn);
  if (!d.frame) d.frame = (dt) => tw.tick(dt); else { const f = d.frame; d.frame = (dt, t) => { tw.tick(dt); f(dt, t); }; }
  o.pose(s); d.start(); d.btn = btn.b; d.knobs = ks; return d;
}
// Buttons that fill a row of slots in order (a plan), with Undo.
export function plan(names, slots, state, onChange, o = {}) {
  const list = el("ol", "plan"), row = el("div", "tools"); list.setAttribute("aria-label", "Your plan"); let locked = false;
  const bs = names.map((n, i) => { const b = el("button", "", n); b.onclick = () => { state.push(o.ids ? o.ids[i] : i); show(); onChange(); }; row.append(b); return b; }), undo = el("button", "", "Undo"); undo.onclick = () => { state.pop(); show(); onChange(); }; row.append(undo);
  const label = (v) => names[o.ids ? o.ids.indexOf(v) : v];
  function show(now) { list.innerHTML = ""; const n = o.grow ? Math.max(o.grow, state.length) : slots; if (!o.bare) for (let i = 0; i < n; i++) list.append(el("li", `${state[i] != null ? "f" : ""} ${now === i ? "now" : ""}`, state[i] != null ? label(state[i]) : (o.slot ?? ((k) => `${k + 1}`))(i))); bs.forEach((b, i) => { const v = o.ids ? o.ids[i] : i; b.disabled = locked || (slots && state.length >= slots) || (o.once && state.includes(v)) || (o.noRepeat && state[state.length - 1] === v); }); undo.disabled = locked || !state.length; }
  show(); return { els: o.bare ? [row] : [list, row], show, lock: (v) => { locked = v; show(); } };
}
// a toy person
export function person(d, parent, shirt, skin = 0xc98d62, hair = C.ink) {
  const g = d.group(parent), b = d.mesh(new T.CapsuleGeometry(0.27, 0.6, 4, 12), shirt); b.position.y = 1.05; g.add(b); d.put(g, d.sph(0.25, skin), 0, 1.75, 0); d.put(g, d.sph(0.26, hair), 0, 1.83, -0.05).scale.set(1, 0.85, 1);
  [-0.13, 0.13].forEach((x) => { const l = d.mesh(new T.CapsuleGeometry(0.09, 0.45, 4, 8), C.ink); l.position.set(x, 0.35, 0); g.add(l); }); return g;
}
export function house(d, parent, wall, roof = C.teal, w = 1.2) {
  const g = d.group(parent); d.put(g, d.box(w, w * 0.8, w, wall), 0, w * 0.4, 0); const r = d.put(g, d.cone(w * 0.92, w * 0.6, roof, null, 4), 0, w * 1.1, 0); r.rotation.y = Math.PI / 4;
  d.put(g, d.box(w * 0.24, w * 0.42, 0.05, C.woodD), -w * 0.2, w * 0.21, w / 2); g.pane = d.put(g, d.box(w * 0.26, w * 0.24, 0.05, d.mat(0x35506a, { emissive: 0xffc94d, emissiveIntensity: 0 })), w * 0.22, w * 0.45, w / 2); return g;
}
export function tree(d, parent, x, z, s = 1) { const g = d.group(parent); g.position.set(x, 0, z); g.scale.setScalar(s); d.put(g, d.cyl(0.09, 0.12, 0.6, C.woodD), 0, 0.3, 0); d.put(g, d.sph(0.42, C.leaf, null, 14), 0, 0.95, 0); d.put(g, d.sph(0.3, 0x5fb86a, null, 12), 0.18, 1.25, 0.1); return g; }
// a straight rod between two points, moved with link()
export const rod = (d, r, mat) => { const m = d.mesh(new T.CylinderGeometry(r, r, 1, 10), mat); d.scene.add(m); return m; };
export function link(m, a, b) { const len = a.distanceTo(b); m.visible = len > 0.01; m.scale.set(1, len || 1, 1); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); }
// a flat arrow you can point: its tail is at the group's origin, along +x
export function arrow(d, parent, color, len = 1, w = 0.16) { const g = d.group(parent), m = d.mat(color, { emissive: color, emissiveIntensity: 0.25 }); const s = d.put(g, d.box(1, 0.06, w, m), len / 2 - 0.1, 0, 0); s.scale.x = Math.max(0.05, len - 0.2); const h = d.put(g, d.cone(w * 1.5, w * 2.6, m, null, 4), len, 0, 0); h.rotation.z = -Math.PI / 2; h.scale.z = 0.4; g.setLen = (n) => { s.scale.x = Math.max(0.05, n - 0.2); s.position.x = n / 2 - 0.1; h.position.x = n; }; return g; }
// a painted square texture
export function paint(n, fn) { const c = document.createElement("canvas"); c.width = c.height = n; fn(c.getContext("2d"), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
export { T, S };
