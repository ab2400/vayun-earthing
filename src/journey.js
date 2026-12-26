import * as THREE from 'three';
import { buildESE } from './models.js';
import { makeRenderer, studioEnv, earthWireTexture, mats, reduced, stacked, clamp, smooth, lerp, rng } from './common.js';

// The strike scene. One unit is one metre and the ground is at y = 0.
const ROOF = 14, XC = 1.6, CUT = 1.3, ZM = -2.2, TIP = 18.35;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Camera stops, in the same order as the chapters on the page
const STOPS = [
  { pos: V(-7, 9.2, 26), at: V(0.4, 17.4, -2), charge: 0 },
  { pos: V(XC + 1.7, 17.0, 1.5), at: V(XC, 17.5, ZM), charge: 0.012 },
  { pos: V(XC + 4.2, 9.4, 8.6), at: V(XC + 0.1, 8.4, 0), charge: 0.552 },
  { pos: V(XC + 0.4, 1.95, 4.4), at: V(XC + 0.72, 1.75, 0), charge: 0.836 },
  { pos: V(XC + 0.6, -0.6, 10.2), at: V(XC, -1.55, CUT), charge: 1 },
  { pos: V(XC + 0.2, -1.6, 16.5), at: V(XC, -2.9, CUT), charge: 1 },
];

const soilSize = { w: 24, d: 12 };
function soilTexture() {
  const W = 3072, H = 1536, m = W / soilSize.w, rand = rng(11);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const wave = (x, s) => Math.sin(x * 0.004 + s) * 14 + Math.sin(x * 0.0131 + s * 3) * 7 + Math.sin(x * 0.041 + s * 5) * 3;
  const bands = [[0, '#2b221b'], [0.42, '#5a3a28'], [1.7, '#74503a'], [3.3, '#634636'], [5, '#50403a'], [7.4, '#443d3a']];
  bands.forEach(([d, col], i) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, d * m + (i ? wave(x, i) : 0));
    g.lineTo(W, H); g.fill();
  });
  // Clods and damp patches break up the flat bands
  for (let i = 0; i < 1500; i++) {
    const x = rand() * W, y = rand() * H, r = 14 + rand() * 90;
    g.fillStyle = rand() > 0.45 ? 'rgba(22,12,8,' + rand() * 0.13 + ')' : 'rgba(214,160,118,' + rand() * 0.08 + ')';
    g.beginPath(); g.ellipse(x, y, r, r * (0.25 + rand() * 0.35), (rand() - 0.5) * 0.5, 0, 7); g.fill();
  }
  for (let i = 0; i < 26000; i++) {
    const y = rand() * H, x = rand() * W, s = rand() * 3.2 + 0.6;
    g.fillStyle = rand() > 0.5 ? 'rgba(255,214,170,' + rand() * 0.13 + ')' : 'rgba(20,10,5,' + rand() * 0.24 + ')';
    g.fillRect(x, y, s * 2, s);
  }
  // Stones: few near the surface, more and larger further down
  for (let i = 0; i < 620; i++) {
    const y = Math.pow(rand(), 0.6) * H, x = rand() * W, r = 3 + rand() * rand() * (8 + (y / H) * 46);
    if (y < 60) continue;
    const tone = 92 + rand() * 60;
    g.fillStyle = 'rgba(18,9,4,.45)'; g.beginPath(); g.ellipse(x + 2, y + r * 0.22, r * 1.06, r * 0.74, 0, 0, 7); g.fill();
    g.fillStyle = 'rgb(' + tone + ',' + tone * 0.84 + ',' + tone * 0.68 + ')';
    g.beginPath(); const n = 9, rot = rand() * 6;
    for (let k = 0; k < n; k++) { const a = rot + (k / n) * Math.PI * 2, q = r * (0.8 + rand() * 0.3); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.68); }
    g.fill();
    g.fillStyle = 'rgba(255,235,205,.13)'; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.24, r * 0.55, r * 0.26, 0, 0, 7); g.fill();
  }
  // Fine roots in the topsoil
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    let x = rand() * W, y = rand() * 14; g.strokeStyle = 'rgba(190,150,105,' + (0.15 + rand() * 0.3) + ')'; g.lineWidth = 0.8 + rand() * 1.4;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += (rand() - 0.5) * 16; y += 4 + rand() * 13; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.x = 5;
  return t;
}

