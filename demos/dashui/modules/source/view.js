// ① 水源 · 画面。山（变密度网格地形 + 岩石旁的高精度地块、草、落叶、碎石）、林、雨、云雾、长苔藓的岩石；
// 剖面：裁剪平面沿 z = 0 把山体前半切开，切面用着色器逐像素算地层（土壤与根、风化碎块、石灰岩层理、含水砂砾与孔隙水、泥岩隔水层），
// 裂隙与方解石脉是矢量线，水滴走过的路留下湿痕；含水层里的水流向井（降落漏斗）；井房与井管、两圈保护区、不锈钢输水管、山脚的灌装车间。
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { canvasTex, S, maker, signTex, rng } from '../../core/materials.js';
import { createSourceSim } from './sim.js';
import * as SP from './spec.js';

const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const col = h => new THREE.Color(h);

// GLSL: value noise / fbm / voronoi, shared by the strata shader and the terrain
const GLSL_NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm3(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.25 + vn(p * 4.1 - 3.3) * 0.125; }
vec3 vor(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; float id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(h21(i + g), h21(i + g + 17.3)); float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = h21(i + g + 3.1); } else if (d < d2) d2 = d; }
  return vec3(d1, d2 - d1, id); }`;

// inject a world-position varying (and optional extras) into a standard material
function patchWorld(mat, { uniforms = {}, attrs = '', vtx = '', frag = '', head = '' }) {
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${attrs}`).replace('#include <fog_vertex>', `#include <fog_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n${vtx}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${head}\n${GLSL_NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>\n${frag}`); };
  mat.customProgramCacheKey = () => 'pw' + frag.length + ':' + head.length + ':' + frag.slice(0, 40); return mat;
}

