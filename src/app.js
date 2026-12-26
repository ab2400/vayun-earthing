import * as THREE from 'three';
import { createTown } from './town.js';
import { initViewer } from './viewer.js';
import { reduced, gentle, stacked, lerp } from './common.js';

function initTown(hero) {
  const canvas = hero.querySelector('canvas'), name = hero.querySelector('.town-name');
  const calm = reduced.matches, small = innerWidth < 860;
  let town;
  try { town = createTown(canvas, { shadow: small ? 1536 : 2048 }); } catch (e) { return null; }
  const day = new THREE.Color('#cfe4ee'), dark = new THREE.Color('#17404f'), hot = new THREE.Color('#8fb4cb'), sky = new THREE.Color();
  const state = { storm: 0, focus: -1, yaw: 0, calm, gentle, snap: calm || gentle };
  const order = [1, 4, 2, 5, 0, 3];
  let stormTo = 0, next = 0, wait = 0, visible = false, raf = 0, last = 0, sharp = Math.min(devicePixelRatio, 1.75), slow = 0, onPick = null, onLost = null;

  function fit() { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) { town.view.frac = stacked.matches ? 1 : 0.6; town.resize(w, h, sharp); kick(); } }
  // On a slow phone, draw fewer pixels so the motion stays smooth
  function pace(ms) { slow = lerp(slow, ms, 0.04); if (slow > 40 && sharp > 0.8) { sharp = Math.max(0.8, sharp * 0.78); slow = 16; fit(); } }
  function strike() { if (calm) return; town.strike(state.focus < 0 ? order[next++ % order.length] : state.focus); wait = 0; }

  function frame(now) {
    raf = visible && !calm ? requestAnimationFrame(frame) : 0;
    if (now - last < 250) pace(now - last);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
    state.storm = calm ? stormTo : lerp(state.storm, stormTo, 1 - Math.exp(-dt * 2.2));
    if (stormTo && state.storm > 0.75) { wait += dt; if (wait > 4.6) strike(); }
    const tall = stacked.matches, k = calm ? 1 : 1 - Math.exp(-dt * 3.4);
    town.view.sx = lerp(town.view.sx, tall ? 0 : -0.2, k);
    town.view.sy = lerp(town.view.sy, tall ? (state.focus < 0 ? -0.13 : 0.02) : 0.045, k);
    const power = town.render(dt, state);
    sky.copy(day).lerp(dark, state.storm).lerp(hot, gentle ? 0 : power * 0.4);
    hero.style.backgroundColor = '#' + sky.getHexString();
  }
  function kick() { if (calm) frame(performance.now()); else if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // Which building is under the pointer
  const p = new THREE.Vector3();
  function hit(e) {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, near = Math.min(r.width, 900) * 0.085;
    town.sites.forEach((s, i) => { for (const h of [0.3, 0.5, 1]) {
      p.set(s.x, s.tip.y * h, s.z).project(town.camera);
      const d = Math.hypot((p.x + 1) * r.width / 2 - x, (1 - p.y) * r.height / 2 - y);
      if (d < near) { near = d; best = i; }
    } });
    return best;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw: state.yaw }; });
  addEventListener('pointermove', (e) => { if (!down) return; state.yaw = Math.max(-0.65, Math.min(0.65, down.yaw - (e.clientX - down.x) * 0.004)); if (calm) kick(); });
  addEventListener('pointercancel', () => { down = null; });
  addEventListener('pointerup', (e) => { if (down && e.target === canvas && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && state.focus < 0) { const i = hit(e); if (i >= 0 && onPick) onPick(town.sites[i].id); } down = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const i = down || state.focus >= 0 ? -1 : hit(e);
    canvas.style.cursor = i >= 0 ? 'pointer' : 'grab';
    name.hidden = i < 0;
    if (i >= 0) { const [x, y] = town.project(i); name.textContent = name.dataset[town.sites[i].id]; name.style.transform = 'translate(-50%,-100%) translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)'; }
  });
  canvas.addEventListener('pointerleave', () => { name.hidden = true; });

  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; kick(); }).observe(canvas);
  // Phones can drop the 3D picture to save memory. Show the film instead
  canvas.addEventListener('webglcontextlost', () => { visible = false; cancelAnimationFrame(raf); if (onLost) onLost(); });
  fit();
  return {
    calm,
    setStorm(v) { stormTo = v ? 1 : 0; wait = 3.4; kick(); },
    focus(id) { state.focus = town.sites.findIndex((s) => s.id === id); state.yaw = 0; name.hidden = true; if (stormTo) wait = 3.2; kick(); },
    strike() { if (!stormTo) { state.storm = Math.max(state.storm, 0.5); } strike(); },
    onPick(fn) { onPick = fn; },
    onLost(fn) { onLost = fn; },
  };
}
window.Vayun3D = { initTown, initViewer };
