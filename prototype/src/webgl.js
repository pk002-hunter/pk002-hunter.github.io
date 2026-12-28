// Zero-dependency WebGL2 / WebGL1 glTF 2.0 (GLB) parser & Cook-Torrance PBR renderer.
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

function readAccessor(gltf, bin, accessorIdx) {
  const acc = gltf.accessors[accessorIdx];
  const bv = gltf.bufferViews[acc.bufferView];
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
  const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count * comps;
  if (acc.componentType === 5126) return new Float32Array(bin, offset, count);
  if (acc.componentType === 5123) return new Uint16Array(bin, offset, count);
  if (acc.componentType === 5125) return new Uint32Array(bin, offset, count);
  throw new Error('Unsupported accessor type');
}

export function parseGLB(base64) {
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  if (view.getUint32(0, true) !== 0x46546C67 || view.getUint32(4, true) !== 2) {
    throw new Error('Invalid GLB header');
  }
  const c0Len = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + c0Len)));
  const c1Off = 20 + c0Len;
  const c1Len = view.getUint32(c1Off, true);
  const bin = bytes.buffer.slice(c1Off + 8, c1Off + 8 + c1Len);

  const parentOf = new Map();
  for (let i = 0; i < gltf.nodes.length; i++) {
    for (const c of gltf.nodes[i].children || []) parentOf.set(c, i);
  }

  const primitives = [];
  for (let ni = 0; ni < gltf.nodes.length; ni++) {
    const node = gltf.nodes[ni];
    if (node.mesh === undefined) continue;
    let groupIdx = ni;
    while (parentOf.has(groupIdx)) groupIdx = parentOf.get(groupIdx);
    const layer = gltf.nodes[groupIdx]?.name || node.name || 'pcb';
    const mesh = gltf.meshes[node.mesh];
    for (const prim of mesh.primitives) {
      const mat = gltf.materials[prim.material] || {};
      const pbr = mat.pbrMetallicRoughness || {};
      primitives.push({
        layer,
        matName: mat.name || 'mat_lid_gunmetal',
        color: (pbr.baseColorFactor || [0.5, 0.5, 0.5]).slice(0, 3),
        metallic: pbr.metallicFactor ?? 0.5,
        roughness: pbr.roughnessFactor ?? 0.4,
        emissive: mat.emissiveFactor || [0, 0, 0],
        pos: readAccessor(gltf, bin, prim.attributes.POSITION),
        norm: readAccessor(gltf, bin, prim.attributes.NORMAL),
        uv: prim.attributes.TEXCOORD_0 !== undefined
          ? readAccessor(gltf, bin, prim.attributes.TEXCOORD_0)
          : new Float32Array((gltf.accessors[prim.attributes.POSITION].count) * 2),
        indices: readAccessor(gltf, bin, prim.indices)
      });
    }
  }
  return primitives;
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
uniform vec4 uPbr;     // x=matType, y=metallic, z=roughness, w=selected
uniform vec4 uExtra;   // x=alpha, y=heatBias, z=hasTex, w=isWebGL2
uniform vec3 uCorePos;
uniform int uViewMode; // 0=standard, 1=xray, 2=thermal
uniform float uTime;
uniform sampler2D uTexAlbedo;
uniform sampler2D uTexNormal;
uniform sampler2D uTexOrm;

const float PI = 3.14159265;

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

float D_GGX(float NdotH, float r) {
  float a = r * r;
  float a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 0.0001);
}

float G_Schlick(float NdotX, float r) {
  float k = (r + 1.0) * (r + 1.0) / 8.0;
  return NdotX / max(NdotX * (1.0 - k) + k, 0.0001);
}

vec3 F_Schlick(float VdotH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - VdotH, 0.0, 1.0), 5.0);
}