export function buildSource({ hall, renderer }) {
  const scene = new THREE.Scene(), sim = createSourceSim(), r0 = rng(77), size = renderer.getSize(new THREE.Vector2());
  renderer.localClippingEnabled = true;
  const U = size.y / 1320;   // one pixel of the delivered 1080×1320 window, in render pixels (captures render at 2× and scale down)
  const skyCol = col('#9aa6ad'); scene.background = skyCol.clone(); scene.environment = hall; scene.environmentIntensity = 0.7;
  scene.fog = new THREE.Fog('#a9b2b6', 300, 4000);
  const hemi = new THREE.HemisphereLight('#e9eef2', '#6b6656', 2.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 1.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);
  const SUN_DIR = new THREE.Vector3(-0.45, 0.8, 0.6).normalize();
  const SEC = SP.SECTION, W = SP.WELL, xr = SP.SITES.rock.x, YMIN = -140, DEEP = 1700;

  // ---------------------------------------------------------------- the cut: removes everything with z in [0, DEEP] and x in [x0, x1] (four planes, intersection)
  const cut = { x0: xr, x1: xr, open: 0 };
  const planes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0005), new THREE.Plane(new THREE.Vector3(0, 0, 1), -DEEP), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)];
  const clipped = m => { m.clippingPlanes = planes; m.clipIntersection = true; m.clipShadows = true; return m; };
  const faceClip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)];   // section geometry only between x0 and x1

  // ---------------------------------------------------------------- strata material (section face, side walls, floor of the cut)
  const strataU = { uA0: { value: SP.aqTop(0) }, uDip: { value: SP.AQUIFER.dip }, uThick: { value: SP.AQUIFER.thick }, uClude: { value: SP.AQUICLUDE.thick }, uWell: { value: W.x }, uT: { value: 0 },
    cSoil: { value: col('#4e3a2a') }, cHumus: { value: col('#2e231a') }, cWeath: { value: col('#9a8468') }, cClay: { value: col('#7a6450') }, cLime: { value: col('#b4ad9c') }, cLime2: { value: col('#9c9584') },
    cGrav: { value: col('#8f8a80') }, cGrav2: { value: col('#6e6a62') }, cWater: { value: col('#3f86b0') }, cMud: { value: col('#5d5550') }, cMud2: { value: col('#4a4440') }, cDeep: { value: col('#3e3a37') } };
  const strataFrag = `
    float x = vWP.x, y = vWP.y; vec2 q = vec2(vWP.x + vWP.z * 0.7, vWP.y);
    float fw = max(fwidth(q.x), fwidth(q.y)); float lod2 = 1.0 - smoothstep(0.08, 0.35, fw), lod3 = 1.0 - smoothstep(0.02, 0.08, fw), lodV = 1.0 - smoothstep(0.12, 0.4, fw);
    float s = vSurf, dep = s - y, n1 = fbm3(q * 0.35), n2 = mix(0.5, vn(q * 3.0), lod2), n3 = mix(0.5, vn(q * 14.0), lod3), nb = fbm3(q * 0.08);
    float at = uA0 - uDip * x, ab = at - uThick, cone = 6.0 * exp(-pow((x - uWell) / 60.0, 2.0));
    vec3 c; float d = dep + (n1 - 0.5) * 1.2;
    if (y < ab - uClude + (n1 - 0.5) * 2.0) c = cDeep * (0.85 + 0.25 * n2);
    else if (y < ab + (n1 - 0.5) * 0.8) { float lam = mix(0.5, 0.5 + 0.5 * sin(y * 7.0 + n1 * 4.0), lod2); c = mix(cMud2, cMud, lam) * (0.85 + 0.15 * n3 + 0.15 * nb); }
    else if (y <= at + (n1 - 0.5) * 0.8) {
      vec3 v = vor(q * 1.7); float pore = mix(0.72, smoothstep(0.02, 0.12, v.y), lodV); vec3 peb = mix(cGrav2, cGrav, mix(0.5, v.z, lodV)) * (0.85 + 0.25 * mix(0.5, vn(q * 30.0), lod3));
      float wet = 1.0 - smoothstep(-0.4, 0.4, y - (at - cone));
      vec3 poreC = mix(vec3(0.16, 0.14, 0.12), cWater * (0.85 + 0.3 * vn(q * 2.0 + vec2(uT * 0.6, 0.0))), wet);
      c = mix(poreC, peb * mix(1.0, 0.82, wet), pore); c = mix(c, c * vec3(0.85, 0.95, 1.12), wet * 0.6);
    }
    else if (d < 0.35) c = cHumus * (0.8 + 0.4 * n3);
    else if (d < 1.4) { c = mix(cSoil, cHumus, smoothstep(0.6, 0.35, d)) * (0.8 + 0.35 * n3); float root = smoothstep(0.035, 0.0, abs(vn(q * vec2(5.0, 1.4)) - 0.5)); c = mix(c, vec3(0.22, 0.16, 0.1), root * 0.7 * smoothstep(1.4, 0.4, d)); }
    else if (d < 22.0) { float k = smoothstep(1.4, 22.0, d); vec3 v = vor(q * mix(1.4, 0.45, k)); float blk = mix(0.7, smoothstep(0.02, mix(0.25, 0.08, k), v.y), lodV); v.z = mix(0.5, v.z, lodV);
      vec3 stone = mix(cLime2, cWeath, 0.4 + 0.6 * (1.0 - k)) * (0.85 + 0.25 * v.z) * (0.9 + 0.15 * n3); c = mix(cClay * (0.8 + 0.3 * n2), stone, blk * mix(0.55, 1.0, k)); }
    else { float yb = y + uDip * x * 0.5 + (n1 - 0.5) * 1.2, by = yb / 2.6 + 0.35 * sin(yb * 0.37) + 0.2 * sin(yb * 0.91 + 1.3), bed = smoothstep(0.5 - 0.022 - fw / 2.6, 0.5 - fw / 5.2, abs(fract(by) - 0.5)) * (0.55 + 0.45 * lod2);
      float jx = x / 11.0 + (vn(q * vec2(0.05, 0.6)) - 0.5) * 0.25, joint = smoothstep(0.5 - 0.012 - fw / 11.0, 0.5 - fw / 22.0, abs(fract(jx) - 0.5)) * step(0.72, h21(vec2(floor(jx + 0.5), floor(by)))) * lod2;
      float band = h21(vec2(floor(by), 3.0)); c = mix(cLime2, cLime, 0.35 + 0.4 * band + 0.25 * (n2 - 0.5)) * (0.88 + 0.16 * n3 + 0.12 * (nb - 0.5)); c *= 1.0 - 0.5 * max(bed, joint); }
    diffuseColor.rgb *= c;`;
  const strataHead = `varying float vSurf; ${Object.keys(strataU).map(k => `uniform ${k[0] === 'c' ? 'vec3' : 'float'} ${k};`).join(' ')}`;
  const strataMat = (extra = {}) => patchWorld(new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', roughness: 0.93, side: THREE.DoubleSide }, extra)),
    { uniforms: strataU, attrs: 'attribute float surf; varying float vSurf;', vtx: 'vSurf = surf;', head: strataHead, frag: strataFrag });
  const faceGroup = new THREE.Group(); scene.add(faceGroup);
  const FN = Math.round((SEC.x1 - SEC.x0) / 0.4);
  { const g = new THREE.BufferGeometry(), p = new Float32Array((FN + 1) * 6), sf = new Float32Array((FN + 1) * 2), idx = [];
    for (let i = 0; i <= FN; i++) { const x = SEC.x0 + i / FN * (SEC.x1 - SEC.x0), s = SP.surf(x); p.set([x, s, 0, x, YMIN, 0], i * 6); sf.set([s, s], i * 2); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('surf', new THREE.BufferAttribute(sf, 1)); g.setIndex(idx); g.computeVertexNormals();
    const face = new THREE.Mesh(g, strataMat({ clippingPlanes: faceClip })); face.receiveShadow = true; faceGroup.add(face); }
  const SN = 96, sideZ = k => DEEP * k * k;
  const mkSide = () => { const g = new THREE.BufferGeometry(), idx = []; for (let i = 1; i <= SN; i++) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SN + 1) * 6), 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array((SN + 1) * 2), 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, strataMat()); m.receiveShadow = true; m.frustumCulled = false; faceGroup.add(m); return m; };
  const sides = [mkSide(), mkSide()];
  function setSide(m, x) { const p = m.geometry.attributes.position, sf = m.geometry.attributes.surf;
    for (let i = 0; i <= SN; i++) { const z = sideZ(i / SN), s = SP.height(x, z); p.setXYZ(i * 2, x, s, z); p.setXYZ(i * 2 + 1, x, YMIN, z); sf.setX(i * 2, s); sf.setX(i * 2 + 1, s); }
    p.needsUpdate = sf.needsUpdate = true; m.geometry.computeVertexNormals(); }
  const floorG = new THREE.PlaneGeometry(1, DEEP); floorG.rotateX(-Math.PI / 2); floorG.translate(0.5, YMIN, DEEP / 2); floorG.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(4).fill(400), 1));
  const floor = new THREE.Mesh(floorG, strataMat()); faceGroup.add(floor);
  function setCut(open) { cut.open = open; const x0 = lerp(xr - 0.05, SEC.x0, ss(0, 1, open)), x1 = lerp(xr + 0.05, W.x + 90, ss(0.1, 1, open)); cut.x0 = x0; cut.x1 = x1;
    const on = open > 0.002; faceGroup.visible = on; planes[2].constant = on ? x0 : 1e6; planes[3].constant = on ? -x1 : 1e6; faceClip[0].constant = -x0; faceClip[1].constant = x1;
    if (on) { setSide(sides[0], x0); setSide(sides[1], x1); floor.position.x = x0; floor.scale.x = x1 - x0; } }

  // ---------------------------------------------------------------- terrain: variable-density grid; a fine patch around the boulder replaces it there
  const N = 460, EXT = 1700, CX = 300, CZ = 60, warp = u => 0.26 * u + 0.74 * u * u * u, PATCH = { x: xr + 1, z: 4, h: 24 };
  const tg = new THREE.PlaneGeometry(2, 2, N, N); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tcol = new Float32Array(tp.count * 3), cc = new THREE.Color();
  for (let i = 0; i < tp.count; i++) { const x = CX + warp(tp.getX(i)) * EXT, z = CZ + warp(tp.getZ(i)) * EXT; tp.setXYZ(i, x, SP.height(x, z), z); }
  tg.computeVertexNormals();
  const groundColor = (x, y, z, slope) => { const n = SP.fbm(x / 35, z / 35, 3);
    if (slope > 0.42) return cc.set('#8a8478').lerp(col('#686259'), clamp(n * 0.5 + 0.5));
    if (y > 340) return cc.set('#61724f').lerp(col('#7d7c66'), clamp(slope * 2.5));
    if (y < 8) return cc.set('#8d9a66').lerp(col('#7b8a58'), clamp(n * 0.5 + 0.5));
    return cc.set('#4c6340').lerp(col('#64794a'), clamp(n * 0.6 + 0.4)).lerp(col('#776d58'), clamp((slope - 0.25) * 3)); };
  { const nr = tg.attributes.normal; for (let i = 0; i < tp.count; i++) { groundColor(tp.getX(i), tp.getY(i), tp.getZ(i), 1 - nr.getY(i)); tcol.set([cc.r, cc.g, cc.b], i * 3); } }
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  const groundFrag = `diffuseColor.rgb *= 0.86 + 0.22 * fbm3(vWP.xz * 0.9) + 0.08 * vn(vWP.xz * 7.0);`;
  const terrainMat = clipped(patchWorld(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    { frag: `if (abs(vWP.x - ${PATCH.x.toFixed(2)}) < ${(PATCH.h - 0.6).toFixed(2)} && abs(vWP.z - ${PATCH.z.toFixed(2)}) < ${(PATCH.h - 0.6).toFixed(2)}) discard;\n` + groundFrag }));
  const terrain = new THREE.Mesh(tg, terrainMat); terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);
  { const n = 400, g = new THREE.PlaneGeometry(PATCH.h * 2, PATCH.h * 2, n, n); g.rotateX(-Math.PI / 2); g.translate(PATCH.x, 0, PATCH.z); const p = g.attributes.position, c = new Float32Array(p.count * 3), uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, SP.height(x, z) + 0.01); uv.setXY(i, x / 3, z / 3); }
    g.computeVertexNormals(); for (let i = 0; i < p.count; i++) { groundColor(p.getX(i), p.getY(i), p.getZ(i), 1 - g.attributes.normal.getY(i)); c.set([cc.r, cc.g, cc.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const lr = rng(31), litter = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#f0ece4'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) { const a = lr() * 6.3, L = 5 + lr() * 14, hue = lr(); x.save(); x.translate(lr() * w, lr() * h); x.rotate(a);
        x.fillStyle = hue < 0.45 ? `rgba(128,96,60,${0.12 + lr() * 0.22})` : hue < 0.75 ? `rgba(160,138,92,${0.1 + lr() * 0.2})` : `rgba(84,104,58,${0.1 + lr() * 0.2})`; x.beginPath(); x.ellipse(0, 0, L, L * 0.38, 0, 0, 6.3); x.fill(); x.restore(); }
      for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(40,30,20,${lr() * 0.35})`; x.fillRect(lr() * w, lr() * h, 2, 2); } }, [1, 1]);
    litter.wrapS = litter.wrapT = THREE.RepeatWrapping;
    const m = new THREE.Mesh(g, clipped(patchWorld(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { uniforms: { uLit: { value: litter } }, head: 'uniform sampler2D uLit;',
      frag: `float pe = max(abs(vWP.x - ${PATCH.x.toFixed(2)}), abs(vWP.z - ${PATCH.z.toFixed(2)})); diffuseColor.rgb *= mix(texture2D(uLit, vWP.xz / 3.0).rgb, vec3(1.0), smoothstep(12.0, ${(PATCH.h - 1).toFixed(1)}, pe));\n` + groundFrag })));
    m.receiveShadow = true; scene.add(m); }
  { const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.012, 0, 0, 0.012, 0, 0, 0.002, 1, 0.02], 3)); blade.computeVertexNormals();
    const n = 26000, im = new THREE.InstancedMesh(blade, clipped(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide })), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), gr = rng(41), cI = new THREE.Color();
    let k = 0; for (let i = 0; i < n * 3 && k < n; i++) { const a = gr() * 6.283, r = 1.2 + Math.pow(gr(), 0.8) * (PATCH.h - 1.5), x = PATCH.x + Math.cos(a) * r, z = PATCH.z + Math.sin(a) * r;
      if (Math.abs(x - PATCH.x) > PATCH.h - 0.5 || Math.abs(z - PATCH.z) > PATCH.h - 0.5) continue; if (Math.hypot(x - xr, z - SP.ROCK.z) < 1.65 || Math.hypot(x - sim.rock.crack[0], z - 0.2) < 0.9) continue; if (SP.fbm(x / 3, z / 3, 2) < -0.15) continue;
      const hgt = 0.08 + gr() * 0.22; e.set((gr() - 0.5) * 0.6, gr() * 6.28, (gr() - 0.5) * 0.6); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, SP.height(x, z), z), q, new THREE.Vector3(1, hgt, 1)); im.setMatrixAt(k, m4);
      im.setColorAt(k, cI.set('#5f7a3c').lerp(col('#a39a5a'), gr() * 0.6)); k++; }
    im.count = k; im.receiveShadow = true; scene.add(im);
    const pg = new THREE.DodecahedronGeometry(1, 1), pm = new THREE.InstancedMesh(pg, clipped(new THREE.MeshStandardMaterial({ color: '#8b857a', roughness: 0.9 })), 500); let j = 0;
    for (let i = 0; i < 2000 && j < 500; i++) { const x = PATCH.x + (gr() - 0.5) * 2 * (PATCH.h - 1), z = PATCH.z + (gr() - 0.5) * 2 * (PATCH.h - 1); if (Math.hypot(x - xr, z - SP.ROCK.z) < 1.7) continue; const s = 0.02 + Math.pow(gr(), 3) * 0.25;
      e.set(gr() * 3, gr() * 3, gr() * 3); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, SP.height(x, z) + s * 0.2, z), q, new THREE.Vector3(s, s * 0.6, s * 0.8)); pm.setMatrixAt(j++, m4); }
    pm.count = j; pm.castShadow = pm.receiveShadow = true; scene.add(pm); }

  { const g = new THREE.RingGeometry(1350, 9000, 360, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + CX, z = p.getZ(i) + CZ, r = Math.hypot(x - CX, z - CZ), k = ss(1600, 3200, r);
      const far = (SP.fbm(x / 1400, z / 1400, 4) * 0.5 + 0.5) * 520 * k + Math.max(0, SP.fbm(x / 500 + 9, z / 500, 3)) * 260 * k;
      const y = SP.height(x, z) * (1 - k) + far - 4 * (1 - k); p.setXYZ(i, x, y, z); groundColor(x, y, z, 0.1); cc.lerp(col('#5e7258'), k * 0.6); c.set([cc.r, cc.g, cc.b], i * 3); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; scene.add(m); }
  // ---------------------------------------------------------------- forest (instanced: conifers and broadleaf), scattered rocks
  { const jit = (g, a) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + SP.fbm(p.getX(i) * 3 + 5, p.getZ(i) * 3 + p.getY(i) * 2, 2) * a; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); return g; };
    const tiers = [0, 1, 2, 3].map(i => { const c = new THREE.ConeGeometry(1 - i * 0.2, 0.42, 9, 2); c.translate(0, 0.21 + i * 0.2, 0); c.deleteAttribute('uv'); return c.toNonIndexed(); });
    const crownC = jit(mergeVertices(mergeGeometries(tiers)), 0.25);
    const blobs = [[0, 0, 0, 1], [0.45, 0.15, 0.2, 0.7], [-0.4, 0.1, -0.25, 0.72], [0.1, 0.45, -0.1, 0.65], [-0.15, -0.1, 0.45, 0.6]].map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 3); g.deleteAttribute('uv'); g.translate(x, y, z); return g; });
    const crownB = jit(mergeGeometries(blobs), 0.35); crownB.scale(0.85, 0.85, 0.85); const trunkG = new THREE.CylinderGeometry(0.12, 0.2, 1, 6); trunkG.translate(0, 0.5, 0);
    const pts = [], rr = rng(5);
    for (let i = 0; i < 40000 && pts.length < 14000; i++) { const x = CX + (rr() * 2 - 1) * 1500, z = CZ + (rr() * 2 - 1) * 1500, y = SP.height(x, z);
      if (y < 12 || y > 370) continue; const e = 2, sl = Math.abs(SP.height(x + e, z) - SP.height(x - e, z)) / (2 * e) + Math.abs(SP.height(x, z + e) - SP.height(x, z - e)) / (2 * e); if (sl > 0.95) continue;
      if (SP.fbm(x / 160, z / 160, 3) < -0.28) continue;
      if (Math.hypot(x - W.x, z) < 48 || (Math.abs(x - PATCH.x) < 34 && z > -40 && z < 60)) continue;
      if (sim.route.some(p => Math.hypot(p[0] - x, p[2] - z) < 32)) continue;
      { const ax = 480, az = 720, L2 = ax * ax + az * az, k = clamp(((x - xr) * ax + z * az) / L2), dx = x - xr - ax * k, dz = z - az * k; if (k < 0.45 && Math.hypot(dx, dz) < 26 + k * 60) continue; }
      if (Math.abs(x - SP.SITES.factory.x) < 120 && Math.abs(z - SP.SITES.factory.z) < 90) continue;
      pts.push([x, y, z, 8 + rr() * 10, rr() < 0.55, rr()]); }
    const con = pts.filter(p => p[4]), brd = pts.filter(p => !p[4]);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), v3 = new THREE.Vector3(), ci = new THREE.Color();
    const mk = (geo, mat, list, f, tint) => { const im = new THREE.InstancedMesh(geo, clipped(mat), list.length); list.forEach((p, i) => { f(p, v3, s3); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p[5] * 6.28); m4.compose(v3, q, s3); im.setMatrixAt(i, m4); if (tint) im.setColorAt(i, ci.set(tint[0]).lerp(col(tint[1]), p[5])); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); return im; };
    mk(crownC, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), con, (p, v, s) => { v.set(p[0], p[1] + p[3] * 0.2, p[2]); s.set(p[3] * 0.3, p[3] * 0.86, p[3] * 0.3); }, ['#2b4529', '#3d5832']);
    mk(crownB, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), brd, (p, v, s) => { v.set(p[0], p[1] + p[3] * 0.62, p[2]); s.set(p[3] * 0.4, p[3] * 0.34, p[3] * 0.4); }, ['#46633a', '#62773f']);
    mk(trunkG, new THREE.MeshStandardMaterial({ color: '#4b3b2c', roughness: 0.9 }), pts, (p, v, s) => { v.set(p[0], p[1] - 0.3, p[2]); s.set(1, p[3] * 0.45, 1); });
    const rockG = new THREE.DodecahedronGeometry(1, 0), rp = []; for (let i = 0; i < 1600; i++) { const x = CX + (rr() * 2 - 1) * 900, z = CZ + (rr() * 2 - 1) * 900; if (Math.abs(x - PATCH.x) < PATCH.h && Math.abs(z - PATCH.z) < PATCH.h) continue; rp.push([x, SP.height(x, z), z, 0.3 + rr() * 1.6, 0, rr()]); }
    mk(rockG, new THREE.MeshStandardMaterial({ color: '#7f7a70', roughness: 0.95, flatShading: true }), rp, (p, v, s) => { v.set(p[0], p[1] + p[3] * 0.2, p[2]); s.set(p[3], p[3] * 0.6, p[3] * 0.9); }); }

  // ---------------------------------------------------------------- the hero boulder (SP.rockPoint shape), moss on top, the crack at its foot
  const R = sim.rock;
  { const g0 = new THREE.IcosahedronGeometry(1, 40); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0), p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const q = SP.rockPoint(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...q);
      const up = q[1] / (SP.ROCK.r * SP.ROCK.squash), n = SP.fbm(q[0] * 3 + 9, q[2] * 3 + q[1] * 2, 3), lich = SP.fbm(q[0] * 5 + q[2] * 3.1, q[1] * 5 - q[2] * 2.3, 2);
      cc.set('#9a9486').lerp(col('#6f6a60'), clamp(n + 0.5)).lerp(col('#4d6a2c'), ss(0.25, 0.7, up + n * 0.35)).lerp(col('#a9a58e'), ss(0.3, 0.5, lich) * 0.3); c.set([cc.r, cc.g, cc.b], i * 3); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const rockMat = clipped(patchWorld(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { frag: `float rn = (vn(vWP.xy * 23.0) + vn(vWP.zy * 23.0 + 5.0) + vn(vWP.xz * 23.0 + 9.0)) / 3.0, rf = (vn(vWP.xy * 90.0) + vn(vWP.zy * 90.0)) * 0.5; diffuseColor.rgb *= 0.78 + 0.3 * rn + 0.14 * rf; if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.42, 0.40, 0.36) * (0.8 + 0.3 * vn(vWP.xy * 20.0));` }));
    const m = new THREE.Mesh(g, rockMat); m.position.set(R.x, R.cy, R.z); m.castShadow = m.receiveShadow = true; scene.add(m);
    const cg = new THREE.BufferGeometry(), C = R.crack; cg.setAttribute('position', new THREE.Float32BufferAttribute([C[0] - 0.12, C[1] + 0.03, 0.55, C[0] + 0.1, C[1] + 0.03, -0.25, C[0] - 0.02, C[1] - 0.25, 0.1, C[0] + 0.22, C[1] + 0.03, 0.5, C[0] - 0.02, C[1] - 0.25, 0.1, C[0] + 0.1, C[1] + 0.03, -0.25], 3)); cg.computeVertexNormals();
    scene.add(new THREE.Mesh(cg, clipped(new THREE.MeshStandardMaterial({ color: '#100c08', roughness: 1, side: THREE.DoubleSide }))));
    const film = sim.film.pts.slice(0, -2).map(p => new THREE.Vector3(...p)), fc = new THREE.CatmullRomCurve3(film);
    const wet = new THREE.Mesh(new THREE.TubeGeometry(fc, 80, 0.012, 6, false), clipped(new THREE.MeshPhysicalMaterial({ color: '#3a3a34', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.0 }))); scene.add(wet); R.wet = wet; }

  // ---------------------------------------------------------------- fractures, calcite veins, the drop's trail (pixel-width lines sized from the view)
  const lineMats = [];
  const mkLine = (pts, color, w, opacity = 1) => { const g = new LineGeometry(); g.setPositions(pts.flatMap(p => [p[0], p[1], 0.05])); const m = new LineMaterial({ color, linewidth: 2, transparent: opacity < 1, opacity, clippingPlanes: faceClip, worldUnits: false });
    m.resolution.copy(size); m.userData.w = w; lineMats.push(m); const l = new Line2(g, m); l.computeLineDistances(); l.frustumCulled = false; faceGroup.add(l); return l; };
  for (const f of sim.fractures) if (f !== sim.hero) mkLine(f, '#2a2119', 0.05);
  mkLine(sim.hero, '#1c1510', 0.08);
  for (const v of sim.veins) { const c = Math.cos(v.ang) * v.len / 2, s = Math.sin(v.ang) * v.len / 2; mkLine([[v.x - c, v.y - s], [v.x + c * 0.3, v.y + s * 0.3 + 0.2], [v.x + c, v.y + s]], '#f3efe2', v.hero ? 0.45 : 0.3); }
  const trailPts = [...sim.hero, ...sim.aqRoute.pts.slice(1)], trail = mkLine(trailPts, '#6fc6ff', 0.12, 0.9);
  const trailL = [0]; for (let i = 1; i < trailPts.length; i++) trailL.push(trailL[i - 1] + Math.hypot(trailPts[i][0] - trailPts[i - 1][0], trailPts[i][1] - trailPts[i - 1][1]));

  // ---------------------------------------------------------------- well: house (cut by the section), casing (back half), screen, riser, pump, water column
  const gy = SP.surf(W.x);
  { const g = new THREE.Group(); g.position.set(W.x, gy, 0); scene.add(g); const m = maker(g); const conc = clipped(S('#d4d0c7', { roughness: 0.85, side: THREE.DoubleSide })), roof = clipped(S('#4f5862', { roughness: 0.6, metalness: 0.3 }));
    m.box(W.houseW, W.houseH, 0.25, conc, 0, W.houseH / 2, -W.houseD / 2); m.box(W.houseW, W.houseH, 0.25, conc, 0, W.houseH / 2, W.houseD / 2); m.box(0.25, W.houseH, W.houseD, conc, -W.houseW / 2, W.houseH / 2, 0); m.box(0.25, W.houseH, W.houseD, conc, W.houseW / 2, W.houseH / 2, 0);
    m.box(W.houseW + 0.6, 0.25, W.houseD + 0.6, roof, 0, W.houseH + 0.12, 0); m.box(W.houseW + 1.2, 0.3, W.houseD + 1.2, conc, 0, 0.0, 0);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), clipped(S('#2f5f7f', { roughness: 0.5, metalness: 0.3 }))); door.position.set(0.9, 1.05, W.houseD / 2 + 0.13); g.add(door);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.62), clipped(new THREE.MeshStandardMaterial({ map: signTex([['取水井房', 96, 0.4], ['一级保护区 · 闲人免进', 50, 0.78]], { w: 512, h: 192, bg: '#f4f2ec' }) }))); sign.position.set(-1.2, 2.25, W.houseD / 2 + 0.14); g.add(sign);
    const steel = S('#b9c0c6', { metalness: 0.85, roughness: 0.3 }), blue = S('#2f6aa8', { roughness: 0.4 });
    m.cyl(0.24, 0.5, steel, 0, 0.4, 0, g, 24); m.box(0.5, 0.35, 0.4, blue, 0, 0.85, 0, g); const hp = m.cyl(0.06, 2.4, steel, 1.3, 0.55, 0, g, 16); hp.rotation.z = Math.PI / 2; m.box(0.5, 0.6, 0.4, S('#d8dadb'), -1.7, 0.6, -1.4, g); }
  const casingTop = gy + 0.3, casingBot = SP.aqBot(W.x) - 3, wHalf = { side: THREE.DoubleSide };
  const steelC = new THREE.MeshStandardMaterial({ color: '#9aa3aa', metalness: 0.8, roughness: 0.35, ...wHalf });
  const cas = new THREE.Mesh(new THREE.CylinderGeometry(W.casingR, W.casingR, casingTop - casingBot, 32, 1, true, Math.PI / 2, Math.PI), steelC); cas.position.set(W.x, (casingTop + casingBot) / 2, 0); scene.add(cas);
  const scr = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#9aa3a9'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e2a33'; for (let y = 4; y < h; y += 8) g.fillRect(4, y, w - 8, 3); }, [8, 40]);
  const screenTop = SP.aqTop(W.x) - 4, screen = new THREE.Mesh(new THREE.CylinderGeometry(W.casingR + 0.006, W.casingR + 0.006, W.screen, 32, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: scr, metalness: 0.6, roughness: 0.4, ...wHalf }));
  screen.position.set(W.x, screenTop - W.screen / 2, 0); scene.add(screen);
  const bore = new THREE.Mesh(new THREE.PlaneGeometry(0.7, casingTop - casingBot), new THREE.MeshStandardMaterial({ color: '#6b665d', roughness: 1 })); bore.position.set(W.x, (casingTop + casingBot) / 2, 0.01); faceGroup.add(bore);
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, casingTop - casingBot - 6, 12), S('#c9d0d5', { metalness: 0.85, roughness: 0.25 })); riser.position.set(W.x, (casingTop + casingBot + 6) / 2, -0.02); scene.add(riser);
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 18), S('#d3d8dc', { metalness: 0.8, roughness: 0.3 })); pump.position.set(W.x, casingBot + 3.5, -0.02); scene.add(pump);
  const waterCol = new THREE.Mesh(new THREE.CylinderGeometry(W.casingR * 0.95, W.casingR * 0.95, 1, 24, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#4a9cc8', roughness: 0.1, transparent: true, opacity: 0.55, ...wHalf })); scene.add(waterCol);
  const riseTex = canvasTex(32, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(160,220,255,0)'); gr.addColorStop(0.5, 'rgba(200,240,255,0.95)'); gr.addColorStop(1, 'rgba(160,220,255,0)'); g.fillStyle = gr; g.fillRect(0, y, w, 32); } }, [1, 6]);
  const riseFlow = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, casingTop - casingBot - 6, 12, 1, true), new THREE.MeshBasicMaterial({ map: riseTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  riseFlow.position.copy(riser.position); riseFlow.position.z = 0.03; scene.add(riseFlow);

  // ---------------------------------------------------------------- protection zones: chain-link ring (一级), marker posts and signs (二级)
  for (const [zi, Z] of SP.ZONES.entries()) { const n = Math.round(2 * Math.PI * Z.r / (zi ? 9 : 2.5)), post = clipped(S(zi ? '#e0b43a' : '#7d858c', { metalness: zi ? 0 : 0.6, roughness: 0.5 }));
    const pg = new THREE.CylinderGeometry(zi ? 0.08 : 0.04, zi ? 0.08 : 0.04, zi ? 1.2 : 2.0, 6); pg.translate(0, zi ? 0.6 : 1.0, 0); const im = new THREE.InstancedMesh(pg, post, n), m4 = new THREE.Matrix4(), pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = W.x + Math.cos(a) * Z.r, z = Math.sin(a) * Z.r; pts.push(new THREE.Vector3(x, SP.height(x, z), z)); m4.makeTranslation(x, SP.height(x, z), z); im.setMatrixAt(i, m4); }
    im.castShadow = true; scene.add(im);
    if (!zi) { const chain = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,198,204,1)'; g.lineWidth = 5; for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, [1, 1]);
      chain.wrapS = chain.wrapT = THREE.RepeatWrapping; const mesh = clipped(new THREE.MeshStandardMaterial({ map: chain, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5 }));
      const g = new THREE.BufferGeometry(), v = [], uv = []; let u = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = a.distanceTo(b) / 0.6;
        v.push(a.x, a.y + 0.1, a.z, b.x, b.y + 0.1, b.z, b.x, b.y + 1.9, b.z, a.x, a.y + 0.1, a.z, b.x, b.y + 1.9, b.z, a.x, a.y + 1.9, a.z); uv.push(u, 0, u + L, 0, u + L, 3, u, 0, u + L, 3, u, 3); u += L; }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, mesh)); }
    for (const a of zi ? [0.5, 1.4, 2.3, 3.6, 4.6, 5.6] : [0.9, 2.6]) { const x = W.x + Math.cos(a) * (Z.r + 1.5), z = Math.sin(a) * (Z.r + 1.5), y = SP.height(x, z); const s = new THREE.Group(); s.position.set(x, y, z); s.lookAt(W.x, y, 0); s.rotateY(Math.PI); scene.add(s);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.05), clipped(new THREE.MeshStandardMaterial({ map: signTex([[Z.name, 112, 0.36, '#1f5c96'], ['饮用水水源 · 禁止排污', 58, 0.72]], { w: 512, h: 330, bg: '#f4f2ec' }) }))); board.position.y = 1.7; s.add(board);
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), clipped(S('#7d858c', { metalness: 0.6 }))); pl.position.y = 0.75; s.add(pl); } }

  const zoneFx = []; for (const [zi, Z] of SP.ZONES.entries()) { const r0z = zi ? SP.ZONES[0].r : 2, segA = 320, segR = zi ? 60 : 16, pos = [], idx = [];
    for (let j = 0; j <= segR; j++) for (let i = 0; i <= segA; i++) { const a = i / segA * 6.2832, rr = lerp(r0z, Z.r, j / segR), x = W.x + Math.cos(a) * rr, z = Math.sin(a) * rr; pos.push(x, SP.height(x, z) + 0.8, z); }
    for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) { const a = j * (segA + 1) + i; idx.push(a, a + segA + 1, a + 1, a + 1, a + segA + 1, a + segA + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = clipped(new THREE.MeshBasicMaterial({ color: zi ? '#52a8e0' : '#1f6fb8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; scene.add(mesh);
    const ring = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * 6.2832, x = W.x + Math.cos(a) * Z.r, z = Math.sin(a) * Z.r; ring.push(x, SP.height(x, z) + 1.0, z); }
    const lg = new LineGeometry(); lg.setPositions(ring); const lm = new LineMaterial({ color: zi ? '#8fd0ff' : '#ffffff', linewidth: 4 * U, transparent: true, opacity: 0, dashed: !!zi, dashSize: 8, gapSize: 5, worldUnits: false }); lm.resolution.copy(size);
    const line = new Line2(lg, lm); line.computeLineDistances(); line.renderOrder = 4; scene.add(line);
    const a = zi ? -0.55 : -0.9, lx = W.x + Math.cos(a) * Z.r * (zi ? 1 : 0.55), lz = Math.sin(a) * Z.r * (zi ? 1 : 0.55);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex([[Z.name, 100, 0.4, '#ffffff'], ['半径 ' + Z.r + ' m', 64, 0.78, '#d8ecff']], { w: 512, h: 220, bg: zi ? '#2f7fbf' : '#174f86' }), transparent: true, opacity: 0, depthTest: false, fog: false }));
    lab.position.set(lx, SP.height(lx, lz) + (zi ? 26 : 14), lz); lab.renderOrder = 15; scene.add(lab); zoneFx.push({ m, lm, lab, base: zi ? 0.16 : 0.26 }); }
  // ---------------------------------------------------------------- pipe: stainless main on supports; a bright pulse travels with the water
  const pipeCurve = new THREE.CatmullRomCurve3(sim.pipe.pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const pipeU = { uHead: { value: -1 }, uL: { value: sim.pipe.L } };
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 1200, 0.07, 12, false), clipped(patchWorld(new THREE.MeshStandardMaterial({ color: '#c9d1d6', metalness: 0.85, roughness: 0.22 }),
    { uniforms: pipeU, attrs: 'varying vec2 vUv2;', vtx: 'vUv2 = uv;', head: 'varying vec2 vUv2; uniform float uHead, uL;', frag: `float dd = (uHead - vUv2.x) * uL; float pulse = uHead < 0.0 ? 0.0 : smoothstep(0.0, 1.5, dd) * (1.0 - smoothstep(1.5, 12.0, dd)) + 0.2 * step(0.0, dd);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.85, 1.0), clamp(pulse, 0.0, 1.0) * 0.8);` })));
  pipe.castShadow = true; scene.add(pipe);
  { const sg = new THREE.BoxGeometry(0.12, 1, 0.12); sg.translate(0, -0.5, 0); const n = Math.floor(sim.pipe.L / 6), im = new THREE.InstancedMesh(sg, clipped(S('#6d757b', { metalness: 0.5 })), n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const p = pipeCurve.getPointAt(i / n); const h = Math.max(0.2, p.y - SP.height(p.x, p.z) + 0.1); m4.compose(p.clone().setY(p.y - 0.07), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, m4); } im.castShadow = true; scene.add(im); }
  // ---------------------------------------------------------------- the filling hall at the foot; the main enters its west wall
  { const F = SP.SITES.factory, gyF = SP.height(F.x, F.z), g = new THREE.Group(); g.position.set(F.x, gyF, F.z); scene.add(g); const m = maker(g);
    const wall = S('#e4e6e5', { roughness: 0.7 }), band = S('#2f6aa8', { roughness: 0.5 });
    m.box(F.w, F.h, F.d, wall, 0, F.h / 2 - 1, 0); m.box(F.w + 0.4, 0.6, F.d + 0.4, S('#9aa1a6', { metalness: 0.4 }), 0, F.h - 0.7, 0); m.box(F.w + 0.1, 1.2, F.d + 0.1, band, 0, F.h - 3.2, 0);
    m.box(F.w + 30, 0.3, F.d + 30, S('#8a8d8e', { roughness: 0.9 }), 0, -0.9, 0);
    for (let i = 0; i < 8; i++) m.box(0.1, 3, 6, S('#5d6872', { roughness: 0.3, metalness: 0.5 }), -F.w / 2 - 0.05, 5, -28 + i * 8);
    for (let i = 0; i < 4; i++) m.box(5, 5, 0.1, S('#9aa3aa', { metalness: 0.5 }), -40 + i * 14, 1.6, F.d / 2 + 0.06);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(26, 3), new THREE.MeshStandardMaterial({ map: signTex([['饮用水灌装车间', 140, 0.55, '#1f4f80']], { w: 1536, h: 180, bg: '#f4f6f5' }) })); sign.position.set(0, F.h - 5.6, F.d / 2 + 0.06); g.add(sign);
    m.box(1.6, 2.2, 1.2, S('#c7ccd0', { metalness: 0.5 }), -F.w / 2 - 0.6, sim.inlet[1] - gyF, sim.inlet[2] - F.z); }

  // ---------------------------------------------------------------- rain (streaks around the camera), clouds, valley mist
  const RAIN = 9000, rainG = new THREE.PlaneGeometry(0.006, 0.6), rain = new THREE.InstancedMesh(rainG, new THREE.MeshBasicMaterial({ color: '#e3eaee', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }), RAIN);
  rain.frustumCulled = false; scene.add(rain); const rainSeed = Array.from({ length: RAIN }, () => [r0(), r0(), r0(), 0.8 + r0() * 0.4]);
  const puff = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const clouds = []; for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#e6eaec', transparent: true, depthWrite: false, opacity: 0.5, fog: false }));
    s.position.set(-1200 + r0() * 2800, 640 + r0() * 260, -1600 + r0() * 1700); s.scale.set(400 + r0() * 500, 150 + r0() * 120, 1); s.userData.o = 0.35 + r0() * 0.3; scene.add(s); clouds.push(s); }
  const mists = []; for (let i = 0; i < 26; i++) { const x = -500 + r0() * 1400, z = -600 + r0() * 1100, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#eef1f2', transparent: true, depthWrite: false, opacity: 0.22 }));
    s.position.set(x, SP.height(x, z) + 45 + r0() * 50, z); s.scale.set(320 + r0() * 300, 60 + r0() * 40, 1); s.userData.o = 0.08 + r0() * 0.1; scene.add(s); mists.push(s); }

  // ---------------------------------------------------------------- hero drop, splash, minerals, aquifer tracers
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#dff4ff', roughness: 0.02, transmission: 0.6, thickness: 0.5, ior: 1.33, transparent: true, opacity: 0.95, emissive: '#5fb4e6', emissiveIntensity: 0.5, clearcoat: 1 });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), dropMat); scene.add(drop);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#9fdcff', transparent: true, depthWrite: false, depthTest: false, opacity: 0.8, blending: THREE.AdditiveBlending })); glow.renderOrder = 10; scene.add(glow);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#ffffff', transparent: true, depthWrite: false, depthTest: false, opacity: 0.95 })); core.renderOrder = 11; scene.add(core);
  const ionCols = ['#f2c14e', '#7dd87d', '#f28c5b', '#c38bf0', '#5ec3e8', '#e6e6e6'];
  const ions = SP.MINERALS.map((n, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: ionCols[i], depthTest: false, transparent: true })); s.renderOrder = 12; scene.add(s);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex([[n, 104, 0.56, '#111']], { w: 384, h: 154, bg: ionCols[i] }), depthTest: false, transparent: true })); lab.renderOrder = 13; scene.add(lab); return { s, lab }; });
  const splash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dropMat, 24); splash.frustumCulled = false; scene.add(splash);
  const trG = new THREE.BufferGeometry(), trP = new Float32Array(sim.tracers.length * 3); trG.setAttribute('position', new THREE.BufferAttribute(trP, 3));
  const tracers = new THREE.Points(trG, new THREE.PointsMaterial({ color: '#a8dcff', size: 3.2 * U, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, clippingPlanes: faceClip })); tracers.frustumCulled = false; faceGroup.add(tracers);

  // ---------------------------------------------------------------- frame
  const m4 = new THREE.Matrix4(), qI = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), qR = new THREE.Quaternion();
  function update(t, cam, { cutOpen = null, zonesOn = null } = {}) {
    const open = cutOpen ?? (ss(9.3, 12.0, t) * (1 - ss(19.7, 21.0, t)) + ss(23.9, 25.2, t) * (1 - ss(29.4, 31.2, t))); setCut(open);
    const zk = zonesOn ?? (ss(20.4, 21.2, t) * (1 - ss(24.0, 24.9, t)));
    strataU.uT.value = t;
    const camP = cam ? cam.position : new THREE.Vector3(600, 600, 900), tgt = (cam && cam.userData.target) || new THREE.Vector3(), dist = camP.distanceTo(tgt), fov = cam ? cam.fov : 42;
    const under = open > 0.5 && camP.z > 0 && camP.x > cut.x0 - 20 && camP.x < cut.x1 + 20 && camP.y < SP.height(camP.x, camP.z) + 30;
    const wet = 1 - ss(16, 26, t); skyCol.set('#909ba1').lerp(col('#bccbd4'), 1 - wet); scene.background.copy(skyCol); scene.fog.color.copy(skyCol);
    scene.fog.near = Math.max(30, dist * 0.7) + 300 * (1 - wet); scene.fog.far = Math.max(220, dist * lerp(4.2, 7, 1 - wet)) + 600;
    sun.intensity = lerp(0.7, 2.6, 1 - wet); hemi.intensity = lerp(2.2, 1.4, 1 - wet);
    zoneFx.forEach(z => { z.m.opacity = z.base * zk; z.lm.opacity = zk; z.lab.material.opacity = zk; z.lab.visible = zk > 0.01; const sc = Math.max(0.5, dist) * 0.075; z.lab.scale.set(sc * 2.3, sc, 1); });
    const ppm = size.y / (2 * Math.max(0.5, dist) * Math.tan(THREE.MathUtils.degToRad(fov / 2))); lineMats.forEach(m => { m.linewidth = clamp(m.userData.w * ppm, 1.6 * U, 8 * U); });
    const box = 40, rv = wet > 0.02 && !under; for (let i = 0; i < RAIN; i++) { const [a, b, c, sp] = rainSeed[i]; const yy = ((b * 50 - t * 24 * sp) % 50 + 50) % 50;
      v3.set(camP.x + (a - 0.5) * box * 2, camP.y - 25 + yy, camP.z + (c - 0.5) * box * 2); qR.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(camP.x - v3.x, camP.z - v3.z)); s3.setScalar(rv ? 1 : 0); m4.compose(v3, qR, s3); rain.setMatrixAt(i, m4); }
    rain.instanceMatrix.needsUpdate = true; rain.material.opacity = 0.42 * wet;
    clouds.forEach(s => { s.material.opacity = s.userData.o * ss(150, 600, s.position.distanceTo(camP)) * lerp(0.6, 1, wet); });
    mists.forEach(s => { s.material.opacity = s.userData.o * ss(60, 300, s.position.distanceTo(camP)) * lerp(0.4, 1, wet); });
    // the drop
    const d = sim.dropAt(t), P = new THREE.Vector3(...d.pos); const buried = ['shallow', 'bedrock', 'aquifer'].includes(d.phase) || (d.phase === 'casing' && d.pos[1] < SP.surf(W.x) - 0.5); drop.visible = d.visible && (d.phase === 'fall' || d.phase === 'film'); glow.visible = core.visible = d.visible && (!buried || open > 0.6);
    const px = camP.distanceTo(P) * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) / size.y;   // metres per pixel at the drop
    if (d.phase === 'fall') { const r = 0.0032; drop.scale.set(r, r * 1.35, r); } else drop.scale.set(0.004, 0.0028, 0.004);
    drop.position.copy(P); glow.position.copy(P); core.position.copy(P);
    const surfacey = d.phase === 'fall' || d.phase === 'film'; glow.scale.setScalar(px * U * (surfacey ? 40 : 70)); core.scale.setScalar(px * U * (surfacey ? 10 : 18)); glow.material.opacity = surfacey ? 0.55 : 0.9;
    ions.forEach((o, i) => { const on = i < d.minerals.length && d.visible && open > 0.3; o.s.visible = o.lab.visible = on; if (!on) return; const a = t * 0.9 + i * 1.047, rr = px * U * 130;
      o.s.position.set(P.x + Math.cos(a) * rr, P.y + Math.sin(a) * rr * 0.8, 0.3); o.s.scale.setScalar(px * U * 18);
      o.lab.position.copy(o.s.position).add(new THREE.Vector3(0, px * U * 34, 0)); o.lab.scale.set(px * U * 125, px * U * 50, 1); o.lab.visible = on && t < SP.JOURNEY.aquifer[0] + 2.5; });
    const sp = (t - SP.JOURNEY.fall[1]) / 0.4, land = sim.fall.at(1); for (let i = 0; i < 24; i++) { const vis = sp > 0 && sp < 1, a = i / 24 * 6.283, rr = sp * 0.05 * (0.6 + (i % 5) / 6);
      v3.set(land[0] + Math.cos(a) * rr, land[1] + Math.sin(sp * Math.PI) * 0.025 * (1 + (i % 3)), land[2] + Math.sin(a) * rr); s3.setScalar(vis ? 0.0011 * (1 - sp * 0.5) : 0); m4.compose(v3, qI, s3); splash.setMatrixAt(i, m4); }
    splash.instanceMatrix.needsUpdate = true;
    R.wet.material.opacity = 0.55 * ss(SP.JOURNEY.film[0], SP.JOURNEY.film[0] + 1.2, t);
    const tk = d.phase === 'shallow' || d.phase === 'bedrock' ? (d.phase === 'shallow' ? sim.kShallow * ss(0, 1, d.u) : lerp(sim.kShallow, 1, d.u)) * sim.heroPoly.L
      : d.phase === 'aquifer' ? sim.heroPoly.L + sim.aqRoute.L * (ss(0, 1, d.u) * 0.6 + d.u * 0.4) : t >= SP.JOURNEY.casing[0] ? 1e9 : 0;
    { let n = 0; while (n < trailPts.length && trailL[n] <= tk) n++; trail.geometry.instanceCount = Math.max(0, n - 1); trail.visible = n > 1; }
    const tv = open > 0.25; for (let i = 0; i < sim.tracers.length; i++) { const p = tv ? sim.tracerAt(sim.tracers[i], t) : [0, -9999, 0]; trP[i * 3] = p[0]; trP[i * 3 + 1] = p[1]; trP[i * 3 + 2] = 0.1; }
    trG.attributes.position.needsUpdate = true; tracers.visible = tv;
    const pk = ss(SP.JOURNEY.casing[0] - 1.2, SP.JOURNEY.casing[0] + 0.3, t), top = lerp(SP.aqTop(W.x) - 6, casingTop - 0.4, pk); waterCol.scale.y = Math.max(0.01, top - casingBot); waterCol.position.set(W.x, (top + casingBot) / 2, 0);
    riseTex.offset.y = -t * 1.6; riseFlow.visible = t > SP.JOURNEY.casing[0] - 0.2;
    pipeU.uHead.value = t < SP.JOURNEY.pipe[0] ? -1 : clamp((t - SP.JOURNEY.pipe[0]) / (SP.JOURNEY.pipe[1] - SP.JOURNEY.pipe[0]), 0, 1.02);
    if (cam) { const dd = clamp(dist * 0.9, 30, 900); sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(SUN_DIR, Math.max(300, dd * 2)); const sc = sun.shadow.camera; sc.left = -dd; sc.right = dd; sc.top = dd; sc.bottom = -dd; sc.near = 1; sc.far = Math.max(900, dd * 4); sc.updateProjectionMatrix(); }
    return { drop: d, open, under };
  }
  return { scene, sim, update };
}
