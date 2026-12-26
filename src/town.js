import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeRenderer, studioEnv, clamp, smooth, lerp, rng } from './common.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = { grass: '#8cc084', grass2: '#7ab377', road: '#4a5b66', kerb: '#dfe5e4', white: '#f6f5f0', cream: '#f4dfb8', peach: '#f2a277', copper: '#d9713a', peacock: '#15566b', teal: '#3f93a0', mint: '#8fd0bd', sun: '#ffc23d', brick: '#c8623d', steel: '#a9b7bf', dark: '#263a45', leaf: '#3f8f63', leaf2: '#5aa76a', trunk: '#7a5236', panel: '#1d4a86' };

// Collects many small shapes into one mesh, so a phone only has to draw a few
export class Bag {
  constructor() { this.list = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.list.push(g);
    return this;
  }
  // y is the bottom of the box
  box(w, h, d, color, x, y, z, ry = 0, r = 0) { return this.add(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, 0, ry); }
  cyl(r1, r2, h, color, x, y, z, s = 18) { return this.add(new THREE.CylinderGeometry(r1, r2, h, s), color, x, y + h / 2, z); }
  bar(a, b, r, color) {
    const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 7), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    g.applyQuaternion(q); const m = a.clone().lerp(b, 0.5); return this.add(g, color, m.x, m.y, m.z);
  }
  mesh(mat) { const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = m.receiveShadow = true; return m; }
}

function mast(b, x, y, z, h) {
  b.cyl(0.035, 0.05, h, C.steel, x, y, z, 10).cyl(0.02, 0.16, 0.16, C.steel, x, y + h - 0.02, z, 20).cyl(0.16, 0.06, 0.12, C.steel, x, y + h - 0.14, z, 20).cyl(0.004, 0.024, 0.5, C.steel, x, y + h + 0.12, z, 8);
  return V(x, y + h + 0.6, z);
}
function tree(b, x, z, s = 1, y = 0) {
  b.cyl(0.05 * s, 0.07 * s, 0.5 * s, C.trunk, x, y, z, 7);
  b.add(new THREE.IcosahedronGeometry(0.42 * s, 1), C.leaf, x, y + 0.8 * s, z, 0, x);
  b.add(new THREE.IcosahedronGeometry(0.28 * s, 1), C.leaf2, x + 0.18 * s, y + 1.08 * s, z + 0.1 * s, 0, z);
}
// Windows on the two sides that face the camera
function windows(k, x, z, w, d, y0, floors, fh, nx, nz, ww = 0.34, wh = 0.46) {
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < nx; i++) k((f * 7 + i * 3) % 5 < 2, new THREE.BoxGeometry(ww, wh, 0.05), x + ((i + 0.5) / nx - 0.5) * w * 0.92, y0 + f * fh, z + d / 2 + 0.01);
    for (let i = 0; i < nz; i++) k((f * 5 + i * 4) % 7 < 3, new THREE.BoxGeometry(0.05, wh, ww), x + w / 2 + 0.01, y0 + f * fh, z + ((i + 0.5) / nz - 0.5) * d * 0.92);
  }
}