// Neutral upper-left strip softbox, narrow white rear rim, and dark studio cards (no uniform blue wash)
vec3 sampleStudioEnv(vec3 R, float rough) {
  float stripUL = smoothstep(0.42, 0.94, dot(R, normalize(vec3(-0.52, 0.78, 0.36))));
  float rearRim = smoothstep(0.76, 0.98, dot(R, normalize(vec3(0.22, 0.26, -0.94))));
  float sideFill = smoothstep(0.55, 0.94, dot(R, normalize(vec3(0.78, 0.44, 0.24))));
  vec3 baseStudio = mix(vec3(0.015, 0.018, 0.024), vec3(0.09, 0.10, 0.12), smoothstep(-0.25, 0.85, R.y));
  return baseStudio
       + vec3(1.55, 1.56, 1.60) * stripUL * (1.12 - rough * 0.62)
       + vec3(0.95, 0.97, 1.02) * rearRim * (1.05 - rough * 0.50)
       + vec3(0.28, 0.32, 0.38) * sideFill * (0.90 - rough * 0.45);
}

vec3 pbrLight(vec3 L, vec3 V, vec3 N, vec3 lCol, vec3 albedo, float metallic, float rough, vec3 F0) {
  vec3 H = normalize(L + V);
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  float NdotH = max(dot(N, H), 0.0);
  float VdotH = max(dot(V, H), 0.0);
  if (NdotL <= 0.0) return vec3(0.0);
  float D = D_GGX(NdotH, rough);
  float G = G_Schlick(NdotV, rough) * G_Schlick(NdotL, rough);
  vec3 F = F_Schlick(VdotH, F0);
  vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
  vec3 kD = (1.0 - F) * (1.0 - metallic);
  return (kD * albedo / PI + spec) * lCol * NdotL;
}

