/* Spaghetti bridge and fishing game, redrawn for the web in the same style as the rocking horse (mm).
   Bridge: node positions solved from the member lengths in the 2023 design report.
   Fishing game: 406 mm board from the laser-cut drawing; tower and fish are the original 3D-print files. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), BLUE = 0x2433E6, PASTA = 0xF2B544, STRAND = 0xF6C765, WOOD = 0xF0D9B5, EDGE = 0xDDBB8C, LILAC = 0x7D6BE0, CORAL = 0xF0603F, INK = 0x24262d;
/* faint wood grain, drawn once */
const grain = () => { const c = document.createElement("canvas"); c.width = 64; c.height = 512; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 64, 512); let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(120,78,30,${.02 + rnd() * .07})`; x.fillRect(0, rnd() * 512, 64, .6 + rnd() * 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const kit = root => {
  const add = (g, color, parent = root, o = {}) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .55, ...o })); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, x, y, z, c, p, o) => { const m = add(new RoundedBoxGeometry(w, h, d, 3, Math.min(2.2, Math.min(w, h, d) * .3)), c, p, o); m.position.set(x, y, z); return m; };
  return { add, box };
};

export function buildBridge(root) {
  const { add, box } = kit(root), H = 6, thick = [], thin = [], q = new THREE.Quaternion(), up = V(0, 1, 0);
  /* a bar is a bundle of round spaghetti, like the real one */
  const bar = (a, b, t, one) => { const d = b.clone().sub(a), len = d.length(); q.setFromUnitVectors(up, d.normalize()); const r = one ? t / 2 : t / 5.4;
    for (let i = 0; i < (one ? 1 : 7); i++) { const g = new THREE.CylinderGeometry(r, r, len + (one ? 0 : 3), 10), k = i * Math.PI / 3; if (i) g.translate(Math.cos(k) * r * 1.9, 0, Math.sin(k) * r * 1.9); g.applyQuaternion(q); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); (one ? thin : thick).push(g); } };
  const half = [[0, 190], [110, 170], [180, 130], [240, 70], [280, 0]], arch = [...half.slice(1).reverse().map(([x, y]) => [-x, y]), ...half];
  for (const z of [-52, 52]) {
    for (let i = 0; i < arch.length - 1; i++) bar(V(arch[i][0], arch[i][1] + H, z), V(arch[i + 1][0], arch[i + 1][1] + H, z), 11);
    bar(V(-284, H, z), V(284, H, z), 10);
    for (const [x, y] of arch.slice(1, -1)) bar(V(x, y + H, z), V(0, H + 4, z), 4.4, true);
    box(50, 26, 15, 0, H + 6, z, BLUE);
  }
  for (const [x, y] of arch.filter((_, i) => i % 2 === 0 || i === 3 || i === 5)) bar(V(x, y + H, -52), V(x, y + H, 52), 8);
  for (const x of [-200, -120, 120, 200]) bar(V(x, H, -52), V(x, H, 52), 7);
  for (let i = 0; i < 17; i++) bar(V(-278, H + 6, -43 + i * 5.4), V(278, H + 6, -43 + i * 5.4), 2.6, true);
  add(mergeGeometries(thick), PASTA, root, { roughness: .42 }); add(mergeGeometries(thin), STRAND, root, { roughness: .42 });
}

export async function buildFishing(root) {
  const data = await fetch(new URL("./fishing.json", import.meta.url)).then(r => { if (!r.ok) throw new Error("model " + r.status); return r.json(); });
  const { add, box } = kit(root), TOP = 110;
  const stl = (n, c, p) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(data[n], 3)); g.computeVertexNormals(); g.computeBoundingBox(); return add(g, c, p, { roughness: .5 }); };
  const wood = { map: grain(), roughness: .72 };
  box(400, 54, 400, 0, 27, 0, EDGE, root, wood); box(406, 55, 406, 0, 82, 0, WOOD, root, wood); box(6, 60, 406, 206, TOP + 18, 0, WOOD, root, wood);
  const flat = (pts, c, y, h) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const m = add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), c, root, { roughness: .35 }); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const curve = p => new THREE.SplineCurve(p.map(([x, z]) => new THREE.Vector2(x, z))).getPoints(60).map(v => [v.x, v.y]);
  flat([...curve([[20, -202], [35, -150], [0, -95], [-40, -60], [-75, -12], [-110, -8], [-125, -50], [-160, -78], [-202, -85]]), ...curve([[-202, 30], [-150, 40], [-100, 85], [-20, 105], [40, 70], [60, 20], [110, -10], [115, -70], [145, -130], [150, -202]])], BLUE, TOP - .5, 1.5);
  box(100, 2, 112, -140, TOP, 134, INK); box(84, 6, 30, 100, TOP + 1, 150, INK); box(72, 2, 18, 100, TOP + 4.5, 150, 0x9AA4F7);
  const knob = add(new THREE.CylinderGeometry(6, 6, 16, 24), CORAL); knob.position.set(20, TOP + 7, 150);
  const arm = new THREE.Group(); arm.position.set(-120, TOP, -130); root.add(arm);
  const drum = add(new THREE.CylinderGeometry(42, 42, 40, 48), LILAC, arm); drum.position.y = 18;
  const tower = stl("tower", LILAC, arm); const tb = tower.geometry.boundingBox; tower.position.set(-(tb.min.x + tb.max.x) / 2, 38, -(tb.min.z + tb.max.z) / 2);
  box(24, 24, 13, 0, 122, -17, BLUE, arm);
  const rod = new THREE.Group(); rod.position.set(0, 128, 0); arm.add(rod); const L = 230;
  box(L * .5, 12, 8, L * .25, 0, 0, LILAC, rod); box(L * .5, 8, 7, L * .75, 2, 0, LILAC, rod); 
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, -1, 0)]), new THREE.LineBasicMaterial({ color: 0x15171c, transparent: true })); root.add(line);
  const hook = add(new THREE.CylinderGeometry(7, 7, 8, 24), INK), fish = new THREE.Group(); root.add(fish);
  const f = stl("fish", CORAL, fish); f.geometry.center(); f.scale.setScalar(1.5);
  const DROP = 92, base = V(-120, TOP + 128, -130), dir = a => V(Math.cos(a), 0, -Math.sin(a));
  const ease = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  const yFish = -Math.atan2(150, 175), yZone = -Math.atan2(255, -20), UP = .62, fh = 18, tip = V(0, 0, 0);
  const spot = base.clone().addScaledVector(dir(yFish), L); spot.y = TOP + fh;
  /* the real control loop: scan, align, lower, lift, go back, drop */
  return function move(sec) {
    const t = (sec % 11) / 11, yaw = yZone + (yFish - yZone) * (ease(t, .04, .24) - ease(t, .5, .68));
    const p = UP * (1 - ease(t, .26, .36) + ease(t, .42, .5) - ease(t, .7, .78) + ease(t, .84, .92));
    arm.rotation.y = yaw; rod.rotation.z = p; tip.copy(base).addScaledVector(dir(yaw), L * Math.cos(p)); tip.y += L * Math.sin(p);
    hook.position.set(tip.x, tip.y - DROP, tip.z); line.geometry.setFromPoints([tip, hook.position]);
    const held = t > .38 && t < .81; if (held) fish.position.set(tip.x, tip.y - DROP - fh, tip.z);
    else if (t >= .81) { fish.position.copy(base).addScaledVector(dir(yZone), L); fish.position.y = TOP + fh; } else fish.position.copy(spot);
    fish.rotation.y = held || t >= .81 ? yaw - yFish : 0; const s = t > .93 ? 1 - ease(t, .93, .97) : ease(t, 0, .04); fish.scale.setScalar(Math.max(.001, s));
  };
}