// Each site: draws itself around 0,0 and returns the tip of its air terminal and the way down
export const builders6 = {
  home(b, win) {
    b.box(5.8, 0.06, 5.8, C.grass2, 0, 0, 0);
    b.box(3, 1.45, 2.8, C.peach, -0.3, 0, -0.3).box(3.2, 0.14, 3, C.white, -0.3, 1.42, -0.3).box(2.3, 1.3, 2.3, C.cream, -0.55, 1.55, -0.45).box(2.55, 0.12, 2.55, C.white, -0.55, 2.85, -0.45);
    for (const [w, d, x, z] of [[2.5, 0.09, -0.55, 0.78], [2.5, 0.09, -0.55, -1.68], [0.09, 2.5, 0.68, -0.45], [0.09, 2.5, -1.78, -0.45]]) b.box(w, 0.26, d, C.white, x, 2.95, z);
    b.box(0.7, 0.72, 0.8, C.peach, -1.3, 2.95, -1.1).box(0.84, 0.08, 0.94, C.white, -1.3, 3.65, -1.1);
    b.cyl(0.3, 0.32, 0.5, C.dark, -0.2, 3.1, -1.1).cyl(0.12, 0.28, 0.12, C.dark, -0.2, 3.6, -1.1);
    b.box(0.95, 0.07, 0.6, C.white, 0.72, 1.55, 0.75); for (let i = 0; i < 6; i++) b.box(0.03, 0.32, 0.03, C.peacock, 0.3 + i * 0.17, 1.6, 1.03);
    b.box(0.5, 0.92, 0.06, C.trunk, 0.5, 0.05, 1.12).box(1.1, 0.07, 0.7, C.copper, 0.5, 1.05, 1.35).box(0.55, 0.05, 1.7, C.kerb, 0.5, 0.05, 2.05);
    windows(win, -0.3, -0.3, 3, 2.8, 0.82, 1, 1, 3, 3, 0.42, 0.5); windows(win, -0.55, -0.45, 2.3, 2.3, 2.2, 1, 1, 2, 2, 0.46, 0.52);
    for (let i = 0; i < 12; i++) { if (i !== 6) b.box(0.42, 0.32, 0.06, C.white, -2.6 + i * 0.47, 0.05, 2.8); b.box(0.06, 0.32, 0.42, C.white, 2.8, 0.05, -2.6 + i * 0.47); }
    tree(b, -2.2, 2, 1.15); tree(b, 2.1, -2, 1.3); tree(b, 2.15, 1.9, 0.8);
    const t = mast(b, 0.35, 2.95, -1.3, 1.25);
    return { tip: t, way: [V(0.35, 4.1, -1.3), V(0.35, 3.24, -1.3), V(0.74, 3.24, -1.3), V(0.74, 1.6, -1.3), V(1.24, 1.6, -1.3), V(1.24, 0.09, -1.3), V(1.95, 0.09, -1.3)], view: 7.4, mid: 1.5 };
  },
  office(b, win) {
    b.box(5.8, 0.08, 5.8, C.kerb, 0, 0, 0).box(3.7, 0.9, 3.7, C.peacock, 0, 0.08, 0).box(3.3, 5.7, 3.3, C.teal, 0, 0.98, 0);
    for (let f = 0; f < 8; f++) b.box(3.42, 0.11, 3.42, C.white, 0, 0.94 + f * 0.8, 0);
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(0.24, 5.8, 0.24, C.white, s * 1.6, 0.95, q * 1.6);
    windows(win, 0, 0, 3.3, 3.3, 1.42, 7, 0.8, 4, 4, 0.58, 0.5);
    b.box(3.5, 0.3, 3.5, C.white, 0, 6.66, 0).box(1.2, 0.55, 1.1, C.steel, -0.7, 6.96, -0.6).box(0.7, 0.4, 0.7, C.steel, 0.9, 6.96, 0.8).cyl(0.22, 0.22, 0.06, C.dark, 0.9, 7.36, 0.8);
    b.box(1.5, 0.1, 0.9, C.copper, 0, 0.98, 2.1).box(0.9, 0.7, 0.05, C.dark, 0, 0.08, 1.87);
    tree(b, -2.4, 2.4, 0.95, 0.08); tree(b, 2.4, 2.4, 0.95, 0.08); tree(b, 2.4, -2.4, 0.95, 0.08);
    const t = mast(b, 0.5, 6.96, -1.1, 1.7);
    return { tip: t, way: [V(0.5, 8.55, -1.1), V(0.5, 6.99, -1.1), V(1.78, 6.99, -1.1), V(1.78, 0.98, -1.1), V(1.9, 0.98, -1.1), V(1.9, 0.12, -1.1), V(2.35, 0.12, -1.1)], view: 12.6, mid: 3.9 };
  },
  factory(b, win) {
    b.box(6.2, 0.07, 5.8, C.kerb, 0, 0, 0).box(4.3, 1.8, 3.6, C.brick, -0.5, 0.07, 0.1).box(4.4, 0.16, 3.7, C.white, -0.5, 0.07, 0.1);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Shape([[0, 0], [1.43, 0], [0, 0.85]].map(([x, y]) => new THREE.Vector2(x, y)));
      b.add(new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }), i % 2 ? '#dfe6e6' : C.white, -2.65 + i * 1.433, 1.87, -1.7);
    }
    for (const [x, h] of [[2.35, 4.6], [2.35, 3.9]].map((a, i) => [a[0], a[1], i])) { const z = h > 4 ? -1.9 : -0.9; b.cyl(0.2, 0.3, h, C.white, x, 0.07, z).cyl(0.215, 0.225, 0.4, C.copper, x, h - 0.75, z).cyl(0.23, 0.23, 0.07, C.dark, x, h + 0.03, z); }
    b.cyl(0.55, 0.55, 1.35, C.steel, 2.3, 0.07, 0.75, 26).cyl(0.06, 0.55, 0.25, C.steel, 2.3, 1.42, 0.75, 26);
    b.box(1.1, 1.15, 0.05, C.dark, -1.5, 0.07, 1.92).box(0.95, 0.12, 0.06, C.sun, -1.5, 1.24, 1.93); windows(win, -0.5, 0.1, 4.3, 3.6, 1.2, 1, 1, 0, 4, 0.55, 0.6);
    win(true, new THREE.BoxGeometry(0.5, 0.5, 0.05), -0.2, 1.2, 1.91); win(false, new THREE.BoxGeometry(0.5, 0.5, 0.05), 0.6, 1.2, 1.91); win(true, new THREE.BoxGeometry(0.5, 0.5, 0.05), 1.3, 1.2, 1.91);
    b.box(0.8, 0.5, 0.6, C.sun, -2.3, 0.07, 2.4, 0.2, 0.04).box(0.6, 0.38, 0.5, C.copper, -0.3, 0.07, 2.5, -0.3, 0.04); tree(b, 2.6, 2.4, 0.9, 0.07);
    const t = mast(b, 0.9, 1.9, -1.5, 2.4);
    return { tip: t, way: [V(0.9, 4.2, -1.5), V(0.9, 2.42, -1.5), V(1.66, 1.95, -1.5), V(1.66, 0.1, -1.5), V(1.72, 0.1, 2.2)], view: 9, mid: 1.9 };
  },
  solar(b, win) {
    b.box(5.8, 0.05, 5.8, C.grass2, 0, 0, 0);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const x = -1.75 + c * 1.62, z = -1.5 + r * 1.65;
      b.add(new THREE.BoxGeometry(1.5, 0.06, 1.1), C.white, x, 0.72, z, 0.5); b.add(new THREE.BoxGeometry(1.42, 0.07, 1.02), C.panel, x, 0.73, z, 0.5);
      for (let i = 1; i < 4; i++) b.add(new THREE.BoxGeometry(0.02, 0.075, 1.02), '#6fa3d8', x - 0.71 + i * 0.355, 0.735, z, 0.5);
      b.add(new THREE.BoxGeometry(1.42, 0.075, 0.02), '#6fa3d8', x, 0.735, z, 0.5);
      for (const s of [-0.5, 0.5]) { b.box(0.05, 0.9, 0.05, C.steel, x + s, 0, z - 0.32); b.box(0.05, 0.5, 0.05, C.steel, x + s, 0, z + 0.32); }
    }
    b.box(0.8, 1, 0.9, C.white, 2.35, 0.05, 1.6).box(0.92, 0.08, 1.02, C.copper, 2.35, 1.05, 1.6); win(true, new THREE.BoxGeometry(0.3, 0.25, 0.05), 2.35, 0.7, 2.06); tree(b, -2.4, 2.45, 0.8); tree(b, 0, 2.5, 0.65);
    const t = mast(b, 2.4, 0.05, -1.6, 3.4);
    return { tip: t, way: [V(2.4, 3.3, -1.54), V(2.44, 0.1, -1.54), V(2.44, 0.1, -0.7)], view: 7.6, mid: 0.9 };
  },
  tower(b, win) {
    b.box(5, 0.07, 5, C.kerb, 0, 0, 0);
    const H = 7.6, at = (s, q, y) => { const r = lerp(1.25, 0.22, y / H); return V(s * r, 0.07 + y, q * r); }, L = 7;
    for (let i = 0; i < L; i++) {
      const a = (i / L) * H, c = ((i + 1) / L) * H, col = i % 2 ? C.white : C.copper, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      k.forEach(([s, q], j) => { const [s2, q2] = k[(j + 1) % 4]; b.bar(at(s, q, a), at(s, q, c), 0.055, col); b.bar(at(s, q, a), at(s2, q2, c), 0.026, col); b.bar(at(s2, q2, a), at(s, q, c), 0.026, col); b.bar(at(s, q, c), at(s2, q2, c), 0.03, col); });
    }
    for (const [y, a, r] of [[5.6, 0.5, 0.42], [6.4, 1.3, 0.34], [4.7, 0.1, 0.36]]) { const x = Math.sin(a) * 0.72, z = Math.cos(a) * 0.72; b.add(new THREE.CylinderGeometry(r, r * 0.55, 0.2, 24), C.white, x, y, z, Math.PI / 2, 0, -a); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; b.box(0.16, 0.95, 0.1, C.white, Math.sin(a) * 0.42, 6.9, Math.cos(a) * 0.42, a); }
    b.box(1.3, 1, 1, C.white, -1.6, 0.07, 1.4).box(1.42, 0.1, 1.12, C.peacock, -1.6, 1.07, 1.4); win(true, new THREE.BoxGeometry(0.34, 0.6, 0.05), -1.4, 0.45, 1.91);
    for (let i = 0; i < 11; i++) { b.box(0.04, 0.6, 0.04, C.steel, -2.4 + i * 0.48, 0.07, 2.4); b.box(0.04, 0.6, 0.04, C.steel, 2.4, 0.07, -2.4 + i * 0.48); }
    b.box(4.85, 0.04, 0.03, C.steel, 0, 0.58, 2.4).box(0.03, 0.04, 4.85, C.steel, 2.4, 0.58, 0);
    const t = mast(b, 0, 7.6, 0, 1.1);
    return { tip: t, way: [V(0.06, 8.6, 0.06), V(0.28, 7.6, 0.28), V(1.32, 0.12, 1.32), V(1.9, 0.12, 1.32)], view: 13, mid: 4.1 };
  },
  hospital(b, win) {
    b.box(5.8, 0.07, 5.8, C.kerb, 0, 0, 0).box(4.6, 2.5, 2, C.white, 0, 0.07, -1.1).box(1.9, 3.4, 2.1, C.mint, -1.2, 0.07, -1).box(1.7, 1.5, 2.2, C.white, 1.4, 0.07, 0.8);
    b.box(4.7, 0.12, 2.1, C.teal, 0, 2.55, -1.1).box(2, 0.12, 2.2, C.teal, -1.2, 3.45, -1).box(1.8, 0.1, 2.3, C.teal, 1.4, 1.55, 0.8);
    windows(win, 0.95, -1.1, 2.7, 2, 0.75, 3, 0.8, 4, 0, 0.4, 0.42); windows(win, -1.2, -1, 1.9, 2.1, 0.75, 3, 0.85, 3, 0, 0.4, 0.42); windows(win, 1.4, 0.8, 1.7, 2.2, 0.85, 1, 1, 2, 3, 0.42, 0.5); windows(win, 1.4, -1.1, 1.8, 2, 1.95, 1, 1, 0, 3, 0.4, 0.42);
    b.box(0.18, 0.66, 0.1, C.peacock, -1.2, 2.72, 0.12).box(0.66, 0.18, 0.1, C.peacock, -1.2, 2.96, 0.12);
    b.box(1.4, 0.1, 1.1, C.peacock, -1.2, 1.05, 0.6); for (const s of [-0.6, 0.6]) b.box(0.07, 1, 0.07, C.white, -1.2 + s, 0.07, 1.08);
    b.box(0.95, 0.5, 0.5, C.white, -1.4, 0.2, 2, 0, 0.06).box(0.3, 0.36, 0.48, C.teal, -0.82, 0.2, 2, 0, 0.05).box(0.5, 0.08, 0.52, C.copper, -1.45, 0.42, 2); for (const x of [-1.7, -0.95]) for (const z of [1.76, 2.24]) b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14), C.dark, x, 0.19, z, Math.PI / 2);
    tree(b, 2.4, 2.4, 0.9, 0.07); tree(b, 0.2, 2.45, 0.75, 0.07); tree(b, -2.45, 2.4, 0.9, 0.07);
    const t = mast(b, 0.6, 2.67, -1.5, 1.7);
    return { tip: t, way: [V(0.6, 4.25, -1.5), V(0.6, 2.7, -1.5), V(2.4, 2.7, -1.5), V(2.4, 0.1, -1.5), V(2.7, 0.1, -1.5)], view: 8.6, mid: 1.7 };
  },
};

