/* Spaghetti bridge and fishing game, redrawn for the web in the same style as the rocking horse (mm).
   Bridge: node positions solved from the member lengths in the 2023 design report.
   Fishing game: 406 mm board from the laser-cut drawing; tower and fish are the original 3D-print files. */
import * as THREE from "three";
const V = (x, y, z) => new THREE.Vector3(x, y, z), BLUE = 0x2433E6, PASTA = 0xFFC03D, STRAND = 0xF9CB66, WOOD = 0xF9E6CF, EDGE = 0xF2D5B0, LILAC = 0x8E7BEA, CORAL = 0xFF7A59, INK = 0x3A3F55;
const kit = root => {
  const add = (g, color, parent = root, angle = 25, lines = true) => {
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    m.castShadow = m.receiveShadow = true; if (lines) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, angle), new THREE.LineBasicMaterial({ color: 0x15171c, transparent: true }))); parent.add(m); return m;
  };
  const box = (w, h, d, x, y, z, c, p) => { const m = add(new THREE.BoxGeometry(w, h, d), c, p); m.position.set(x, y, z); return m; };
  const bar = (a, b, t, c, lines) => { const m = add(new THREE.BoxGeometry(t, t, a.distanceTo(b)), c, root, 25, lines); m.position.copy(a).lerp(b, .5); m.lookAt(b.clone()); return m; };
  return { add, box, bar };
};

export function buildBridge(root) {
  const { box, bar } = kit(root), H = 8;
  const half = [[0, 190], [110, 170], [180, 130], [240, 70], [280, 0]], arch = [...half.slice(1).reverse().map(([x, y]) => [-x, y]), ...half];
  for (const z of [-52, 52]) {
    for (let i = 0; i < arch.length - 1; i++) bar(V(arch[i][0], arch[i][1] + H, z), V(arch[i + 1][0], arch[i + 1][1] + H, z), 10, PASTA);
    bar(V(-284, H, z), V(284, H, z), 9, PASTA);
    for (const [x, y] of arch.slice(1, -1)) bar(V(x, y + H, z), V(0, H + 4, z), 4, STRAND);
    box(56, 30, 13, 0, H + 6, z, BLUE);
  }
  for (const [x, y] of arch.filter((_, i) => i % 2 === 0 || i === 3 || i === 5)) bar(V(x, y + H, -52), V(x, y + H, 52), 8, PASTA);
  for (const x of [-200, -120, 120, 200]) bar(V(x, H, -52), V(x, H, 52), 7, PASTA);
  for (let i = 0; i < 17; i++) bar(V(-278, H + 6, -43 + i * 5.4), V(278, H + 6, -43 + i * 5.4), 2, STRAND, false);
  box(92, 7, 86, 0, H + 11, 0, WOOD);
}

export async function buildFishing(root) {
  const data = await fetch(new URL("./fishing.json", import.meta.url)).then(r => { if (!r.ok) throw new Error("model " + r.status); return r.json(); });
  const { add, box } = kit(root), TOP = 110;
  const stl = (n, c, p, a) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(data[n], 3)); g.computeVertexNormals(); g.computeBoundingBox(); return add(g, c, p, a); };
  box(400, 50, 400, 0, 27, 0, EDGE); box(406, 54, 406, 0, 82, 0, WOOD); box(6, 60, 406, 206, TOP + 18, 0, EDGE);
  const flat = (pts, c, y, h) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const m = add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), c, root, 40); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const curve = p => new THREE.SplineCurve(p.map(([x, z]) => new THREE.Vector2(x, z))).getPoints(60).map(v => [v.x, v.y]);
  flat([...curve([[20, -202], [35, -150], [0, -95], [-40, -60], [-75, -12], [-110, -8], [-125, -50], [-160, -78], [-202, -85]]), ...curve([[-202, 30], [-150, 40], [-100, 85], [-20, 105], [40, 70], [60, 20], [110, -10], [115, -70], [145, -130], [150, -202]])], BLUE, TOP - .5, 1.5);
  box(100, 2, 112, -140, TOP, 134, INK); box(84, 6, 30, 100, TOP + 1, 150, INK); box(72, 2, 18, 100, TOP + 4.5, 150, 0x9AA4F7);
  const knob = add(new THREE.CylinderGeometry(6, 6, 16, 24), CORAL); knob.position.set(20, TOP + 7, 150);
  const arm = new THREE.Group(); arm.position.set(-120, TOP, -130); root.add(arm);
  const drum = add(new THREE.CylinderGeometry(42, 42, 40, 48), LILAC, arm); drum.position.y = 18;
  const tower = stl("tower", LILAC, arm, 30); const tb = tower.geometry.boundingBox; tower.position.set(-(tb.min.x + tb.max.x) / 2, 38, -(tb.min.z + tb.max.z) / 2);
  box(24, 24, 13, 0, 122, -17, BLUE, arm);
  const rod = new THREE.Group(); rod.position.set(0, 128, 0); arm.add(rod); const L = 230;
  box(L * .5, 12, 8, L * .25, 0, 0, LILAC, rod); box(L * .5, 8, 7, L * .75, 2, 0, LILAC, rod); 
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, -1, 0)]), new THREE.LineBasicMaterial({ color: 0x15171c, transparent: true })); root.add(line);
  const hook = add(new THREE.CylinderGeometry(7, 7, 8, 24), INK), fish = new THREE.Group(); root.add(fish);
  const f = stl("fish", CORAL, fish, 30); f.geometry.center(); f.geometry.computeBoundingBox(); f.children[0].geometry.dispose(); f.children[0].geometry = new THREE.EdgesGeometry(f.geometry, 30); f.scale.setScalar(1.5);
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
