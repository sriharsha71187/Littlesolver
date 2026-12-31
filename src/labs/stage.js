// The 3D stage every lab stands on, brought over from Science Quest (js/sq3d.js).
//   S.ok()             is 3D available here?
//   S.stage(box, opts) a lit little world that fills `box`, with toy-shape builders and labels that
//                      follow objects. It resizes, pauses off screen and is cleaned up by .stop()
// Kept light for cheap phones: it only redraws while something moves, and if frames run slow it
// first drops the pixel count and then the shadows (see tune()).
import * as T from "three";

let okCache = null;
export function ok() {
  if (okCache !== null) return okCache;
  try {
    const c = document.createElement("canvas"), g = c.getContext("webgl2");
    okCache = !!g;
    g?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { okCache = false; }
  return okCache;
}
export const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

// seeded random so painted textures look the same every visit
export function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function view(box, opts) {
  opts = opts || {};
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: !!opts.alpha, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure || 1.05;
  const cv = renderer.domElement;
  cv.className = "lab-gl";
  if (opts.label) { cv.setAttribute("role", "img"); cv.setAttribute("aria-label", opts.label); }
  box.prepend(cv);
  const scene = new T.Scene();
  if (opts.bg) scene.background = new T.Color(opts.bg);
  const camera = new T.PerspectiveCamera(opts.fov || 40, 1, 0.1, 200);
  let W = 1, H = 1, raf = 0, running = false, visible = true, last = performance.now(), dead = false;
  const v = { renderer, scene, camera, canvas: cv, frame: null, w: () => W, h: () => H, reduced: reduced(), afterResize: null };
  function resize() {
    const r = box.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    if (v.afterResize) v.afterResize(W, H);
    draw(0);
  }
  function draw(dt) { if (dead) return; if (v.frame) v.frame(dt, performance.now() / 1000); renderer.render(scene, camera); if (v.after) v.after(); }
  // slow phone? after 20 slow frames in a row's worth of play, draw fewer pixels, then drop shadows
  let slow = [], tier = 0;
  function tune(gap) {
    if (tier > 1 || gap > 400) return;
    slow.push(gap); if (slow.length < 24) return;
    const mid = [...slow].sort((a, b) => a - b)[12]; slow = [];
    if (mid < 30) return;
    tier++; v.tier = tier;
    if (tier === 1) { renderer.setPixelRatio(1); resize(); }
    else { renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.isLight) o.castShadow = false; if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)); }); }
  }
  function loop(t) {
    if (!running) return;
    const gap = t - last, dt = Math.min(0.05, gap / 1000); last = t;
    if (!v.busy || v.busy()) { tune(gap); draw(dt); } else slow = [];
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    const want = visible && !document.hidden && !dead;
    if (want && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!want && running) { running = false; cancelAnimationFrame(raf); }
  }
  const ro = new ResizeObserver(resize); ro.observe(box);
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; sync(); }); io.observe(box);
  const onVis = () => sync();
  document.addEventListener("visibilitychange", onVis);
  v.start = () => { resize(); sync(); };
  v.draw = () => draw(0);
  v.stop = () => {
    dead = true; running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); });
    });
    renderer.dispose(); cv.remove();
  };
  return v;
}