// Weathered plaster: rain streaks and soft stains
function plasterTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), rand = rng(5);
  g.fillStyle = '#d8d8d2'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) { const x = rand() * 1024, y = rand() * 1024, r = 20 + rand() * 120; g.fillStyle = rand() > 0.5 ? 'rgba(70,76,78,' + rand() * 0.05 + ')' : 'rgba(255,255,250,' + rand() * 0.06 + ')'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 520; i++) { const x = rand() * 1024, f = Math.floor(rand() * 4) * 256, l = 20 + rand() * 170, w = 1 + rand() * 5, gr = g.createLinearGradient(0, f, 0, f + l); gr.addColorStop(0, 'rgba(48,54,54,' + (0.08 + rand() * 0.2) + ')'); gr.addColorStop(1, 'rgba(48,54,54,0)'); g.fillStyle = gr; g.fillRect(x, f, w, l); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const glowVert = 'varying vec2 vUv; varying float vFace; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';
const additive = (fragmentShader, uniforms) => new THREE.ShaderMaterial({
  vertexShader: glowVert, fragmentShader, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});

function boltPoints(a, b, rand, rough) {
  let pts = [a, b], amp = a.distanceTo(b) * rough;
  while (pts.length < 90) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const mid = pts[i - 1].clone().lerp(pts[i], 0.35 + rand() * 0.3);
      mid.x += (rand() - 0.5) * amp; mid.y += (rand() - 0.5) * amp * 0.35; mid.z += (rand() - 0.5) * amp * 0.3;
      out.push(mid, pts[i]);
    }
    pts = out; amp *= 0.54;
  }
  return pts;
}

