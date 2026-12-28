import {
  WebGLScene, beveledBox, cylinder, ringFrame, traceTube, translateMesh, mergeMeshes, m4
} from './webgl.js';

const HOTSPOTS = [
  { id: 'about', label: 'About', role: '6-Die AI Core', href: '#about', layer: 'processor', local: [0, 0.24, 0], tag: 'core', offset: [38, -32] },
  { id: 'skills', label: 'Skills', role: 'DIMM & NVMe', href: '#skills', layer: 'pcb', local: [1.22, 0.34, 0.14], tag: 'memory', offset: [26, 8] },
  { id: 'projects', label: 'Projects', role: 'PCIe Compute', href: '#projects', layer: 'pcb', local: [0.05, 0.14, 1.04], tag: 'pcie', offset: [-18, 22] },
  { id: 'lab', label: 'Lab', role: 'Swarm & Polybyte', href: '#lab', layer: 'pcb', local: [1.24, 0.26, -0.94], tag: 'lab', offset: [26, -14] },
  { id: 'github', label: 'GitHub', role: 'I/O Uplink', href: 'https://github.com/pk002-hunter', external: true, layer: 'pcb', local: [-1.58, 0.26, -0.22], tag: 'io', offset: [-36, -6] }
];

const VIEW_NOTES = [
  'Interactive 3D hardware model · Drag to orbit, click modules to jump',
  'Illustrative X-ray view · Reveals internal BGA pins, dies and routing',
  'Illustrative thermal view · Analytical heat map around 6-die core and VRMs'
];

