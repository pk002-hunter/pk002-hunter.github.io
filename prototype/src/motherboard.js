import { WebGLScene, parseGLB, m4 } from './webgl.js';
import { MOTHERBOARD_GLB_BASE64 } from './motherboard-glb.js';

// Anchors match the physical 3D brushed-metal nameplates on the PCB in tools/blender/geometry.py
const NAMEPLATES = [
  { id: 'about', label: 'About', role: 'Core Profile', href: '#about', layer: 'pcb', local: [-1.14, 0.23, -0.24], tag: 'traces' },
  { id: 'skills', label: 'Skills', role: 'Tech Stack', href: '#skills', layer: 'pcb', local: [-0.96, 0.18, 0.84], tag: 'traces' },
  { id: 'projects', label: 'Projects', role: 'Compute Systems', href: '#projects', layer: 'pcb', local: [0.06, 0.19, 0.90], tag: 'traces' },
  { id: 'lab', label: 'Lab', role: 'Swarm & Polybyte', href: '#lab', layer: 'pcb', local: [1.04, 0.21, -0.72], tag: 'traces' },
  { id: 'github', label: 'GitHub', role: 'Source & Repos', href: 'https://github.com/pk002-hunter', external: true, layer: 'pcb', local: [1.16, 0.21, 0.34], tag: 'traces' }
];

const TEX_URLS = {
  albedo: './assets/board-albedo.png',
  normal: './assets/board-normal.png',
  orm: './assets/board-orm.png'
};

// Reference-matched exploded pose: front edge rises up-right, PK cover upper-left overlapping title base,
// slotted retention bracket upper-right, 6-die ILM core centered, lower chassis with gold pin beds clear above dock.
const LAYER_POSES = {
  chassis:   { t: [0.00, -0.68,  0.00], rx:  0.00, ry:  0.00, rz:  0.00 },
  pcb:       { t: [0.00, -0.02,  0.00], rx:  0.00, ry:  0.00, rz:  0.00 },
  processor: { t: [0.00,  0.12,  0.00], rx:  0.00, ry:  0.00, rz:  0.00 },
  retention: { t: [1.66,  0.60, -0.34], rx: -0.06, ry: -0.78, rz:  0.06 },
  cover:     { t: [-1.28, 0.72, -0.44], rx: -0.02, ry:  0.06, rz:  0.04 },
  fasteners: { t: [-1.28, 0.72, -0.44], rx: -0.02, ry:  0.06, rz:  0.04 }
};

const MAT_META = {
  mat_lid_gunmetal:     { matType: 0, heatBias: 0.20, tag: 'cover' },
  mat_chassis_titanium: { matType: 0, heatBias: 0.12, tag: 'chassis' },
  mat_retention_silver: { matType: 2, heatBias: 0.34, tag: 'retention' },
  mat_fastener_steel:   { matType: 2, heatBias: 0.32, tag: 'fasteners' },
  mat_pcb_mask:         { matType: 1, heatBias: 0.28, tag: 'pcb' },
  mat_silicon_die:      { matType: 3, heatBias: 1.00, tag: 'core' },
  mat_gold_contact:     { matType: 4, heatBias: 0.42, tag: 'core' },
  mat_copper_pipe:      { matType: 4, heatBias: 0.68, tag: 'vrm' },
  mat_trace_blue:       { matType: 5, heatBias: 0.54, tag: 'traces' },
  mat_plaque_metal:     { matType: 0, heatBias: 0.26, tag: 'pcb' },
  mat_plaque_text:      { matType: 2, heatBias: 0.30, tag: 'pcb' },
  mat_plaque_text_dark: { matType: 6, heatBias: 0.28, tag: 'pcb' },
  mat_hot_plus:         { matType: 7, heatBias: 1.00, tag: 'core' }
};