// A flat ribbon that follows the bolt; the shader draws a hot core with a soft halo
function ribbon(pts, width) {
  const pos = [], uv = [], idx = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[Math.min(i + 5, n - 1)], o = pts[Math.max(i - 5, 0)];
    let dx = q.x - o.x, dy = q.y - o.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    pos.push(p.x - dy * width, p.y + dx * width, p.z, p.x + dy * width, p.y - dx * width, p.z);
    uv.push(0, i / (n - 1), 1, i / (n - 1));
    if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function createScene(canvas, opts = {}) {
  const renderer = makeRenderer(canvas, opts);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 0.32;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 160);
  const rand = rng(7);

  // ---- light ----
  const sky = new THREE.HemisphereLight(0x8fa6c4, 0x4a3a2c, 0.55);
  const moon = new THREE.DirectionalLight(0xa9c0e8, 0.95); moon.position.set(-9, 18, 16);
  const flash = new THREE.PointLight(0xdfe6ff, 0, 0, 1.1); flash.position.set(XC + 2, 24, 6);
  const lamp = new THREE.PointLight(0xffe2ba, 0, 26, 1.2);
  const chargeLight = new THREE.PointLight(0xffd34d, 0, 5, 1.6);
  scene.add(sky, moon, flash, lamp, chargeLight);

  // ---- building ----
  const wall = new THREE.MeshStandardMaterial({ color: 0xb3b5ae, roughness: 0.95, map: plasterTexture() });
  const trim = new THREE.MeshStandardMaterial({ color: 0xd4d6d0, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a3238, roughness: 0.6 });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
  const X0 = -7.2, X1 = 4.8, bw = X1 - X0, bx = (X0 + X1) / 2;
  box(bw, ROOF, 9, wall, bx, ROOF / 2, -4.5);
  for (const [w, d, x, z] of [[bw + 0.3, 0.3, bx, 0], [bw + 0.3, 0.3, bx, -9], [0.3, 9, X0, -4.5], [0.3, 9, X1, -4.5]]) box(w, 0.9, d, trim, x, ROOF + 0.35, z);
  const floors = 4, fh = ROOF / floors;
  for (let f = 1; f < floors; f++) box(bw + 0.16, 0.26, 0.2, trim, bx, f * fh, 0.02);
  box(bw + 0.1, 0.5, 0.14, dark, bx, 0.25, 0.03);

  // Windows, leaving a clear strip of wall for the conductor
  const cols = [-6.2, -4.55, -2.9, -1.25, 0.4, 3.6];
  const glassOn = new THREE.MeshBasicMaterial({ color: 0xffc26b }), glassOff = new THREE.MeshStandardMaterial({ color: 0x33475a, roughness: 0.18, metalness: 0.75, emissive: 0x0c141c });
  const pane = new THREE.PlaneGeometry(1.1, 1.75), litCells = [], darkCells = [];
  for (let f = 0; f < floors; f++) for (const x of cols) {
    if (f === 0 && x > 0) continue;
    (rand() > 0.56 ? litCells : darkCells).push([x, f * fh + 1.95]);
    box(1.34, 0.09, 0.22, trim, x, f * fh + 1.0, 0.07);
    box(1.34, 0.09, 0.3, trim, x, f * fh + 2.9, 0.1);
    box(0.05, 1.78, 0.05, dark, x, f * fh + 1.95, 0.03);
    box(1.1, 0.05, 0.05, dark, x, f * fh + 2.35, 0.03);
    for (const s of [-1, 1]) box(0.07, 1.86, 0.07, dark, x + s * 0.57, f * fh + 1.95, 0.03);
  }
  const put = (cells, mat) => {
    const im = new THREE.InstancedMesh(pane, mat, cells.length), m = new THREE.Matrix4(), col = new THREE.Color();
    cells.forEach(([x, y], i) => { im.setMatrixAt(i, m.makeTranslation(x, y, 0.02)); if (mat === glassOn) im.setColorAt(i, col.setHSL(0.09 + rand() * 0.03, 0.8, 0.42 + rand() * 0.28)); });
    scene.add(im);
  };
  put(litCells, glassOn); put(darkCells, glassOff);

  // Roof: water tank, plant units and a door cabin
  const tank = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.95, 0], [1, 0.1], [1, 0.45], [0.96, 0.5], [1, 0.55], [1, 0.95], [0.96, 1], [1, 1.05], [1, 1.35], [0.8, 1.6], [0.35, 1.75], [0.33, 1.9], [0, 1.9]].map(([a, b]) => new THREE.Vector2(a, b)), 40), new THREE.MeshStandardMaterial({ color: 0x22282c, roughness: 0.5 }));
  tank.position.set(-5.3, ROOF + 0.6, -3.4); scene.add(tank);
  box(2.4, 0.6, 2.4, trim, -5.3, ROOF + 0.3, -3.4);
  box(3, 2.5, 2.6, wall, -1.9, ROOF + 1.25, -6); box(3.2, 0.16, 2.8, trim, -1.9, ROOF + 2.55, -6);
  for (const x of [3.1, 4]) { box(0.75, 0.8, 0.7, trim, x, ROOF + 0.55, -3.6); }

  // ---- mast and air terminal ----
  const steel = mats.steel();
  const cyl = (r, h, x, y, z, m = steel) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); o.position.set(x, y, z); scene.add(o); return o; };
  box(0.7, 0.24, 0.7, trim, XC, ROOF + 0.12, ZM);
  cyl(0.05, 3.1, XC, ROOF + 1.6, ZM);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3, from = V(XC, ROOF + 1.9, ZM), to = V(XC + Math.cos(a) * 1.1, ROOF + 0.05, ZM + Math.sin(a) * 1.1);
    const s = cyl(0.018, from.distanceTo(to), 0, 0, 0); s.position.copy(from).lerp(to, 0.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
  }
  const ese = buildESE().group; ese.scale.setScalar(0.5); ese.position.set(XC, TIP - 0.81, ZM); scene.add(ese);

  // ---- earth conductor ----
  const bend = (a, b, c, r = 0.09) => [b.clone().add(a.clone().sub(b).setLength(r)), b.clone().add(a.clone().sub(b).setLength(r * 0.3)).lerp(b.clone().add(c.clone().sub(b).setLength(r * 0.3)), 0.5), b.clone().add(c.clone().sub(b).setLength(r))];
  const corners = [V(XC + 0.07, TIP - 1.35, ZM), V(XC + 0.07, ROOF + 0.08, ZM), V(XC, ROOF + 0.08, -0.24), V(XC, ROOF + 0.86, -0.24), V(XC, ROOF + 0.86, 0.23), V(XC, 0.12, 0.23), V(XC, 0.12, CUT), V(XC, -0.35, CUT)];
  const line = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) line.push(...bend(corners[i - 1], corners[i], corners[i + 1]));
  line.push(corners.at(-1));
  const path = new THREE.CurvePath();
  for (let i = 1; i < line.length; i++) path.add(new THREE.LineCurve3(line[i - 1], line[i]));
  const total = path.getLength();
  const tex = earthWireTexture(); tex.repeat.set(total * 3.2, 1);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 1400, 0.042, 12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 })));
  for (let y = 1; y < ROOF; y += 1) { box(0.2, 0.06, 0.05, steel, XC, y, 0.16); box(0.05, 0.1, 0.09, steel, XC - 0.07, y, 0.2); box(0.05, 0.1, 0.09, steel, XC + 0.07, y, 0.2); }

  // ---- distribution board with surge protection, on the facade ----
  const px = XC + 1.25, py = 1.78;
  const cabinet = new THREE.MeshStandardMaterial({ color: 0xc3cac9, roughness: 0.45, metalness: 0.2 });
  box(1.3, 1.5, 0.05, cabinet, px, py, 0.05);
  for (const s of [-1, 1]) { box(0.04, 1.5, 0.34, cabinet, px + s * 0.65, py, 0.2); box(1.34, 0.04, 0.34, cabinet, px, py + s * 0.75, 0.2); }
  const door = box(1.3, 1.5, 0.035, cabinet, 0, 0, 0); door.geometry.translate(0.65, 0, 0); door.position.set(px + 0.65, py, 0.37); door.rotation.y = -1.15;
  const grey = new THREE.MeshStandardMaterial({ color: 0xe6e9e8, roughness: 0.5 }), green = new THREE.MeshStandardMaterial({ color: 0x0f7a4d, roughness: 0.45 });
  const led = new THREE.MeshBasicMaterial({ color: 0x6bff8f });
  for (const [ry, n] of [[0.42, 9], [-0.02, 4], [-0.46, 9]]) {
    box(1.16, 0.07, 0.03, steel, px, py + ry, 0.1);
    for (let i = 0; i < n; i++) {
      const w = n === 4 ? 0.19 : 0.115, x = px + (i - (n - 1) / 2) * (w + 0.006);
      box(w, 0.3, 0.13, grey, x, py + ry, 0.17);
      if (n === 4) { box(w - 0.02, 0.17, 0.16, green, x, py + ry, 0.2); box(0.07, 0.025, 0.02, led, x, py + ry + 0.055, 0.283); }
      else box(0.045, 0.08, 0.05, dark, x, py + ry + (i % 4 ? 0.02 : -0.02), 0.25);
    }
  }
  const link = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(px - 0.42, py - 0.2, 0.2), V(px - 0.5, py - 0.62, 0.2), V(px - 0.52, py - 0.95, 0.16), V(XC + 0.4, py - 1.25, 0.16), V(XC + 0.03, py - 1.35, 0.22)]), 80, 0.024, 10), new THREE.MeshStandardMaterial({ map: earthWireTexture(), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.05 }));
  link.material.map.repeat.set(9, 1); scene.add(link);

  // ---- ground, cut open at z = CUT ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ color: 0x3a3f36, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, CUT - 40); scene.add(ground);
  box(bw + 4, 0.1, 1.1, trim, bx + 1, 0.02, 0.52);
  const st = soilTexture();
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(soilSize.w * 5, soilSize.d), new THREE.MeshStandardMaterial({ map: st, bumpMap: st, bumpScale: 2.2, roughness: 1 }));
  soil.position.set(XC, -soilSize.d / 2, CUT); scene.add(soil);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(120, 30), new THREE.MeshStandardMaterial({ color: 0x3c332d, roughness: 1 }));
  under.position.set(XC, -soilSize.d - 15, CUT); scene.add(under);
  const blades = new THREE.InstancedMesh(new THREE.ConeGeometry(0.014, 0.17, 4), new THREE.MeshStandardMaterial({ color: 0x55733c, roughness: 1 }), 2600);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 2600; i++) { const x = XC + (rand() - 0.5) * 34; e.set((rand() - 0.5) * 0.7, 0, (rand() - 0.5) * 0.9); m.compose(V(Math.abs(x - XC) < 0.42 ? x + 1 : x, 0.06, CUT - rand() * 0.22), q.setFromEuler(e), V(1, 0.5 + rand(), 1)); blades.setMatrixAt(i, m); } }
  scene.add(blades);

  // ---- earth pits: chamber, electrode and conductive backfill ----
  const copper = mats.copper(); copper.emissive = new THREE.Color(0x7a3514); copper.emissiveIntensity = 0.3;
  const backfill = new THREE.MeshStandardMaterial({ color: 0x4c575c, roughness: 0.95, bumpMap: st, bumpScale: 1.5 });
  const chamber = new THREE.MeshStandardMaterial({ color: 0xb9bcb6, roughness: 0.9 });
  const pits = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.07, 0.44, 0.36), chamber, s * 0.28, -0.18, 0);
    add(new THREE.BoxGeometry(0.62, 0.44, 0.03), dark, 0, -0.18, 0.02);
    const lid = add(new THREE.BoxGeometry(0.72, 0.05, 0.62), chamber, 0, 0.03, -0.16); lid.visible = i > 0;
    // The electrode sits in front of the backfill so it stays visible in the cut
    const rod = add(new THREE.CylinderGeometry(0.055, 0.055, 1, 28).translate(0, -0.5, 0), copper, 0, -0.16, 0.2);
    const pack = add(new THREE.CylinderGeometry(0.2, 0.17, 1, 36, 1, false, -Math.PI / 2, Math.PI).translate(0, -0.5, 0), backfill, 0, -0.41, 0);
    add(new THREE.BoxGeometry(0.2, 0.09, 0.14), mats.brass(), 0, -0.24, 0.2);
    g.position.set(XC, 0, CUT); g.visible = i === 0; scene.add(g);
    return { g, rod, pack };
  });
  const joiner = box(1, 0.05, 0.05, copper, XC, -0.3, CUT + 0.1); joiner.visible = false;
  const earth = { len: 3, n: 1, curLen: 3 };

  // ---- current spreading through the soil ----
  const ringU = { uT: { value: 0 }, uA: { value: 0 }, uLen: { value: 3 }, uN: { value: 1 }, uGap: { value: 6 } };
  const rings = new THREE.Mesh(new THREE.PlaneGeometry(40, soilSize.d), additive(`
    varying vec2 vUv; uniform float uT,uA,uLen,uN,uGap;
    float rod(vec2 p, float x){ float y = clamp(p.y, -uLen, -.3); return length(p - vec2(x, y)); }
    void main(){
      vec2 p = vec2((vUv.x-.5)*40., (vUv.y-1.)*12.);
      float d = 1e3;
      for (int i=0;i<4;i++){ if (float(i) < uN) d = min(d, rod(p, (float(i)-(uN-1.)*.5)*uGap)); }
      float wave = fract(d*.62 - uT*.55);
      float ring = smoothstep(.0,.04,wave)*smoothstep(.34,.04,wave);
      float fall = exp(-d*.62);
      float a = (ring*.62*fall + .5*exp(-d*4.2))*uA*smoothstep(0.,.12,-p.y);
      gl_FragColor = vec4(mix(vec3(1.,.72,.22), vec3(1.,.93,.62), fall), a);
    }`, ringU));
  rings.position.set(XC, -soilSize.d / 2, CUT + 0.03); rings.renderOrder = 3; scene.add(rings);

  // ---- charge travelling along the conductor ----
  const chargeU = { uHead: { value: -1 }, uA: { value: 0 }, uTail: { value: 0.09 } };
  const chargeFrag = `varying vec2 vUv; varying float vFace; uniform float uHead,uA,uTail;
    void main(){ float d = uHead - vUv.x; float tail = (d > 0. ? exp(-d/uTail*2.6) : exp(d*260.)) * smoothstep(0.,.006,vUv.x);
      gl_FragColor = vec4(mix(vec3(1.,.7,.15), vec3(1.,1.,.9), tail), tail*uA); }`;
  const haloFrag = chargeFrag.replace('d*260.', 'd*75.').replace('tail*uA', 'tail*uA*.42*pow(vFace, 3.)');
  for (const [r, f] of [[0.047, chargeFrag.replace('tail*uA', 'tail*uA*.8')], [0.19, haloFrag]]) scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 1400, r, 10), additive(f, chargeU)));

  // ---- lightning ----
  const boltU = { uA: { value: 0 }, uGrow: { value: 1 } };
  const boltMat = additive(`varying vec2 vUv; uniform float uA,uGrow;
    void main(){ float x = abs(vUv.x-.5)*2.; float core = smoothstep(.075,.02,x); float halo = exp(-x*7.)*.55 + exp(-x*2.6)*.16*(1.-x);
      float edge = smoothstep(uGrow, uGrow-.03, vUv.y);
      gl_FragColor = vec4(mix(vec3(.56,.66,1.), vec3(1.), core), (core+halo)*uA*edge); }`, boltU);
  const bolts = new THREE.Group(); scene.add(bolts);
  let boltSeed = 21;
  function newBolt() {
    bolts.children.forEach((b) => b.geometry.dispose()); bolts.clear();
    const r = rng(boltSeed++), tip = V(XC, TIP, ZM), top = V(XC + 3 + (r() - 0.5) * 10, 38, ZM - 6);
    const main = boltPoints(top, tip, r, 0.13);
    const add = (pts, w) => { const o = new THREE.Mesh(ribbon(pts, w), boltMat); o.frustumCulled = false; bolts.add(o); };
    add(main, 1.15);
    for (let i = 0; i < 6; i++) {
      const s = main[Math.floor((0.3 + r() * 0.52) * main.length)], side = r() > 0.5 ? 1 : -1;
      add(boltPoints(s, V(s.x + side * (1.5 + r() * 4.5), s.y - 1.5 - r() * 4, s.z), r, 0.16), 0.3 + r() * 0.3);
    }
  }
  newBolt();

  // ---- rain ----
  const N = 1500, rp = new Float32Array(N * 6), drops = [];
  for (let i = 0; i < N; i++) drops.push([(rand() - 0.5) * 44, rand() * 30, 1.6 + rand() * 20, 0.75 + rand() * 0.5]);
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage));
  const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xb9cbe0, transparent: true, opacity: 0.2, depthWrite: false }));
  rain.frustumCulled = false; scene.add(rain);
  function moveRain(t) {
    for (let i = 0; i < N; i++) {
      const [x, y0, z, s] = drops[i], y = (((y0 - t * 19 * s) % 30) + 30) % 30, k = i * 6;
      rp[k] = x - y * 0.05; rp[k + 1] = y; rp[k + 2] = z; rp[k + 3] = x - (y + 0.42) * 0.05; rp[k + 4] = y + 0.42; rp[k + 5] = z;
    }
    rainG.attributes.position.needsUpdate = true;
  }

  const pos = V(), at = V(), chargePos = V();
  const view = { w: 1, h: 1, shift: true };
  function resize(w, h, dpr) {
    view.w = w; view.h = h;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /** s: position between camera stops. t: seconds. strike: seconds since the strike, or -1. */
  function render(s, t, strike, o = {}) {
    s = clamp(s, 0, STOPS.length - 1);
    const i = Math.min(Math.floor(s), STOPS.length - 2), f = smooth(s - i), a = STOPS[i], b = STOPS[i + 1];
    pos.lerpVectors(a.pos, b.pos, f); at.lerpVectors(a.at, b.at, f);
    if (o.cam) { pos.fromArray(o.cam.pos); at.fromArray(o.cam.at); }
    // Pinned phone layout: step back on narrow screens so the subject fits the width
    if (view.stacked) pos.sub(at).multiplyScalar(Math.max(1, (s > 3.5 ? 1.12 : 1.2) / Math.min(1.2, view.w / view.h))).add(at);
    if (o.sway) pos.x += Math.sin(t * 0.35) * 0.05 * o.sway;
    if (o.mouse) { const d = pos.distanceTo(at); pos.x += o.mouse.x * d * 0.03; pos.y -= o.mouse.y * d * 0.015; }
    camera.position.copy(pos); camera.lookAt(at);
    const below = smooth((1.2 - pos.y) / 2.4);
    if (view.shift) {
      if (view.stacked) camera.setViewOffset(view.w, view.h, 0, -30, view.w, view.h);
      else camera.setViewOffset(view.w, view.h, -view.w * 0.2, 0, view.w, view.h);
    }

    // The storm stays above ground; underground the light turns warm
    scene.environmentIntensity = lerp(0.32, 0.55, below);
    lamp.position.set(pos.x - 2.4, pos.y + 1.2, CUT + 5.2);
    lamp.intensity = lerp(smooth((9 - pos.y) / 7) * 4, 30, below);
    if (o.lamp) { lamp.intensity = o.lamp.power; lamp.position.fromArray(o.lamp.pos); }
    rain.visible = !o.noRain && pos.y > -0.2;
    if (rain.visible) moveRain(t);

    // Lightning: one bright return stroke and one weaker repeat
    let power = 0;
    if (strike >= 0) {
      const u = strike / (o.slow || 1);
      boltU.uGrow.value = clamp(u / 0.09) * 1.05;
      power = u < 0.09 ? 0.55 : u < 0.42 ? Math.exp(-(u - 0.09) * 5) : Math.exp(-(u - 0.42) * 4.2) * 0.62;
      if (u > 1.7) power = 0;
    }
    boltU.uA.value = power; bolts.visible = power > 0.01;
    flash.intensity = power * 95;
    sky.intensity = 0.55 + power * 1.5;

    // The charge follows the page, or runs down by itself after a strike
    let head = lerp(a.charge, b.charge, f), alpha = smooth((s - 0.55) / 0.35), spread = smooth((s - 3.45) / 0.5);
    const run = o.head !== undefined ? o.head : strike >= 0.1 && s < 0.6 ? (strike - 0.1) / 1.5 : -1;
    if (run >= 0) { head = smooth(run); alpha = run > 1.05 ? 0 : 1; if (o.spread !== undefined) spread = o.spread; }
    chargeU.uHead.value = Math.min(head, 0.999); chargeU.uA.value = alpha;
    chargeU.uTail.value = run >= 0 ? 0.2 : 0.07;
    path.getPointAt(clamp(head, 0, 1), chargePos);
    chargeLight.position.copy(chargePos); chargeLight.position.z += 0.5; chargeLight.intensity = alpha * 2.4;

    earth.curLen = o.still ? earth.len : lerp(earth.curLen, earth.len, 0.12);
    const gap = Math.min(earth.len * 2, 3.4);
    pits.forEach((p, k) => {
      p.g.visible = k < earth.n;
      p.g.position.x = XC + (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * gap);
      p.rod.scale.y = earth.curLen; p.pack.scale.y = earth.curLen - 0.1;
    });
    const right = Math.floor(earth.n / 2), left = Math.floor((earth.n - 1) / 2), shift = ((right - left) / 2) * gap;
    joiner.visible = earth.n > 1; joiner.scale.x = Math.max((earth.n - 1) * gap, 0.01); joiner.position.x = XC + shift;
    rings.position.x = XC + shift;
    ringU.uT.value = t; ringU.uA.value = spread; ringU.uLen.value = earth.curLen + 0.16; ringU.uN.value = earth.n; ringU.uGap.value = gap;

    renderer.render(scene, camera);
    const deep = smooth((s - 3.5) / 0.5);
    return { power, height: pos.y, alpha, charge: lerp(chargePos.y, -earth.curLen - 0.16, deep) };
  }
  return { renderer, scene, camera, view, resize, render, newBolt, earth, stops: STOPS.length };
}

