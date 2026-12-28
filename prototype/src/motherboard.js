import { WebGLScene, parseGLB, m4 } from './webgl.js';
import { MOTHERBOARD_GLB_BASE64 } from './motherboard-glb.js';

const HOTSPOTS = [
  { id: 'about', code: '01', label: 'About', role: '6-Die AI Core', href: '#about', layer: 'processor', local: [0, 0.14, 0], tag: 'core', offset: [-225, -42] },
  { id: 'skills', code: '02', label: 'Skills', role: 'DIMM & NVMe', href: '#skills', layer: 'pcb', local: [1.18, 0.34, 0.12], tag: 'memory', offset: [135, 18] },
  { id: 'projects', code: '03', label: 'Projects', role: 'PCIe Compute', href: '#projects', layer: 'pcb', local: [0.02, 0.14, 1.02], tag: 'pcie', offset: [-32, 86] },
  { id: 'lab', code: '04', label: 'Lab', role: 'Swarm & Polybyte', href: '#lab', layer: 'pcb', local: [1.24, 0.24, -0.94], tag: 'lab', offset: [130, -48] },
  { id: 'github', code: '05', label: 'GitHub', role: 'I/O Uplink', href: 'https://github.com/pk002-hunter', external: true, layer: 'pcb', local: [-1.52, 0.24, -0.78], tag: 'io', offset: [-148, 38] }
];

const VIEW_NOTES = [
  'Drag to orbit · Scroll with Ctrl/Alt or ± to zoom · Click plaques to jump',
  'Illustrative X-ray mode · Exposes internal BGA pins, dies and multi-layer routing',
  'Illustrative thermal mode · Analytical heat gradient around 6-die core and VRMs'
];

// Asymmetric exploded pose keeps cover/fasteners (upper-left), retention (upper-right),
// 6-die processor (center), PCB and lower chassis unobstructed at once.
const LAYER_POSES = {
  chassis:   { t: [0.16, -0.76, 0.22], rx: 0,     rz: 0 },
  pcb:       { t: [0.00, -0.10, 0.02], rx: 0,     rz: 0 },
  processor: { t: [0.00,  0.38, 0.00], rx: 0,     rz: 0 },
  retention: { t: [1.30,  0.76, -0.26], rx: 0.03, rz: -0.05 },
  cover:     { t: [-1.38, 0.94, -0.44], rx: -0.04, rz: 0.06 },
  fasteners: { t: [-1.38, 0.94, -0.44], rx: -0.04, rz: 0.06 }
};

const MAT_META = {
  mat_titanium:      { matType: 0, heatBias: 0.24, tag: 'cover' },
  mat_titanium_dark: { matType: 0, heatBias: 0.14, tag: 'chassis' },
  mat_pcb:           { matType: 1, heatBias: 0.30, tag: 'pcb' },
  mat_steel:         { matType: 2, heatBias: 0.36, tag: 'core' },
  mat_silicon:       { matType: 3, heatBias: 1.00, tag: 'core' },
  mat_gold:          { matType: 4, heatBias: 0.42, tag: 'core' },
  mat_copper:        { matType: 4, heatBias: 0.68, tag: 'vrm' },
  mat_trace:         { matType: 5, heatBias: 0.56, tag: 'traces' }
};

