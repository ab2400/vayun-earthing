// Only used to make the product pictures in assets/renders/shop. The website does not load this file.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeRenderer, studioEnv } from './common.js';
const M = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide });
const cu = M('#e0875a', 0.9, 0.3), gi = M('#a7b0b5', 0.85, 0.46), hd = M('#c3cbd0', 0.9, 0.34), silver = M('#eef2f4', 1, 0.16), brass = M('#d9ab4a', 0.95, 0.28), steel = M('#8b959b', 0.95, 0.4);
const black = M('#26343b', 0, 0.55), green = M('#2f8a5b', 0, 0.55), frp = M('#7f9a8c', 0, 0.7), concrete = M('#cfd3d1', 0, 0.9), white = M('#f4f2ec', 0, 0.75), blue = M('#15566b', 0, 0.6), sun = M('#ffc23d', 0, 0.6), dark = M('#4a4542', 0, 1), clay = M('#cdb893', 0, 1), hole = M('#14242b', 0, 1), panel = M('#1d4a86', 0.3, 0.3);
function kit() {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const k = { g, add,
    cyl: (m, r1, r2, h, x, y, z, rx, rz) => add(new THREE.CylinderGeometry(r1, r2, h, 48), m, x, y, z, rx, 0, rz),
    box: (m, w, h, d, x, y, z, ry, r = 0.03) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, 0, ry),
    rod: (m, x, z, h, r = 0.11) => { k.cyl(m, r, r, h, x, h / 2 + 0.35, z); k.cyl(m, r, 0.015, 0.35, x, 0.175, z); },
    pipe: (m, r, t, len, x, y, z) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, r - t, 0, Math.PI * 2, true); s.holes.push(h); add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 48 }), m, x, y, z - len / 2); },
    electrode: (m, x = 0, z = 0, s = 1) => { k.cyl(m, 0.36 * s, 0.36 * s, 3 * s, x, 1.7 * s, z); k.cyl(brass, 0.4 * s, 0.4 * s, 0.16 * s, x, 3.2 * s, z); k.cyl(brass, 0.4 * s, 0.4 * s, 0.14 * s, x, 0.25 * s, z); k.box(m, 0.34 * s, 0.85 * s, 0.09 * s, x, 3.65 * s, z); for (const y of [3.55, 3.85]) k.cyl(hole, 0.055 * s, 0.055 * s, 0.1 * s, x, y * s, z, Math.PI / 2); },
    coil: (m, x = 0, z = 0, s = 1) => { for (let i = 0; i < 13; i++) add(new THREE.CylinderGeometry((0.62 + i * 0.066) * s, (0.62 + i * 0.066) * s, 0.5 * s, 72, 1, true), m, x, 0.25 * s, z); add(new THREE.RingGeometry(0.62 * s, 1.41 * s, 72, 13), m, x, 0.485 * s, z, -Math.PI / 2); for (let i = 0; i < 13; i += 1) add(new THREE.TorusGeometry((0.64 + i * 0.064) * s, 0.011 * s, 6, 72), steel, x, 0.5 * s, z, Math.PI / 2); k.box(m, 1.7 * s, 0.5 * s, 0.05 * s, x + 0.85 * s, 0.25 * s, z + 1.42 * s, 0, 0.01); },
    sack: (m, band, x = 0, z = 0, s = 1) => { k.box(m, 1.6 * s, 2.1 * s, 0.7 * s, x, 1.05 * s, z, 0, 0.3); k.box(m, 1.5 * s, 0.22 * s, 0.12 * s, x, 2.13 * s, z, 0, 0.05); k.box(band, 1.62 * s, 0.75 * s, 0.72 * s, x, 1.08 * s, z, 0, 0.3); },
    pile: (m, x, z, s = 1) => { add(new THREE.ConeGeometry(0.75 * s, 0.5 * s, 40, 6), m, x, 0.25 * s, z); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = (0.45 + (i % 5) * 0.11) * s; add(new THREE.IcosahedronGeometry((0.04 + (i % 3) * 0.02) * s, 0), m, x + Math.cos(a) * r, 0.05 * s, z + Math.sin(a) * r); } },
    round: (m, x = 0, z = 0, s = 1) => { k.cyl(m, 0.95 * s, 1.15 * s, 0.95 * s, x, 0.475 * s, z); k.cyl(m, 1.12 * s, 1.12 * s, 0.13 * s, x, 1.0 * s, z); k.cyl(m, 0.86 * s, 0.86 * s, 0.1 * s, x, 1.1 * s, z); k.box(black, 0.5 * s, 0.07 * s, 0.13 * s, x, 1.17 * s, z); },
  };
  return k;
}
const three = (m, r) => (k) => { k.rod(m, -0.62, 0.1, 3.2, r); k.rod(m, 0, 0, 3.5, r); k.rod(m, 0.62, -0.1, 3.2, r); };
const pipes = (m, r, t) => (k) => { k.pipe(m, r, t, 3, -r * 1.03, r, 0); k.pipe(m, r, t, 3, r * 1.03, r, 0.18); k.pipe(m, r, t, 3, 0, r * 2.75, -0.12); };
export const items = {
  'cu-electrode': (k) => k.electrode(cu), 'gi-electrode': (k) => k.electrode(hd),
  'bonded-rod': (k) => { three(cu, 0.13)(k); for (const [x, z, y] of [[-0.62, 0.1, 3.55], [0, 0, 3.85], [0.62, -0.1, 3.55]]) k.cyl(steel, 0.092, 0.092, 0.42, x, y + 0.2, z); },
  'cu-rod': three(cu, 0.12), 'gi-rod': three(gi, 0.14),
  'tclamp-rod': (k) => { k.rod(cu, 0, 0, 3, 0.13); k.box(cu, 1.35, 0.34, 0.12, 0, 3.4, 0); for (const x of [-0.45, 0.45]) { k.cyl(brass, 0.12, 0.12, 0.26, x, 3.4, 0, Math.PI / 2); } k.box(brass, 0.36, 0.42, 0.34, 0, 3.4, 0); },
  'solar-rod': (k) => { k.rod(cu, 1.35, 0.7, 2.4, 0.11); k.box(brass, 0.36, 0.26, 0.36, 1.35, 2.62, 0.7); const p = new THREE.Group(); const a = kit(); a.box(white, 2.3, 0.09, 1.6, 0, 0, 0); a.box(panel, 2.16, 0.1, 1.46, 0, 0.012, 0, 0, 0.01); for (let i = 1; i < 4; i++) a.box(white, 0.02, 0.105, 1.46, -1.08 + i * 0.54, 0.014, 0, 0, 0.005); a.box(white, 2.16, 0.105, 0.02, 0, 0.014, 0, 0, 0.005); p.add(a.g); p.rotation.x = 0.6; p.position.set(-0.4, 1.25, -0.2); k.g.add(p); for (const x of [-1.2, 0.4]) { k.cyl(gi, 0.05, 0.05, 1.6, x, 0.8, -0.65); k.cyl(gi, 0.05, 0.05, 0.85, x, 0.42, 0.3); } },
  'gi-pipe': pipes(gi, 0.42, 0.06), 'hdgi-pipe': pipes(hd, 0.52, 0.13), 'cu-pipe': pipes(cu, 0.42, 0.07),
  'gi-strip': (k) => k.coil(gi), 'hdgi-strip': (k) => { k.coil(hd, 0, 0); k.g.children.slice().forEach((o) => { const c = o.clone(); c.position.y += 0.53; c.rotation.z += o.geometry.type === 'RoundedBoxGeometry' ? 0 : 0; if (o.geometry.type !== 'RoundedBoxGeometry') k.g.add(c); }); }, 'silver-strip': (k) => k.coil(silver),
  backfill: (k) => { k.sack(white, blue); k.pile(dark, 1.25, 0.9); }, bentonite: (k) => { k.sack(M('#e9d6ae', 0, 0.8), M('#b9481a', 0, 0.7)); k.pile(clay, 1.25, 0.9); },
  'pvc-cover': (k) => k.round(green), 'frp-cover': (k) => { k.box(frp, 2.2, 0.55, 2.2, 0, 0.28, 0, 0, 0.08); k.box(M('#93ad9f', 0, 0.7), 1.95, 0.14, 1.95, 0, 0.62, 0, 0, 0.05); for (let i = 0; i < 6; i++) k.box(frp, 1.6, 0.04, 0.07, 0, 0.7, -0.65 + i * 0.26, 0, 0.01); for (const x of [-0.8, 0.8]) k.cyl(steel, 0.06, 0.06, 0.06, x, 0.71, 0.8); },
  chamber: (k) => { const g = new THREE.CylinderGeometry(1.25, 1.62, 1.35, 4, 1, true); k.add(g, concrete, 0, 0.68, 0, 0, Math.PI / 4); k.add(new THREE.CylinderGeometry(1.08, 1.4, 1.34, 4, 1, true), concrete, 0, 0.68, 0, 0, Math.PI / 4); for (const [x, z, w, d] of [[0, 0.83, 1.78, 0.12], [0, -0.83, 1.78, 0.12], [0.83, 0, 0.12, 1.78], [-0.83, 0, 0.12, 1.78]]) k.box(concrete, w, 0.07, d, x, 1.36, z, 0, 0.02); k.electrode(cu, 0, 0, 0.42); k.box(green, 1.7, 0.12, 1.7, 1.35, 0.55, 1.35, 0.3, 0.05).rotation.x = -0.6; },
  clamp: (k) => { k.cyl(cu, 0.2, 0.2, 2.6, 0, 1.3, 0); const s = new THREE.Shape(); s.absarc(0, 0, 0.62, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, 0.3, 0, Math.PI * 2, true); s.holes.push(h); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, curveSegments: 40 }), brass, 0, 1, 0, -Math.PI / 2); k.box(brass, 0.6, 0.6, 0.6, 0.62, 1.3, 0, 0, 0.08); k.cyl(steel, 0.15, 0.15, 0.7, 1.15, 1.3, 0, 0, Math.PI / 2); k.add(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 6), steel, 1.5, 1.3, 0, 0, 0, Math.PI / 2); },
  coupling: (k) => { k.cyl(cu, 0.3, 0.3, 1.1, 0, 0.55, 0); k.add(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 48), brass, 0, 1.6, 0); for (const y of [1.0, 2.2]) k.cyl(brass, 0.55, 0.55, 0.12, 0, y, 0); k.cyl(cu, 0.3, 0.3, 0.75, 0, 2.95, 0); for (let i = 0; i < 6; i++) k.add(new THREE.TorusGeometry(0.3, 0.028, 8, 48), cu, 0, 2.42 + i * 0.11, 0, Math.PI / 2); },
  'driving-head': (k) => { k.cyl(steel, 0.42, 0.42, 0.75, 0, 1.35, 0); k.cyl(steel, 0.62, 0.5, 0.4, 0, 1.9, 0); k.cyl(hd, 0.6, 0.62, 0.08, 0, 2.13, 0); k.cyl(cu, 0.28, 0.28, 1, 0, 0.5, 0); },
  connector: (k) => { k.cyl(cu, 0.17, 0.17, 2.6, -0.4, 1.3, 0); k.box(brass, 1.5, 0.75, 0.7, 0.1, 1.35, 0, 0, 0.1); k.cyl(steel, 0.13, 0.13, 0.5, 0.15, 1.85, 0); k.add(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 6), steel, 0.15, 2.05, 0); for (let i = 0; i < 7; i++) { const a = i * 1.047; k.cyl(cu, 0.075, 0.075, 1.9, 1.55, 1.35 + (i ? Math.sin(a) * 0.15 : 0), i ? Math.cos(a) * 0.15 : 0, 0, Math.PI / 2); } k.cyl(green, 0.27, 0.27, 0.9, 2.3, 1.35, 0, 0, Math.PI / 2); },
  'cu-arrester': (k) => { k.box(cu, 1.3, 0.12, 1.3, 0, 0.06, 0); for (const x of [-0.48, 0.48]) for (const z of [-0.48, 0.48]) k.cyl(steel, 0.08, 0.08, 0.1, x, 0.16, z); k.cyl(cu, 0.13, 0.13, 2.7, 0, 1.45, 0); k.cyl(brass, 0.24, 0.24, 0.3, 0, 0.27, 0); k.add(new THREE.SphereGeometry(0.34, 40, 28), cu, 0, 2.9, 0); k.cyl(cu, 0.012, 0.11, 1, 0, 3.6, 0); },
  spike: (k) => { for (const [x, h] of [[-0.55, 2.6], [0, 3.3], [0.55, 2.6]]) { k.cyl(brass, 0.21, 0.21, 0.36, x, 0.18, 0); k.cyl(cu, 0.14, 0.14, h * 0.6, x, 0.36 + h * 0.3, 0); k.cyl(cu, 0.008, 0.14, h * 0.4, x, 0.36 + h * 0.8, 0); } },
  'multi-spike': (k) => { k.cyl(cu, 0.13, 0.13, 2.2, 0, 1.1, 0); k.add(new THREE.SphereGeometry(0.38, 40, 28), cu, 0, 2.35, 0); k.cyl(cu, 0.01, 0.09, 1.3, 0, 3.2, 0); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, t = 0.75, d = new THREE.Vector3(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)); const o = k.add(new THREE.CylinderGeometry(0.01, 0.075, 1.15, 24), cu); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); o.position.set(0, 2.35, 0).addScaledVector(d, 0.85); } k.cyl(brass, 0.22, 0.22, 0.3, 0, 0.15, 0); },
  kit: (k) => { k.sack(white, blue, -0.9, -0.5, 0.95); k.electrode(cu, 0.55, -0.55, 0.78); k.round(green, 0.95, 0.75, 0.6); k.coil(gi, -0.75, 1.05, 0.5); },
};
export function shop(canvas) {
  const r = makeRenderer(canvas, { preserveDrawingBuffer: true }), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
  r.toneMapping = THREE.NeutralToneMapping; r.setPixelRatio(1); r.setSize(560, 560, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = studioEnv(r);
  return (id) => {
    const scene = new THREE.Scene(), k = kit(); scene.environment = env; scene.environmentIntensity = 0.75; items[id](k); scene.add(k.g);
    const sun = new THREE.DirectionalLight('#fff3df', 2.4); sun.position.set(-4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#c9b79f', 0.7));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    // fit the product to the picture
    const box = new THREE.Box3().setFromObject(k.g), mid = box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(0.62, 0.52, 0.85).normalize();
    let d = 12; for (let n = 0; n < 6; n++) { cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld(); let m = 0; const v = new THREE.Vector3(); k.g.updateMatrixWorld(true); k.g.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); } }); d *= m / 0.86; }
    r.render(scene, cam);
  };
}
window.VayunShop = { shop, ids: Object.keys(items) };
