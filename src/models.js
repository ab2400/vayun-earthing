import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mats, rng } from './common.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const cyl = (r1, r2, h, s = 48) => new THREE.CylinderGeometry(r1, r2, h, s);
const lathe = (pts, s = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), s);

// Every model returns: group, parts [{ obj, move, label, at }] and the height it needs on screen.
// "move" is where the part travels when the product is taken apart.

export function buildESE() {
  const group = new THREE.Group();
  const steel = mats.steel(); steel.side = THREE.DoubleSide;
  const dark = mats.darkSteel();
  const part = (label, at, move) => { const obj = new THREE.Group(); group.add(obj); return { obj, label, at, move }; };

  const tip = part('Pointed air terminal', V(0, 1.15, 0), V(0, 0.62, 0));
  tip.obj.add(mesh(lathe([[0, 1.62], [0.012, 1.58], [0.05, 1.25], [0.055, 0.72], [0.1, 0.7], [0.12, 0.62], [0.12, 0.55], [0, 0.55]]), steel));

  const cap = part('Stainless steel housing', V(0.3, 0.32, 0), V(0, 0.34, 0));
  cap.obj.add(mesh(lathe([[0.13, 0.57], [0.16, 0.54], [0.2, 0.43], [0.28, 0.32], [0.38, 0.23], [0.435, 0.15], [0.44, 0.1], [0.42, 0.1]]), steel));

  const core = part('Triggering unit', V(0.2, 0.05, 0), V(0, 0.02, 0));
  core.obj.add(mesh(cyl(0.2, 0.2, 0.34), mats.ceramic(), 0, 0.02));
  const cu = mats.copper();
  for (let i = 0; i < 9; i++) { const r = mesh(new THREE.TorusGeometry(0.205, 0.014, 10, 60), cu, 0, -0.1 + i * 0.03); r.rotation.x = Math.PI / 2; core.obj.add(r); }
  core.obj.add(mesh(cyl(0.05, 0.05, 0.5), mats.brass(), 0, 0.03));

  const bowl = part('Emitting electrodes', V(0.5, 0.02, 0), V(0, -0.36, 0));
  bowl.obj.add(mesh(lathe([[0.42, 0.09], [0.44, 0.08], [0.44, 0.03], [0.4, -0.06], [0.28, -0.17], [0.17, -0.23], [0.15, -0.3], [0, -0.3]]), steel));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const arm = mesh(cyl(0.006, 0.02, 0.3, 16), dark, Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5);
    arm.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    bowl.obj.add(arm, mesh(new THREE.SphereGeometry(0.03, 20, 14), dark, Math.cos(a) * 0.445, -0.03, Math.sin(a) * 0.445));
  }

  const mast = part('Mast adapter', V(0.1, -0.7, 0), V(0, -0.66, 0));
  mast.obj.add(mesh(cyl(0.12, 0.12, 0.12, 6), dark, 0, -0.36), mesh(cyl(0.085, 0.085, 0.95), steel, 0, -0.86), mesh(cyl(0.105, 0.105, 0.05), dark, 0, -0.62));
  return { group, parts: [tip, cap, core, bowl, mast], height: 3.1, open: 4.6, spin: 0.5 };
}

export function buildElectrode() {
  const group = new THREE.Group();
  const copper = mats.copper(), brass = mats.brass(), steel = mats.steel();
  const part = (label, at, move) => { const obj = new THREE.Group(); group.add(obj); return { obj, label, at, move }; };
  const top = 1.15, bottom = -1.35, h = top - bottom, mid = (top + bottom) / 2, R = 0.27;

  const front = part('Copper-bonded pipe', V(0.2, 0.3, 0.16), V(0.7, 0, 0.35));
  front.obj.add(mesh(new THREE.CylinderGeometry(R, R, h, 48, 1, true, 0, Math.PI), copper, 0, mid));
  const back = new THREE.Group();
  back.add(mesh(new THREE.CylinderGeometry(R, R, h, 48, 1, true, Math.PI, Math.PI), copper, 0, mid));
  group.add(back);

  // Conductive filling: a rough, slightly sparkling column
  const g = new THREE.CylinderGeometry(R * 0.86, R * 0.86, h - 0.12, 60, 110);
  const p = g.attributes.position, rand = rng(4);
  for (let i = 0; i < p.count; i++) {
    const s = 1 - rand() * 0.07;
    p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s);
  }
  g.computeVertexNormals();
  const fill = part('Conductive filling', V(0, -0.55, 0.16), V(0, 0, 0));
  fill.obj.add(mesh(g, new THREE.MeshStandardMaterial({ color: 0x5b6468, roughness: 0.75, metalness: 0.25, flatShading: true }), 0, mid));

  const strip = part('Connection terminal', V(0.1, 1.62, 0), V(0, 0.42, 0));
  strip.obj.add(mesh(new RoundedBoxGeometry(0.24, 0.52, 0.045, 3, 0.012), copper, 0, 1.5));
  strip.obj.add(mesh(cyl(0.305, 0.305, 0.1), brass, 0, 1.2), mesh(cyl(0.2, 0.26, 0.08), brass, 0, 1.28));
  for (const y of [1.45, 1.63]) {
    const b = mesh(cyl(0.05, 0.05, 0.16, 6), steel, 0, y); b.rotation.x = Math.PI / 2;
    const w = mesh(cyl(0.072, 0.072, 0.07, 32), steel, 0, y); w.rotation.x = Math.PI / 2;
    strip.obj.add(b, w);
  }

  const cap = part('Sealed end cap', V(0.12, -1.45, 0), V(0, -0.32, 0));
  cap.obj.add(mesh(lathe([[0.285, -1.28], [0.305, -1.29], [0.305, -1.42], [0.22, -1.52], [0.05, -1.7], [0, -1.71]]), brass));
  return { group, parts: [strip, front, fill, cap], height: 3.7, open: 4.4, spin: -0.5 };
}