export function initJourney(root) {
  const canvas = root.querySelector('.journey-canvas'), stage = root.querySelector('.journey-stage');
  const chapters = [...root.querySelectorAll('[data-stop]')];
  const video = root.querySelector('.journey-video'), veil = root.querySelector('.journey-flash'), gauge = root.querySelector('.gauge'), readout = root.querySelector('.gauge-value'), bead = root.querySelector('.gauge-bead');
  let world;
  try { world = createScene(canvas); } catch (e) { return null; }
  root.classList.add('is-live');

  let visible = false, raf = 0, s = 0, strikeAt = -1, last = 0;
  const mouse = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  let sharp = Math.min(devicePixelRatio, 1.75), slow = 0;
  const fit = () => { world.view.stacked = stacked.matches; world.resize(stage.clientWidth, stage.clientHeight, sharp); };
  // On a slow phone, draw fewer pixels so the motion stays smooth
  function pace(ms) {
    slow = lerp(slow, ms, 0.04);
    if (slow > 30 && sharp > 0.8) { sharp = Math.max(0.8, sharp * 0.78); slow = 16; fit(); }
  }

  // Which camera stop the page is at, from the middle of each chapter
  function target() {
    const mid = innerHeight * (stacked.matches ? 0.77 : 0.5), c = chapters.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    if (c[0] > mid) return 0;
    for (let i = 0; i < c.length - 1; i++) if (c[i + 1] > mid) {
      const f = (mid - c[i]) / (c[i + 1] - c[i]);
      return +chapters[i].dataset.stop + (reduced.matches ? Math.round(f) : clamp((f - 0.12) / 0.76));
    }
    return +chapters.at(-1).dataset.stop;
  }
  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    if (now - last < 250) pace(now - last);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const to = target(), still = reduced.matches;
    s = still ? to : lerp(s, to, 1 - Math.exp(-dt * 7));
    mouse.x = lerp(mouse.x, aim.x, 0.05); mouse.y = lerp(mouse.y, aim.y, 0.05);
    let strike = strikeAt < 0 ? -1 : (now - strikeAt) / 1000;
    if (strike > 3) { strikeAt = -1; strike = -1; }
    const r = world.render(s, still ? 1 : now / 1000, strike, { mouse: still ? null : mouse, sway: still ? 0 : 1, noRain: still, still });
    video.style.opacity = 1 - smooth((9 - r.height) / 6);
    veil.style.opacity = still ? 0 : r.power * 0.28;
    gauge.style.opacity = r.alpha;
    const h = r.charge;
    readout.textContent = (h < 0 ? '−' : '+') + Math.abs(h).toFixed(1) + ' m';
    bead.style.transform = 'translateY(' + (clamp((TIP - 1.35 - h) / (TIP - 1.35 + 3.16)) * 100).toFixed(2) + 'cqh)';
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5; } }, { passive: true });
  new ResizeObserver(fit).observe(stage);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (visible && !reduced.matches) video.play().catch(() => {}); else video.pause();
  }).observe(root);
  addEventListener('touchend', () => { if (visible && !reduced.matches && video.paused) video.play().catch(() => {}); }, { passive: true });
  fit(); s = target();

  const strike = () => { if (strikeAt >= 0 && performance.now() - strikeAt < 1200) return; world.newBolt(); strikeAt = performance.now(); };
  if (!reduced.matches) setTimeout(() => { if (s < 0.4) strike(); }, 1400);
  return { strike, setEarth(len, n) { world.earth.len = len; world.earth.n = n; } };
}

// Used only to render the film and the still pictures (see src/README.md)
export function initFilm(canvas, w, h, sky) {
  const world = createScene(canvas, { preserveDrawingBuffer: true, alpha: false });
  world.view.shift = false; world.resize(w, h, 1);
  const tex = new THREE.TextureLoader().load(sky, (t) => { t.colorSpace = THREE.SRGBColorSpace; });
  world.scene.background = tex; world.scene.backgroundIntensity = 0.75;
  return {
    length: 14,
    ready: () => !!tex.image,
    frame(t) {
      const hit = 1.7;
      const s = t < 2.9 ? t * 0.03 : t < 5 ? lerp(0.087, 1, smooth((t - 2.9) / 2.1)) : t < 7.4 ? lerp(1, 2, (t - 5) / 2.4) : t < 9.4 ? lerp(2, 3, (t - 7.4) / 2) : t < 11 ? lerp(3, 4, (t - 9.4) / 1.6) : lerp(4, 5, smooth((t - 11) / 3) * 0.55);
      return world.render(s, t * 0.45, t < hit ? -1 : t - hit, { slow: 1.9, head: t < 4.4 ? -1 : undefined, still: true });
    },
    world,
  };
}
