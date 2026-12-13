// Two three.js scenes: the cover ribbon and the 3D bar chart on the "four methods" slide.
import * as THREE from 'three';
import { SALES, YEARS, LS, rng } from './data.js';

function makeRenderer(container, w, h) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setClearColor(0x000000, 0);
  r.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * (window.__scale || 1)));
  r.setSize(w, h, false);
  r.domElement.style.width = '100%';
  r.domElement.style.height = '100%';
  container.appendChild(r.domElement);
  return r;
}

function label(text, { px = 64, color = '#13294B', w = 256, h = 96, weight = 700, scale = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = `${weight} ${px}px "Space Grotesk", Arial, sans-serif`;
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(w / h * 0.5 * scale, 0.5 * scale, 1);
  s.renderOrder = 10;
  return s;
}

const NAVY = new THREE.Color(0x13294B), ORANGE = new THREE.Color(0xEA580C);

// ------------------------------------------------------------------ cover
export function createCover(container) {
  const W = 1920, H = 1080;
  const renderer = makeRenderer(container, W, H);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);
  camera.position.set(0, 3.2, 19);
  camera.lookAt(0, -0.2, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(6, 9, 7); scene.add(sun);
  const warm = new THREE.PointLight(0xEA580C, 40, 30); warm.position.set(4, 3, 5); scene.add(warm);

  const group = new THREE.Group();
  group.position.set(5.3, -0.7, 0);
  group.scale.setScalar(0.6);
  scene.add(group);

  // the series: upward trend + seasonal wave + slow cycle + noise (illustrative)
  const n = 44, R = rng(2024);
  const vals = [];
  for (let i = 0; i < n; i++) vals.push(20 + i * 0.55 + 4.2 * Math.sin(i / 6 * Math.PI) + 3 * Math.sin(i / 21 * 2 * Math.PI) + (R() - .5) * 3.2);
  const pts = vals.map((v, i) => new THREE.Vector3((i - n / 2) * 0.31, (v - 31) * 0.19, Math.sin(i * 0.22) * 0.8));
  const floorY = -3.4;

  // ribbon (tube with a navy to orange gradient)
  const curve = new THREE.CatmullRomCurve3(pts);
  const SEG = 420, RAD = 12;
  const tubeGeo = new THREE.TubeGeometry(curve, SEG, 0.075, RAD, false);
  const col = new Float32Array(tubeGeo.attributes.position.count * 3);
  for (let i = 0; i <= SEG; i++) {
    const c = NAVY.clone().lerp(ORANGE, Math.pow(i / SEG, 1.4));
    for (let j = 0; j <= RAD; j++) { const k = (i * (RAD + 1) + j) * 3; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
  }
  tubeGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tube = new THREE.Mesh(tubeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .1 }));
  group.add(tube);
  const tubeIdx = tubeGeo.index.count;

  // translucent wall under the ribbon
  const wallPos = [], wallIdx = [];
  const wp = curve.getPoints(200);
  wp.forEach((p, i) => { wallPos.push(p.x, p.y, p.z, p.x, floorY, p.z); if (i) { const a = (i - 1) * 2; wallIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
  wallGeo.setIndex(wallIdx);
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({ color: 0xEA580C, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false }));
  group.add(wall);
  const wallIdxCount = wallIdx.length;

  // floor grid
  const grid = new THREE.GridHelper(26, 26, 0xD9D2C0, 0xE6E0D0);
  grid.position.y = floorY; grid.material.transparent = true; grid.material.opacity = .9;
  group.add(grid);

  // data spheres
  const sph = [];
  const sGeo = new THREE.SphereGeometry(0.15, 20, 14);
  pts.forEach((p, i) => {
    const c = NAVY.clone().lerp(ORANGE, Math.pow(i / (n - 1), 1.4));
    const m = new THREE.Mesh(sGeo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .25, roughness: .3 }));
    m.position.copy(p); m.scale.setScalar(0); group.add(m); sph.push(m);
  });

  // straight trend line through the data (least squares in 3D x-y)
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxy = 0, sxx = 0; pts.forEach(p => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; });
  const bb = sxy / sxx, aa = my - bb * mx;
  const x0 = pts[0].x - 0.3, x1 = pts[n - 1].x + 0.6;
  const trend = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x0, aa + bb * x0, 0.9), new THREE.Vector3(x1, aa + bb * x1, 0.9)), 2, 0.045, 8),
    new THREE.MeshStandardMaterial({ color: 0xE09B24, emissive: 0xE09B24, emissiveIntensity: .35 }));
  trend.visible = false;
  group.add(trend);

  // drifting dust
  const dN = 140, dPos = new Float32Array(dN * 3), RR = rng(9);
  for (let i = 0; i < dN; i++) { dPos[i * 3] = (RR() - .5) * 24; dPos[i * 3 + 1] = floorY + RR() * 9; dPos[i * 3 + 2] = (RR() - .5) * 10; }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xEA580C, size: 0.07, transparent: true, opacity: .5 }));
  group.add(dust);

  // state
  let raf = 0, running = false, t0 = 0, progress = 0, frozen = false;
  let mx0 = 0, my0 = 0, dragX = 0, dragY = 0, dragging = false;

  function draw(time) {
    const t = time / 1000;
    tubeGeo.setDrawRange(0, Math.max(3, Math.floor(progress * tubeIdx / 3) * 3));
    wallGeo.setDrawRange(0, Math.floor(progress * wallIdxCount / 3) * 3);
    sph.forEach((m, i) => {
      const k = Math.min(1, Math.max(0, (progress * (n + 4) - i) / 4));
      m.scale.setScalar(k * (1 + (progress >= 1 ? 0.12 * Math.sin(t * 2 + i * .5) : 0)));
    });
    trend.visible = progress > 0.98;
    const sway = progress >= 1 ? Math.sin(t * 0.25) * 0.10 : 0;
    group.rotation.y = -0.30 + sway + mx0 * 0.18 + dragX;
    group.rotation.x = 0.05 - my0 * 0.07 + dragY;
    dust.rotation.y = t * 0.02;
    dust.position.y = Math.sin(t * 0.3) * 0.15;
    renderer.render(scene, camera);
  }
  function loop(now) {
    if (!running) return;
    const el = now - t0;
    progress = frozen ? progress : Math.min(1, el / 2800);
    if (!dragging) { dragX *= 0.93; dragY *= 0.93; }
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  container.addEventListener('pointerdown', e => { dragging = true; container.setPointerCapture(e.pointerId); });
  container.addEventListener('pointermove', e => { if (dragging) { dragX += (e.movementX || 0) * 0.006 / (window.__scale || 1); dragY += (e.movementY || 0) * 0.004 / (window.__scale || 1); dragX = Math.max(-1.4, Math.min(1.4, dragX)); dragY = Math.max(-.5, Math.min(.5, dragY)); } });
  const up = () => { dragging = false; };
  container.addEventListener('pointerup', up); container.addEventListener('pointercancel', up);
  window.addEventListener('pointermove', e => {
    const r = container.getBoundingClientRect();
    mx0 = ((e.clientX - r.left) / r.width) * 2 - 1;
    my0 = ((e.clientY - r.top) / r.height) * 2 - 1;
  });

  return {
    start() { if (running) return; running = true; frozen = false; progress = 0; t0 = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    // for tests and screenshots: stop the loop and draw one frame at a chosen progress
    still(p = 1) { running = false; cancelAnimationFrame(raf); progress = p; draw(4000); },
    resize() { renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * (window.__scale || 1))); renderer.setSize(W, H, false); }
  };
}

