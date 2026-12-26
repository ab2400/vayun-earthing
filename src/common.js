import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Animations stay off when the phone or computer asks for that, unless the visitor turns them on here
export const reduced = { matches: matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('motion-on') };
// Phone layout: the scene is pinned above the text. Keep in step with the same query in site.css
export const stacked = matchMedia('(max-width: 760px), (max-aspect-ratio: 9/10)');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// Repeatable random numbers, so the scene looks the same on every visit
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRenderer(canvas, opts = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', ...opts });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}

export function studioEnv(renderer) {
  const p = new THREE.PMREMGenerator(renderer);
  const tex = p.fromScene(new RoomEnvironment(), 0.03).texture;
  p.dispose();
  return tex;
}

export const mats = {
  steel: () => new THREE.MeshStandardMaterial({ color: 0xcfd6da, metalness: 1, roughness: 0.24 }),
  darkSteel: () => new THREE.MeshStandardMaterial({ color: 0x7d878d, metalness: 1, roughness: 0.4 }),
  copper: () => new THREE.MeshStandardMaterial({ color: 0xe29464, metalness: 1, roughness: 0.34, side: THREE.DoubleSide }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xd2a544, metalness: 1, roughness: 0.3 }),
  ceramic: () => new THREE.MeshStandardMaterial({ color: 0xf0ece2, metalness: 0, roughness: 0.35 }),
};

// Green and yellow stripes of the protective earth conductor
export function earthWireTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#0b7a4b'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#f4cd1c'; g.fillRect(0, 0, 64, 22);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
