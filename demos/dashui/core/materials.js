// 大水工厂 第一期 v03 · 公共工具：缓动、随机数、几何小工具、程序化贴图、通用材质
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lin = (t, a, b) => clamp((t - a) / (b - a));
export const sm = x => x * x * (3 - 2 * x);
export const smr = x => x * x * x * (x * (6 * x - 15) + 10);
export const outC = x => 1 - Math.pow(1 - x, 3);
export const inC = x => x * x * x;
export const outBack = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const mix = (a, b, k) => a + (b - a) * k;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// mesh helpers bound to a parent
export function maker(root, { shadow = true } = {}) {
  const add = (geo, mat, x = 0, y = 0, z = 0, p = root, cast = shadow) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = shadow; p.add(m); return m; };
  return {
    add,
    box: (w, h, d, mat, x, y, z, p) => add(boxGeo(w, h, d), mat, x, y, z, p),   // v04: bevelled edges catch highlights like real parts
    cyl: (r, h, mat, x, y, z, p, seg = 32) => add(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, p),
    sph: (r, mat, x, y, z, p, seg = 24) => add(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6 | 0)), mat, x, y, z, p),
    tube: (pts, r, mat, p = root, seg = 120, tension = 0.1) => { const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', tension); add(new THREE.TubeGeometry(c, seg, r, 16), mat, 0, 0, 0, p); return c; },
  };
}

// bevelled box (cached per size); thin plates and huge blocks stay plain boxes
const _bx = new Map();
export function boxGeo(w, h, d) {
  const k = `${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}`; if (_bx.has(k)) return _bx.get(k);
  const mn = Math.min(w, h, d), mx = Math.max(w, h, d);
  const g = (mn < 0.025 || mx > 60) ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(mn * 0.12, 0.05));
  _bx.set(k, g); return g;
}
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
export function noiseTex(base, dots, rep, seed = 1, size = 512) {
  const r = rng(seed);
  return canvasTex(size, size, (g) => { g.fillStyle = base; g.fillRect(0, 0, size, size);
    for (const [col, n, s] of dots) { g.fillStyle = col; for (let i = 0; i < n; i++) { const w = s * (0.5 + r()); g.fillRect(r() * size, r() * size, w, w * (0.6 + r() * 0.8)); } } }, rep);
}