function layerMatrix(layer, explode) {
  const p = LAYER_POSES[layer] || LAYER_POSES.pcb;
  let mat = m4.translate(p.t[0] * explode, p.t[1] * explode, p.t[2] * explode);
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
  const explodeBtn = root.querySelector('#board-explode');
  const resetBtn = root.querySelector('#board-reset');
  const zoomInBtn = root.querySelector('#board-zoom-in');
  const zoomOutBtn = root.querySelector('#board-zoom-out');
  const modeButtons = [...root.querySelectorAll('[data-view-mode]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  let scene;
  let parts;
  let contextLost = false;
  try {
    scene = new WebGLScene(canvas);
    parts = parseGLB(MOTHERBOARD_GLB_BASE64).map(prim => {
      const meta = MAT_META[prim.matName] || MAT_META.mat_titanium;
      return {
        layer: prim.layer,
        tag: prim.layer === 'processor' ? 'core' : prim.layer === 'retention' ? 'core' : meta.tag,
        gpu: scene.upload(prim),
        color: prim.color,
        metallic: prim.metallic,
        roughness: prim.roughness,
        emissive: prim.emissive,
        matType: meta.matType,
        heatBias: prim.layer === 'processor' ? Math.max(meta.heatBias, 0.78) : meta.heatBias,
        alpha: 1
      };
    });
  } catch {
    contextLost = true;
    root.dataset.fallback = 'true';
    note.textContent = '3D schematic fallback active (WebGL unavailable) · Select any module below';
    return;
  }

  const defaults = () => ({
    yaw: 0.54,
    pitch: 0.44,
    dist: canvas.clientWidth < 520 ? 8.35 : 5.75,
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

  // Orthogonal PCB-trace SVG leader lines connecting 3D module anchors to chamfered hardware plaques
  const svgNS = 'http://www.w3.org/2000/svg';
  const lineSvg = document.createElementNS(svgNS, 'svg');
  lineSvg.setAttribute('class', 'hs-lines');
  lineSvg.setAttribute('aria-hidden', 'true');
  overlay.append(lineSvg);

  const hotspotEls = HOTSPOTS.map(item => {
    const poly = document.createElementNS(svgNS, 'polyline');
    lineSvg.append(poly);
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('r', '3.4');
    lineSvg.append(dot);

    const a = document.createElement('a');
    a.className = 'hotspot plaque';
    a.href = item.href;
    if (item.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    a.dataset.tag = item.tag;
    a.innerHTML = `<span class="hs-code">${item.code}</span><span class="hs-dot"></span><span class="hs-text"><b>${item.label}</b><small>${item.role}</small></span>`;
    a.onpointerenter = () => { activeTag = item.tag; markDirty(); };
    a.onpointerleave = () => { activeTag = null; markDirty(); };
    a.onfocus = () => { activeTag = item.tag; markDirty(); };
    a.onblur = () => { activeTag = null; markDirty(); };
    overlay.append(a);
    return { item, el: a, poly, dot, anchor: [0, 0], screen: [0, 0], half: [72, 16] };
  });

  function markDirty() {
    dirty = true;
    startLoop();
  }

  function setViewMode(mode) {
    viewMode = mode;
    modeButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', i === mode));
    note.textContent = VIEW_NOTES[mode];
    root.dataset.mode = ['standard', 'xray', 'thermal'][mode];
    markDirty();
  }

  function setExplode(val) {
    target.explode = val;
    if (motion.matches) state.explode = val;
    explodeBtn.setAttribute('aria-pressed', val > 0.5);
    explodeBtn.textContent = val > 0.5 ? 'Assemble' : 'Explode';
    markDirty();
  }

  function resetView() {
    const d = defaults();
    target.yaw = d.yaw;
    target.pitch = d.pitch;
    target.dist = d.dist;
    setExplode(1);
    if (motion.matches) state = { ...target };
    markDirty();
  }

  modeButtons.forEach((btn, i) => (btn.onclick = () => setViewMode(i)));
  explodeBtn.onclick = () => setExplode(target.explode > 0.5 ? 0 : 1);
  resetBtn.onclick = resetView;
  zoomInBtn.onclick = () => { target.dist = Math.max(3.6, target.dist - 0.55); markDirty(); };
  zoomOutBtn.onclick = () => { target.dist = Math.min(10.5, target.dist + 0.55); markDirty(); };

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
      // On touch, let vertical drags scroll the page via touch-action: pan-y; horizontal drags orbit yaw.
      if (pointerDown.type === 'touch') {
        if (Math.abs(dx) > Math.abs(dy) * 0.9 && Math.abs(dx) > 4) {
          target.yaw = pointerDown.yaw - dx * 0.008;
          markDirty();
        }
        return;
      }
      target.yaw = pointerDown.yaw - dx * 0.0075;
      target.pitch = Math.max(0.20, Math.min(1.30, pointerDown.pitch + dy * 0.0065));
      markDirty();
      return;
    }
    if (overlay.offsetParent === null) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    let nearest = null, best = 42;
    for (const h of hotspotEls) {
      const d = Math.hypot(px - h.anchor[0], py - h.anchor[1]);
      if (d < best) { best = d; nearest = h.item.tag; }
    }
    if (nearest !== activeTag) { activeTag = nearest; markDirty(); }
  };
  canvas.onpointerup = e => {
    if (pointerDown && !moved) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      let hit = null, best = 44;
      for (const h of hotspotEls) {
        const d = Math.hypot(px - h.anchor[0], py - h.anchor[1]);
        if (d < best) { best = d; hit = h; }
      }
      if (hit) hit.el.click();
    }
    pointerDown = null;
  };
  canvas.onpointercancel = () => { pointerDown = null; };
  canvas.onpointerleave = () => { if (!pointerDown && activeTag) { activeTag = null; markDirty(); } };

  // Only zoom on wheel when Ctrl/Alt is held so normal page scroll is never hijacked.
  canvas.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    target.dist = Math.max(3.6, Math.min(10.5, target.dist + Math.sign(e.deltaY) * 0.45));
    markDirty();
  }, { passive: false });

  canvas.onkeydown = e => {
    const k = e.key;
    if (k === 'ArrowLeft') { e.preventDefault(); target.yaw += 0.14; }
    else if (k === 'ArrowRight') { e.preventDefault(); target.yaw -= 0.14; }
    else if (k === 'ArrowUp') { e.preventDefault(); target.pitch = Math.min(1.30, target.pitch + 0.1); }
    else if (k === 'ArrowDown') { e.preventDefault(); target.pitch = Math.max(0.20, target.pitch - 0.1); }
    else if (k === '+' || k === '=') { e.preventDefault(); zoomInBtn.click(); return; }
    else if (k === '-' || k === '_') { e.preventDefault(); zoomOutBtn.click(); return; }
    else if (k === ' ' || k.toLowerCase() === 'e') { e.preventDefault(); explodeBtn.click(); return; }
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
    note.textContent = 'WebGL context lost · Showing schematic navigation fallback';
  });

  function updateHotspots(vp, cw, ch) {
    if (overlay.offsetParent === null) return;
    const topSafe = cw >= 860 ? 22 : 14;
    const bottomSafe = 18;
    lineSvg.setAttribute('viewBox', `0 0 ${cw} ${ch}`);
    for (const h of hotspotEls) {
      const world = layerPoint(h.item.local, h.item.layer, state.explode);
      const ndc = m4.transform(vp, world);
      const ax = (ndc[0] * 0.5 + 0.5) * cw;
      const ay = (0.5 - ndc[1] * 0.5) * ch;
      h.anchor = [ax, ay];
      const scale = cw < 1000 ? 0.78 : 1;
      const ox = scale * (h.item.offset?.[0] || 0);
      const oy = scale * (h.item.offset?.[1] || 0);
      const halfW = (h.el.offsetWidth || 140) / 2 + 8;
      const halfH = (h.el.offsetHeight || 32) / 2 + 6;
      h.half = [halfW, halfH];
      h.screen = [
        Math.max(halfW + 12, Math.min(cw - halfW - 12, ax + ox)),
        Math.max(topSafe + halfH, Math.min(ch - bottomSafe - halfH, ay + oy))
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
              a.screen[1] = Math.max(topSafe + a.half[1], Math.min(ch - bottomSafe - a.half[1], a.screen[1] - push));
              b.screen[1] = Math.max(topSafe + b.half[1], Math.min(ch - bottomSafe - b.half[1], b.screen[1] + push));
            } else {
              const push = (dx >= 0 ? 1 : -1) * ox * 0.52;
              a.screen[0] = Math.max(a.half[0] + 12, Math.min(cw - a.half[0] - 12, a.screen[0] - push));
              b.screen[0] = Math.max(b.half[0] + 12, Math.min(cw - b.half[0] - 12, b.screen[0] + push));
            }
          }
        }
      }
    }
    for (const h of hotspotEls) {
      h.el.style.transform = `translate(${h.screen[0]}px, ${h.screen[1]}px) translate(-50%, -50%)`;
      const isActive = activeTag === h.item.tag;
      h.el.classList.toggle('active', isActive);
      // 45-degree PCB-trace elbow connector between 3D anchor and hardware plaque
      const [ax, ay] = h.anchor;
      const [sx, sy] = h.screen;
      const elbow = Math.min(Math.abs(sx - ax), Math.abs(sy - ay)) * 0.55;
      const ex = ax + Math.sign(sx - ax) * elbow;
      const ey = ay + Math.sign(sy - ay) * elbow;
      h.poly.setAttribute('points', `${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${sx.toFixed(1)},${sy.toFixed(1)}`);
      h.poly.classList.toggle('active', isActive);
      h.dot.setAttribute('cx', ax.toFixed(1));
      h.dot.setAttribute('cy', ay.toFixed(1));
      h.dot.classList.toggle('active', isActive);
    }
  }

  function renderFrame(now) {
    raf = 0;
    if (contextLost || document.hidden || !inViewport) return;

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
      const sway = reduced || pointerDown ? 0 : Math.sin(time * 0.42) * 0.035;
      const yaw = state.yaw + sway;
      const eye = [
        Math.sin(yaw) * Math.cos(state.pitch) * state.dist,
        Math.sin(state.pitch) * state.dist + 0.14 * state.explode,
        Math.cos(yaw) * Math.cos(state.pitch) * state.dist
      ];
      const center = [0, 0.05 * state.explode, 0];
      const proj = m4.perspective((34 * Math.PI) / 180, aspect, 0.2, 42);
      const view = m4.lookAt(eye, center, [0, 1, 0]);
      const vp = m4.multiply(proj, view);

      const mats = {};
      for (const name of Object.keys(LAYER_POSES)) {
        mats[name] = layerMatrix(name, state.explode);
      }

      const items = parts.map(part => ({
        ...part,
        model: mats[part.layer],
        selected: activeTag && part.tag === activeTag ? 1 : 0
      }));

      const corePos = layerPoint([0, 0.06, 0], 'processor', state.explode);
      scene.drawFrame({ eye, vp, corePos, viewMode, time, items });
      updateHotspots(vp, canvas.clientWidth || 1, canvas.clientHeight || 1);
    }

    // Demand-driven scheduling: in reduced-motion mode, stop RAF once settled until next interaction.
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
    target.dist = canvas.clientWidth < 520 ? Math.max(target.dist, 8.35) : target.dist;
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
    toggleExplode: () => explodeBtn.click(),
    reset: resetView
  };
}
