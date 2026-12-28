// Zero-dependency WebGL2 / WebGL1 3D engine and procedural geometry library.
// Original first-party code authored for Piyush Karnatak's portfolio.

export const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ],
  norm: a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }
};

export const m4 = {
  identity: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
  multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  },
  translate: (x, y, z) => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]),
  rotateX: a => {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]);
  },
  rotateY: a => {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
  },
  rotateZ: a => {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]);
  },
  perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  },
  lookAt(eye, target, up) {
    const z = v3.norm(v3.sub(eye, target));
    const x = v3.norm(v3.cross(up, z));
    const y = v3.cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -v3.dot(x, eye), -v3.dot(y, eye), -v3.dot(z, eye), 1
    ]);
  },
  normal3(m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    const det = a00 * b01 + a01 * b11 + a02 * b21 || 1;
    return new Float32Array([
      b01 / det, (-a22 * a01 + a02 * a21) / det, (a12 * a01 - a02 * a11) / det,
      b11 / det, (a22 * a00 - a02 * a20) / det, (-a12 * a00 + a02 * a10) / det,
      b21 / det, (-a21 * a00 + a01 * a20) / det, (a11 * a00 - a01 * a10) / det
    ]);
  },
  transform(m, p) {
    const x = p[0], y = p[1], z = p[2];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
    return [
      (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
      (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
      (m[2] * x + m[6] * y + m[10] * z + m[14]) / w
    ];
  }
};

// Build flat-shaded/creased triangles with guaranteed outward winding relative to origin or local center.
function pushFace(pos, norm, uv, a, b, c, center, u0 = [0, 0], u1 = [1, 0], u2 = [1, 1]) {
  let n = v3.cross(v3.sub(b, a), v3.sub(c, a));
  const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  if (v3.dot(n, v3.sub(mid, center)) < 0) {
    [b, c] = [c, b];
    [u1, u2] = [u2, u1];
    n = v3.scale(n, -1);
  }
  const fn = v3.norm(n);
  pos.push(...a, ...b, ...c);
  norm.push(...fn, ...fn, ...fn);
  uv.push(...u0, ...u1, ...u2);
}

function pushQuad(pos, norm, uv, a, b, c, d, center, ua = [0,0], ub = [1,0], uc = [1,1], ud = [0,1]) {
  pushFace(pos, norm, uv, a, b, c, center, ua, ub, uc);
  pushFace(pos, norm, uv, a, c, d, center, ua, uc, ud);
}

export function translateMesh(mesh, dx, dy, dz) {
  const pos = new Float32Array(mesh.pos.length);
  for (let i = 0; i < mesh.pos.length; i += 3) {
    pos[i] = mesh.pos[i] + dx;
    pos[i + 1] = mesh.pos[i + 1] + dy;
    pos[i + 2] = mesh.pos[i + 2] + dz;
  }
  return { pos, norm: new Float32Array(mesh.norm), uv: new Float32Array(mesh.uv) };
}

export function mergeMeshes(list) {
  let total = 0;
  for (const m of list) total += m.pos.length;
  const pos = new Float32Array(total);
  const norm = new Float32Array(total);
  const uv = new Float32Array((total / 3) * 2);
  let pOff = 0, uOff = 0;
  for (const m of list) {
    pos.set(m.pos, pOff);
    norm.set(m.norm, pOff);
    uv.set(m.uv, uOff);
    pOff += m.pos.length;
    uOff += m.uv.length;
  }
  return { pos, norm, uv };
}

export function beveledBox(w, h, d, b = 0.03) {
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const bx = Math.min(b, hx * 0.42), by = Math.min(b, hy * 0.42), bz = Math.min(b, hz * 0.42);
  const ring = (rx, rz, y) => [
    [rx - bx, y, rz], [rx, y, rz - bz], [rx, y, -rz + bz], [rx - bx, y, -rz],
    [-rx + bx, y, -rz], [-rx, y, -rz + bz], [-rx, y, rz - bz], [-rx + bx, y, rz]
  ];
  const r0 = ring(hx - bx, hz - bz, -hy);
  const r1 = ring(hx, hz, -hy + by);
  const r2 = ring(hx, hz, hy - by);
  const r3 = ring(hx - bx, hz - bz, hy);
  const pos = [], norm = [], uv = [], center = [0, 0, 0];
  const rings = [r0, r1, r2, r3];
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < 8; i++) {
      const ni = (i + 1) % 8;
      pushQuad(pos, norm, uv, rings[s][i], rings[s][ni], rings[s + 1][ni], rings[s + 1][i], center);
    }
  }
  const bot = [0, -hy, 0], top = [0, hy, 0];
  for (let i = 0; i < 8; i++) {
    const ni = (i + 1) % 8;
    pushFace(pos, norm, uv, bot, r0[ni], r0[i], center, [0.5,0.5], [1,0], [0,1]);
    pushFace(pos, norm, uv, top, r3[i], r3[ni], center, [0.5,0.5], [0,1], [1,0]);
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv) };
}