export const S = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.05 }, o));
// ---------------------------------------------------------------- v04 procedural surface maps (data textures: no colour space)
const dataTex = (w, h, draw, rep) => { const t = canvasTex(w, h, draw, rep); t.colorSpace = THREE.NoColorSpace; return t; };
let _maps;
export function surfaceMaps() {
  if (_maps) return _maps; const r = rng(91);
  const brushed = dataTex(512, 512, (g, w, h) => { g.fillStyle = 'rgb(70,70,70)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const y = r() * h, v = 40 + r() * 70; g.fillStyle = `rgb(${v},${v},${v})`; g.globalAlpha = 0.35; g.fillRect(0, y, w, 0.6 + r() * 1.4); } g.globalAlpha = 1;
    for (let i = 0; i < 60; i++) { const v = 90 + r() * 60; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 4 + r() * 10, 0, 0, 6.28); g.fill(); } }, [2, 2]);
  const paint = dataTex(512, 512, (g, w, h) => { g.fillStyle = 'rgb(120,120,120)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 100 + r() * 50; g.fillStyle = `rgba(${v},${v},${v},0.3)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 40; i++) { const v = 150 + r() * 60; g.fillStyle = `rgba(${v},${v},${v},0.18)`; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 50, 6 + r() * 30, r() * 3, 0, 6.28); g.fill(); } }, [1, 1]);
  const epoxyCol = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#a3aaa7'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,98,94' : '225,230,226'},${0.03 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 120, 10 + r() * 60, r() * 3, 0, 6.28); g.fill(); }
    for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(60,60,60,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    g.strokeStyle = 'rgba(70,74,72,0.55)'; g.lineWidth = 2.5; g.strokeRect(0, 0, w, h); }, [1, 1]);
  const epoxyRough = dataTex(1024, 1024, (g, w, h) => { g.fillStyle = 'rgb(95,95,95)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { const v = 60 + r() * 90; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 140, 10 + r() * 60, r() * 3, 0, 6.28); g.fill(); }
    for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(180,180,180,0.25)'; g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.bezierCurveTo(x + r() * 200, y + r() * 60, x + r() * 300, y - r() * 60, x + 300 + r() * 200, y + r() * 40); g.stroke(); } }, [1, 1]);
  const ribs = dataTex(256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const ph = (x / w) * Math.PI * 2 * 8; const nx = 0.5 + 0.35 * Math.sin(ph);
      g.fillStyle = `rgb(${Math.round(nx * 255)},128,${Math.round(Math.sqrt(Math.max(0, 1 - (nx * 2 - 1) ** 2)) * 127 + 128)})`; g.fillRect(x, 0, 1, h); } }, [1, 1]);
  return (_maps = { brushed, paint, epoxyCol, epoxyRough, ribs });
}
export function materials() {
  const T = surfaceMaps();
  const P = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.5, metalness: 0.0 }, o));
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#d6d4ce'; g.fillRect(0, 0, w, h);
    const r = rng(3); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${90 + r() * 60},${90 + r() * 60},${85 + r() * 60},0.05)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(120,118,112,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  }, [20, 20]);
  const rib = T.ribs.clone(); rib.needsUpdate = true; rib.wrapS = rib.wrapT = THREE.RepeatWrapping; rib.repeat.set(6, 1);
  return {
    floor: S('#ffffff', { map: floorTex, roughness: 0.85 }),
    // painted sheet metal / machine housings: satin paint, faint clear coat, roughness variation
    white: P('#e6e6e2', { roughness: 0.42, roughnessMap: T.paint, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
    offwhite: P('#d9d9d4', { roughness: 0.5, roughnessMap: T.paint, clearcoat: 0.15, clearcoatRoughness: 0.4 }),
    wall: P('#cfd2d3', { roughness: 0.75, normalMap: rib, normalScale: new THREE.Vector2(0.6, 0.6) }),
    // metals: brushed steel / stainless (streaks via the roughness map)
    steel: P('#8f969c', { metalness: 0.85, roughness: 0.42, roughnessMap: T.brushed }),
    stainless: P('#d4d8db', { metalness: 1.0, roughness: 0.22, roughnessMap: T.brushed, envMapIntensity: 1.2 }),
    dark: P('#2f3337', { roughness: 0.42, metalness: 0.35, roughnessMap: T.paint, clearcoat: 0.2 }), rubber: S('#1d1f21', { roughness: 0.85 }),
    orange: P('#e06a22', { roughness: 0.32, roughnessMap: T.paint, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    yellow: P('#e3ad2c', { roughness: 0.38, roughnessMap: T.paint, clearcoat: 0.4 }), red: P('#c93a28', { roughness: 0.35, clearcoat: 0.5 }),
    blue: P('#2357b8', { roughness: 0.3, clearcoat: 0.5 }), blueGray: P('#55819f', { roughness: 0.36, metalness: 0.25, roughnessMap: T.paint, clearcoat: 0.35 }),
    green: S('#5f7458', { roughness: 0.85 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#e4f1f5', roughness: 0.03, transmission: 0.95, thickness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }),
    screen: S('#0e1a22', { emissive: '#3fa7c9', emissiveIntensity: 0.9, roughness: 0.15 }),
    // clear PET + water (transparent, not transmissive: transmission would hide the water)
    pet: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transparent: true, opacity: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, depthWrite: false }),
    water: new THREE.MeshPhysicalMaterial({ color: '#79c3e6', roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1, emissive: '#2a86b8', emissiveIntensity: 0.12 }),
    waterSolid: S('#7fc3e3', { roughness: 0.15, metalness: 0.0, emissive: '#2a86b8', emissiveIntensity: 0.15 }),
    label: P('#c93a28', { roughness: 0.38, clearcoat: 0.6 }), cardboard: S('#b98f5f', { roughness: 0.88, roughnessMap: T.paint }),
    wrap: new THREE.MeshPhysicalMaterial({ color: '#eef4f6', roughness: 0.12, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false }),
    epoxy: P('#ffffff', { map: T.epoxyCol, roughnessMap: T.epoxyRough, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.25 }),
  };
}
// v04: reflection environment of an industrial hall (grey walls, rows of ceiling strip lights, a bright window band)
export function industrialEnv(pmrem) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#5b5f63');
  const box = new THREE.Mesh(new THREE.BoxGeometry(60, 14, 40), new THREE.MeshBasicMaterial({ color: '#6c7074', side: THREE.BackSide })); box.position.y = 7; sc.add(box);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ color: '#7d827f' })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; sc.add(floor);
  const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9, 8.6) });
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 0.5), lm); l.position.set(i * 8, 13.8, j * 7); sc.add(l); }
  const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 3.6) });
  for (const z of [-19.9, 19.9]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(56, 3), wm); w.position.set(0, 10, z); w.rotation.y = z > 0 ? Math.PI : 0; sc.add(w); }
  return pmrem.fromScene(sc, 0.08).texture;   // blurred: small bright strips in a sharp env make speculars crawl on curved metal
}
// 1.5 L bottle, real scale in metres (height ~0.31). Returns a group with body/water/cap/label.
export function smallBottle(M, { label = true, water = true, simple = false } = {}) {
  const g = new THREE.Group();
  const prof = [[0.001, 0], [0.04, 0.002], [0.045, 0.012], [0.045, 0.2], [0.04, 0.235], [0.022, 0.275], [0.0135, 0.29], [0.0135, 0.305]];
  const seg = simple ? 12 : 28;
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg), simple ? S('#d9eef6', { roughness: 0.1, transparent: true, opacity: 0.55 }) : M.pet);
  body.renderOrder = 2; g.add(body);
  if (water) { const w = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.004], [0.043, 0.006], [0.043, 0.2], [0.038, 0.232], [0.001, 0.232]].map(([x, y]) => new THREE.Vector2(x, y)), seg), simple ? S('#9fd3ea', { roughness: 0.1, transparent: true, opacity: 0.6 }) : M.water); w.renderOrder = 1; g.add(w); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.016, seg), M.blue); cap.position.y = 0.307; cap.castShadow = true; g.add(cap);
  if (label) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0458, 0.0458, 0.06, seg, 1, true), M.label); l.position.y = 0.13; g.add(l); }
  return g;
}