void main() {
  vec3 N = normalize(vNorm);
  vec3 V = normalize(uCamPos - vWorld);
  vec3 T = normalize(cross(N, abs(N.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)));
  vec3 B = cross(N, T);

  int matType = int(uPbr.x + 0.5);
  float metallic = uPbr.y;
  float rough = clamp(uPbr.z, 0.08, 0.95);
  float selected = uPbr.w;
  float baseAlpha = uExtra.x;
  float heatBias = uExtra.y;
  float hasTex = uExtra.z;
  float isGL2 = uExtra.w;

  vec3 texAlb = vec3(1.0);
  vec3 texOrm = vec3(1.0, 0.5, 0.5);
  if (hasTex > 0.5) {
    vec4 rawAlb = texture2D(uTexAlbedo, vUv);
    texAlb = isGL2 > 0.5 ? rawAlb.rgb : pow(rawAlb.rgb, vec3(2.2));
    vec3 tn = texture2D(uTexNormal, vUv).xyz * 2.0 - 1.0;
    N = normalize(N + (T * tn.x + B * tn.y) * 0.28);
    texOrm = texture2D(uTexOrm, vUv).rgb;
  }

  float NdotV = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - NdotV, 3.0);

  if (uViewMode == 1) {
    vec3 xCol = matType == 5 ? vec3(0.24, 0.68, 1.0) :
                matType == 3 ? vec3(0.20, 0.60, 1.0) :
                matType == 4 ? vec3(0.88, 0.74, 0.40) :
                vec3(0.20, 0.52, 0.92);
    float edge = pow(1.0 - NdotV, 1.75);
    float grid = step(0.92, fract(vWorld.x * 6.0)) + step(0.92, fract(vWorld.z * 6.0));
    float a = matType >= 3 ? 0.74 + 0.24 * edge : 0.11 + 0.62 * edge + clamp(grid, 0.0, 1.0) * 0.08;
    vec3 col = xCol * (0.46 + 0.95 * edge) + selected * vec3(0.25, 0.55, 1.0);
    gl_FragColor = vec4(col, clamp(a, 0.08, 0.96));
    return;
  }

  if (uViewMode == 2) {
    float dist = length((vWorld - uCorePos) * vec3(0.82, 0.55, 0.82));
    float heat = clamp(exp(-dist * 0.92) * 0.78 + heatBias, 0.0, 1.0);
    float pulse = 0.03 * sin(uTime * 2.2 - dist * 4.0);
    vec3 L = normalize(vec3(2.8, 4.5, 3.2));
    float diff = 0.42 + 0.58 * max(dot(N, L), 0.0);
    vec3 tCol = thermalRamp(heat + pulse) * diff + vec3(0.18, 0.52, 1.0) * fresnel * 0.3 + selected * vec3(0.22, 0.45, 0.8);
    gl_FragColor = vec4(tCol, baseAlpha);
    return;
  }

  vec3 albedo = uColor * mix(vec3(1.0), texAlb, hasTex * (matType == 3 ? 0.95 : 0.72));
  float ao = mix(1.0, texOrm.r, hasTex * 0.55);
  if (hasTex > 0.5) {
    rough = clamp(rough + (texOrm.g - 0.5) * 0.16, 0.09, 0.90);
  }
  vec3 glow = uEmissive;

  if (matType == 3) {
    albedo = mix(albedo * 1.15, vec3(0.10, 0.34, 0.62), fresnel * 0.70);
    glow += vec3(0.02, 0.12, 0.28) * fresnel;
  } else if (matType == 5) {
    float wave = smoothstep(0.55, 1.0, sin(vWorld.x * 8.5 - vWorld.z * 6.5 - uTime * 2.8));
    glow = mix(vec3(0.04, 0.48, 1.0), vec3(0.42, 0.86, 1.0), wave) * (1.20 + 0.55 * wave);
    if (selected > 0.01) glow *= 1.45;
  } else if (matType == 7) {
    glow = vec3(1.15, 1.32, 1.55);
  }

  vec3 F0 = mix(vec3(0.04), albedo, metallic);
  vec3 L1 = normalize(vec3(-3.6, 5.4, 3.4));
  vec3 L2 = normalize(vec3(4.2, 2.4, -2.8));
  vec3 L3 = normalize(vec3(0.4, 1.8, -4.8));
  vec3 L4 = normalize(vec3(0.15, -0.35, 0.92));
  vec3 coreVec = uCorePos + vec3(0.0, 0.06, 0.0) - vWorld;
  float coreDist = length(coreVec);
  vec3 Lc = coreVec / max(coreDist, 0.001);
  float coreAtt = exp(-coreDist * 1.25);

  vec3 lit = pbrLight(L1, V, N, vec3(2.35, 2.38, 2.45), albedo, metallic, rough, F0);
  lit += pbrLight(L2, V, N, vec3(0.84, 0.88, 0.96), albedo, metallic, rough, F0);
  lit += pbrLight(L3, V, N, vec3(0.72, 0.78, 0.88), albedo, metallic, rough, F0);
  if (matType == 4 || vWorld.y < -0.18) {
    lit += pbrLight(L4, V, N, vec3(0.95, 0.86, 0.70), albedo, metallic, rough, F0);
  }
  if (matType != 6) {
    lit += pbrLight(Lc, V, N, vec3(0.06, 0.52, 1.45) * coreAtt, albedo, metallic, rough, F0);
  }

  vec3 R = reflect(-V, N);
  vec3 envSpec = sampleStudioEnv(R, rough) * F_Schlick(NdotV, F0) * mix(0.28, 1.08, metallic) * (1.0 - rough * 0.55);
  if (matType == 0 || matType == 2) {
    vec3 H1 = normalize(L1 + V);
    float aniso = pow(1.0 - abs(dot(H1, T)), 4.2) * max(dot(N, L1), 0.0);
    envSpec += albedo * aniso * 0.42;
  }
  vec3 amb = albedo * (1.0 - metallic * 0.76) * ao * mix(vec3(0.07, 0.08, 0.09), vec3(0.15, 0.17, 0.21), N.y * 0.5 + 0.5);
  lit += amb + envSpec * ao + glow;

  if (selected > 0.01) {
    lit += vec3(0.05, 0.48, 1.0) * (0.28 + 0.52 * fresnel) * selected;
  }

  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  gl_FragColor = vec4(clamp(lit, 0.0, 1.0), baseAlpha);
}
`;

export class WebGLScene {
  constructor(canvas) {
    const opts = { antialias: true, alpha: true, powerPreference: 'high-performance' };
    const gl2 = canvas.getContext('webgl2', opts);
    const gl = gl2 || canvas.getContext('webgl', opts);
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    this.isWebGL2 = Boolean(gl2);
    this.canvas = canvas;
    this.hasTextures = false;
    this.textures = {};
    this.#initGL();
  }

  #initGL() {
    const gl = this.gl;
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
      uPbr: gl.getUniformLocation(this.program, 'uPbr'),
      uExtra: gl.getUniformLocation(this.program, 'uExtra'),
      uCorePos: gl.getUniformLocation(this.program, 'uCorePos'),
      uViewMode: gl.getUniformLocation(this.program, 'uViewMode'),
      uTime: gl.getUniformLocation(this.program, 'uTime'),
      uTexAlbedo: gl.getUniformLocation(this.program, 'uTexAlbedo'),
      uTexNormal: gl.getUniformLocation(this.program, 'uTexNormal'),
      uTexOrm: gl.getUniformLocation(this.program, 'uTexOrm')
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

  loadTextures(urls, onReady) {
    const gl = this.gl;
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const maxAniso = aniso ? Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
    const entries = Object.entries(urls);
    let loaded = 0;
    this.hasTextures = false;
    this.textures = {};
    for (const [key, url] of entries) {
      const img = new Image();
      img.onload = () => {
        if (gl.isContextLost()) return;
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        const internalFmt = (key === 'albedo' && this.isWebGL2) ? gl.SRGB8_ALPHA8 : gl.RGBA;
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        if (aniso && maxAniso > 1) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
        this.textures[key] = tex;
        loaded++;
        if (loaded === entries.length) {
          this.hasTextures = true;
          onReady?.();
        }
      };
      img.src = url;
    }
  }

  restore(items, textureUrls, onReady) {
    this.#initGL();
    for (const item of items) item.gpu = this.upload(item.raw);
    if (textureUrls) this.loadTextures(textureUrls, onReady);
  }

  upload(mesh) {
    const gl = this.gl;
    const makeBuf = (target, data) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    };
    return {
      pos: makeBuf(gl.ARRAY_BUFFER, mesh.pos),
      norm: makeBuf(gl.ARRAY_BUFFER, mesh.norm),
      uv: makeBuf(gl.ARRAY_BUFFER, mesh.uv),
      idx: makeBuf(gl.ELEMENT_ARRAY_BUFFER, mesh.indices),
      idxType: mesh.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
      count: mesh.indices.length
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

    if (this.hasTextures) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.textures.albedo);
      gl.uniform1i(this.loc.uTexAlbedo, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.textures.normal);
      gl.uniform1i(this.loc.uTexNormal, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.textures.orm);
      gl.uniform1i(this.loc.uTexOrm, 2);
    }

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
      gl.uniform4f(this.loc.uPbr, item.matType, item.metallic, item.roughness, item.selected || 0);
      gl.uniform4f(this.loc.uExtra, item.alpha ?? 1, item.heatBias ?? 0, this.hasTextures ? 1 : 0, this.isWebGL2 ? 1 : 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, item.gpu.pos);
      gl.enableVertexAttribArray(this.loc.aPos);
      gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, item.gpu.norm);
      gl.enableVertexAttribArray(this.loc.aNorm);
      gl.vertexAttribPointer(this.loc.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, item.gpu.uv);
      gl.enableVertexAttribArray(this.loc.aUv);
      gl.vertexAttribPointer(this.loc.aUv, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, item.gpu.idx);
      gl.drawElements(gl.TRIANGLES, item.gpu.count, item.gpu.idxType, 0);
    }
    gl.depthMask(true);
  }
}