export const SITES = [
  { id: 'home', x: -8.3, z: 4 }, { id: 'office', x: -8.3, z: -4 }, { id: 'factory', x: 8.3, z: -4 },
  { id: 'solar', x: 8.3, z: 4 }, { id: 'tower', x: 0, z: -4 }, { id: 'hospital', x: 0, z: 4 },
];

const vert = 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 m = modelViewMatrix*vec4(position,1.); vF = abs(dot(normalize(normalMatrix*normal), normalize(-m.xyz))); gl_Position = projectionMatrix*m; }';
export const glow = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: 'varying vec2 vUv; varying float vF;' + frag, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

export function linePath(pts) { const p = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(pts[i - 1], pts[i])); return p; }

export function boltGeometry(a, b, seed, width, camera) {
  const r = rng(seed), right = V().setFromMatrixColumn(camera.matrixWorld, 0), up = V().setFromMatrixColumn(camera.matrixWorld, 1), geos = [];
  const zig = (p, q, k) => { let pts = [p, q], amp = p.distanceTo(q) * k; while (pts.length < 60) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) o.push(pts[i - 1].clone().lerp(pts[i], 0.35 + r() * 0.3).addScaledVector(right, (r() - 0.5) * amp).addScaledVector(up, (r() - 0.5) * amp * 0.4), pts[i]); pts = o; amp *= 0.54; } return pts; };
  const ribbon = (pts, w) => {
    const pos = [], uv = [], idx = [], n = pts.length;
    for (let i = 0; i < n; i++) { const d = pts[Math.min(i + 4, n - 1)].clone().sub(pts[Math.max(i - 4, 0)]), dx = d.dot(right), dy = d.dot(up), l = Math.hypot(dx, dy) || 1; for (const s of [-1, 1]) { const p = pts[i].clone().addScaledVector(right, (-dy / l) * w * s).addScaledVector(up, (dx / l) * w * s); pos.push(p.x, p.y, p.z); uv.push(s < 0 ? 0 : 1, i / (n - 1)); } if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); geos.push(g);
  };
  const main = zig(a, b, 0.17); ribbon(main, width);
  for (let i = 0; i < 4; i++) { const s = main[Math.floor((0.15 + r() * 0.55) * main.length)], e = s.clone().addScaledVector(right, (r() > 0.5 ? 1 : -1) * (0.8 + r() * 1.8)).addScaledVector(up, -0.7 - r() * 1.8); ribbon(zig(s, e, 0.2), width * 0.42); }
  return mergeGeometries(geos);
}
export const boltMaterial = (u) => glow('uniform float uA; void main(){ float x=abs(vUv.x-.5)*2.; float c=smoothstep(.16,.05,x); float h=exp(-x*5.)*.6*(1.-x); gl_FragColor=vec4(mix(vec3(.62,.72,1.),vec3(1.),c),(c+h)*uA); }', u);
export const chargeMaterial = (u, halo) => glow('uniform float uH,uA; void main(){ float d=uH-vUv.x; float t=(d>0.?exp(-d*7.):exp(d*70.)); ' + (halo ? 't*=.55*pow(vF,2.5);' : '') + ' gl_FragColor=vec4(mix(vec3(1.,.62,.12),vec3(1.,.97,.8),t),t*uA); }', u);