// gradient sky dome (unlit, follows nothing; make it big and put the camera inside)
export function skyDome(top = '#b7c9d4', horizon = '#eef0ec', bottom = '#e3e2dc', r = 2500) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cTop: { value: new THREE.Color(top) }, cHor: { value: new THREE.Color(horizon) }, cBot: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 cTop, cHor, cBot; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(cHor, cTop, pow(clamp(y,0.0,1.0), 0.6)) : mix(cHor, cBot, clamp(-y*4.0,0.0,1.0)); gl_FragColor = vec4(c,1.0);
#include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat); m.renderOrder = -10; m.frustumCulled = false; return m;
}
// soft round puff texture (clouds, glows)
let _puff; export function puffTex() { return _puff || (_puff = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); })); }
// text sign texture
export function signTex(lines, { w = 1024, h = 512, bg = '#f4f2ec', fg = '#111', accent = null, font = '"Microsoft YaHei"' } = {}) {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (accent) { g.fillStyle = accent; g.fillRect(0, 0, w, h * 0.16); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, size, y, col]) => { g.font = `900 ${size}px ${font}`; g.fillStyle = col || fg; g.fillText(txt, w / 2, y * h); }); });
}

// v04: gradient sky as an equirect background texture (backgrounds are not part of the GTAO normal pass, so no black sky)
export function skyTex(top = '#b7c9d4', horizon = '#eef0ec', bottom = '#e3e2dc') {
  const t = canvasTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top); gr.addColorStop(0.32, top); gr.addColorStop(0.5, horizon); gr.addColorStop(0.53, bottom); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