// ------------------------------------------------------------------ bars
export function createBars(container) {
  const W = container.clientWidth || 760, H = container.clientHeight || 380;
  const renderer = makeRenderer(container, W, H);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);
  camera.position.set(0, 6.4, 16);
  camera.lookAt(0, 2.9, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3); sun.position.set(4, 9, 7); scene.add(sun);

  const group = new THREE.Group();
  scene.add(group);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.12, 3.2), new THREE.MeshStandardMaterial({ color: 0xEFEADD, roughness: .9 }));
  floor.position.y = -0.06; group.add(floor);

  const bars = [], top = [];
  const mn = Math.min(...SALES), mxv = Math.max(...SALES);
  SALES.forEach((v, i) => {
    const h = v / 10;
    const c = NAVY.clone().lerp(ORANGE, (v - mn) / (mxv - mn));
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.74, h, 0.74), new THREE.MeshStandardMaterial({ color: c, roughness: .4, metalness: .05 }));
    m.position.set((i - 4) * 1.18, 0, 0); m.scale.y = 0.001;
    group.add(m); bars.push({ m, h });
    const vl = label(String(v), { px: 70, color: '#0F1A2E', scale: 1.0 });
    vl.position.set((i - 4) * 1.18, h + 0.45, 0); group.add(vl); top.push(vl); vl.visible = false;
    const yl = label(String(YEARS[i]), { px: 54, color: '#6B7280', weight: 500, scale: .9 });
    yl.position.set((i - 4) * 1.18, 0.05, 1.45); group.add(yl);
  });

  // least squares trend line along the front of the bars (Y = 50 + 3x, scaled by 1/10)
  const tl = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-4 * 1.18 - 0.4, (LS.a + LS.b * -4.35) / 10, 0.62), new THREE.Vector3(4 * 1.18 + 0.4, (LS.a + LS.b * 4.35) / 10, 0.62)), 2, 0.05, 8),
    new THREE.MeshStandardMaterial({ color: 0xE09B24, emissive: 0xE09B24, emissiveIntensity: .4 }));
  tl.visible = false; group.add(tl);

  let raf = 0, running = false, t0 = 0, grow = 0;
  let dragging = false, dragX = 0, dragY = 0, idle = true;

  function draw(time) {
    const t = time / 1000;
    bars.forEach((b, i) => {
      const k = Math.min(1, Math.max(0, grow * 1.6 - i * 0.07));
      const e = 1 - Math.pow(1 - k, 3);
      b.m.scale.y = Math.max(0.001, e); b.m.position.y = b.h * e / 2;
      top[i].visible = e > 0.98;
    });
    tl.visible = grow > 0.98;
    group.rotation.y = (idle ? Math.sin(t * 0.45) * 0.38 : 0) + dragX;
    group.rotation.x = dragY;
    renderer.render(scene, camera);
  }
  function loop(now) {
    if (!running) return;
    grow = Math.min(1, (now - t0) / 1800);
    if (!dragging) { dragX *= 0.985; dragY *= 0.96; }
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  container.addEventListener('pointerdown', e => { dragging = true; idle = false; container.setPointerCapture(e.pointerId); });
  container.addEventListener('pointermove', e => {
    if (!dragging) return;
    const s = window.__scale || 1;
    dragX += (e.movementX || 0) * 0.01 / s; dragY += (e.movementY || 0) * 0.006 / s;
    dragY = Math.max(-0.1, Math.min(0.55, dragY));
  });
  const up = () => { dragging = false; setTimeout(() => { if (!dragging) { idle = true; dragX = 0; } }, 2500); };
  container.addEventListener('pointerup', up); container.addEventListener('pointercancel', up);

  return {
    start() { if (running) return; running = true; grow = 0; t0 = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    still(p = 1) { running = false; cancelAnimationFrame(raf); grow = p; draw(1500); },
    resize() { renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * (window.__scale || 1))); renderer.setSize(container.clientWidth, container.clientHeight, false); camera.aspect = container.clientWidth / container.clientHeight; camera.updateProjectionMatrix(); }
  };
}
