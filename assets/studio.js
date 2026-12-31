/* One photo studio for every model: soft box reflections, a wide key light and a soft floor shadow. */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export function studio(renderer, scene, span, { lights = 6, map = 2048 } = {}) {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .62; pm.dispose();
  /* several weak lights spread out act like one big soft light */
  for (let i = 0; i < lights; i++) {
    const a = i * 2.4, r = .34 * Math.sqrt((i + .5) / lights), l = new THREE.DirectionalLight(0xfffaf2, 2.1 / lights);
    l.position.set(-.42 + r * Math.cos(a), 1, .46 + r * Math.sin(a)).multiplyScalar(span * 1.6); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.radius = 5; l.shadow.bias = -.0005; l.shadow.normalBias = span * .0011;
    Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: span * .1, far: span * 4 }); scene.add(l);
  }
  const mat = new THREE.ShadowMaterial({ color: 0x24242e, opacity: .3 });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <shadowmask_pars_fragment>", THREE.ShaderChunk.shadowmask_pars_fragment.replace("float shadow = 1.0;", "float shadow = 0.0;").replaceAll("shadow *=", "shadow +=").replace("return shadow;", "return shadow / float( NUM_DIR_LIGHT_SHADOWS );")); };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span * 6, span * 6), mat); floor.rotation.x = -Math.PI / 2; floor.position.y = -.2; floor.receiveShadow = true; scene.add(floor);
  return floor;
}