function layerMatrix(layer, explode) {
  const p = LAYER_POSES[layer] || LAYER_POSES.pcb;
  let mat = m4.translate(p.t[0] * explode, p.t[1] * explode, p.t[2] * explode);
  if (p.ry) mat = m4.multiply(mat, m4.rotateY(p.ry * explode));
  if (p.rz) mat = m4.multiply(mat, m4.rotateZ(p.rz * explode));
  if (p.rx) mat = m4.multiply(mat, m4.rotateX(p.rx * explode));
  return mat;
}

function layerPoint(local, layer, explode) {
  return m4.transform(layerMatrix(layer, explode), local);
}

export function mountMotherboard(root) {
  const canvas = root.querySelector('#board-canvas');
  const overlay = root.querySelector('#board-hotspots');
  const note = root.querySelector('#board-note');
  const stageRoot = root.closest('.hero-stage') || document;
  const modeButtons = [...stageRoot.querySelectorAll('[data-view-mode]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  let scene;
  let parts;
  let contextLost = false;
  try {
    scene = new WebGLScene(canvas);
    parts = parseGLB(MOTHERBOARD_GLB_BASE64).map(raw => {
      const meta = MAT_META[raw.matName] || MAT_META.mat_lid_gunmetal;
      return {
        raw,
        layer: raw.layer,
        tag: raw.layer === 'processor' ? 'core' : meta.tag,
        gpu: scene.upload(raw),
        color: raw.color,
        metallic: raw.metallic,
        roughness: raw.roughness,
        emissive: raw.emissive,
        matType: meta.matType,
        heatBias: raw.layer === 'processor' ? Math.max(meta.heatBias, 0.78) : meta.heatBias,
        alpha: 1,
        model: m4.identity(),
        selected: 0
      };
    });
  } catch {
    contextLost = true;
    root.dataset.fallback = 'true';
    if (note) note.textContent = '3D schematic fallback active · Select any module below';
    return;
  }

  const fitDist = () => {
    const w = canvas.clientWidth || innerWidth || 1280;
    const h = canvas.clientHeight || innerHeight || 720;
    const aspect = w / Math.max(1, h);
    if (w < 520) return 8.2;
    if (aspect < 1.55) return 6.75;
    return 6.05;
  };

  const defaults = () => ({
    yaw: -0.35,
    pitch: 0.42,
    dist: fitDist(),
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
  let inViewport = true;
  let raf = 0;
  let userOrbited = false;
  let lastExplode = -1;
  let lastSelectedTag = undefined;

  const hotspotEls = NAMEPLATES.map(item => {
    const a = document.createElement('a');
    a.className = 'plate-hit';
    a.href = item.href;
    if (item.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    a.dataset.tag = item.tag;
    a.setAttribute('aria-label', `${item.label} — ${item.role}`);
    a.innerHTML = `<span>${item.label}</span>`;
    a.onpointerenter = () => { activeTag = item.tag; markDirty(); };
    a.onpointerleave = () => { activeTag = null; markDirty(); };
    a.onfocus = () => { activeTag = item.tag; markDirty(); };
    a.onblur = () => { activeTag = null; markDirty(); };
    overlay.append(a);
    return { item, el: a, screen: [0, 0], lastX: -999, lastY: -999 };
  });

  function markDirty() {
    dirty = true;
    startLoop();
  }

  scene.loadTextures(TEX_URLS, markDirty);

  function setViewMode(mode) {
    viewMode = mode;
    modeButtons.forEach(btn => {
      const m = Number(btn.dataset.viewMode);
      btn.setAttribute('aria-pressed', m === mode);
    });
    root.dataset.mode = ['standard', 'xray', 'thermal'][mode];
    markDirty();
  }

  function setExplode(val) {
    target.explode = val;
    if (motion.matches) state.explode = val;
    markDirty();
  }

  function resetView() {
    userOrbited = false;
    const d = defaults();
    target.yaw = d.yaw;
    target.pitch = d.pitch;
    target.dist = d.dist;
    setExplode(1);
    if (motion.matches) state = { ...target };
    markDirty();
  }

  modeButtons.forEach(btn => {
    const m = Number(btn.dataset.viewMode);
    btn.onclick = () => setViewMode(viewMode === m ? 0 : m);
  });

  canvas.onpointerdown = e => {
    const isTouch = e.pointerType === 'touch';
    if (!isTouch) canvas.setPointerCapture(e.pointerId);
    pointerDown = { id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY, yaw: target.yaw, pitch: target.pitch };
    moved = false;
  };
  canvas.onpointermove = e => {
    if (pointerDown && pointerDown.id === e.pointerId) {
      const dx = e.clientX - pointerDown.x;
      const dy = e.clientY - pointerDown.y;
      if (Math.hypot(dx, dy) > 5) moved = true;
      if (pointerDown.type === 'touch') {
        if (Math.abs(dx) > Math.abs(dy) * 0.9 && Math.abs(dx) > 4) {
          userOrbited = true;
          target.yaw = pointerDown.yaw - dx * 0.008;
          markDirty();
        }
        return;
      }
      userOrbited = true;
      target.yaw = pointerDown.yaw - dx * 0.0075;
      target.pitch = Math.max(0.20, Math.min(1.30, pointerDown.pitch + dy * 0.0065));
      markDirty();
      return;
    }
    if (overlay.offsetParent === null) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    let nearest = null, best = 48;
    for (const h of hotspotEls) {
      const d = Math.hypot(px - h.screen[0], py - h.screen[1]);
      if (d < best) { best = d; nearest = h.item.tag; }
    }
    if (nearest !== activeTag) { activeTag = nearest; markDirty(); }
  };
  canvas.onpointerup = e => {
    if (pointerDown && !moved) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      let hit = null, best = 48;
      for (const h of hotspotEls) {
        const d = Math.hypot(px - h.screen[0], py - h.screen[1]);
        if (d < best) { best = d; hit = h; }
      }
      if (hit) hit.el.click();
    }
    pointerDown = null;
  };
  canvas.onpointercancel = () => { pointerDown = null; };
  canvas.onpointerleave = () => { if (!pointerDown && activeTag) { activeTag = null; markDirty(); } };

  // Wheel zoom only when Ctrl/Alt is held so normal page scroll is never hijacked.
  canvas.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    target.dist = Math.max(4.0, Math.min(12.0, target.dist + Math.sign(e.deltaY) * 0.45));
    markDirty();
  }, { passive: false });

  canvas.onkeydown = e => {
    const k = e.key;
    if (k === 'ArrowLeft') { e.preventDefault(); userOrbited = true; target.yaw += 0.14; }
    else if (k === 'ArrowRight') { e.preventDefault(); userOrbited = true; target.yaw -= 0.14; }
    else if (k === 'ArrowUp') { e.preventDefault(); userOrbited = true; target.pitch = Math.min(1.30, target.pitch + 0.1); }
    else if (k === 'ArrowDown') { e.preventDefault(); userOrbited = true; target.pitch = Math.max(0.20, target.pitch - 0.1); }
    else if (k === '+' || k === '=') { e.preventDefault(); target.dist = Math.max(4.0, target.dist - 0.55); }
    else if (k === '-' || k === '_') { e.preventDefault(); target.dist = Math.min(12.0, target.dist + 0.55); }
    else if (k === ' ' || k.toLowerCase() === 'e') { e.preventDefault(); setExplode(target.explode > 0.5 ? 0 : 1); return; }
    else if (k.toLowerCase() === 'r') { e.preventDefault(); resetView(); return; }
    else if (k === '1' || k === '2' || k === '3') { e.preventDefault(); setViewMode(Number(k) - 1); return; }
    else return;
    markDirty();
  };

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    contextLost = true;
    cancelAnimationFrame(raf);
    raf = 0;
    root.dataset.fallback = 'true';
  });

  canvas.addEventListener('webglcontextrestored', () => {
    try {
      scene.restore(parts, TEX_URLS, markDirty);
      contextLost = false;
      delete root.dataset.fallback;
      lastExplode = -1;
      markDirty();
    } catch {
      contextLost = true;
      root.dataset.fallback = 'true';
    }
  });

  function updateHotspots(vp, cw, ch) {
    if (overlay.offsetParent === null) return;
    for (const h of hotspotEls) {
      const world = layerPoint(h.item.local, h.item.layer, state.explode);
      const ndc = m4.transform(vp, world);
      const sx = (ndc[0] * 0.5 + 0.5) * cw;
      const sy = (0.5 - ndc[1] * 0.5) * ch;
      h.screen = [sx, sy];
      const rx = Math.round(sx * 2) * 0.5;
      const ry = Math.round(sy * 2) * 0.5;
      if (Math.abs(rx - h.lastX) >= 0.5 || Math.abs(ry - h.lastY) >= 0.5) {
        h.lastX = rx;
        h.lastY = ry;
        h.el.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      }
      const isActive = activeTag === h.item.tag;
      h.el.classList.toggle('active', isActive);
    }
  }

  function renderFrame(now) {
    raf = 0;
    if (contextLost || document.hidden || !inViewport) return;

    const t0 = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const reduced = motion.matches;
    if (!reduced) time += dt;

    const ease = reduced ? 1 : 0.16;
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
      // Restrained studio sway only when not interacting; zero sway when reduced motion
      const sway = (reduced || pointerDown || userOrbited) ? 0 : Math.sin(time * 0.36) * 0.018;
      const yaw = state.yaw + sway;
      const eye = [
        Math.sin(yaw) * Math.cos(state.pitch) * state.dist,
        Math.sin(state.pitch) * state.dist + 0.06 * state.explode,
        Math.cos(yaw) * Math.cos(state.pitch) * state.dist
      ];
      const center = [-0.04 * state.explode, -0.03 * state.explode, 0];
      const proj = m4.perspective((33 * Math.PI) / 180, aspect, 0.2, 42);
      const view = m4.lookAt(eye, center, [0, 1, 0]);
      const vp = m4.multiply(proj, view);

      if (Math.abs(state.explode - lastExplode) > 0.0005 || lastSelectedTag !== activeTag) {
        lastExplode = state.explode;
        lastSelectedTag = activeTag;
        const mats = {};
        for (const name of Object.keys(LAYER_POSES)) {
          mats[name] = layerMatrix(name, state.explode);
        }
        for (const p of parts) {
          p.model = mats[p.layer];
          p.selected = activeTag && p.tag === activeTag ? 1 : 0;
        }
      }

      const corePos = layerPoint([0.31, 0.08, -0.20], 'processor', state.explode);
      scene.drawFrame({ eye, vp, corePos, viewMode, time, items: parts });
      updateHotspots(vp, canvas.clientWidth || 1, canvas.clientHeight || 1);

      window.__boardStats = {
        frameMs: +(performance.now() - t0).toFixed(2),
        dpr: Math.min(devicePixelRatio || 1, 2),
        primitives: parts.length,
        hasTextures: scene.hasTextures
      };
    }

    if ((!reduced || !settled) && !document.hidden && inViewport && !contextLost) {
      raf = requestAnimationFrame(renderFrame);
    }
  }

  function startLoop() {
    if (contextLost || document.hidden || !inViewport || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(renderFrame);
  }

  new ResizeObserver(() => {
    if (contextLost) return;
    if (!userOrbited) target.dist = fitDist();
    markDirty();
  }).observe(canvas);

  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(entries => {
      inViewport = entries[0]?.isIntersecting ?? true;
      if (inViewport) startLoop();
      else { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.05 }).observe(root);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else startLoop();
  });
  motion.onchange = () => markDirty();

  setViewMode(0);
  setExplode(1);
  startLoop();

  return {
    setMode: setViewMode,
    toggleExplode: () => { setExplode(target.explode > 0.5 ? 0 : 1); },
    zoomIn: () => { target.dist = Math.max(4.0, target.dist - 0.55); markDirty(); },
    zoomOut: () => { target.dist = Math.min(12.0, target.dist + 0.55); markDirty(); },
    reset: resetView,
    getState: () => ({ explode: target.explode, viewMode, contextLost })
  };
}
