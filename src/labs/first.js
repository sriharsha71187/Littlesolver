// The first five labs' scenes: mirrors, the Moon, pulleys, a jar to sort out and a shake table.
import { C, S, T, calm, ease, el, go, seg, tweens } from "./kit";
import { BASE, BR, H, LIFT, LIGHT, MIX, MOON, QUAKE, STUFF, TOOL, liftBest, mixStep, names, qCost, qSway, trace } from "./rules";

function mountLight(ui, lv) {
  const L = LIGHT[lv - 1], o = L.m.map((m) => m[2]); let open = false, busy = false, tries = 0, lit = 0;
  const d = S.stage(ui.box, { label: "A room seen from above: a window, mirrors, walls and a plant in the dark corner", target: [-0.15, 0, 0.2], dist: 11.2, pitch: 0.98, bg: C.bg, hemi: 1.1, sunI: 1.5, turn: 0.4, fit: 1.3 });
  const at = (x, z, y) => new T.Vector3((x - 3.5) * 1.1, y || 0, (z - 2.5) * 1.1), tw = tweens(d);
  d.put(null, d.box(9.4, 0.3, 7.2, C.floor), 0, -0.15, 0);
  const tile = d.mat(0xe9dfcd); for (let x = 0; x < 8; x++) for (let z = 0; z < 6; z++) if ((x + z) % 2) { const t = d.box(1.06, 0.02, 1.06, tile); t.castShadow = false; t.position.copy(at(x, z, 0.005)); d.scene.add(t); }
  L.w.forEach(([x, z]) => { const w = d.box(1.1, 1.0, 1.1, C.teal); w.position.copy(at(x, z, 0.5)); d.scene.add(w); });
  const win = d.group(); win.position.copy(at(L.sun[0], L.sun[1], 0)); win.position.x -= 0.62;
  d.put(win, d.box(0.16, 1.5, 1.3, C.cream), 0, 0.75, 0); const pane = d.put(win, d.box(0.18, 1.1, 0.95, d.mat(0xffe9b0, { emissive: 0xffc94d, emissiveIntensity: 0.25 })), 0, 0.78, 0);
  const blind = d.put(win, d.box(0.22, 1.12, 0.98, C.steel), 0, 0.78, 0); if (lv < 4) d.tag(win, "Window", 1.7);
  // the plant: droopy in the dark, upright in the light
  const pl = d.group(); pl.position.copy(at(L.t[0], L.t[1], 0)); d.put(pl, d.cyl(0.3, 0.22, 0.42, C.orange), 0, 0.21, 0);
  const stem = d.group(pl); stem.position.y = 0.42; d.put(stem, d.cyl(0.035, 0.045, 0.7, C.leaf), 0, 0.35, 0);
  [[0.2, 0.42, 0.5], [-0.2, 0.55, -0.5], [0.16, 0.74, 0.35], [-0.14, 0.76, -0.4]].forEach(([x, y, r]) => { const l = d.put(stem, d.sph(0.2, C.leaf, null, 14), x, y, 0); l.scale.set(1.15, 0.32, 0.6); l.rotation.z = r; });
  if (lv < 4) d.tag(pl, "Seedling", 1.45);
  const ms = L.m.map(([x, z], i) => {
    const g = d.group(); g.position.copy(at(x, z, 0)); d.put(g, d.cyl(0.42, 0.46, 0.1, C.woodD), 0, 0.05, 0);
    const p = d.group(g); d.put(p, d.box(1.05, 0.72, 0.1, C.wood), 0, 0.46, 0); [-1, 1].forEach((s) => d.put(p, d.box(0.92, 0.6, 0.02, d.mat(0xd9eef7, { roughness: 0.12, metalness: 0.25, emissive: 0x9fc4d6, emissiveIntensity: 0.25 })), 0, 0.46, 0.055 * s));
    p.rotation.y = o[i] ? Math.PI / 4 : -Math.PI / 4; d.tag(g, "ABCDEFG"[i], 1.35); return { g, p };
  });
  const beams = d.group(), bm = new T.MeshBasicMaterial({ color: 0xffb400 }), hm = new T.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.38, depthWrite: false });
  function rod(a, b, r, mat) { const len = a.distanceTo(b); if (len < 0.01) return; const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 8), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); beams.add(m); }
  function clear() { beams.children.forEach((c) => c.geometry.dispose()); beams.clear(); }
  function shut() { if (!open) return; open = false; blind.scale.y = 1; blind.position.y = 0.78; pane.material.emissiveIntensity = 0.25; clear(); btn.b.textContent = "Open the blind"; }
  function turn(i) { if (busy) return; shut(); o[i] = 1 - o[i]; const from = ms[i].p.rotation.y, to = o[i] ? Math.PI / 4 : -Math.PI / 4; tw.to(0.22, (k) => (ms[i].p.rotation.y = from + (to - from) * ease(k))); d.draw(); }
  async function test() {
    if (busy) return; if (open) { shut(); return; }
    busy = true; open = true; tries++; ui.used();
    await tw.to(0.35, (k) => { blind.scale.y = Math.max(0.12, 1 - k); blind.position.y = 0.78 + 0.5 * k; pane.material.emissiveIntensity = 0.25 + k; });
    const r = trace(L, o);
    for (let i = 1; i < r.pts.length; i++) {
      const a = at(...r.pts[i - 1], 0.5), b = at(...r.pts[i], 0.5), keep = beams.children.length;
      await tw.to(Math.max(0.12, a.distanceTo(b) * 0.07), (k) => { while (beams.children.length > keep) { const c = beams.children[keep]; c.geometry.dispose(); beams.remove(c); } const e = a.clone().lerp(b, k); rod(a, e, 0.05, bm); rod(a, e, 0.15, hm); });
    }
    busy = false;
    if (r.end === "plant") { lit = 1; d.lively = true; if (calm()) { stem.scale.setScalar(1.25); stem.rotation.z = 0; } ui.win(`Sunlight reached the seedling after ${r.hits.length === 1 ? "one bounce" : `${r.hits.length} bounces`}${tries === 1 ? ", first time" : `, on try ${tries}`}.`, tries <= 3); }
    else { const last = r.hits[r.hits.length - 1]; btn.b.textContent = "Close the blind"; ui.say(`${last == null ? "The light missed every mirror" : `The light bounced off mirror ${"ABCDEFG"[last]}, then`} hit ${r.end === "wall" ? "a wall" : "the edge of the room"}. ${last == null ? "Check its first stop." : `Try turning mirror ${"ABCDEFG"[last]}.`}`); }
    d.draw();
  }
  d.onTap(() => ms.map((m) => m.g), (h) => { const g = d.owner(h, ms.map((m) => m.g)); if (g) turn(ms.findIndex((m) => m.g === g)); });
  stem.rotation.z = 0.55; stem.scale.setScalar(0.9);
  d.frame = (dt) => { tw.tick(dt); if (lit) { stem.rotation.z += (0 - stem.rotation.z) * Math.min(1, dt * 3); stem.scale.setScalar(stem.scale.x + (1.25 - stem.scale.x) * Math.min(1, dt * 3)); } };
  const row = el("div", "tools"); L.m.forEach((_, i) => { const b = el("button", "", `Turn ${"ABCDEFG"[i]}`); b.onclick = () => turn(i); row.append(b); });
  const btn = go("Open the blind", test); ui.put(row, btn);
  d.start(); return d;
}