export function makeSky(renderer, scene, shadow) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  scene.environment = studioEnv(renderer);
  const hemi = new THREE.HemisphereLight('#e8f6ff', '#b99b7a', 1.15), sun = new THREE.DirectionalLight('#fff0d6', 2.6), flash = new THREE.DirectionalLight('#d5dcff', 0);
  sun.position.set(-9, 20, 12); flash.position.set(4, 20, 8);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); sun.shadow.normalBias = 0.05; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 50 });
  scene.add(hemi, sun, flash);
  // k: 0 clear day, 1 storm. power: brightness of the lightning
  return (k, power = 0) => { hemi.intensity = lerp(1.15, 0.42, k) + power * 0.9; sun.intensity = lerp(2.6, 0.5, k); sun.color.set('#fff0d6').lerp(new THREE.Color('#8fb0d8'), k); flash.intensity = power * 3.2; scene.environmentIntensity = lerp(0.4, 0.22, k); };
}

export function siteMeshes(id, night) {
  const b = new Bag(), on = new Bag(), off = new Bag();
  const info = builders6[id](b, (lit, g, x, y, z) => (lit ? on : off).add(g, '#ffffff', x, y, z));
  const g = new THREE.Group();
  g.add(b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })));
  if (on.list.length) g.add(on.mesh(night));
  if (off.list.length) g.add(off.mesh(new THREE.MeshStandardMaterial({ color: '#2b6377', roughness: 0.25, metalness: 0.3 })));
  return { g, info };
}