function buildMotherboardParts(scene) {
  const parts = [];
  const add = (layer, tag, mesh, color, matType, opts = {}) => {
    parts.push({
      layer,
      tag,
      gpu: scene.upload(mesh),
      color,
      matType,
      emissive: opts.emissive || [0, 0, 0],
      alpha: opts.alpha ?? 1,
      heatBias: opts.heatBias ?? 0
    });
  };

  // --- Layer 0: Lower Brushed Titanium Chassis & Standoffs ---
  add('chassis', 'chassis', beveledBox(3.96, 0.10, 2.96, 0.04), [0.11, 0.125, 0.155], 0, { heatBias: 0.05 });
  add('chassis', 'chassis', translateMesh(beveledBox(3.52, 0.04, 2.52, 0.02), 0, 0.06, 0), [0.07, 0.08, 0.10], 0, { heatBias: 0.06 });
  const standoffs = [];
  for (const sx of [-1.68, 1.68]) {
    for (const sz of [-1.18, 1.18]) {
      standoffs.push(translateMesh(cylinder(0.065, 0.065, 0.24, 6), sx, 0.16, sz));
    }
  }
  add('chassis', 'chassis', mergeMeshes(standoffs), [0.78, 0.62, 0.32], 4, { heatBias: 0.04 });
  add('chassis', 'io', translateMesh(beveledBox(0.12, 0.44, 1.48, 0.02), -1.94, 0.24, -0.38), [0.22, 0.25, 0.31], 0);

  // --- Layer 1: Multi-Layer Obsidian PCB, Traces, VRM, DIMMs, PCIe, I/O ---
  add('pcb', 'pcb', beveledBox(3.78, 0.085, 2.78, 0.035), [0.055, 0.062, 0.078], 1, { heatBias: 0.24 });

  // Gold edge alignment & ground contacts
  const edgePads = [];
  for (let i = -5; i <= 5; i++) {
    edgePads.push(translateMesh(beveledBox(0.14, 0.02, 0.06, 0.005), i * 0.28, 0.048, 1.33));
  }
  add('pcb', 'pcb', mergeMeshes(edgePads), [0.85, 0.67, 0.34], 4, { heatBias: 0.12 });

  // Electric-blue 3D PCB circuit traces radiating from central socket
  const yTr = 0.043;
  const tracePaths = [
    [[0.45, yTr, -0.18], [0.82, yTr, -0.18], [0.95, yTr, -0.30], [1.14, yTr, -0.30]],
    [[0.45, yTr, -0.06], [0.86, yTr, -0.06], [0.96, yTr, -0.12], [1.14, yTr, -0.12]],
    [[0.45, yTr, 0.06], [0.86, yTr, 0.06], [0.96, yTr, 0.12], [1.14, yTr, 0.12]],
    [[0.45, yTr, 0.18], [0.82, yTr, 0.18], [0.95, yTr, 0.30], [1.14, yTr, 0.30]],
    [[-0.45, yTr, -0.22], [-0.82, yTr, -0.22], [-0.95, yTr, -0.36], [-1.22, yTr, -0.36]],
    [[-0.45, yTr, 0.0], [-0.92, yTr, 0.0], [-1.22, yTr, 0.0]],
    [[-0.45, yTr, 0.22], [-0.82, yTr, 0.22], [-0.95, yTr, 0.36], [-1.22, yTr, 0.36]],
    [[-0.18, yTr, 0.48], [-0.18, yTr, 0.78], [-0.36, yTr, 0.92]],
    [[0.0, yTr, 0.48], [0.0, yTr, 0.92]],
    [[0.18, yTr, 0.48], [0.18, yTr, 0.78], [0.44, yTr, 0.92]],
    [[0.22, yTr, -0.48], [0.22, yTr, -0.78], [0.68, yTr, -0.96], [1.18, yTr, -0.96]],
    [[0.36, yTr, -0.48], [0.36, yTr, -0.68], [0.84, yTr, -0.84], [1.18, yTr, -0.84]],
    [[-0.22, yTr, -0.48], [-0.22, yTr, -0.74], [-0.74, yTr, -0.86], [-1.28, yTr, -0.86]],
    [[-0.36, yTr, -0.48], [-0.36, yTr, -0.66], [-0.88, yTr, -0.74], [-1.28, yTr, -0.74]]
  ];
  add('pcb', 'traces', mergeMeshes(tracePaths.map(p => traceTube(p, 0.025, 0.015))), [0.18, 0.56, 1.0], 5, { heatBias: 0.42 });

  // VRM Power Bank (Left of processor)
  const chokes = [];
  const caps = [];
  for (let i = 0; i < 6; i++) {
    const z = -0.55 + i * 0.22;
    chokes.push(translateMesh(beveledBox(0.18, 0.14, 0.17, 0.02), -1.18, 0.11, z));
    caps.push(translateMesh(cylinder(0.052, 0.052, 0.18, 12), -0.94, 0.13, z));
  }
  add('pcb', 'vrm', mergeMeshes(chokes), [0.14, 0.16, 0.20], 0, { heatBias: 0.72 });
  add('pcb', 'vrm', mergeMeshes(caps), [0.58, 0.64, 0.74], 2, { heatBias: 0.58 });

  const vrmFins = [translateMesh(beveledBox(0.24, 0.24, 1.48, 0.025), -1.48, 0.16, 0.05)];
  for (let i = -5; i <= 5; i++) {
    vrmFins.push(translateMesh(beveledBox(0.28, 0.12, 0.045, 0.008), -1.48, 0.30, 0.05 + i * 0.12));
  }
  add('pcb', 'vrm', mergeMeshes(vrmFins), [0.16, 0.185, 0.23], 0, { heatBias: 0.66 });

  // DIMM Memory Bank + NVMe Armor (Right — mapped to Skills)
  const dimms = [], dimmGlow = [];
  for (let i = 0; i < 4; i++) {
    const x = 0.96 + i * 0.15;
    dimms.push(translateMesh(beveledBox(0.075, 0.34, 1.12, 0.015), x, 0.21, 0.05));
    dimmGlow.push(translateMesh(beveledBox(0.036, 0.03, 1.04, 0.008), x, 0.39, 0.05));
  }
  add('pcb', 'memory', mergeMeshes(dimms), [0.17, 0.20, 0.25], 0, { heatBias: 0.45 });
  add('pcb', 'memory', mergeMeshes(dimmGlow), [0.22, 0.64, 1.0], 5, { heatBias: 0.48 });
  add('pcb', 'memory', translateMesh(beveledBox(0.74, 0.08, 0.28, 0.015), 0.10, 0.09, -0.76), [0.18, 0.21, 0.26], 0, { heatBias: 0.42 });

  // PCIe Compute Bus (Bottom — mapped to Projects)
  add('pcb', 'pcie', translateMesh(beveledBox(1.76, 0.13, 0.15, 0.015), 0.02, 0.11, 0.96), [0.48, 0.54, 0.64], 2, { heatBias: 0.38 });
  add('pcb', 'pcie', translateMesh(beveledBox(1.66, 0.04, 0.06, 0.005), 0.02, 0.17, 0.96), [0.85, 0.68, 0.32], 4, { heatBias: 0.40 });
  add('pcb', 'pcie', translateMesh(beveledBox(0.68, 0.14, 0.36, 0.02), 1.18, 0.11, 0.96), [0.15, 0.17, 0.22], 0, { heatBias: 0.36 });
  add('pcb', 'pcie', translateMesh(beveledBox(0.56, 0.025, 0.04, 0.006), 1.18, 0.185, 0.96), [0.20, 0.60, 1.0], 5, { heatBias: 0.40 });

  // Telemetry & Lab Module (Top-Right — mapped to Lab)
  add('pcb', 'lab', translateMesh(beveledBox(0.62, 0.18, 0.46, 0.025), 1.24, 0.13, -0.94), [0.16, 0.19, 0.24], 0, { heatBias: 0.44 });
  add('pcb', 'lab', translateMesh(beveledBox(0.46, 0.03, 0.08, 0.008), 1.24, 0.23, -0.94), [0.22, 0.66, 1.0], 5, { heatBias: 0.48 });

  // Rear I/O & Network Uplink Block (Back-Left — mapped to GitHub)
  add('pcb', 'io', translateMesh(beveledBox(0.48, 0.34, 0.56, 0.025), -1.42, 0.21, -0.86), [0.46, 0.52, 0.62], 2, { heatBias: 0.24 });
  add('pcb', 'io', translateMesh(beveledBox(0.06, 0.18, 0.38, 0.01), -1.67, 0.22, -0.86), [0.18, 0.58, 1.0], 5, { heatBias: 0.26 });

  // --- Layer 2: Socket Pin Grid + Interposer + Central Six-Die AI Processor (mapped to About) ---
  const pins = [];
  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      pins.push(translateMesh(cylinder(0.015, 0.015, 0.075, 6), gx * 0.095, -0.055, gz * 0.095));
    }
  }
  add('processor', 'core', mergeMeshes(pins), [0.88, 0.70, 0.34], 4, { heatBias: 0.75 });

  // Processor Package Interposer Substrate
  add('processor', 'core', beveledBox(1.18, 0.06, 1.18, 0.022), [0.06, 0.11, 0.16], 1, { heatBias: 0.85 });

  // 6 Silicon Dies in 2x3 Compute Cluster + Inter-die electric-blue bridges
  const dies = [];
  for (const dx of [-0.28, 0.28]) {
    for (const dz of [-0.32, 0.0, 0.32]) {
      dies.push(translateMesh(beveledBox(0.38, 0.065, 0.24, 0.012), dx, 0.06, dz));
    }
  }
  add('processor', 'core', mergeMeshes(dies), [0.16, 0.42, 0.85], 3, { heatBias: 1.0 });

  const dieBridges = [
    traceTube([[-0.10, 0.032, -0.32], [0.10, 0.032, -0.32]], 0.035, 0.02),
    traceTube([[-0.10, 0.032, 0.0], [0.10, 0.032, 0.0]], 0.035, 0.02),
    traceTube([[-0.10, 0.032, 0.32], [0.10, 0.032, 0.32]], 0.035, 0.02),
    traceTube([[0.0, 0.032, -0.38], [0.0, 0.032, 0.38]], 0.028, 0.02)
  ];
  add('processor', 'core', mergeMeshes(dieBridges), [0.30, 0.76, 1.0], 5, { heatBias: 0.96 });

  // --- Layer 3: Processor Retention Frame (ILM) & Fasteners ---
  add('retention', 'core', ringFrame(1.42, 1.42, 1.04, 1.04, 0.07, 0.018), [0.22, 0.25, 0.30], 0, { heatBias: 0.56 });
  // Retention lever arm & latch
  const lever = mergeMeshes([
    translateMesh(beveledBox(0.045, 0.045, 1.32, 0.01), 0.76, 0.03, 0.04),
    translateMesh(beveledBox(0.22, 0.045, 0.06, 0.01), 0.67, 0.03, 0.68)
  ]);
  add('retention', 'core', lever, [0.64, 0.70, 0.80], 2, { heatBias: 0.34 });

  const ilmBolts = [];
  for (const bx of [-0.61, 0.61]) {
    for (const bz of [-0.61, 0.61]) {
      ilmBolts.push(translateMesh(cylinder(0.045, 0.045, 0.06, 6), bx, 0.06, bz));
    }
  }
  add('retention', 'core', mergeMeshes(ilmBolts), [0.76, 0.81, 0.88], 2, { heatBias: 0.40 });

  // --- Layer 4: Upper Sculpted Titanium Shroud Cover & Floating M3 Screws ---
  add('cover', 'cover', ringFrame(3.72, 2.72, 1.24, 1.24, 0.085, 0.032), [0.13, 0.145, 0.175], 0, { heatBias: 0.28 });

  // Cooling fins & diagonal accent rails on upper armor
  const coverDetails = [];
  for (let i = -3; i <= 3; i++) {
    coverDetails.push(translateMesh(beveledBox(0.82, 0.055, 0.065, 0.01), -1.24, 0.068, i * 0.16));
  }
  coverDetails.push(translateMesh(beveledBox(0.82, 0.055, 1.02, 0.018), 1.24, 0.068, 0.02));
  add('cover', 'cover', mergeMeshes(coverDetails), [0.18, 0.205, 0.25], 0, { heatBias: 0.24 });

  // Electric-blue window frame trim around the central processor aperture
  const windowGlow = mergeMeshes([
    translateMesh(beveledBox(1.32, 0.025, 0.032, 0.006), 0, 0.05, 0.64),
    translateMesh(beveledBox(1.32, 0.025, 0.032, 0.006), 0, 0.05, -0.64),
    translateMesh(beveledBox(0.032, 0.025, 1.24, 0.006), -0.64, 0.05, 0),
    translateMesh(beveledBox(0.032, 0.025, 1.24, 0.006), 0.64, 0.05, 0)
  ]);
  add('cover', 'cover', windowGlow, [0.22, 0.65, 1.0], 5, { heatBias: 0.45 });

  // 4 Floating M3 Socket-Head Screws aligned above corner standoffs
  const screws = [];
  for (const sx of [-1.68, 1.68]) {
    for (const sz of [-1.18, 1.18]) {
      screws.push(translateMesh(cylinder(0.058, 0.058, 0.065, 12), sx, 0.22, sz));
      screws.push(translateMesh(cylinder(0.028, 0.028, 0.14, 8), sx, 0.12, sz));
    }
  }
  add('cover', 'cover', mergeMeshes(screws), [0.76, 0.82, 0.90], 2, { heatBias: 0.12 });

  return parts;
}