function moonPic(cv, p) {
  const n = 152, g = cv.getContext("2d"), r = 66, c = n / 2; cv.width = cv.height = n;
  g.fillStyle = "#39415f"; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill();
  if (p != null) {
    const wax = p <= 0.5, k = Math.cos(p * 2 * Math.PI); // terminator half-width: 1 at new, 0 at quarter, -1 at full
    g.save(); if (!wax) { g.translate(n, 0); g.scale(-1, 1); }
    g.beginPath(); g.arc(c, c, r, -Math.PI / 2, Math.PI / 2); g.ellipse(c, c, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0); g.closePath(); g.fillStyle = "#f6f1e2"; g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(c, c, r, 0, 7); g.clip(); g.fillStyle = "rgba(110,108,120,.28)";
    [[-22, -20, 17], [12, -26, 12], [24, 4, 15], [-8, 14, 11], [-34, 12, 8], [8, 38, 10]].forEach(([x, y, q]) => { g.beginPath(); g.arc(c + x, c + y, q, 0, 7); g.fill(); }); g.restore();
  } else { g.fillStyle = "#cfd5ea"; g.font = "700 56px 'Bricolage Grotesque',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", c, c + 4); }
}
function mountMoon(ui, lv) {
  const L = MOON[lv - 1], goal = (L.p + (L.later || 0) / 29.5) % 1; let day = lv === 3 ? 20 : 4, tries = 0, over = false;
  ui.box.classList.add("free");
  const sk = el("div", "skies", `<figure><canvas role="img"></canvas><figcaption>${L.later ? "The photo" : "How it looked"}</figcaption></figure><figure><canvas role="img"></canvas><figcaption></figcaption></figure>`);
  const [c1, c2] = sk.querySelectorAll("canvas"), cap = sk.querySelectorAll("figcaption")[1]; ui.under.append(sk);
  c1.setAttribute("aria-label", "The Moon to match"); moonPic(c1, L.p);
  const v = S.view(ui.box, { fov: 36, bg: 0x1a2140, label: "The Moon going around Earth, seen from above, with sunlight coming from the left" }), top = v.camera, s = v.scene;
  s.add(new T.AmbientLight(0x8090c0, 0.25)); const sun = new T.DirectionalLight(0xfff4e0, 3.2); sun.position.set(-20, 0, 0); s.add(sun); s.add(S.stars(400, 40));
  const ball = new T.Mesh(new T.SphereGeometry(1.1, 32, 16), new T.MeshBasicMaterial({ color: 0xffcf4a })); ball.position.x = -6.3; s.add(ball); const halo = S.glow(0xffb02e, 5.5); halo.position.copy(ball.position); s.add(halo);
  const earth = S.planet(0.9, S.earthTexture()); s.add(earth); const R = 3.4, ring = new T.Mesh(new T.TorusGeometry(R, 0.025, 6, 96), new T.MeshBasicMaterial({ color: 0x6d7aa8 })); ring.rotation.x = Math.PI / 2; s.add(ring);
  const moon = S.planet(0.55, S.moonTexture(), { rough: 0.95 }); s.add(moon); const grab = S.glow(0x9fc3ff, 2.2); grab.material.opacity = 0.35; moon.add(grab);
  const tags = el("div", "lab-tags"); ui.box.append(tags); const tag = (t) => { const e = el("span", "lab-tag", t); tags.append(e); return e; }, marks = [[ball, tag("Sun"), 1.3], [earth, tag("You are here"), 1.2], [moon, tag("Moon"), 0.8]], wp = new T.Vector3();
  v.after = () => marks.forEach(([o, e, dy]) => { o.getWorldPosition(wp); wp.y += dy; wp.project(top); const x = Math.max(28, (wp.x * 0.5 + 0.5) * v.w()); e.style.transform = `translate(${x.toFixed(1)}px,${Math.max(30, (-wp.y * 0.5 + 0.5) * v.h()).toFixed(1)}px) translate(-50%,-100%)`; });
  v.afterResize = (W, H) => { const k = Math.max(1, 1.45 / (W / H)); top.position.set(-0.8, 10.2 * k, 6 * k); top.lookAt(-0.8, 0, 0.1); };
  v.frame = (dt) => { if (!v.reduced) earth.rotation.y += dt * 0.25; };
  function place() {
    day = (day + 29.5) % 29.5; const a = Math.PI - (day / 29.5) * 2 * Math.PI; moon.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    moonPic(c2, L.live ? day / 29.5 : null); c2.setAttribute("aria-label", L.live ? "The Moon you see from Earth now" : "Hidden until you check"); cap.textContent = L.live ? "What you see now" : "What you'll see"; out.innerHTML = `Day <b>${Math.round(day) || 0}</b> of 29`; v.draw();
  }
  const ray = new T.Raycaster(), ptr = new T.Vector2(), pl = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(); let drag = false;
  const aim = (e) => { if (over) return; const r = v.canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, top); if (ray.ray.intersectPlane(pl, hit)) { day = ((Math.PI - Math.atan2(hit.z, hit.x)) / (2 * Math.PI)) * 29.5; place(); } };
  v.canvas.addEventListener("pointerdown", (e) => { drag = true; v.canvas.setPointerCapture(e.pointerId); aim(e); }); v.canvas.addEventListener("pointermove", (e) => drag && aim(e)); ["pointerup", "pointercancel"].forEach((t) => v.canvas.addEventListener(t, () => (drag = false)));
  const row = el("div", "tools"), out = el("span", "facts"); out.style.cssText = "padding:0;align-items:center;gap:0 4px";
  [["− 1 day", -1], ["+ 1 day", 1]].forEach(([t, n], i) => { const b = el("button", "", t); b.onclick = () => { if (!over) { day += n; place(); } }; row.append(b); if (!i) row.append(out); });
  const btn = go("Check the sky", () => {
    if (over) return; tries++; ui.used(); moonPic(c2, day / 29.5); cap.textContent = "What you see"; c2.setAttribute("aria-label", "The Moon you see from Earth");
    let off = day / 29.5 - goal; off -= Math.round(off);
    if (Math.abs(off) * 29.5 <= 1.6) { over = true; ui.win(L.later ? "Yes. A week after a full moon, only half its face is lit." : `That's the Moon from ${L.when}${tries === 1 ? ", first time" : ""}.`, tries <= 3); }
    else ui.say(L.later ? `Not yet. Find where the Moon was in the photo, then move it on ${L.later} days.` : Math.abs(Math.cos(day / 29.5 * 2 * Math.PI) - Math.cos(goal * 2 * Math.PI)) < 0.25 ? "The right amount is lit, but on the wrong side. Try the other half of its path." : `You'd see ${Math.cos(day / 29.5 * 2 * Math.PI) < Math.cos(goal * 2 * Math.PI) ? "more" : "less"} of the lit side than that. Keep moving it.`);
  });
  ui.put(row, btn); place(); v.start(); return v;
}