export function createTown(canvas, opts = {}) {
  const { shadow = 2048, ...gl } = opts;
  const renderer = makeRenderer(canvas, gl), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 1, 260);
  const light = makeSky(renderer, scene, shadow), rand = rng(3);
  const night = new THREE.MeshStandardMaterial({ color: '#3b7488', emissive: '#ffb640', emissiveIntensity: 0, roughness: 0.3 });
  const W = 25.4, D = 16.6;

  // the block of land
  const land = new Bag();
  land.box(W, 0.5, D, C.grass, 0, -0.5, 0, 0, 0.12);
  for (const x of [-4.15, 4.15]) { land.box(1.7, 0.03, D - 0.02, C.road, x, 0, 0); for (let i = 0; i < 9; i++) if (i !== 4) land.box(0.07, 0.012, 0.8, C.white, x, 0.03, -7.2 + i * 1.8); }
  land.box(W - 0.02, 0.032, 1.7, C.road, 0, 0, 0); for (let i = 0; i < 15; i++) land.box(0.8, 0.012, 0.07, C.white, -11.7 + i * 1.67, 0.034, 0);
  for (const x of [-11.9, -4.95, -3.3, 3.3, 5, 11.9]) for (const z of [-7.7, 7.7]) if (Math.abs(x) > 5 || rand() > 0.35) tree(land, x, z, 0.75 + rand() * 0.4);
  const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  scene.add(land.mesh(landMat));
  const soilMats = [];
  [['#7d4a2f', 0.9], ['#a2643c', 1.1], ['#8a5637', 1], ['#5f4639', 0.7]].reduce((y, [col, h]) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, transparent: true }), o = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, h, D - 0.12), m);
    o.position.y = y - h / 2; o.renderOrder = 1; soilMats.push(m); scene.add(o); return y - h;
  }, -0.42);

  // buildings, each with its own conductor, electrode and glow
  const copper = new THREE.MeshStandardMaterial({ color: '#e8803f', metalness: 0.75, roughness: 0.35, emissive: '#c2501b', emissiveIntensity: 0.35 });
  const sites = SITES.map((s) => {
    const { g, info } = siteMeshes(s.id, night); g.position.set(s.x, 0.02, s.z); scene.add(g);
    const end = info.way[info.way.length - 1], path = linePath([...info.way, V(end.x, -0.4, end.z)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 240, 0.04, 7), copper));
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.9, 14), copper); rod.position.set(end.x, -1.95, end.z); g.add(rod);
    const u = { uH: { value: 0 }, uA: { value: 0 } }, gl2 = new THREE.Group();
    gl2.add(new THREE.Mesh(new THREE.TubeGeometry(path, 240, 0.055, 7), chargeMaterial(u)), new THREE.Mesh(new THREE.TubeGeometry(path, 240, 0.24, 10), chargeMaterial(u, true)));
    const ru = { uP: { value: 0 }, uA: { value: 0 } };
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), glow('uniform float uP,uA; void main(){ float d=length(vUv-.5)*2.; float a=0.; for(int i=0;i<3;i++){ float r=uP-float(i)*.17; a+=smoothstep(.05,.0,abs(d-r))*step(0.,r)*(1.-r); } gl_FragColor=vec4(1.,.74,.25,a*uA*smoothstep(1.,.7,d)); }', ru));
    ring.rotation.x = -Math.PI / 2; ring.position.set(end.x, 0.12, end.z);
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.1, 18, 1, true), glow('uniform float uA; void main(){ gl_FragColor=vec4(1.,.68,.2,pow(vF,2.)*uA*.9); }', ru)); rg.position.copy(rod.position); rg.renderOrder = 3;
    gl2.add(ring, rg); gl2.visible = false; g.add(gl2);
    const bu = { uA: { value: 0 } }, bolt = new THREE.Mesh(new THREE.BufferGeometry(), boltMaterial(bu)); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt);
    return { ...s, info, u, ru, bu, bolt, glows: gl2, tip: info.tip.clone().add(g.position), at: -1 };
  });

  // clouds, rain, cars and smoke
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  const clouds = [[-13, 11.5, -9, 1.25], [-3, 13, -12, 1.5], [9, 12.2, -11, 1.3], [-15, 9.4, 2, 0.8], [3, 14.4, -7, 1.05]].map(([x, y, z, s], k) => {
    const b = new Bag(), r = rng(k + 40);
    for (let i = 0; i < 8; i++) b.add(new THREE.IcosahedronGeometry((0.75 + r() * 0.75) * s, 2), '#ffffff', (i - 3.5) * 0.8 * s, r() * 0.7 * s, (r() - 0.5) * 1.5 * s);
    const m = b.mesh(cloudMat); m.castShadow = false; m.receiveShadow = false; m.rotation.y = Math.PI / 4; scene.add(m); return { m, x, y, z, s: 0.2 + r() * 0.3 };
  });
  const N = 900, rp = new Float32Array(N * 6), drops = Array.from({ length: N }, () => [(rand() - 0.5) * W, rand() * 15, (rand() - 0.5) * D, 0.8 + rand() * 0.5]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#bcd9ea', transparent: true, opacity: 0, depthWrite: false }), rain = new THREE.LineSegments(rg, rainMat); rain.frustumCulled = false; scene.add(rain);
  const cars = [['#ffc23d', 0, 1, 0.4, 1.6], ['#ffffff', 11, -1, -0.4, 1.3], ['#c2501b', 17, 1, 0.4, 1.6], ['#3f93a0', 24, -1, -0.4, 1.3]].map(([col, o, dir, lane, v]) => {
    const b = new Bag().box(0.95, 0.24, 0.48, col, 0, 0.1, 0, 0, 0.06).box(0.5, 0.22, 0.42, C.dark, -0.05, 0.32, 0, 0, 0.05); for (const x of [-0.28, 0.28]) for (const z of [-0.23, 0.23]) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), '#16252d', x, 0.11, z, Math.PI / 2);
    const m = b.mesh(landMat); m.castShadow = false; if (dir < 0) m.rotation.y = Math.PI; scene.add(m); return { m, o, dir, lane, v };
  });
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, roughness: 1 }), puffs = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), smokeMat); scene.add(m); return { m, o: i / 7 }; });

  const view = { w: 1, h: 1, frac: 1, sx: 0, sy: 0 }, cam = { yaw: 0, x: 0, y: 1.4, z: 0, size: 26 };
  let bg = null, seed = 5, clock = 0;
  const day = new THREE.Color('#ffffff'), dusk = new THREE.Color('#4a6272');
  function resize(w, h, dpr) { view.w = w; view.h = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  // How much of the scene must fit, so the whole town is visible on any screen
  const wide = () => Math.max(23.5, 30.6 / ((view.w / view.h) * view.frac));
  function strike(i) { const s = sites[i]; s.at = clock; s.bolt.geometry.dispose(); s.bolt.geometry = boltGeometry(V(s.tip.x - 1.5, s.tip.y + 9, s.tip.z - 1.5), s.tip, seed++, 0.42, camera); }

  /** state: storm 0 to 1, focus -1 or a site number, yaw in radians, calm for no movement */
  function render(dt, state) {
    clock += dt; const t = state.calm ? 2 : clock, e = state.snap ? 1 : 1 - Math.exp(-dt * 3.4), f = state.focus;
    const to = f < 0 ? { x: 0, y: 1.1, z: 0, size: wide() } : { x: sites[f].x, y: sites[f].info.mid, z: sites[f].z, size: sites[f].info.view * Math.max(1.12, 0.98 / ((view.w / view.h) * view.frac)) };
    for (const k of ['x', 'y', 'z', 'size']) cam[k] = lerp(cam[k], to[k], e);
    cam.yaw = lerp(cam.yaw, state.yaw || 0, state.snap ? 1 : 1 - Math.exp(-dt * 8));
    const a = Math.PI / 4 + cam.yaw + (state.calm || state.gentle ? 0 : Math.sin(t * 0.22) * 0.05), el = 0.56, dist = cam.size * 2.84;
    camera.position.set(cam.x + Math.sin(a) * Math.cos(el) * dist, cam.y + Math.sin(el) * dist, cam.z + Math.cos(a) * Math.cos(el) * dist); camera.lookAt(cam.x, cam.y, cam.z);
    if (view.sx || view.sy) camera.setViewOffset(view.w, view.h, view.sx * view.w, view.sy * view.h, view.w, view.h); else camera.clearViewOffset();
    camera.updateMatrixWorld();

    let power = 0; const k = state.storm;
    for (const s of sites) {
      const u = s.at < 0 ? 99 : clock - s.at, live = u < 3.4;
      s.glows.visible = live; s.bolt.visible = u < 1;
      if (!live) continue;
      const p = u < 0.06 ? 0.6 : u < 0.34 ? Math.exp(-(u - 0.06) * 6) : Math.exp(-(u - 0.34) * 5) * 0.7;
      s.bu.uA.value = p; power = Math.max(power, u < 1 ? p : 0);
      const h = clamp((u - 0.05) / 0.95); s.u.uH.value = h; s.u.uA.value = 1 - smooth((u - 1) / 0.4);
      s.ru.uP.value = clamp((u - 0.9) / 1.9) * 1.1; s.ru.uA.value = smooth((u - 0.9) / 0.15) * (1 - smooth((u - 2.2) / 1.1));
    }
    light(k, state.gentle ? 0 : power); night.emissiveIntensity = k * 1.5; night.color.set('#3b7488').lerp(new THREE.Color('#5b4a26'), k);
    soilMats.forEach((m) => { m.opacity = lerp(1, 0.5, k); });
    cloudMat.color.copy(day).lerp(dusk, k); clouds.forEach((c, i) => { c.m.position.set(c.x + Math.sin(t * 0.12 + i) * 1.1 + (1 - k) * (i % 2 ? 3 : -3), c.y + (1 - k) * 1.2, c.z); c.m.scale.setScalar(lerp(0.8, 1.22, k)); });
    rain.visible = k > 0.02 && !state.calm; rainMat.opacity = k * 0.34;
    if (rain.visible) { drops.forEach(([x, y0, z, v], i) => { const y = (((y0 - t * 13 * v) % 15) + 15) % 15, j = i * 6; rp[j] = x; rp[j + 1] = y; rp[j + 2] = z; rp[j + 3] = x - 0.04; rp[j + 4] = y + 0.45; rp[j + 5] = z; }); rg.attributes.position.needsUpdate = true; }
    cars.forEach((c) => { const q = (t * c.v + c.o) % (W + 1), x = (q - (W + 1) / 2) * c.dir; c.m.position.set(x, 0.04, c.lane); c.m.scale.setScalar(clamp((W / 2 - 0.4 - Math.abs(x)) / 0.7, 0.001, 1)); });
    puffs.forEach((p) => { const q = (t * 0.16 + p.o) % 1; p.m.position.set(8.3 + 2.35 - q * 1.5, 4.7 + q * 2.6, -4 - 1.9 - q * 0.6); p.m.scale.setScalar((0.35 + q * 1.5) * (1 - smooth((q - 0.7) / 0.3)) + 0.001); });
    if (bg) scene.background.copy(bg[0]).lerp(bg[1], k).lerp(bg[2], power * 0.35);
    renderer.render(scene, camera);
    return power;
  }
  const tmp = V();
  function project(i, up = 0.5) { tmp.copy(sites[i].tip); tmp.y += up; tmp.project(camera); return [(tmp.x + 1) * view.w / 2, (1 - tmp.y) * view.h / 2]; }
  return { renderer, scene, camera, view, sites, resize, render, strike, project, setBackground(a, b, c) { bg = [a, b, c].map((x) => new THREE.Color(x)); scene.background = new THREE.Color(a); }, get clock() { return clock; } };
}
