/* Home cover: three projects in one scene. Point at one and the others fade to grey. */
import * as THREE from "three";
import { buildHorse, V, BLUE } from "./horse.js?v=3";
import { buildBridge, buildFishing } from "./models.js?v=3";
const box = document.querySelector("#stack"), link = document.querySelector("#pick"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 50, 9000), look = V(0, 0, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0xf0dcd2, 2.35));
const sun = new THREE.DirectionalLight(0xffffff, 1.55); sun.position.set(300, 800, 500); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4; sun.shadow.bias = -.0006; sun.shadow.normalBias = .7;
Object.assign(sun.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 50, far: 2200 }); scene.add(sun);

const group = name => { const g = new THREE.Group(); g.name = name; scene.add(g); return g; };
const bridge = group("spaghetti-bridge"), fishing = group("fishing-game"), horse = group("rocking-horse");
buildBridge(bridge);
const [move, { mechanism, parts }] = await Promise.all([buildFishing(fishing), buildHorse(horse)]);
parts.disk.material.color.copy(BLUE); horse.children.filter(o => o.isLight).forEach(o => horse.remove(o));

const items = [horse, bridge, fishing].map(g => {
  const mats = [], lines = [];
  g.traverse(o => { if (o.isMesh) mats.push({ m: o.material, c: o.material.color.clone() }); else if (o.isLine) { o.material.transparent = true; lines.push(o.material); } });
  return { g, mats, lines, dim: 0, label: document.querySelector(`#stack a[href="${g.name}/"] b`)?.parentElement };
});
/* simple solid shapes that catch the cursor, so thin bars are easy to hit */
const proxy = (g, geo, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); g.add(m); return m; };
const s = new THREE.Shape([[-285, 0], [-240, 85], [-180, 145], [-110, 185], [0, 205], [110, 185], [180, 145], [240, 85], [285, 0]].map(p => new THREE.Vector2(...p)));
const hit = [proxy(bridge, new THREE.ExtrudeGeometry(s, { depth: 110, bevelEnabled: false }), 0, 0, -55), proxy(fishing, new THREE.BoxGeometry(406, 112, 406), 0, 56, 0), proxy(fishing, new THREE.BoxGeometry(80, 150, 80), -120, 180, -130), proxy(horse, new THREE.BoxGeometry(172, 40, 172), 0, 20, 0), proxy(horse, new THREE.BoxGeometry(165, 125, 60), -4, 100, 0)];

const GREY = new THREE.Color(0xDDDFE4), LAB = { "spaghetti-bridge": V(150, 215, 0), "fishing-game": V(-150, -75, 203), "rocking-horse": V(-66, -30, 85) };
let tall = false, active = null, auto = -1, az = 34, el = 21, wantAz = 34, wantEl = 21, seen = true, last = 0, sec = reduce ? 3.6 : 0, fit = 1;
const AX = 34 * Math.PI / 180, put = (g, right, near, up, k, ry) => { g.position.set(right * Math.cos(AX) + near * Math.sin(AX), up, -right * Math.sin(AX) + near * Math.cos(AX)); g.scale.setScalar(k); g.rotation.y = ry; };
function size() {
  const w = box.clientWidth, h = box.clientHeight; tall = w / h < 1.15; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (tall) { put(bridge, 0, -240, 34, .92, .32); put(fishing, -95, 40, 0, .66, 0); put(horse, 125, 200, 0, 1.12, 0); look.set(5, 70, -4); fit = 610 / w * h; }
  else { put(bridge, 95, -230, 0, 1.02, .3); put(fishing, -165, 60, 0, .74, 0); put(horse, 175, 190, 0, 1.38, 0); look.set(-12, 62, 9); fit = Math.max(535, 815 / w * h); }
  draw(0);
}
const v = V(0, 0, 0);
function draw(dt) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180, d = fit / 2 / Math.tan(cam.fov * Math.PI / 360);
  cam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d).add(look); cam.lookAt(look);
  mechanism(sec * 1.6, 0); move(sec);
  for (const it of items) {
    const to = active && active !== it.g.name ? 1 : 0; it.dim += dt ? (to - it.dim) * Math.min(1, dt * 9) : to - it.dim;
    for (const { m, c } of it.mats) { m.color.copy(c).lerp(GREY, it.dim); m.emissive.copy(GREY).multiplyScalar(it.dim * .22); }
    for (const l of it.lines) l.opacity = 1 - it.dim * .72;
    if (it.label) { it.label.classList.toggle("on", active === it.g.name); if (tall) { it.label.style.transform = `translate(${(box.clientWidth - it.label.offsetWidth) / 2}px,${box.clientHeight - 44}px)`; continue; } v.copy(LAB[it.g.name]); it.g.localToWorld(v).project(cam); it.label.style.transform = `translate(${Math.max(12, Math.min((v.x + 1) / 2 * box.clientWidth, box.clientWidth - it.label.offsetWidth - 16))}px,${(1 - v.y) / 2 * box.clientHeight}px)`; }
  }
  renderer.render(scene, cam);
}
function frame(ms) { if (!seen) return; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (!reduce) sec += dt; az += (wantAz - az) * dt * 4; el += (wantEl - el) * dt * 4; draw(dt); requestAnimationFrame(frame); }
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
function pick(e) { const r = box.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(hit)[0]; return h ? h.object.parent.name : null; }
function set(name) { active = name; if (name) link.href = name + "/"; else link.removeAttribute("href"); }
link.addEventListener("pointermove", e => { if (e.pointerType === "mouse") set(pick(e)); });
link.addEventListener("pointerdown", e => { const n = pick(e); set(n); clearInterval(auto); });
link.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") set(null); });
for (const it of items) if (it.label) { it.label.addEventListener("focus", () => { active = it.g.name; }); it.label.addEventListener("blur", () => { active = null; }); }
if (!reduce) addEventListener("pointermove", e => { if (e.pointerType === "mouse") { wantAz = 34 + (e.clientX / innerWidth - .5) * 16; wantEl = 21 + (e.clientY / innerHeight - .5) * 8; } });
/* no cursor on touch screens: each project takes a turn */
if (touch && !reduce) { let n = -1; const names = ["rocking-horse", "spaghetti-bridge", "fishing-game", null]; auto = setInterval(() => { if (seen) { n = (n + 1) % 4; active = names[n]; } }, 2600); }
link.appendChild(renderer.domElement); size(); box.classList.add("live"); addEventListener("resize", size);
new IntersectionObserver(([x]) => { const was = seen; seen = x.isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(frame); } }).observe(box);
requestAnimationFrame(frame);