function mountLift(ui, lv) {
  const L = LIFT[lv - 1]; let n = 1, f = 1, y = 0, busy = false, tries = 0;
  ui.under.append(el("div", "facts", `<span>Piano <b>${L.w} kg</b></span><span>One person pulls <b>${L.p} kg</b></span><span>Rope <b>${L.rope} m</b></span><span>Window <b>${H} m</b> up</span>`));
  const d = S.stage(ui.box, { label: "A toy piano hanging from pulleys beside a house, with people holding the rope", target: [0.3, 3.1, 0], dist: 12.6, pitch: 0.12, bg: 0xd9edf5, turn: 0.45, yaw: 0.12, fit: 1.3 }), tw = tweens(d), TOP = 6.3;
  d.ground(16, 7, 0xb9d6a2);
  const wall = d.group(); wall.position.set(-3.6, 0, -0.6); d.put(wall, d.box(3.2, 6.6, 2.4, 0xf2c9a4), 0, 3.3, 0); d.put(wall, d.box(3.6, 0.25, 2.8, C.teal), 0, 6.7, 0);
  d.put(wall, d.box(1.5, 1.7, 0.08, 0x35506a), 0.4, 4.9, 1.2); d.put(wall, d.box(1.8, 0.14, 0.3, C.cream), 0.4, 4.0, 1.3); d.put(wall, d.box(1.0, 1.6, 0.08, C.teal), -0.5, 0.8, 1.2); d.put(wall, d.box(1.0, 0.9, 0.08, 0x35506a), 0.8, 1.7, 1.2);
  d.put(null, d.box(6.4, 0.24, 0.3, C.woodD), -0.4, TOP + 0.45, 0);  d.put(null, d.box(0.24, TOP + 0.4, 0.24, C.woodD), 2.8, (TOP + 0.4) / 2, -0.4);
  const load = d.group(); d.put(load, d.box(1.9, 1.15, 0.75, C.ink), 0, 0.6, 0); d.put(load, d.box(1.7, 0.1, 0.42, C.cream), 0, 0.62, 0.5); for (let i = 0; i < 9; i++) d.put(load, d.box(0.07, 0.05, 0.24, 0x1b1f28), -0.68 + i * 0.17, 0.69, 0.42); [-0.8, 0.8].forEach((x) => d.put(load, d.box(0.12, 0.5, 0.12, C.ink), x, 0.25, 0.6));
  const hook = d.put(load, d.box(1.5, 0.1, 0.16, C.woodD), 0, 1.45, 0); void hook; [-0.7, 0.7].forEach((x) => d.put(load, d.cyl(0.03, 0.03, 0.35, C.woodD), x, 1.28, 0));
  const topW = d.group(), botW = d.group(load); topW.position.y = TOP; botW.position.y = 1.72;
  const wheel = (g, x) => { const w = d.mesh(new T.TorusGeometry(0.26, 0.09, 10, 24), C.orange); w.position.x = x; g.add(w); const h = d.cyl(0.08, 0.08, 0.2, C.steel); h.rotation.x = Math.PI / 2; h.position.x = x; g.add(h); };
  const rope = d.mat(0xe0c078), str = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1, 8), rope); m.castShadow = true; d.scene.add(m); return m; });
  const people = [C.orange, 0x3f7fc4, 0x8a5fbf].map((c, i) => { const g = d.group(); g.position.set(3.7 + i * 0.85, 0, 1.0 - i * 0.55); const sk = d.mat([0xc98d62, 0xf0c7a0, 0x8d5a3b][i]); const b = d.mesh(new T.CapsuleGeometry(0.27, 0.6, 4, 12), c); b.position.y = 1.05; g.add(b); d.put(g, d.sph(0.25, sk), 0, 1.75, 0); d.put(g, d.sph(0.26, C.ink), 0.03, 1.83, -0.04).scale.set(1, 0.85, 1);
    [-0.13, 0.13].forEach((z) => { const l = d.mesh(new T.CapsuleGeometry(0.09, 0.45, 4, 8), C.ink); l.position.set(0, 0.35, z); g.add(l); }); const a = d.mesh(new T.CapsuleGeometry(0.075, 0.55, 4, 8), sk); a.position.set(-0.35, 1.35, 0); a.rotation.z = 1.2; g.add(a); return g; });
  function link(m, a, b) { const len = a.distanceTo(b); m.visible = true; m.scale.set(1, len, 1); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
  function draw() {
    load.position.y = y; str.forEach((m) => (m.visible = false)); const xs = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * 0.42), yb = y + (n > 1 ? 1.72 : 1.45);
    xs.forEach((x, k) => link(str[k], new T.Vector3(x, TOP, 0), new T.Vector3(x, yb, 0)));
    link(str[5], new T.Vector3(xs[n - 1] + 0.3, TOP + 0.15, 0), new T.Vector3(3.15, 1.45, 1.0)); people.forEach((p, i) => (p.visible = i < f));
  }
  function setup() { y = 0; topW.clear(); botW.clear(); const up = Math.ceil(n / 2), dn = Math.floor(n / 2); for (let k = 0; k < up; k++) wheel(topW, (k - (up - 1) / 2) * 0.8); for (let k = 0; k < dn; k++) wheel(botW, (k - (dn - 1) / 2) * 0.8); people.forEach((p) => (p.rotation.z = 0)); draw(); d.draw(); }
  async function pull() {
    if (busy) return; busy = true; tries++; ui.used(); setup(); const need = L.w / n, have = L.p * f, reach = Math.min(H, L.rope / n), lean = (k) => people.forEach((p) => (p.rotation.z = -0.28 * k));
    await tw.to(0.35, (k) => { lean(k); draw(); });
    if (need > have) { await tw.to(0.8, (k) => { y = Math.abs(Math.sin(k * 9)) * 0.05 * (1 - k); draw(); }); y = 0; draw(); ui.say(`It won't budge. Each pull has to move ${Math.round(need)} kg, and ${f === 1 ? "one person" : `${f} people`} can pull ${have} kg.`); }
    else {
      await tw.to(0.7 * reach, (k) => { y = reach * k; draw(); });
      if (reach < H) ui.say(`The rope ran out at ${reach.toFixed(1).replace(".0", "")} m. ${n} ropes on the piano need ${n * H} m of rope to go up ${H} m.`);
      else if (L.f && f > liftBest(L)) ui.say("It's up! But someone could have stayed home. Can you do it with fewer people?");
      else { ui.win(`Up it went. ${n === 1 ? "One rope held" : `${n} ropes shared`} the weight, so each pull moved only ${Math.round(need)} kg.`, tries <= 3); return; }
    }
    busy = false; people.forEach((p) => (p.rotation.z = 0)); d.draw();
  }
  const k = el("div", "rl-knobs"); k.append(seg("Ropes holding it", ["1", "2", "3", "4"], 0, (i) => { if (!busy) { n = i + 1; setup(); } })); if (L.f) k.append(seg("People", ["1", "2", "3"], 0, (i) => { if (!busy) { f = i + 1; setup(); } }));
  ui.put(k, go("Pull!", pull)); d.frame = (dt) => tw.tick(dt); setup(); d.start(); return d;
}