// ----------------------------------------------------------- painted maps
const LAND = [
  [-168, 66, -140, 70, -95, 72, -80, 68, -65, 60, -56, 52, -66, 45, -75, 38, -81, 26, -90, 30, -97, 26, -95, 18, -88, 16, -83, 9, -79, 8, -92, 14, -105, 20, -112, 30, -122, 37, -125, 48, -135, 58, -155, 58],
  [-79, 8, -62, 10, -50, 0, -35, -7, -40, -22, -53, -34, -65, -42, -68, -54, -74, -50, -71, -30, -70, -18, -81, -5],
  [-10, 36, -9, 44, -1, 48, 4, 52, 9, 58, 5, 61, 14, 68, 28, 71, 45, 67, 70, 72, 105, 77, 140, 73, 178, 68, 162, 58, 142, 58, 135, 45, 127, 38, 121, 30, 110, 20, 106, 10, 100, 14, 100, 4, 95, 16, 88, 22, 80, 14, 77, 8, 72, 20, 62, 25, 56, 25, 45, 13, 35, 28, 36, 36, 27, 38, 22, 37, 16, 40, 10, 44, 0, 41, -5, 36],
  [-16, 14, -16, 25, -8, 34, 10, 37, 20, 32, 32, 31, 37, 20, 44, 11, 51, 11, 40, -3, 40, -16, 32, -27, 20, -35, 14, -22, 9, 0, 6, 5, -8, 5],
  [114, -22, 122, -17, 131, -12, 137, -13, 142, -11, 147, -20, 153, -28, 149, -38, 138, -35, 128, -32, 115, -34],
  [-55, 60, -45, 60, -22, 70, -20, 80, -60, 82, -68, 76], [-6, 50, 1, 51, -2, 58, -6, 57], [131, 32, 140, 35, 144, 44, 140, 41, 136, 36], [44, -25, 49, -14, 48, -24],
  [96, 5, 104, -4, 116, -8, 118, 5, 110, 3], [132, -2, 145, -5, 149, -10, 138, -8], [168, -46, 175, -37, 178, -39, 171, -46],
];
function earthCanvas() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d"), r = rng(7);
  const sea = g.createLinearGradient(0, 0, 0, 512);
  sea.addColorStop(0, "#1d5fae"); sea.addColorStop(0.5, "#2f86e6"); sea.addColorStop(1, "#1d5fae");
  g.fillStyle = sea; g.fillRect(0, 0, 1024, 512);
  // continents: simplified coastlines as [longitude, latitude], so a pin for a real city lands on land
  const px = (lon, lat) => [((lon + 180) / 360) * 1024, ((90 - lat) / 180) * 512];
  g.lineJoin = "round"; g.lineWidth = 6;
  LAND.forEach((p) => {
    g.beginPath(); for (let i = 0; i < p.length; i += 2) { const [x, y] = px(p[i], p[i + 1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath();
    g.fillStyle = g.strokeStyle = "#58b24a"; g.stroke(); g.fill(); g.save(); g.clip();
    for (let i = 0; i < 40; i++) { const k = Math.floor((r() * p.length) / 2) * 2, [x, y] = px(p[k] + (r() - 0.5) * 40, p[k + 1] + (r() - 0.5) * 30); g.fillStyle = Math.abs(y - 190) < 42 && x > 440 && x < 720 ? "#d3bb78" : r() < 0.6 ? "#4aa040" : "#6cbf58"; g.beginPath(); g.ellipse(x, y, 16 + r() * 26, 8 + r() * 14, r() * 3, 0, 7); g.fill(); }
    g.restore();
  });
  // ice caps
  g.fillStyle = "#f4f8ff";
  g.fillRect(0, 0, 1024, 26); g.fillRect(0, 486, 1024, 26);
  for (let x = 0; x < 1024; x += 24) { g.beginPath(); g.arc(x, 26, 10 + r() * 14, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x, 486, 10 + r() * 14, 0, Math.PI * 2); g.fill(); }
  return c;
}
export function earthTexture() {
  const t = new T.CanvasTexture(earthCanvas());
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function moonTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d"), r = rng(11);
  g.fillStyle = "#d9d6cf"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(120,118,112,.35)"; g.beginPath(); g.ellipse(r() * 512, 40 + r() * 176, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 120; i++) { const x = r() * 512, y = r() * 256, s = 1 + r() * 7; g.strokeStyle = "rgba(90,88,84,.4)"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
export function glow(color, size) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color: new T.Color(color), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  return s;
}
export function stars(n, rad) {
  const r = rng(99), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos[i * 3] = rad * s * Math.cos(th); pos[i * 3 + 1] = rad * u; pos[i * 3 + 2] = rad * s * Math.sin(th);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  return new T.Points(geo, new T.PointsMaterial({ color: 0xffffff, size: 0.08, sizeAttenuation: true, transparent: true, opacity: 0.85 }));
}
// a sphere planet with flat-ish toy shading
export function planet(radius, map, opts) {
  opts = opts || {};
  return new T.Mesh(new T.SphereGeometry(radius, 64, 32), new T.MeshStandardMaterial({ map, roughness: opts.rough != null ? opts.rough : 0.85, metalness: 0, color: opts.color || 0xffffff }));
}

// drag-to-turn helper: calls onTurn(dxDegrees, dyDegrees) while dragging; returns cleanup
export function dragTurn(elm, onTurn, opts) {
  opts = opts || {};
  let down = false, lx = 0, ly = 0, moved = 0;
  const k = opts.k || 0.45;
  const pd = (e) => { down = true; moved = 0; lx = e.clientX; ly = e.clientY; elm.setPointerCapture(e.pointerId); elm.classList.add("grabbing"); };
  const pm = (e) => { if (!down) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); onTurn(dx * k, dy * k, e); };
  const pu = (e) => { if (!down) return; down = false; elm.classList.remove("grabbing"); if (opts.onEnd) opts.onEnd(moved, e); };
  elm.addEventListener("pointerdown", pd); elm.addEventListener("pointermove", pm);
  elm.addEventListener("pointerup", pu); elm.addEventListener("pointercancel", pu);
  return () => { elm.removeEventListener("pointerdown", pd); elm.removeEventListener("pointermove", pm); elm.removeEventListener("pointerup", pu); elm.removeEventListener("pointercancel", pu); };
}

// ------------------------------------------------------------- dioramas
/* A lab scene on a little table: soft daylight with shadows, a camera the child can
 * turn a little by dragging (so it feels like a real model), helpers to build
 * toy-like shapes, and HTML labels that follow 3D objects.
 *   const d = S.stage(box, { label, bg, target:[x,y,z], dist, yaw, pitch, fov, turn })
 *   d.box(w,h,d,color) d.sph(r,color) d.cyl(rTop,rBot,h,color) d.cone(r,h,color)
 *   d.put(parent, mesh, x,y,z)   d.tag(obj, text, dy) → label element
 */
export function stage(box, o) {
  o = o || {};
  const v = view(box, { fov: o.fov || 35, bg: o.bg != null ? o.bg : 0xeaf6ff, label: o.label });
  const R = v.renderer;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  v.hemi = new T.HemisphereLight(0xf2f8ff, 0x8a9a7a, o.hemi != null ? o.hemi : 1.25); v.scene.add(v.hemi);
  const sun = (v.sun = new T.DirectionalLight(0xfff3dc, o.sunI != null ? o.sunI : 2.1));
  sun.position.set(-4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera, ext = o.shadow || 9; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 0.5; sc.far = 40;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  v.scene.add(sun); v.scene.add(sun.target);
  // camera on an orbit around a target point
  const tgt = new T.Vector3().fromArray(o.target || [0, 1, 0]);
  let dist = o.dist || 10, yaw = o.yaw || 0, pitch = o.pitch != null ? o.pitch : 0.32;
  const yaw0 = yaw, turn = o.turn != null ? o.turn : 0.5;
  function place() {
    v.camera.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    v.camera.lookAt(tgt);
  }
  v.look = (t, d) => { if (t) tgt.fromArray(t); if (d) dist = d; place(); };
  place();
  v.stopDrag = turn ? dragTurn(box, (dx, dy) => {
    yaw = Math.max(yaw0 - turn, Math.min(yaw0 + turn, yaw - dx * 0.008));
    pitch = Math.max(0.05, Math.min(1.1, pitch + dy * 0.006)); place(); v.draw();
  }, { k: 1 }) : () => {};
  const baseStop = v.stop; v.stop = () => { v.stopDrag(); box.removeEventListener("pointerdown", tapDown); box.removeEventListener("pointerup", tapUp); baseStop(); };
  // taps (a press that barely moved) can pick 3D objects: v.onTap((hit, e) => ...)
  const taps = [], ray = new T.Raycaster(), ptr = new T.Vector2(); let tx = 0, ty = 0;
  const tapDown = (e) => { tx = e.clientX; ty = e.clientY; };
  const tapUp = (e) => {
    if (Math.abs(e.clientX - tx) + Math.abs(e.clientY - ty) > 8 || !taps.length) return;
    const rc = v.canvas.getBoundingClientRect();
    ptr.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ptr, v.camera);
    for (const t of taps) { const hits = ray.intersectObjects(t.list(), true); t.cb(hits[0] || null, e); }
  };
  box.addEventListener("pointerdown", tapDown); box.addEventListener("pointerup", tapUp);
  v.onTap = (list, cb) => taps.push({ list: typeof list === "function" ? list : () => list, cb });
  // which of `roots` contains this hit object?
  v.owner = (hit, roots) => { let o = hit && hit.object; while (o) { if (roots.includes(o)) return o; o = o.parent; } return null; };
  // narrow screens: step back so the whole scene fits
  v.afterResize = (W, H) => { const a = W / H, fit = o.fit || 1.6; const k = a < fit ? fit / Math.max(0.6, a) : 1; dist = (o.dist || 10) * k; place(); };
  // builders
  const mats = {};
  v.mat = (c, x) => { if (!x) { if (!mats[c]) mats[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.7 }); return mats[c]; } return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, x)); };
  const mk = (geo, c, x) => { const m = new T.Mesh(geo, c && c.isMaterial ? c : v.mat(c, x)); m.castShadow = true; m.receiveShadow = true; return m; };
  v.mesh = mk;
  v.box = (w, h, d, c, x) => mk(new T.BoxGeometry(w, h, d), c, x);
  v.sph = (r, c, x, seg) => mk(new T.SphereGeometry(r, seg || 24, Math.max(8, (seg || 24) >> 1)), c, x);
  v.cyl = (a, b, h, c, x, seg) => mk(new T.CylinderGeometry(a, b, h, seg || 24), c, x);
  v.cone = (r, h, c, x, seg) => mk(new T.ConeGeometry(r, h, seg || 20), c, x);
  v.group = (parent) => { const g = new T.Group(); (parent || v.scene).add(g); return g; };
  v.put = (parent, m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); (parent || v.scene).add(m); return m; };
  v.ground = (w, d, c) => { const g = mk(new T.BoxGeometry(w, 0.3, d), c || 0xdfe8d0); g.position.y = -0.15; g.castShadow = false; v.scene.add(g); return g; };
  // labels that follow objects
  const tags = [];
  const tw = document.createElement("div"); tw.className = "lab-tags"; box.append(tw);
  const wp = new T.Vector3();
  v.tag = (obj, text, dy, cls) => {
    const e = document.createElement("span"); e.className = "lab-tag" + (cls ? " " + cls : ""); e.textContent = text; tw.append(e);
    const t = { obj, e, dy: dy || 0 }; tags.push(t); return e;
  };
  v.after = () => {
    const W = v.w(), H = v.h();
    for (const t of tags) {
      if (!t.obj.parent || !t.obj.visible || t.e.hidden) { t.e.style.opacity = 0; continue; }
      t.obj.getWorldPosition(wp); wp.y += t.dy; wp.project(v.camera);
      t.e.style.opacity = "";
      const hw = t.e.offsetWidth / 2 + 6; t.e.style.transform = `translate(${Math.max(hw, Math.min(W - hw, (wp.x * 0.5 + 0.5) * W)).toFixed(1)}px, ${Math.max(30, (-wp.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`;
    }
  };
  return v;
}