export function cylinder(rTop, rBot, h, segs = 14) {
  const hy = h / 2, pos = [], norm = [], uv = [], center = [0, 0, 0];
  const bot = [0, -hy, 0], top = [0, hy, 0];
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const b0 = [Math.cos(a0) * rBot, -hy, Math.sin(a0) * rBot];
    const b1 = [Math.cos(a1) * rBot, -hy, Math.sin(a1) * rBot];
    const t0 = [Math.cos(a0) * rTop, hy, Math.sin(a0) * rTop];
    const t1 = [Math.cos(a1) * rTop, hy, Math.sin(a1) * rTop];
    pushQuad(pos, norm, uv, b0, b1, t1, t0, center, [i / segs, 0], [(i + 1) / segs, 0], [(i + 1) / segs, 1], [i / segs, 1]);
    pushFace(pos, norm, uv, bot, b1, b0, center);
    pushFace(pos, norm, uv, top, t0, t1, center);
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv) };
}

export function ringFrame(outerW, outerD, innerW, innerD, h, b = 0.022) {
  const railW = (outerW - innerW) / 2;
  const railD = (outerD - innerD) / 2;
  return mergeMeshes([
    translateMesh(beveledBox(outerW, h, railD, b), 0, 0, (innerD + railD) / 2),
    translateMesh(beveledBox(outerW, h, railD, b), 0, 0, -(innerD + railD) / 2),
    translateMesh(beveledBox(railW, h, innerD + b * 0.4, b), -(innerW + railW) / 2, 0, 0),
    translateMesh(beveledBox(railW, h, innerD + b * 0.4, b), (innerW + railW) / 2, 0, 0)
  ]);
}

export function collarRing(outerR, innerR, h, segs = 14) {
  const hy = h / 2, pos = [], norm = [], uv = [], center = [0, 0, 0];
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ob0 = [c0 * outerR, -hy, s0 * outerR], ob1 = [c1 * outerR, -hy, s1 * outerR];
    const ot0 = [c0 * outerR, hy, s0 * outerR], ot1 = [c1 * outerR, hy, s1 * outerR];
    const ib0 = [c0 * innerR, -hy, s0 * innerR], ib1 = [c1 * innerR, -hy, s1 * innerR];
    const it0 = [c0 * innerR, hy, s0 * innerR], it1 = [c1 * innerR, hy, s1 * innerR];
    pushQuad(pos, norm, uv, ob0, ob1, ot1, ot0, center);
    pushQuad(pos, norm, uv, it0, it1, ot1, ot0, [0, hy - 0.1, 0]);
    pushQuad(pos, norm, uv, ib1, ib0, ob0, ob1, [0, -hy + 0.1, 0]);
    pushQuad(pos, norm, uv, ib1, ib0, it0, it1, [c0 * outerR * 2, 0, s0 * outerR * 2]);
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv) };
}

export function traceTube(points, width = 0.026, height = 0.016) {
  const parts = [];
  let dist = 0;
  const segLens = [];
  for (let i = 0; i < points.length - 1; i++) {
    const l = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][2] - points[i][2]);
    segLens.push(l);
    dist += l;
  }
  let acc = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i], p1 = points[i + 1], l = segLens[i] || 1;
    const dx = (p1[0] - p0[0]) / l, dz = (p1[2] - p0[2]) / l;
    const px = -dz * (width * 0.5), pz = dx * (width * 0.5);
    const u0 = acc / (dist || 1), u1 = (acc + l) / (dist || 1);
    acc += l;
    const y0 = p0[1], y1 = p0[1] + height;
    const a = [p0[0] - px, y0, p0[2] - pz], b = [p0[0] + px, y0, p0[2] + pz];
    const c = [p1[0] + px, y0, p1[2] + pz], d = [p1[0] - px, y0, p1[2] - pz];
    const e = [p0[0] - px, y1, p0[2] - pz], f = [p0[0] + px, y1, p0[2] + pz];
    const g = [p1[0] + px, y1, p1[2] + pz], h = [p1[0] - px, y1, p1[2] - pz];
    const mid = [(p0[0] + p1[0]) / 2, (y0 + y1) / 2, (p0[2] + p1[2]) / 2];
    const pos = [], norm = [], uv = [];
    pushQuad(pos, norm, uv, e, f, g, h, mid, [u0, 0], [u0, 1], [u1, 1], [u1, 0]);
    pushQuad(pos, norm, uv, a, b, f, e, mid, [u0, 0], [u0, 1], [u0, 1], [u0, 0]);
    pushQuad(pos, norm, uv, b, c, g, f, mid, [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
    pushQuad(pos, norm, uv, c, d, h, g, mid, [u1, 0], [u1, 1], [u1, 1], [u1, 0]);
    pushQuad(pos, norm, uv, d, a, e, h, mid, [u1, 0], [u0, 0], [u0, 1], [u1, 1]);
    parts.push({ pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv) });
  }
  return mergeMeshes(parts);
}