function mountMix(ui, lv) {
  const L = MIX[lv - 1], tools = ["sun", "filter", ...(lv === 1 ? ["magnet"] : ["magnet", "water"]), ...(lv === 5 ? ["spoon"] : [])], best = L.has.length + (L.wet ? 0 : 1); let plan = [], busy = false, tries = 0;
  const d = S.stage(ui.box, { label: "A jar with everything mixed together, and an empty dish for each thing", target: [0.2, 1.35, 0.3], dist: 9.4, pitch: 0.36, bg: C.bg, turn: 0.45, fit: 1.3 }), tw = tweens(d), o = new T.Object3D(), JX = -2.1;
  d.put(null, d.box(11, 0.3, 5.4, C.wood), 0, -0.15, 0.3);
  const glassM = new T.MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.32, roughness: 0.05, side: T.DoubleSide, depthWrite: false });
  function vessel(x) { const g = d.group(); g.position.x = x; const m = new T.Mesh(new T.CylinderGeometry(0.95, 0.88, 2.3, 36, 1, true), glassM); m.position.y = 1.15; m.renderOrder = 3; g.add(m); const rim = d.mesh(new T.TorusGeometry(0.95, 0.035, 8, 40), 0xdff0f6); rim.rotation.x = Math.PI / 2; rim.position.y = 2.3; g.add(rim);
    const w = new T.Mesh(new T.CylinderGeometry(0.9, 0.85, 1.5, 32), new T.MeshStandardMaterial({ color: 0x58aeda, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false })); w.position.y = 0.78; w.renderOrder = 2; g.add(w); return { g, w }; }
  const level = (v, k) => { v.w.visible = k > 0.01; v.w.scale.y = Math.max(0.01, k); v.w.position.y = 0.03 + 0.75 * k; };
  const jar = vessel(JX), cup = vessel(0.55); cup.g.scale.setScalar(0.72);
  const cone = new T.Mesh(new T.ConeGeometry(1.05, 1.1, 36, 1, true), d.mat(C.cream, { side: T.DoubleSide })); cone.rotation.x = Math.PI; cone.position.y = 2.75; cone.castShadow = true; cup.g.add(cone);
  const N = { iron: 46, sand: 190, cork: 9, salt: 60 }, geo = { iron: () => new T.CylinderGeometry(0.018, 0.018, 0.3, 5), sand: () => new T.IcosahedronGeometry(0.07, 0), cork: () => new T.CylinderGeometry(0.12, 0.14, 0.2, 12), salt: () => new T.BoxGeometry(0.075, 0.075, 0.075) };
  // dishes line up on the right, one for each thing
  const dish = {}; L.has.forEach((x, i) => { const g = d.group(), m = L.has.length; g.position.set(1.9 + (i % 2) * 1.75, 0, m > 2 ? -0.9 + Math.floor(i / 2) * 2.5 : 0.8); if (m === 3 && i === 2) g.position.x = 2.75; d.put(g, d.cyl(0.72, 0.52, 0.16, C.cream), 0, 0.09, 0); d.tag(g, STUFF[x][0], 0.5); dish[x] = g; });
  cup.g.position.set(0.1, 0, -1.5);
  const tag = d.tag(jar.g, "", 2.75), grains = {};
  function fill() {
    const r = S.rng(17); Object.values(grains).forEach((g) => d.scene.remove(g.im));
    L.has.forEach((x) => { const im = new T.InstancedMesh(geo[x](), d.mat(STUFF[x][1]), N[x]); im.castShadow = true; im.frustumCulled = false; d.scene.add(im); const P = Array.from({ length: N[x] }, (_, i) => { const a = r() * 6.283, q = Math.sqrt(r()) * 0.74; return { p: new T.Vector3(JX + Math.cos(a) * q, 0.08 + (x === "cork" ? 0.35 + r() * 0.4 : r() * 0.55), Math.sin(a) * q), r: [r() * 3, r() * 3, r() * 3], a, q: r(), i }; }); grains[x] = { im, P }; put(x); });
    jar.g.position.set(JX, 0, 0); jar.g.rotation.z = 0; level(jar, L.wet ? 1 : 0); level(cup, 0); cup.g.visible = false; if (L.wet) { grains.salt.im.visible = false; }
    tag.textContent = L.wet ? "All mixed up in water" : "All mixed up"; sun.visible = false; magnet.visible = spoon.visible = false; d.draw();
  }
  function put(x) { const g = grains[x]; g.P.forEach((q, i) => { o.position.copy(q.p); o.rotation.set(...q.r); o.updateMatrix(); g.im.setMatrixAt(i, o.matrix); }); g.im.instanceMatrix.needsUpdate = true; }
  const inDish = (x, q) => { const c = dish[x].position, rad = Math.sqrt(q.q) * 0.5; return new T.Vector3(c.x + Math.cos(q.a) * rad, 0.2 + (1 - q.q) * (x === "sand" ? 0.3 : 0.12) * ((q.i % 5) / 4), c.z + Math.sin(q.a) * rad); };
  async function fly(x, to, s) { const from = grains[x].P.map((q) => q.p.clone()), end = grains[x].P.map(to); await tw.to(s || 0.8, (k) => { const e = ease(k); grains[x].P.forEach((q, i) => { q.p.lerpVectors(from[i], end[i], e); q.p.y += Math.sin(Math.PI * k) * 0.25; }); put(x); }); }
  const shift = (x, dx, dy, dz, s, also) => { const from = grains[x] ? grains[x].P.map((q) => q.p.clone()) : []; const a = also && also.position.clone(); return tw.to(s, (k) => { const e = ease(k); if (grains[x]) { grains[x].P.forEach((q, i) => q.p.set(from[i].x + dx * e, from[i].y + dy * e, from[i].z + dz * e)); put(x); } if (also) also.position.set(a.x + dx * e, a.y + dy * e, a.z + dz * e); }); };
  const magnet = d.group(), U = d.mesh(new T.TorusGeometry(0.42, 0.15, 12, 28, Math.PI), 0xd8432f); magnet.add(U); [-0.42, 0.42].forEach((x) => { d.put(magnet, d.cyl(0.15, 0.15, 0.3, 0xd8432f), x, -0.15, 0); d.put(magnet, d.cyl(0.15, 0.15, 0.18, C.steel), x, -0.38, 0); });
  const spoon = d.group(); const bowl = d.put(spoon, d.cyl(0.62, 0.5, 0.12, C.steel), 0, 0, 0); void bowl; d.put(spoon, d.box(0.1, 1.9, 0.1, C.woodD), 0.72, 0.85, 0).rotation.z = -0.25;
  const sun = d.group(); sun.add(new T.Mesh(new T.SphereGeometry(0.5, 24, 12), new T.MeshBasicMaterial({ color: 0xffc63d }))); sun.add(S.glow(0xffb02e, 2.6)); sun.position.set(JX, 4.1, 0);
  // a tool that dips in and carries one thing to its dish
  async function carry(t, x) {
    t.visible = true; t.position.set(JX, 4.2, 0); const y = t === magnet ? 1.55 : 1.45; await tw.to(0.45, (k) => (t.position.y = 4.2 - (4.2 - y) * ease(k)));
    if (x) { await fly(x, (q) => (t === magnet ? new T.Vector3(JX + (q.i % 2 ? 0.42 : -0.42) + (q.q - 0.5) * 0.3, y - 0.55 + (q.i % 6) * 0.03, (q.a / 6.283 - 0.5) * 0.35) : new T.Vector3(JX + Math.cos(q.a) * 0.38, y + 0.16, Math.sin(q.a) * 0.38)), 0.5); }
    await shift(x, 0, 2.2, 0, 0.45, t); if (x) { const c = dish[x].position; await shift(x, c.x - JX, 0, c.z, 0.6, t); await fly(x, (q) => inDish(x, q), 0.45); } await tw.to(0.25, () => {}); t.visible = false;
  }
  async function play(tool, st, r) {
    const inJar = st.has.filter((x) => x !== "salt");
    if (tool === "magnet") return carry(magnet, r.out[0]); if (tool === "spoon") return carry(spoon, r.out[0]);
    if (tool === "water" && !r.bad) { const salt = grains.salt, from = salt.P.map((q) => q.p.y); await tw.to(1, (k) => { level(jar, k); salt.im.scale.setScalar(1); salt.P.forEach((q, i) => (q.p.y = from[i] * (1 - k * 0.8))); put("salt"); if (k > 0.85) salt.im.visible = false; if (grains.cork && inJar.includes("cork")) { grains.cork.P.forEach((q) => (q.p.y = Math.max(q.p.y, 0.1 + k * 1.45))); put("cork"); } }); tag.textContent = "The salt has dissolved"; return; }
    if (tool === "filter" && st.wet) {
      cup.g.visible = true; cone.visible = true; await tw.to(0.6, (k) => { const e = ease(k); shiftJar(inJar, JX + (-1.45 - JX) * e, 2.6 * e, -1.5 * e, 0); });
      await Promise.all([tw.to(1.1, (k) => { jar.g.rotation.z = -1.25 * Math.min(1, k * 2); level(jar, 1 - k); level(cup, k); }), ...inJar.map((x) => fly(x, (q) => new T.Vector3(0.1 + Math.cos(q.a) * q.q * 0.45, 1.75 + q.q * 0.4, -1.5 + Math.sin(q.a) * q.q * 0.45), 1))]);
      if (r.out.length) await fly(r.out[0], (q) => inDish(r.out[0], q), 0.8); cone.visible = r.out.length === 0;
      if (r.bad) return; jar.g.visible = false; const a = cup.g.position.clone(); await tw.to(0.5, (k) => { cup.g.position.lerpVectors(a, new T.Vector3(JX, 0, 0), ease(k)); cup.g.scale.setScalar(0.72 + 0.28 * k); });
      jar.g.position.set(JX, 0, 0); jar.g.rotation.z = 0; jar.g.visible = true; level(jar, 1); cup.g.visible = false; cup.g.position.copy(a); cup.g.scale.setScalar(0.72); level(cup, 0); return;
    }
    if (tool === "sun") { sun.visible = true; const s = grains.salt; if (st.wet) { s.P.forEach((q) => q.p.set(JX + Math.cos(q.a) * Math.sqrt(q.q) * 0.7, 0.1, Math.sin(q.a) * Math.sqrt(q.q) * 0.7)); put("salt"); s.im.visible = true; } await tw.to(1.5, (k) => { if (st.wet) { level(jar, 1 - k); s.im.count = Math.floor(N.salt * k); } }); s.im.count = N.salt; sun.visible = false; if (r.out.length) await fly("salt", (q) => inDish("salt", q), 0.8); return; }
    await tw.to(0.5, () => {});
  }
  function shiftJar(xs, x, y, z) { const dx = x - jar.g.position.x, dy = y - jar.g.position.y, dz = z - jar.g.position.z; jar.g.position.set(x, y, z); xs.forEach((q) => { grains[q].P.forEach((g) => { g.p.x += dx; g.p.y += dy; g.p.z += dz; }); put(q); }); }
  const list = el("ol", "plan"), row = el("div", "tools"), bs = {}; list.setAttribute("aria-label", "Your plan");
  function show(now) { list.innerHTML = ""; for (let i = 0; i < best; i++) list.append(el("li", `${plan[i] ? "f" : ""} ${now === i ? "now" : ""}`, plan[i] ? TOOL[plan[i]] : `Step ${i + 1}`)); for (const t of tools) bs[t].disabled = busy || plan.includes(t) || plan.length >= best; undo.disabled = busy || !plan.length; btn.b.disabled = busy || plan.length < best; }
  tools.forEach((t) => { const b = el("button", "", TOOL[t]); bs[t] = b; b.onclick = () => { if (failed) { failed = false; fill(); } plan.push(t); show(); }; row.append(b); });
  let failed = false; const undo = el("button", "", "Undo"); undo.onclick = () => { if (failed) { failed = false; fill(); } plan.pop(); show(); }; row.append(undo);
  const btn = go("Try the plan", async () => {
    busy = true; tries++; ui.used(); fill(); jar.g.visible = true; let st = { has: L.has, wet: L.wet };
    for (let i = 0; i < plan.length; i++) { show(i); const r = mixStep(st, plan[i]); await play(plan[i], st, r); if (r.bad) { busy = false; failed = true; ui.say(`Step ${i + 1}: ${r.bad}`); show(); return; } st = r; if (!st.has.length) break; }
    tag.textContent = ""; busy = false;
    if (!st.has.length) { ui.win(`All sorted: ${names(L.has)}, each in its own dish.`, tries <= 3); } else { failed = true; ui.say(`Nearly. The ${names(st.has)} ${st.has.length === 1 && st.has[0] !== "iron" ? "is" : "are"} still in the jar.`); show(); }
  });
  ui.put(list, row, btn); d.frame = (dt) => tw.tick(dt); fill(); show(); d.start(); return d;
}


