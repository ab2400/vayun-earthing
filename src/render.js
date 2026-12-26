// Only used to make the pictures and videos in assets/renders. The website does not load this file.
import * as THREE from 'three';
import { createTown, siteMeshes, makeSky, Bag, C, builders6, boltGeometry, boltMaterial, chargeMaterial, linePath, glow } from './town.js';
import { buildESE, buildElectrode, buildSPD } from './models.js';
import { makeRenderer, clamp, smooth, lerp, rng, mats } from './common.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function studio(canvas) {
  const renderer = makeRenderer(canvas, { preserveDrawingBuffer: true }), camera = new THREE.PerspectiveCamera(20, 1, 1, 200);
  const size = (w, h) => { renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const look = (at, s, yaw = Math.PI / 4, el = 0.56) => { const d = s * 2.84; camera.position.set(at[0] + Math.sin(yaw) * Math.cos(el) * d, at[1] + Math.sin(el) * d, at[2] + Math.cos(yaw) * Math.cos(el) * d); camera.lookAt(...at); camera.updateMatrixWorld(); };
  const fresh = (bg) => { const scene = new THREE.Scene(); if (bg) scene.background = new THREE.Color(bg); const light = makeSky(renderer, scene, 2048); renderer.shadowMap.needsUpdate = true; return { scene, light }; };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const soilTile = (scene, w = 6.4) => { const b = new Bag(); b.box(w, 0.4, w, C.grass, 0, -0.4, 0, 0, 0.08); [['#7d4a2f', 0.7], ['#a2643c', 0.9], ['#8a5637', 0.8]].reduce((y, [c, h]) => { b.box(w - 0.1, h, w - 0.1, c, 0, y - h, 0); return y - h; }, -0.36); scene.add(b.mesh(std({ vertexColors: true }))); };

  return {
    size,
    site(id) { const { scene, light } = fresh(null); light(0); const n = std({ color: '#3b7488' }), { g, info } = siteMeshes(id, n); g.add(new THREE.Mesh(new THREE.TubeGeometry(linePath(info.way), 240, 0.05, 7), std({ color: '#e8803f' }))); scene.add(g); look([0, info.mid, 0], info.view * 1.06); renderer.render(scene, camera); },
    step(n) {
      const { scene, light } = fresh(null); light(0); const nm = std({ color: '#3b7488', emissive: '#ffb640', emissiveIntensity: n === 4 ? 0.9 : 0 }), { g, info } = siteMeshes('home', nm);
      soilTile(scene); scene.add(g); const end = info.way.at(-1), cu = std({ color: '#e8803f', metalness: 0.6, roughness: 0.35, emissive: '#c2501b', emissiveIntensity: 0.4 });
      if (n === 1) { const b = new Bag(); [-1, 0, 1, 2].forEach((i) => { const x = -2.1 + (i + 1) * 1.35; b.cyl(0.05, 0.05, 1, C.steel, x, 0, 3.05).cyl(0.12, 0.12, 0.14, C.sun, x, 0.95, 3.05); if (i < 2) b.bar(V(x, 0.9, 3.05), V(x + 1.35, 0.9, 3.05), 0.03, C.copper); }); b.box(0.9, 0.6, 0.6, C.sun, 2.75, 0.02, 3, 0, 0.06).box(0.6, 0.3, 0.04, C.dark, 2.75, 0.2, 3.31); scene.add(b.mesh(std({ vertexColors: true }))); }
      if (n === 2) { g.children.forEach((m) => { m.material = new THREE.MeshBasicMaterial({ color: '#15566b' }); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), new THREE.LineBasicMaterial({ color: '#d9f4ff' }))); }); }
      if (n >= 2) { g.add(new THREE.Mesh(new THREE.TubeGeometry(linePath(info.way), 240, n === 2 ? 0.05 : 0.07, 8), n === 2 ? new THREE.MeshBasicMaterial({ color: '#ffc23d' }) : cu)); }
      if (n === 3) { const b = new Bag(); for (const s of [-0.22, 0.22]) b.bar(V(2.05, 0, 0.35 + s), V(1.3, 1.75, 0.35 + s), 0.035, C.sun); for (let i = 1; i < 7; i++) { const k = i / 7; b.bar(V(2.05 - 0.75 * k, 1.75 * k, 0.13), V(2.05 - 0.75 * k, 1.75 * k, 0.57), 0.025, C.sun); } b.box(0.6, 0.35, 0.4, C.copper, 2.4, 0.05, 1.2, 0.4, 0.05).cyl(0.35, 0.35, 0.2, '#3a2a20', end.x, 0.02, end.z); scene.add(b.mesh(std({ vertexColors: true }))); }
      if (n === 4) { for (let i = 1; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(i * 0.42, 0.035, 8, 60), new THREE.MeshBasicMaterial({ color: '#ffc23d', transparent: true, opacity: 1.1 - i * 0.22 })); r.rotation.x = Math.PI / 2; r.position.set(end.x, 0.1, end.z); scene.add(r); } const b = new Bag(); b.box(0.75, 0.95, 0.3, C.sun, 2.7, 0.05, 2.9, 0.6, 0.08).box(0.5, 0.32, 0.05, '#d9f4ff', 2.79, 0.55, 3.03, 0.6).cyl(0.1, 0.1, 0.1, C.dark, 2.8, 0.2, 3.1); scene.add(b.mesh(std({ vertexColors: true }))); }
      look([0, 0.35, 0], 10.4); renderer.render(scene, camera);
    },
    lightning() {
      const { scene, light } = fresh('#0f4457'), b = new Bag();
      b.box(6, 3.2, 6, C.cream, 0, -3.2, 0).box(6.3, 0.3, 6.3, C.white, 0, -0.3, 0); for (const [w, d, x, z] of [[6.3, 0.25, 0, 3.02], [6.3, 0.25, 0, -3.02], [0.25, 6.3, 3.02, 0], [0.25, 6.3, -3.02, 0]]) b.box(w, 0.26, d, C.white, x, 0, z);
      for (const s of [-1.8, 0, 1.8]) b.box(1.1, 1.3, 0.08, '#2b6377', s, -2.4, 3.01).box(0.08, 1.3, 1.1, '#2b6377', 3.01, -2.4, s);
      b.cyl(0.75, 0.8, 1.1, C.dark, -1.6, 0.25, -1.5, 30).cyl(0.25, 0.7, 0.25, C.dark, -1.6, 1.35, -1.5, 30).box(1.7, 0.25, 1.7, C.kerb, -1.6, 0, -1.5).box(1.1, 0.8, 0.9, C.steel, 1.7, 0, -1.7, 0, 0.05).box(0.9, 0.2, 0.9, C.kerb, 0.3, 0, 0.6);
      scene.add(b.mesh(std({ vertexColors: true }))); const e = buildESE().group; e.scale.setScalar(0.95); e.position.set(0.3, 3.3, 0.6); e.traverse((m) => { m.castShadow = true; }); scene.add(e);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.1, 20), mats.steel()); m.position.set(0.3, 1.2, 0.6); scene.add(m);
      const path = linePath([V(0.42, 2, 0.6), V(0.42, 0.24, 0.72), V(0.42, 0.06, 0.95), V(0.42, 0.06, 2.8), V(0.42, 0.33, 2.88), V(0.42, 0.33, 3.2), V(0.42, -3.2, 3.2)]); scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 500, 0.075, 10), std({ color: '#e8803f', metalness: 0.7, roughness: 0.35, emissive: '#c2501b', emissiveIntensity: 0.3 })));
      const u = { uH: { value: 0 }, uA: { value: 0 } }; scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 500, 0.09, 10), chargeMaterial(u)), new THREE.Mesh(new THREE.TubeGeometry(path, 500, 0.34, 12), chargeMaterial(u, true)));
      const bu = { uA: { value: 0 } }; look([0.1, 0.75, 0.3], 13.6); const bolt = new THREE.Mesh(boltGeometry(V(-2, 11, -1.5), V(0.3, 4.84, 0.6), 12, 0.42, camera), boltMaterial(bu)); bolt.frustumCulled = false; scene.add(bolt);       return (t) => { const q = t - 0.7, p = q < 0 ? 0 : q < 0.08 ? 0.7 : q < 0.5 ? Math.exp(-(q - 0.08) * 4) : Math.exp(-(q - 0.5) * 3) * 0.7; bu.uA.value = q > 1.8 ? 0 : p; u.uH.value = clamp((q - 0.1) / 1.6); u.uA.value = q < 0 ? 0 : 1 - smooth((q - 1.7) / 0.5); light(0.45, bu.uA.value); look([0.1, 0.75, 0.3], 13.6, Math.PI / 4 + Math.sin((t / 4) * Math.PI * 2) * 0.09); renderer.render(scene, camera); };
    },
    earthing() {
      const { scene, light } = fresh('#b9481a'); light(0.12); const T = { value: 0 };
      const m = std({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = (s) => { s.uniforms.uT = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat yy=clamp(vW.y,-3.9,-.4); float dd=length(vW-vec3(.55,yy,.55)); float ww=fract(dd*.62-uT); totalEmissiveRadiance+=vec3(1.,.66,.2)*smoothstep(0.,.05,ww)*smoothstep(.3,.05,ww)*exp(-dd*.5)*1.5*step(vW.y,-.02);'); };
      const b = new Bag(), S = 6.4, layers = [[C.grass, 0.35], ['#6f4029', 1.1], ['#a2643c', 1.35], ['#8a5637', 1.2], ['#5f4639', 1.1]]; let y = 0;
      for (const [c, h] of layers) { b.box(S, h, S / 2, c, 0, y - h, -S / 4).box(S / 2, h, S / 2, c, -S / 4, y - h, S / 4); y -= h; } b.box(S, 0.5, S, '#5f4639', 0, y - 0.5, 0);
      const r = rng(8); for (let i = 0; i < 46; i++) { const side = r() > 0.5, a = 0.3 + r() * 2.7, h = -0.7 - r() * 4; b.add(new THREE.IcosahedronGeometry(0.06 + r() * 0.14, 0), '#c9b8a4', side ? a : 0.02, h, side ? 0.02 : a, r(), r()); }
      scene.add(b.mesh(m)); const d = new Bag(); tree(d, -2.3, -2.2, 1.7); tree(d, 2.3, -2.4, 1.3); tree(d, -2.4, 2.1, 1.2); for (const [x, z] of [[0.55, 0.12], [0.12, 0.55]]) d.box(x > 0.3 ? 0.95 : 0.1, 0.5, x > 0.3 ? 0.1 : 0.95, C.kerb, x, -0.42, z); scene.add(d.mesh(std({ vertexColors: true })));
      const e = buildElectrode().group; e.scale.set(1.15, 1.32, 1.15); e.position.set(0.62, -2.35, 0.62); e.traverse((q) => { q.castShadow = true; }); scene.add(e);
      const path = linePath([V(0.62, -0.3, 0.62), V(0.62, 0.12, 0.62), V(0.62, 0.12, -3.2)]); scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 100, 0.07, 10), std({ color: '#e8803f', metalness: 0.7, roughness: 0.35, emissive: '#c2501b', emissiveIntensity: 0.3 })));
      return (t) => { T.value = t * 0.5; look([0, -2.3, 0], 12.4, Math.PI / 4 + Math.sin((t / 4) * Math.PI * 2) * 0.09, 0.5); renderer.render(scene, camera); };
    },
    surge() {
      const { scene, light } = fresh('#8fd0bd'); light(0); const b = new Bag(); b.cyl(3.1, 3.1, 0.4, '#e9f5f1', 0, -2.3, 0, 64).cyl(3.5, 3.5, 0.3, '#5fb39c', 0, -2.6, 0, 64); scene.add(b.mesh(std({ vertexColors: true })));
      const e = buildSPD().group; e.scale.setScalar(1.55); e.position.set(0, 0.1, 0.1); e.traverse((q) => { q.castShadow = q.receiveShadow = true; }); scene.add(e);
      const hot = std({ color: '#c2501b', emissive: '#e2621f', emissiveIntensity: 0.8 }), cool = std({ color: '#0c3c4c', emissive: '#15566b', emissiveIntensity: 0.4 }), A = new THREE.Mesh(new THREE.BufferGeometry(), hot), B = new THREE.Mesh(new THREE.BufferGeometry(), cool); A.castShadow = B.castShadow = true; scene.add(A, B);
      const wave = (x, t, big) => { const ph = x * 2.3 - t * Math.PI * 2; let y = Math.sin(ph) * 0.3; if (big) { const s = ((((x * 0.42 - t * 0.5) % 1) + 1) % 1); y += Math.exp(-Math.pow((s - 0.5) * 15, 2)) * 1.6; } return y; };
      const tube = (x0, x1, t, big) => { const p = []; for (let i = 0; i <= 120; i++) { const x = lerp(x0, x1, i / 120); p.push(V(x, wave(x, t, big), 1.1)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 260, 0.075, 10); };
      return (t) => { A.geometry.dispose(); B.geometry.dispose(); A.geometry = tube(-7.4, -1.45, t, true); B.geometry = tube(1.45, 7.4, t, false); renderer.shadowMap.needsUpdate = true; look([0, -0.15, 0], 9.6, 0.42 + Math.sin((t / 4) * Math.PI * 2) * 0.07, 0.3); renderer.render(scene, camera); };
    },
  };
}
function tree(b, x, z, s) { b.cyl(0.05 * s, 0.07 * s, 0.5 * s, C.trunk, x, 0, z, 7); b.add(new THREE.IcosahedronGeometry(0.42 * s, 1), C.leaf, x, 0.8 * s, z); b.add(new THREE.IcosahedronGeometry(0.28 * s, 1), C.leaf2, x + 0.18 * s, 1.08 * s, z + 0.1 * s); }
window.VayunRender = { studio, createTown };
