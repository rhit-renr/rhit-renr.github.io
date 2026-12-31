/* Rocking horse: geometry exported from the SolidWorks assembly, motion solved from its real dimensions (mm). */
import * as THREE from "three";
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const BLUE = new THREE.Color(0x2433E6);
export async function buildHorse(scene) {
const data = await fetch(new URL("./horse.json", import.meta.url)).then(r => { if (!r.ok) throw new Error("model " + r.status); return r.json(); });
scene.add(new THREE.HemisphereLight(0xffffff, 0xf0dcd2, 2.35));
const sun = new THREE.DirectionalLight(0xffffff, 1.55); sun.position.set(120, 320, 200); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6;
Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 50, far: 800 }); scene.add(sun);

/* ---------- parts, straight from the CAD file (units: mm) ---------- */
const bin = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const parts = {};
function part(name, color, parent) {
  const d = data[name], g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(bin(d.p, Int16Array), v => v / 100), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(bin(d.n, Int8Array), 3, true));
  g.setIndex(new THREE.BufferAttribute(bin(d.i, Uint16Array), 1));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  m.castShadow = m.receiveShadow = true;
  const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(bin(d.e, Int16Array), v => v / 100), 3));
  m.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x15171c, transparent: true })));
  m.userData = { own: new THREE.Color(color), hot: 0, see: 1 }; parent.add(m); parts[name] = m; return m;
}
const grp = () => { const g = new THREE.Group(); scene.add(g); return g; };
const horse = grp(), diskG = grp(), linkG = grp(), motorG = grp(), coverG = grp(), baseG = grp(), innerG = grp();
part("body", 0xFF7A59, horse); part("rockers", 0xFFC03D, horse); part("disk", 0x2433E6, diskG); part("link", 0xFFC03D, linkG);
part("motor", 0x6E7BF2, motorG); part("cover", 0x9AA4F7, coverG); part("base", 0xF9E6CF, baseG); part("inner", 0xF2D5B0, innerG);
const home = { motor: V(52.5, 39.895, -71), cover: V(83.5, 37.895, -45), inner: V(31.32, 2, 25.885) };
motorG.rotation.x = Math.PI / 2; coverG.rotation.y = Math.PI / 2;

/* ---------- mechanism: disk turns, link follows, horse rolls on its arc ---------- */
const R = 135, CR = Math.hypot(4.93, 5.66), A0 = Math.atan2(-5.66, 4.93), DX = 58.5, DY = 44.895, X0 = -2.08, CY = 167.75, LINK = 17;
let tilt = .016;
const hole = t => [X0 - R * t + 65 * Math.cos(t) + 112.58 * Math.sin(t), CY + 65 * Math.sin(t) - 112.58 * Math.cos(t)];
function mechanism(turn, ex) {
  const a = A0 + turn, px = DX + CR * Math.cos(a), py = DY + CR * Math.sin(a);
  const err = t => { const h = hole(t); return Math.hypot(h[0] - px, h[1] - py) - LINK; };
  for (let i = 0; i < 6; i++) tilt -= err(tilt) / ((err(tilt + 1e-5) - err(tilt - 1e-5)) / 2e-5);
  const h = hole(tilt), s = Math.sin(tilt), c = Math.cos(tilt);
  horse.rotation.z = tilt; horse.position.set(X0 - R * tilt + 130 * s, CY - 130 * c + 95 * ex, -26.095);
  diskG.rotation.z = turn; diskG.position.set(DX + 70 * ex, DY + 20 * ex, -40.73);
  linkG.rotation.z = Math.atan2(h[1] - py, h[0] - px) - Math.PI / 2; linkG.position.set(px + 70 * ex, py + 48 * ex, -34.208);
  motorG.position.copy(home.motor).add(V(70 * ex, 20 * ex, -45 * ex)); coverG.position.copy(home.cover).add(V(70 * ex, 85 * ex, -45 * ex));
  innerG.position.copy(home.inner).add(V(0, -62 * ex, 0));
}

return { parts, mechanism };
}