function mountQuake(ui, lv) {
  const L = QUAKE[lv - 1]; let w = 0, b = 0, tank = L.tank ? 1 : 0, busy = false, tries = 0, clock = 0;
  const facts = el("div", "facts"); ui.under.append(facts);
  const d = S.stage(ui.box, { label: "A tower standing on a shake table", target: [0, 0.7 + L.n * 0.36, 0], dist: 6.4 + L.n * 0.75, pitch: 0.18, bg: C.bg, turn: 0.6, yaw: 0.35, fit: 1.3 }), tw = tweens(d);
  d.ground(14, 8, C.floor); const table = d.group(); d.put(table, d.box(5, 0.28, 3, C.teal), 0, 0.5, 0); [-1.8, 0, 1.8].forEach((x) => (d.put(null, d.cyl(0.18, 0.18, 2.8, C.ink), x, 0.18, 0).rotation.x = Math.PI / 2));
  const pivot = d.group(table), tower = d.group(pivot); pivot.position.y = 0.64; let floors = [];
  function build() {
    tower.traverse((m) => m.geometry && m.geometry.dispose()); tower.clear(); floors = []; pivot.rotation.z = 0; pivot.position.x = tower.position.x = table.position.x = 0; const W = BASE[w][1], h = 0.62;
    for (let i = 0; i < L.n; i++) { const g = d.group(tower); g.position.y = i * h; floors.push(g); d.put(g, d.box(W + 0.16, 0.1, 1.26, C.orange), 0, h, 0); for (const x of [-W / 2, W / 2]) for (const z of [-0.5, 0.5]) d.put(g, d.box(0.1, h, 0.1, C.cream), x, h / 2, z);
      if (b === 2 || (b === 1 && i < L.n / 2)) for (const z of [-0.52, 0.52]) for (const s of [-1, 1]) { const k = d.box(0.06, Math.hypot(W, h), 0.05, 0x2f74c0); k.position.set(0, h / 2, z); k.rotation.z = s * Math.atan2(W, h); g.add(k); } }
    if (L.tank) { const g = tank ? floors[L.n - 1] : floors[0]; const t = d.cyl(0.36, 0.36, 0.5, C.blue); t.position.set(0, tank ? 0.92 : 0.3, 0); g.add(t); }
    const c = qCost(L, w, b); facts.innerHTML = `<span>Height <b>${L.n} floors</b></span><span>Cost <b>${c} coins</b></span><span>Budget <b>${L.b} coins</b></span><span>Braces cost <b>${L.c}</b> a floor</span>`; if (btn) btn.b.textContent = `Shake it (${c} coins)`; d.draw();
  }
  async function shake() {
    if (busy) return; busy = true; knobs.forEach((k) => k.lock(true)); tries++; ui.used(); build(); const s = qSway(L.n, w, b, L.tank && tank), fell = s > 1.3, c = qCost(L, w, b), len = fell ? 1.5 : 2.6; clock = 0;
    if (!calm()) await tw.to(len, (k) => { const t = k * len, e = Math.min(1, (1 - k) * 4), grow = fell ? 0.6 + k : 1; table.position.x = Math.sin(t * 20) * 0.2 * e; floors.forEach((g, i) => (g.position.x = Math.sin(t * 20 - 0.5 - i * 0.12) * Math.min(0.5, s * 0.075) * ((i + 1) / L.n) ** 1.3 * 1.6 * e * grow)); });
    if (fell) { const e = BASE[w][1] / 2; pivot.position.x = e; tower.position.x = -e; await tw.to(0.8, (k) => (pivot.rotation.z = -k * k * Math.PI * 0.47)); }
    busy = false; knobs.forEach((k) => k.lock(false));
    if (fell) ui.say(`Down it came. ${L.tank && tank ? "All that water up high made it top-heavy." : b === 0 ? "The frame had nothing to stop it leaning." : w === 0 ? "The base was too narrow for its height." : "It's close. Make it a little stiffer or wider."}`);
    else if (c > L.b) ui.say(`It stood! But it cost ${c} coins, and the town has ${L.b}.`);
    else ui.win(`Still standing, for ${c} of ${L.b} coins, after ${tries} test${tries > 1 ? "s" : ""}.`, tries <= 4);
  }
  const k = el("div", "rl-knobs"), knobs = [seg("Base", BASE.map((x) => (x[2] ? `${x[0]} +${x[2]}` : x[0])), 0, (i) => { w = i; build(); }), seg("Braces", BR.map((x) => x[0]), 0, (i) => { b = i; build(); })]; if (L.tank) knobs.push(seg("Water tank", ["Ground", "Roof"], 1, (i) => { tank = i; build(); })); k.append(...knobs);
  let btn = null; btn = go("", shake); ui.put(k, btn); void clock; d.frame = (dt) => tw.tick(dt); build(); d.start(); return d;
}


const scenes = { light: mountLight, moon: mountMoon, lift: mountLift, unmix: mountMix, quake: mountQuake };
export default scenes;
