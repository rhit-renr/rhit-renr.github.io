/* Home cover: the projects stand in a row like products in a photo studio. Point at one and the others fade to grey. */
import * as THREE from "three";
import { buildHorse } from "./horse.js?v=8";
import { buildFishing } from "./models.js?v=8";
import { buildCamera } from "./camera.js?v=2";
import { studio } from "./studio.js?v=8";
const box = document.querySelector("#stack"), link = document.querySelector("#pick"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 1, 100, 12000), look = new THREE.Vector3(), v = new THREE.Vector3();
studio(renderer, scene, 900, touch ? { lights: 4, map: 1024 } : {});
const group = name => { const g = new THREE.Group(); g.name = name; scene.add(g); return g; };
const horse = group("rocking-horse"), camera = group("tribute-camera"), fishing = group("fishing-game");
const [move, { mechanism }, { crank }] = await Promise.all([buildFishing(fishing), buildHorse(horse), buildCamera(camera)]);
const items = [fishing, horse, camera].map(g => {
  const mats = [], lines = [];
  g.traverse(o => { if (o.isMesh) mats.push({ m: o.material, c: o.material.color.clone() }); else if (o.isLine && o.visible) lines.push(o.material); });
  return { g, mats, lines, dim: 0, turn: 0, ry: 0, tag: document.querySelector(`#stack a[href="${g.name}/"]`) };
});
/* simple solid shapes that catch the cursor, so thin bars are easy to hit */
const proxy = (g, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); g.add(m); return m; };
const hit = [proxy(camera, 210, 230, 180, 0, 115, -20), proxy(camera, 150, 210, 90, -25, 330, 0), proxy(camera, 100, 90, 70, 85, 396, 0), proxy(fishing, 412, 112, 412, 0, 56, 0), proxy(fishing, 110, 170, 110, -120, 190, -130), proxy(horse, 172, 40, 172, 0, 20, 0), proxy(horse, 165, 125, 60, -4, 100, 0)];
const GREY = new THREE.Color(0xDCDDE0);
let tall = false, pad = 0, active = null, auto = 0, px = 0, want = 0, el = 13, dist = 1, seen = true, last = 0, sec = reduce ? 3.6 : 0;
const put = (i, x, z, k, deg, front) => { const it = items[i]; it.g.position.set(x, 0, z); it.g.scale.setScalar(k); it.ry = deg * Math.PI / 180; it.front = front; };
function size() {
  const w = box.clientWidth, h0 = box.clientHeight; tall = w / h0 < 1.3; /* the picture reaches above its box, so tall models are never cut off in short windows */ pad = tall ? 0 : Math.round(w * .06); const h = h0 + pad; link.style.top = -pad + "px"; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); let fit;
  if (tall) { put(0, 0, -860, .85, -34, 245); put(1, -196, 190, 1.22, -34, 150); put(2, 205, 190, .62, -32, 150); el = 21; look.set(0, 40, -230); fit = 790 / w * h; }
  else { put(0, -480, 0, .8, -3, 235); put(1, 40, 0, 1.7, -34, 235); put(2, 505, 0, .77, -30, 235); el = 13; look.set(0, 96 + pad * 750 / w / Math.cos(el * Math.PI / 180), 0); fit = 1500 / w * h; }
  dist = fit / 2 / Math.tan(cam.fov * Math.PI / 360); draw(0);
  /* the title block hangs over the tribute camera: shrink the camera until it stands clear of it */
  const b = document.querySelector(".block").getBoundingClientRect(), r = link.getBoundingClientRect();
  if (!tall && b.top < r.top) { let k = .77; while (k > .45 && r.top + (1 - v.set(505, 450 * k, 0).project(cam).y) / 2 * r.height < b.bottom + 14) k -= .01; put(2, 505, 0, k, -30, 235); draw(0); }
}
function draw(dt) {
  const e = el * Math.PI / 180; cam.position.set(0, Math.sin(e), Math.cos(e)).multiplyScalar(dist).add(look); cam.lookAt(look);
  mechanism(sec * 1.5, 0); move(sec); crank(-sec * 1.1);
  for (const it of items) {
    const on = active === it.g.name, to = active && !on ? 1 : 0, k = dt ? Math.min(1, dt * 7) : 1; it.dim += (to - it.dim) * k;
    it.turn += ((on && !reduce ? .3 : 0) - it.turn) * (dt ? Math.min(1, dt * 3) : 1); it.g.rotation.y = it.ry + it.turn + px * .22;
    for (const { m, c } of it.mats) m.color.copy(c).lerp(GREY, it.dim);
    for (const l of it.lines) l.opacity = 1 - it.dim * .6;
    it.tag.classList.toggle("on", on); v.set(it.g.position.x, 0, it.g.position.z + it.front).project(cam);
    it.tag.style.transform = `translate(${(v.x + 1) / 2 * box.clientWidth}px,${(1 - v.y) / 2 * (box.clientHeight + pad) - pad}px) translateX(-50%)`;
  }
  renderer.render(scene, cam);
}
function frame(ms) { if (!seen) return; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (!reduce) sec += dt; px += (want - px) * dt * 4; draw(dt); requestAnimationFrame(frame); }
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
function pick(e) { const r = link.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(hit)[0]; return h ? h.object.parent.name : null; }
function set(name) { active = name; if (name) link.href = name + "/"; else link.removeAttribute("href"); }
link.addEventListener("pointermove", e => { if (e.pointerType === "mouse") set(pick(e)); });
link.addEventListener("pointerdown", e => { set(pick(e)); clearInterval(auto); });
link.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") set(null); });
for (const { tag, g } of items) { for (const n of ["pointerenter", "focus"]) tag.addEventListener(n, () => { active = g.name; }); for (const n of ["pointerleave", "blur"]) tag.addEventListener(n, () => { active = null; }); }
if (!reduce) addEventListener("pointermove", e => { if (e.pointerType === "mouse") want = e.clientX / innerWidth - .5; });
/* no cursor on touch screens: each project takes a turn */
if (touch && !reduce) { let n = -1; auto = setInterval(() => { if (seen) { n = (n + 1) % 4; active = items[n]?.g.name || null; } }, 2600); }
link.appendChild(renderer.domElement); size(); box.classList.add("live"); addEventListener("resize", size); document.fonts?.ready.then(size);
new IntersectionObserver(([x]) => { const was = seen; seen = x.isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(frame); } }).observe(box);
requestAnimationFrame(frame);