const VERT = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;
uniform mat4 uMvp;
uniform mat4 uModel;
uniform mat3 uNormalMat;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNorm = normalize(uNormalMat * aNorm);
  vUv = aUv;
  gl_Position = uMvp * vec4(aPos, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
uniform vec3 uCamPos;
uniform vec3 uColor;
uniform vec3 uEmissive;
uniform vec4 uParams; // x=matType, y=selected, z=alpha, w=heatBias
uniform vec3 uCorePos;
uniform int uViewMode; // 0=standard, 1=xray, 2=thermal
uniform float uTime;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 thermalRamp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.05, 0.11, 0.30);
  vec3 c1 = vec3(0.09, 0.48, 0.98);
  vec3 c2 = vec3(0.12, 0.90, 0.88);
  vec3 c3 = vec3(1.00, 0.72, 0.15);
  vec3 c4 = vec3(1.00, 0.24, 0.16);
  if (t < 0.28) return mix(c0, c1, t / 0.28);
  if (t < 0.54) return mix(c1, c2, (t - 0.28) / 0.26);
  if (t < 0.78) return mix(c2, c3, (t - 0.54) / 0.24);
  return mix(c3, c4, (t - 0.78) / 0.22);
}

void main() {
  vec3 N = normalize(vNorm);
  vec3 V = normalize(uCamPos - vWorld);
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - NdotV, 3.0);

  int matType = int(uParams.x + 0.5);
  float selected = uParams.y;
  float baseAlpha = uParams.z;
  float heatBias = uParams.w;

  if (uViewMode == 1) {
    // Illustrative X-ray mode: translucent Fresnel shell revealing internal traces & dies.
    vec3 xCol = matType == 5 ? vec3(0.35, 0.84, 1.0) :
                matType == 3 ? vec3(0.24, 0.68, 1.0) :
                matType == 4 ? vec3(0.85, 0.74, 0.42) :
                vec3(0.20, 0.56, 0.98);
    float edge = pow(1.0 - NdotV, 1.85);
    float grid = step(0.92, fract(vWorld.x * 6.0)) + step(0.92, fract(vWorld.z * 6.0));
    float a = matType >= 3 ? 0.72 + 0.26 * edge : 0.12 + 0.62 * edge + clamp(grid, 0.0, 1.0) * 0.08;
    vec3 col = xCol * (0.45 + 0.95 * edge) + selected * vec3(0.25, 0.55, 1.0);
    gl_FragColor = vec4(col, clamp(a, 0.08, 0.96));
    return;
  }

  if (uViewMode == 2) {
    // Illustrative thermal mode: analytical gradient centered on 6-die AI processor & VRMs.
    float dist = length((vWorld - uCorePos) * vec3(0.82, 0.55, 0.82));
    float heat = clamp(exp(-dist * 0.92) * 0.78 + heatBias, 0.0, 1.0);
    float pulse = 0.03 * sin(uTime * 2.2 - dist * 4.0);
    vec3 L = normalize(vec3(2.8, 4.5, 3.2));
    float diff = 0.42 + 0.58 * max(dot(N, L), 0.0);
    vec3 tCol = thermalRamp(heat + pulse) * diff + vec3(0.18, 0.52, 1.0) * fresnel * 0.3 + selected * vec3(0.22, 0.45, 0.8);
    gl_FragColor = vec4(tCol, baseAlpha);
    return;
  }

  // Standard Mode: Studio lighting + anisotropic titanium, obsidian PCB, steel, 6-die silicon, gold, electric-blue traces.
  vec3 L1 = normalize(vec3(3.2, 5.6, 4.0));
  vec3 L2 = normalize(vec3(-4.6, 2.4, -3.2));
  vec3 L3 = normalize(vec3(0.4, -3.2, 2.6));
  vec3 coreVec = uCorePos + vec3(0.0, 0.08, 0.0) - vWorld;
  float coreDist = length(coreVec);
  vec3 Lc = coreVec / max(coreDist, 0.001);
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  vec3 Hc = normalize(Lc + V);

  float d1 = max(dot(N, L1), 0.0);
  float d2 = max(dot(N, L2), 0.0);
  float d3 = max(dot(N, L3), 0.0);
  float coreAtt = exp(-coreDist * 1.15);
  float dc = max(dot(N, Lc), 0.0) * coreAtt;

  vec3 albedo = uColor;
  float specPow = 48.0;
  float specAmp = 0.52;
  vec3 specTint = vec3(0.90, 0.94, 1.0);
  vec3 glow = uEmissive;

  // Tangent vector along X-Z brushed grain for anisotropic metallic sheen
  vec3 T = normalize(cross(N, abs(N.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)));
  float aniso1 = abs(dot(H1, T));
  float aniso2 = abs(dot(H2, T));

  if (matType == 0) {
    // Brushed dark titanium: micro-grain streaks + directional anisotropic highlight.
    float streak = hash(vec2(floor(vWorld.x * 220.0), floor(vWorld.z * 26.0 + vWorld.y * 34.0)));
    float fine = sin(vWorld.x * 95.0 + vWorld.y * 40.0) * 0.03;
    albedo *= 0.88 + 0.16 * streak + fine;
    specPow = 46.0;
    specAmp = 0.58 + 0.36 * pow(1.0 - aniso1, 2.0);
    specTint = vec3(0.84, 0.90, 0.98);
  } else if (matType == 1) {
    // Matte obsidian FR4 PCB weave with faint copper sub-sheen.
    float weave = sin(vWorld.x * 165.0) * sin(vWorld.z * 165.0);
    albedo *= 0.93 + 0.08 * weave;
    specPow = 28.0;
    specAmp = 0.22;
  } else if (matType == 2) {
    // Machined brushed steel / chrome retention frame & M3 hardware.
    float grain = hash(vec2(floor(vWorld.z * 180.0), floor(vWorld.x * 24.0)));
    albedo *= 0.92 + 0.12 * grain;
    specPow = 128.0;
    specAmp = 1.12 + 0.25 * pow(1.0 - aniso2, 2.0);
  } else if (matType == 3) {
    // Central 6-die AI silicon with lithography grid and electric-blue thin-film iridescence.
    float dieGrid = smoothstep(0.91, 1.0, abs(sin(vUv.x * 31.416))) + smoothstep(0.91, 1.0, abs(sin(vUv.y * 31.416)));
    albedo = mix(vec3(0.04, 0.10, 0.26), vec3(0.24, 0.70, 1.0), fresnel * 0.92);
    glow += vec3(0.07, 0.25, 0.54) * clamp(dieGrid, 0.0, 1.0);
    specPow = 160.0;
    specAmp = 1.25;
    specTint = vec3(0.58, 0.88, 1.0);
  } else if (matType == 4) {
    // Gold / copper pins, standoffs, PCIe contacts and bond pads.
    specPow = 96.0;
    specAmp = 1.04;
    specTint = vec3(1.0, 0.85, 0.52);
  } else if (matType == 5) {
    // Electric-blue illuminated circuit traces with crisp traveling signal pulses.
    float waveA = smoothstep(0.55, 1.0, sin(vUv.x * 14.0 - uTime * 3.0));
    float waveB = smoothstep(0.75, 1.0, sin(vUv.x * 7.0 + uTime * 1.4));
    float pulse = max(waveA, waveB * 0.65);
    glow = mix(vec3(0.14, 0.50, 0.98), vec3(0.56, 0.90, 1.0), pulse) * (0.95 + 0.42 * pulse);
    albedo = vec3(0.09, 0.32, 0.78);
    specPow = 64.0;
    specAmp = 0.45;
  }

  float s1 = pow(max(dot(N, H1), 0.0), specPow) * specAmp;
  float s2 = pow(max(dot(N, H2), 0.0), specPow * 0.75) * specAmp * 0.55;
  float sc = pow(max(dot(N, Hc), 0.0), 36.0) * coreAtt * (matType == 1 ? 0.16 : 0.42);

  vec3 studioAmbient = mix(vec3(0.12, 0.14, 0.18), vec3(0.22, 0.28, 0.38), N.y * 0.5 + 0.5);
  vec3 lit = albedo * (studioAmbient + 0.82 * d1 + 0.28 * d2 + 0.12 * d3);
  lit += albedo * vec3(0.20, 0.56, 1.0) * dc * 0.62;
  lit += specTint * s1 + vec3(0.32, 0.68, 1.0) * s2 + vec3(0.28, 0.70, 1.0) * sc;
  lit += vec3(0.20, 0.58, 1.0) * fresnel * (matType == 1 ? 0.16 : 0.36);
  lit += glow;
  if (selected > 0.01) {
    lit += vec3(0.22, 0.64, 1.0) * (0.34 + 0.56 * fresnel) * selected;
  }

  // Soft filmic shoulder to prevent bright metallic specular clipping
  lit = lit / (lit * 0.34 + 0.88);
  gl_FragColor = vec4(lit, baseAlpha);
}
`;

export class WebGLScene {
  constructor(canvas) {
    const opts = { antialias: true, alpha: true, powerPreference: 'high-performance' };
    const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    this.canvas = canvas;
    this.program = this.#link(VERT, FRAG);
    this.loc = {
      aPos: gl.getAttribLocation(this.program, 'aPos'),
      aNorm: gl.getAttribLocation(this.program, 'aNorm'),
      aUv: gl.getAttribLocation(this.program, 'aUv'),
      uMvp: gl.getUniformLocation(this.program, 'uMvp'),
      uModel: gl.getUniformLocation(this.program, 'uModel'),
      uNormalMat: gl.getUniformLocation(this.program, 'uNormalMat'),
      uCamPos: gl.getUniformLocation(this.program, 'uCamPos'),
      uColor: gl.getUniformLocation(this.program, 'uColor'),
      uEmissive: gl.getUniformLocation(this.program, 'uEmissive'),
      uParams: gl.getUniformLocation(this.program, 'uParams'),
      uCorePos: gl.getUniformLocation(this.program, 'uCorePos'),
      uViewMode: gl.getUniformLocation(this.program, 'uViewMode'),
      uTime: gl.getUniformLocation(this.program, 'uTime')
    };
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  #compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  #link(vs, fs) {
    const gl = this.gl;
    const p = gl.createProgram();
    gl.attachShader(p, this.#compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, this.#compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  upload(mesh) {
    const gl = this.gl;
    const makeBuf = (data) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    return {
      pos: makeBuf(mesh.pos),
      norm: makeBuf(mesh.norm),
      uv: makeBuf(mesh.uv),
      count: mesh.pos.length / 3
    };
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    return w / h;
  }

  drawFrame({ eye, vp, corePos, viewMode, time, items }) {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform3fv(this.loc.uCamPos, eye);
    gl.uniform3fv(this.loc.uCorePos, corePos);
    gl.uniform1i(this.loc.uViewMode, viewMode);
    gl.uniform1f(this.loc.uTime, time);

    const xray = viewMode === 1;
    gl.depthMask(!xray);
    const ordered = xray ? [...items].sort((a, b) => (a.matType >= 3 ? 1 : 0) - (b.matType >= 3 ? 1 : 0)) : items;

    for (const item of ordered) {
      const mvp = m4.multiply(vp, item.model);
      const nmat = m4.normal3(item.model);
      gl.uniformMatrix4fv(this.loc.uMvp, false, mvp);
      gl.uniformMatrix4fv(this.loc.uModel, false, item.model);
      gl.uniformMatrix3fv(this.loc.uNormalMat, false, nmat);
      gl.uniform3fv(this.loc.uColor, item.color);
      gl.uniform3fv(this.loc.uEmissive, item.emissive || [0, 0, 0]);
      gl.uniform4f(this.loc.uParams, item.matType, item.selected || 0, item.alpha ?? 1, item.heatBias ?? 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, item.gpu.pos);
      gl.enableVertexAttribArray(this.loc.aPos);
      gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, item.gpu.norm);
      gl.enableVertexAttribArray(this.loc.aNorm);
      gl.vertexAttribPointer(this.loc.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, item.gpu.uv);
      gl.enableVertexAttribArray(this.loc.aUv);
      gl.vertexAttribPointer(this.loc.aUv, 2, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, item.gpu.count);
    }
    gl.depthMask(true);
  }
}
