/* LEGO tribute camera: geometry and colours read from the SolidWorks part (mm). The crank turns about its own shaft. */
import * as THREE from "three";
const COL = { black: 0x2a2d35, silver: 0x9da1aa, white: 0xf1f1ee, grey: 0x7d818a, wood: 0x8f5527, pale: 0xe4ded2, red: 0xe23a32 };
const PIVOT = [-22.5, 148, 0];
export async function buildCamera(scene) {
  const data = await fetch(new URL("./camera.json", import.meta.url)).then(r => { if (!r.ok) throw new Error("model " + r.status); return r.json(); });
  const bin = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const parts = {}, root = new THREE.Group(); root.position.y = 188.3; scene.add(root);
  for (const d of data) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(bin(d.p, Int16Array), v => v / 100), 3)); g.setAttribute("normal", new THREE.BufferAttribute(bin(d.n, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(bin(d.i, Uint16Array), 1));
    const shiny = d.col === "silver" || d.col === "grey", mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COL[d.col], roughness: shiny ? .32 : d.col === "black" ? .42 : .55, metalness: shiny ? .35 : 0, side: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    if (!parts[d.part]) { parts[d.part] = new THREE.Group(); root.add(parts[d.part]); }
    if (d.part === "crank") { mesh.position.set(-PIVOT[0], -PIVOT[1], 0); parts.crank.position.set(...PIVOT); }
    parts[d.part].add(mesh);
  }
  return { root, parts, crank: a => { parts.crank.rotation.z = a; } };
}