export function mountMotherboard(root) {
  const canvas = root.querySelector('#board-canvas');
  const overlay = root.querySelector('#board-hotspots');
  const note = root.querySelector('#board-note');
  const explodeBtn = root.querySelector('#board-explode');
  const resetBtn = root.querySelector('#board-reset');
  const zoomInBtn = root.querySelector('#board-zoom-in');
  const zoomOutBtn = root.querySelector('#board-zoom-out');
  const modeButtons = [...root.querySelectorAll('[data-view-mode]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  let scene;
  try {
    scene = new WebGLScene(canvas);
  } catch {
    root.dataset.fallback = 'true';
    note.textContent = '3D schematic fallback active (WebGL unavailable) · Select any module below';
    return;
  }

  const parts = buildMotherboardParts(scene);
  const layerOffsets = { chassis: -1.08, pcb: -0.34, processor: 0.28, retention: 0.82, cover: 1.36 };

  const defaults = () => ({
    yaw: 0.72,
    pitch: 0.50,
    dist: canvas.clientWidth < 520 ? 7.6 : 5.95,
    explode: 1
  });

  let target = defaults();
  let state = { ...target };
  let viewMode = 0; // 0=standard, 1=xray, 2=thermal
  let activeTag = null;
  let pointerDown = null;
  let moved = false;
  let time = 0;
  let last = performance.now();
  let dirty = true;
  let raf = 0;

  // Bind accessible HTML hotspot overlays synchronized with 3D anchors
  const hotspotEls = HOTSPOTS.map(item => {
    const a = document.createElement('a');
    a.className = 'hotspot';
    a.href = item.href;
    if (item.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    a.dataset.tag = item.tag;
    a.innerHTML = `<span class="hs-dot"></span><span class="hs-text"><b>${item.label}</b><small>${item.role}</small></span>`;
    a.onpointerenter = () => { activeTag = item.tag; dirty = true; };
    a.onpointerleave = () => { activeTag = null; dirty = true; };
    a.onfocus = () => { activeTag = item.tag; dirty = true; };
    a.onblur = () => { activeTag = null; dirty = true; };
    overlay.append(a);
    return { item, el: a, screen: [0, 0] };
  });

  function setViewMode(mode) {
    viewMode = mode;
    modeButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', i === mode));
    note.textContent = VIEW_NOTES[mode];
    root.dataset.mode = ['standard', 'xray', 'thermal'][mode];
    dirty = true;
  }

  function setExplode(val) {
    target.explode = val;
    if (motion.matches) state.explode = val;
    explodeBtn.setAttribute('aria-pressed', val > 0.5);
    explodeBtn.textContent = val > 0.5 ? 'Assemble' : 'Explode';
    dirty = true;
  }

  function resetView() {
    const d = defaults();
    target.yaw = d.yaw;
    target.pitch = d.pitch;
    target.dist = d.dist;
    setExplode(1);
    if (motion.matches) state = { ...target };
    dirty = true;
  }

  modeButtons.forEach((btn, i) => (btn.onclick = () => setViewMode(i)));
  explodeBtn.onclick = () => setExplode(target.explode > 0.5 ? 0 : 1);
  resetBtn.onclick = resetView;
  zoomInBtn.onclick = () => { target.dist = Math.max(3.6, target.dist - 0.6); dirty = true; };
  zoomOutBtn.onclick = () => { target.dist = Math.min(9.5, target.dist + 0.6); dirty = true; };

  // Pointer drag orbit + direct 3D module click picking
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    pointerDown = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: target.yaw, pitch: target.pitch };
    moved = false;
  };
  canvas.onpointermove = e => {
    if (pointerDown && pointerDown.id === e.pointerId) {
      const dx = e.clientX - pointerDown.x;
      const dy = e.clientY - pointerDown.y;
      if (Math.hypot(dx, dy) > 5) moved = true;
      target.yaw = pointerDown.yaw - dx * 0.0075;
      target.pitch = Math.max(0.22, Math.min(1.32, pointerDown.pitch + dy * 0.0065));
      dirty = true;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    let nearest = null, best = 38;
    for (const h of hotspotEls) {
      const d = Math.hypot(px - h.screen[0], py - h.screen[1]);
      if (d < best) { best = d; nearest = h.item.tag; }
    }
    if (nearest !== activeTag) { activeTag = nearest; dirty = true; }
  };
  canvas.onpointerup = e => {
    if (pointerDown && !moved) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      let hit = null, best = 42;
      for (const h of hotspotEls) {
        const d = Math.hypot(px - h.screen[0], py - h.screen[1]);
        if (d < best) { best = d; hit = h; }
      }
      if (hit) hit.el.click();
    }
    pointerDown = null;
  };
  canvas.onpointercancel = () => { pointerDown = null; };
  canvas.onpointerleave = () => { if (!pointerDown) { activeTag = null; dirty = true; } };

  // Only zoom on wheel when Ctrl/Alt is held so normal page scroll is never hijacked.
  canvas.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    target.dist = Math.max(3.6, Math.min(9.5, target.dist + Math.sign(e.deltaY) * 0.45));
    dirty = true;
  }, { passive: false });

  canvas.onkeydown = e => {
    const k = e.key;
    if (k === 'ArrowLeft') { e.preventDefault(); target.yaw += 0.14; }
    else if (k === 'ArrowRight') { e.preventDefault(); target.yaw -= 0.14; }
    else if (k === 'ArrowUp') { e.preventDefault(); target.pitch = Math.min(1.32, target.pitch + 0.1); }
    else if (k === 'ArrowDown') { e.preventDefault(); target.pitch = Math.max(0.22, target.pitch - 0.1); }
    else if (k === '+' || k === '=') { e.preventDefault(); zoomInBtn.click(); }
    else if (k === '-' || k === '_') { e.preventDefault(); zoomOutBtn.click(); }
    else if (k === ' ' || k.toLowerCase() === 'e') { e.preventDefault(); explodeBtn.click(); }
    else if (k.toLowerCase() === 'r') { e.preventDefault(); resetView(); }
    else if (k === '1' || k === '2' || k === '3') { e.preventDefault(); setViewMode(Number(k) - 1); }
    else return;
    dirty = true;
  };

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    root.dataset.fallback = 'true';
    note.textContent = 'WebGL context lost · Showing schematic navigation fallback';
  });

  function renderFrame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const reduced = motion.matches;
    if (!reduced) time += dt;

    const ease = reduced ? 1 : 0.14;
    state.yaw += (target.yaw - state.yaw) * ease;
    state.pitch += (target.pitch - state.pitch) * ease;
    state.dist += (target.dist - state.dist) * ease;
    state.explode += (target.explode - state.explode) * ease;

    const settled =
      Math.abs(target.yaw - state.yaw) < 0.001 &&
      Math.abs(target.pitch - state.pitch) < 0.001 &&
      Math.abs(target.dist - state.dist) < 0.002 &&
      Math.abs(target.explode - state.explode) < 0.002;

    if (!reduced || dirty || !settled) {
      dirty = false;
      const aspect = scene.resize();
      const sway = reduced || pointerDown ? 0 : Math.sin(time * 0.45) * 0.05;
      const yaw = state.yaw + sway;
      const eye = [
        Math.sin(yaw) * Math.cos(state.pitch) * state.dist,
        Math.sin(state.pitch) * state.dist + 0.18 * state.explode,
        Math.cos(yaw) * Math.cos(state.pitch) * state.dist
      ];
      const center = [0, 0.08 * state.explode, 0];
      const proj = m4.perspective((40 * Math.PI) / 180, aspect, 0.2, 40);
      const view = m4.lookAt(eye, center, [0, 1, 0]);
      const vp = m4.multiply(proj, view);

      const items = parts.map(part => {
        const y = layerOffsets[part.layer] * state.explode;
        return {
          ...part,
          model: m4.translate(0, y, 0),
          selected: activeTag && part.tag === activeTag ? 1 : 0
        };
      });

      const corePos = [0, layerOffsets.processor * state.explode, 0];
      scene.drawFrame({ eye, vp, corePos, viewMode, time, items });

      // Update projected hotspot coordinates with AABB overlap avoidance
      const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
      for (const h of hotspotEls) {
        const world = [
          h.item.local[0],
          h.item.local[1] + layerOffsets[h.item.layer] * state.explode,
          h.item.local[2]
        ];
        const ndc = m4.transform(vp, world);
        const ox = (cw < 480 ? 0.55 : 1) * (h.item.offset?.[0] || 0);
        const oy = (cw < 480 ? 0.75 : 1) * (h.item.offset?.[1] || 0);
        const halfW = (h.el.offsetWidth || 120) / 2 + 6;
        const halfH = (h.el.offsetHeight || 28) / 2 + 4;
        h.half = [halfW, halfH];
        h.screen = [
          Math.max(halfW, Math.min(cw - halfW, (ndc[0] * 0.5 + 0.5) * cw + ox)),
          Math.max(halfH, Math.min(ch - halfH, (0.5 - ndc[1] * 0.5) * ch + oy))
        ];
      }
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < hotspotEls.length; i++) {
          for (let j = i + 1; j < hotspotEls.length; j++) {
            const a = hotspotEls[i], b = hotspotEls[j];
            const dx = b.screen[0] - a.screen[0], dy = b.screen[1] - a.screen[1];
            const ox = a.half[0] + b.half[0] - Math.abs(dx);
            const oy = a.half[1] + b.half[1] - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              if (oy <= ox) {
                const push = (dy >= 0 ? 1 : -1) * oy * 0.52;
                a.screen[1] = Math.max(a.half[1], Math.min(ch - a.half[1], a.screen[1] - push));
                b.screen[1] = Math.max(b.half[1], Math.min(ch - b.half[1], b.screen[1] + push));
              } else {
                const push = (dx >= 0 ? 1 : -1) * ox * 0.52;
                a.screen[0] = Math.max(a.half[0], Math.min(cw - a.half[0], a.screen[0] - push));
                b.screen[0] = Math.max(b.half[0], Math.min(cw - b.half[0], b.screen[0] + push));
              }
            }
          }
        }
      }
      for (const h of hotspotEls) {
        h.el.style.transform = `translate(${h.screen[0]}px, ${h.screen[1]}px) translate(-50%, -50%)`;
        h.el.classList.toggle('active', activeTag === h.item.tag);
      }
    }

    if (!document.hidden) raf = requestAnimationFrame(renderFrame);
  }

  new ResizeObserver(() => {
    target.dist = canvas.clientWidth < 520 ? Math.max(target.dist, 6.8) : target.dist;
    dirty = true;
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = performance.now(); dirty = true; raf = requestAnimationFrame(renderFrame); }
  });
  motion.onchange = () => { dirty = true; };

  setViewMode(0);
  setExplode(1);
  raf = requestAnimationFrame(renderFrame);

  return {
    setMode: setViewMode,
    toggleExplode: () => explodeBtn.click(),
    reset: resetView
  };
}
