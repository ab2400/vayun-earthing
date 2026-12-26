import * as THREE from 'three';
import { builders } from './models.js';
import { makeRenderer, studioEnv, reduced, lerp } from './common.js';

// Product viewer: drag to turn, arrow keys to turn, and a button that takes the product apart.
export function initViewer(root) {
  const canvas = document.createElement('canvas');
  let renderer;
  try { renderer = makeRenderer(canvas); } catch (e) { return null; }
  const name = root.dataset.model;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  const labelBox = document.createElement('div');
  labelBox.className = 'viewer-labels';
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  root.append(canvas, labelBox);

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 0.85;
  renderer.toneMappingExposure = 0.95;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 5);
  const rim = new THREE.DirectionalLight(0xffe9b0, 1.6); rim.position.set(-5, 2, -3);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const pivot = new THREE.Group();
  scene.add(pivot);

  const cache = {};
  let model, intro = 1, open = 0, openTo = 0, ry = 0, rx = 0, vy = 0, dragging = false, touched = false, dist = 8, w = 1, h = 1;
  const tmp = new THREE.Vector3();

  function show(id) {
    if (model) pivot.remove(model.group);
    model = cache[id] || (cache[id] = builders[id]());
    pivot.add(model.group);
    intro = reduced.matches ? 1 : 0; ry = model.spin; rx = model.tilt || 0.08; vy = 0; touched = false;
    labelBox.replaceChildren(lines);
    lines.replaceChildren();
    model.parts.forEach((p) => {
      p.el = document.createElement('span');
      p.el.textContent = p.label;
      labelBox.append(p.el);
      p.line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      lines.append(p.line);
    });
    canvas.setAttribute('aria-label', '3D model. Parts: ' + model.parts.map((p) => p.label).join(', ') + '. Use the arrow keys to turn it.');
  }

  function fit() {
    w = root.clientWidth; h = root.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let visible = false, raf = 0, last = 0;
  function frame(t) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const dt = Math.min((t - last) / 1000 || 0, 0.05); last = t;
    if (!dragging) {
      if (!touched && !reduced.matches) ry += dt * 0.22;
      ry += vy; vy *= 0.93;
    }
    open = reduced.matches ? openTo : lerp(open, openTo, 1 - Math.exp(-dt * 5));
    intro = Math.min(1, intro + dt / 0.9);
    draw();
  }

  function draw() {
    const ease = 1 - Math.pow(1 - intro, 3);
    pivot.scale.setScalar(0.72 + 0.28 * ease);
    model.parts.forEach((p) => p.obj.position.copy(p.move).multiplyScalar(open));
    pivot.rotation.set(rx, ry - (1 - ease) * 2.4, 0);
    const need = lerp(model.height, model.open, open) * 1.12;
    const wide = (model === cache.spd ? 3.3 + open * 2.1 : 2.6 + open * 0.5) * 1.05;
    dist = Math.max(need, wide / camera.aspect) / (2 * Math.tan((26 * Math.PI) / 360)) + 0.5;
    camera.position.set(0, 0, dist);
    renderer.render(scene, camera);
    labelBox.style.opacity = open;
    if (open > 0.02) {
      const pts = model.parts.map((p) => {
        tmp.copy(p.at); p.obj.localToWorld(tmp); tmp.project(camera);
        return { p, x: (tmp.x + 1) * w / 2, y: (1 - tmp.y) * h / 2 };
      });
      // Each label sits on the side nearest its part, with a line to it. Sides stay balanced.
      const used = { l: [], r: [] };
      pts.sort((a, b) => a.y - b.y).forEach((q, i) => {
        const off = q.x - w / 2, side = Math.abs(off) > w * 0.09 ? (off < 0 ? 'l' : 'r') : i % 2 ? 'l' : 'r';
        let y = q.y;
        const prev = used[side][used[side].length - 1];
        if (prev !== undefined && y - prev < 34) y = prev + 34;
        used[side].push(y);
        const lw = q.p.el.offsetWidth;
        const edge = side === 'r' ? w - lw - w * 0.05 : w * 0.05;
        // On a narrow screen the wide surge device gets its labels above and below it
        if (w < 480 && model === cache.spd) y = i < 2 ? h * 0.12 + i * 36 : h * 0.8 + (i - 2) * 36;
        const x = Math.max(8, Math.min(w - lw - 8, edge));
        q.p.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 14).toFixed(1) + 'px)';
        const from = side === 'r' ? x : x + lw;
        q.p.line.setAttribute('d', 'M' + from.toFixed(1) + ' ' + y.toFixed(1) + 'L' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + 'm-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0');
      });
    }
  }

  let px = 0, py = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = touched = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    vy = (e.clientX - px) * 0.009; ry += vy;
    if (e.pointerType === 'mouse') rx = Math.max(-0.7, Math.min(0.9, rx + (e.clientY - py) * 0.006));
    px = e.clientX; py = e.clientY;
  });
  const end = () => { dragging = false; if (reduced.matches) vy = 0; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (!k) return;
    e.preventDefault(); touched = true; ry += k[0]; rx = Math.max(-0.7, Math.min(0.9, rx + k[1]));
  });

  new ResizeObserver(fit).observe(root);
  new IntersectionObserver((es) => {
    visible = es[es.length - 1].isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }).observe(root);

  show(name); fit();
  root.classList.add('is-live');
  return {
    show,
    // 0 is assembled, 1 is fully apart
    setOpen(v) { openTo = +v; touched = touched || v > 0; },
    still(id, o, rot) { show(id); intro = 1; open = openTo = o; if (rot !== undefined) ry = rot; touched = true; draw(); return canvas.toDataURL('image/png'); },
  };
}