function spdLabel(text) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f5f4'; g.fillRect(0, 0, 128, 192);
  g.fillStyle = '#0b6b43'; g.fillRect(0, 0, 128, 14);
  g.fillStyle = '#17222b'; g.font = '600 52px "Anek Latin", Arial'; g.textAlign = 'center'; g.fillText(text, 64, 78);
  // Varistor symbol
  g.strokeStyle = '#17222b'; g.lineWidth = 5; g.strokeRect(46, 102, 36, 62);
  g.beginPath(); g.moveTo(64, 88); g.lineTo(64, 102); g.moveTo(64, 164); g.lineTo(64, 180); g.moveTo(32, 166); g.lineTo(42, 166); g.lineTo(90, 100); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildSPD() {
  const group = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: 0xd9dddc, roughness: 0.55 });
  const green = new THREE.MeshStandardMaterial({ color: 0x0f7a4d, roughness: 0.42 });
  const hole = new THREE.MeshStandardMaterial({ color: 0x1b2328, roughness: 0.8 });
  const steel = mats.steel();
  const part = (label, at, move) => { const obj = new THREE.Group(); group.add(obj); return { obj, label, at, move }; };
  const W = 0.44, n = 4, x0 = -((n - 1) * W) / 2;

  const mods = part('Replaceable module', V(-0.6, -0.3, 0.72), V(0, 0, 0.85));
  const led = part('Status window', V(-0.66, 0.29, 0.73), V(0, 0, 0.85));
  const base = part('Base and wire terminals', V(0.66, -0.66, 0.5), V(0, 0, 0));
  const rail = part('DIN rail', V(1.2, 0.2, -0.3), V(0, 0, -0.7));
  ['L1', 'L2', 'L3', 'N'].forEach((name, i) => {
    const x = x0 + i * W;
    base.obj.add(mesh(new RoundedBoxGeometry(W - 0.012, 1.75, 0.46, 3, 0.03), grey, x, 0, 0));
    for (const s of [1, -1]) {
      base.obj.add(mesh(new RoundedBoxGeometry(W - 0.012, 0.42, 0.3, 3, 0.03), grey, x, s * 0.665, 0.33));
      const screw = mesh(cyl(0.085, 0.085, 0.05, 28), steel, x, s * 0.66, 0.475); screw.rotation.x = Math.PI / 2;
      const slot = mesh(new THREE.BoxGeometry(0.13, 0.022, 0.02), hole, x, s * 0.66, 0.5); slot.rotation.z = 0.5 + i;
      const wire = mesh(cyl(0.1, 0.1, 0.03, 28), hole, x, s * 0.876, 0.3);
      base.obj.add(screw, slot, wire);
    }
    mods.obj.add(mesh(new RoundedBoxGeometry(W - 0.03, 0.86, 0.5, 4, 0.045), green, x, 0, 0.45));
    mods.obj.add(mesh(new RoundedBoxGeometry(W - 0.14, 0.1, 0.09, 3, 0.02), green, x, -0.36, 0.72));
    mods.obj.add(mesh(new THREE.PlaneGeometry(0.27, 0.4), new THREE.MeshStandardMaterial({ map: spdLabel(name), roughness: 0.6 }), x, -0.04, 0.702));
    led.obj.add(mesh(new RoundedBoxGeometry(0.2, 0.09, 0.03, 3, 0.012), new THREE.MeshStandardMaterial({ color: 0x7dff9a, emissive: 0x35e06a, emissiveIntensity: 0.9 }), x, 0.29, 0.7));
  });
  rail.obj.add(mesh(new THREE.BoxGeometry(2.7, 0.5, 0.03), mats.darkSteel(), 0, 0, -0.33));
  for (const s of [1, -1]) rail.obj.add(mesh(new THREE.BoxGeometry(2.7, 0.03, 0.1), steel, 0, s * 0.25, -0.29), mesh(new THREE.BoxGeometry(2.7, 0.09, 0.03), steel, 0, s * 0.3, -0.25));
  return { group, parts: [led, mods, base, rail], height: 2.5, open: 3.0, spin: -0.55, tilt: 0.16 };
}

export const builders = { ese: buildESE, electrode: buildElectrode, spd: buildSPD };
