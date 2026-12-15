// ④ 门店与城市 · 街区外景：道路、人行道、斑马线、红绿灯、路灯、行道树、建筑立面、田径场、篮球场、工地、公园、公交站、远山与水源山。
// 尺寸全部来自 spec.js；无任何真实品牌，招牌只用通用字样。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, S, maker, signTex } from '../../core/materials.js';
import * as SP from './spec.js';

const tex = (w, h, draw, rep) => canvasTex(w, h, draw, rep);
const r0 = rng(404);

// ---------------------------------------------------------------- surface textures
function asphalt() { return tex(512, 512, (g, w, h) => { g.fillStyle = '#4b4e52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = 55 + r0() * 50; g.fillStyle = `rgba(${v},${v},${v + 3},${0.35 + r0() * 0.3})`; g.fillRect(r0() * w, r0() * h, 1.6, 1.6); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(30,32,35,${0.05 + r0() * 0.06})`; g.beginPath(); g.ellipse(r0() * w, r0() * h, 20 + r0() * 60, 8 + r0() * 20, r0() * 3, 0, 7); g.fill(); } }, [60, 60]); }
function paving() { return tex(512, 512, (g, w, h) => { g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 150 + r0() * 60; g.fillStyle = `rgba(${v},${v - 2},${v - 8},0.25)`; g.fillRect(r0() * w, r0() * h, 2, 2); }
  g.strokeStyle = 'rgba(120,116,108,0.55)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [1, 1]); }
function grass() { return tex(512, 512, (g, w, h) => { g.fillStyle = '#6f8a55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 20000; i++) { g.fillStyle = `rgba(${70 + r0() * 50},${100 + r0() * 50},${50 + r0() * 30},0.4)`; g.fillRect(r0() * w, r0() * h, 1.5, 2.5); } }, [20, 20]); }
// glass curtain wall / punched windows / ribbon windows: one texture tile = one bay × one storey
const TINT = ['#c9c6bf', '#d6cbb8', '#bfc4c6', '#cdbfae', '#b9b4aa', '#d8d3c8'];
function facade(kind, seed) { const r = rng(seed); const tint = TINT[seed % TINT.length]; return tex(256, 256, (g, w, h) => {
  const glass = (x, y, ww, hh) => { const gr = g.createLinearGradient(x, y, x + ww * 0.6, y + hh); const b = 80 + r() * 40; gr.addColorStop(0, `rgb(${b},${b + 18},${b + 28})`); gr.addColorStop(1, `rgb(${b + 50},${b + 62},${b + 70})`); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
    if (r() < 0.35) { g.fillStyle = `rgba(240,236,220,${0.15 + r() * 0.2})`; g.fillRect(x + ww * 0.1, y + hh * 0.15, ww * (0.3 + r() * 0.5), hh * 0.6); } };
  if (kind === 'curtain') { g.fillStyle = '#5d6670'; g.fillRect(0, 0, w, h); glass(6, 6, w - 12, h * 0.78); g.fillStyle = '#3e454c'; g.fillRect(0, h * 0.82, w, h * 0.18); }
  else if (kind === 'apt') { g.fillStyle = tint; g.fillRect(0, 0, w, h); glass(40, 40, 110, 150); g.fillStyle = '#ece8e0'; g.fillRect(30, 190, 196, 16); g.fillStyle = 'rgba(80,80,80,0.5)'; for (let x = 32; x < 226; x += 14) g.fillRect(x, 150, 3, 42); g.fillRect(30, 148, 196, 4); glass(170, 40, 60, 100); }
  else if (kind === 'school') { g.fillStyle = '#e9e1d2'; g.fillRect(0, 0, w, h); glass(10, 60, w - 20, 110); g.fillStyle = '#c4553c'; g.fillRect(0, 200, w, 20); }
  else { g.fillStyle = tint; g.fillRect(0, 0, w, h); glass(30, 50, 80, 130); glass(146, 50, 80, 130); } }); }
const facadeMat = (kind, seed, bayW, storeyH, W, H) => { const t = facade(kind, seed); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / bayW, H / storeyH); return new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'curtain' ? 0.25 : 0.8, metalness: kind === 'curtain' ? 0.35 : 0 }); };

// a building block with facade on all four sides, a roof slab and a parapet
function building(root, x0, z0, x1, z1, h, kind, seed, { bay = 3.2, storey = 3.6, roof = '#8d8f8f' } = {}) {
  const W = x1 - x0, D = z1 - z0, g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); root.add(g);
  const mats = [facadeMat(kind, seed, bay, storey, D, h), facadeMat(kind, seed, bay, storey, D, h), S(roof, { roughness: 0.9 }), S(roof), facadeMat(kind, seed + 1, bay, storey, W, h), facadeMat(kind, seed + 1, bay, storey, W, h)];
  const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), mats); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
  const par = S('#6f7275', { roughness: 0.8 }); for (const [w, d, x, z] of [[W, 0.3, 0, -D / 2 + 0.15], [W, 0.3, 0, D / 2 - 0.15], [0.3, D, -W / 2 + 0.15, 0], [0.3, D, W / 2 - 0.15, 0]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, d), par); p.position.set(x, h + 0.5, z); p.castShadow = true; g.add(p); }
  for (let i = 0; i < 3; i++) { const u = new THREE.Mesh(new RoundedBoxGeometry(2 + r0() * 3, 1.6, 1.6 + r0() * 2, 2, 0.1), S('#a9acad', { roughness: 0.6, metalness: 0.3 })); u.position.set((r0() - 0.5) * (W - 6), h + 0.8, (r0() - 0.5) * (D - 6)); u.castShadow = true; g.add(u); }
  return g;
}

// ---------------------------------------------------------------- the block
export function buildWorld(scene, M) {
  const root = new THREE.Group(); scene.add(root); const mk = maker(root);
  const R = SP.ROAD, E = R.ext;
  const asph = new THREE.MeshStandardMaterial({ map: asphalt(), roughness: 0.92 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(330, 330), asph); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  // countryside around the town: fields in patches, fading into the haze towards the hills
  const fields = canvasTex(1024, 1024, (g, w, h) => { const rr = rng(77); g.fillStyle = '#7d9466'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const c = ['#8aa06f', '#71885a', '#9aa877', '#a59f74', '#6c8257'][Math.floor(rr() * 5)]; g.fillStyle = c; g.save(); g.translate(rr() * w, rr() * h); g.rotate((rr() - 0.5) * 0.3); g.fillRect(-40 - rr() * 60, -25 - rr() * 40, 80 + rr() * 120, 50 + rr() * 80); g.restore(); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(40,60,30,${rr() * 0.12})`; g.fillRect(rr() * w, rr() * h, 3, 3); } }, [6, 6]);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: fields, roughness: 0.95 })); land.rotation.x = -Math.PI / 2; land.position.y = -0.05; land.receiveShadow = true; root.add(land);
  // sidewalks: raised slabs everywhere outside the carriageways (four quadrant slabs cut back by the road)
  const pav = paving(); pav.wrapS = pav.wrapT = THREE.RepeatWrapping;
  const slab = (x0, z0, x1, z1, mat, hgt = 0.15) => { const t = mat.map ? mat.map.clone() : null; const m2 = mat.clone(); if (t) { t.needsUpdate = true; t.repeat.set((x1 - x0) / 4, (z1 - z0) / 4); m2.map = t; }
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, hgt, z1 - z0), m2); m.position.set((x0 + x1) / 2, hgt / 2, (z0 + z1) / 2); m.receiveShadow = true; root.add(m); return m; };
  const pave = new THREE.MeshStandardMaterial({ map: pav, roughness: 0.85 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x0 = sx > 0 ? R.cross.x1 : -E, x1 = sx > 0 ? E : R.cross.x0, z0 = sz > 0 ? R.main.z1 : -60, z1 = sz > 0 ? 60 : R.main.z0; slab(x0, z0, x1, z1, pave); }
  // curbs
  const curb = S('#9a9891', { roughness: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const zc = sz * R.main.z1, xc = sx * R.cross.x1;
    mk.box(E - R.cross.x1, 0.17, 0.2, curb, sx * (R.cross.x1 + (E - R.cross.x1) / 2), 0.085, zc + sz * 0.1);
    mk.box(0.2, 0.17, 60 - R.main.z1, curb, xc + sx * 0.1, 0.085, sz * (R.main.z1 + (60 - R.main.z1) / 2)); }
  // road markings
  const white = new THREE.MeshStandardMaterial({ color: '#e8e6df', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), yellow = new THREE.MeshStandardMaterial({ color: '#e0b43a', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  const flat = (w, d, mat, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; root.add(m); return m; };
  for (const sx of [-1, 1]) { for (let x = 13; x < E; x += 9) { flat(4.5, 0.15, white, sx * x, 3.5); flat(4.5, 0.15, white, sx * x, -3.5); }
    flat(E - 12, 0.15, yellow, sx * (12 + (E - 12) / 2), 0.15); flat(E - 12, 0.15, yellow, sx * (12 + (E - 12) / 2), -0.15);
    for (let z = 13; z < 60; z += 9) flat(0.15, 4.5, white, 0, sx * z); }
  for (let i = -3; i <= 3; i++) { flat(0.5, 3.0, white, R.cross.x0 - 1.8, i * 1.9 + 0.0); flat(0.5, 3.0, white, R.cross.x1 + 1.8, i * 1.9); }   // zebra across the main road
  for (let i = -2; i <= 2; i++) { flat(3.0, 0.5, white, i * 2.0, R.main.z0 - 1.8); flat(3.0, 0.5, white, i * 2.0, R.main.z1 + 1.8); }   // zebra across the cross road
  flat(0.35, 7, white, -SP.LIGHT.stopMain - 0.2, 3.5); flat(0.35, 7, white, SP.LIGHT.stopMain + 0.2, -3.5);
  flat(6, 0.35, white, 3, SP.LIGHT.stopCross + 0.2); flat(6, 0.35, white, -3, -SP.LIGHT.stopCross - 0.2);
  // traffic lights at the four corners (heads update with the signal)
  const lamps = { main: [], cross: [] }, pole = S('#3d4246', { roughness: 0.5, metalness: 0.4 });
  const lampMat = (c) => new THREE.MeshStandardMaterial({ color: '#1a1c1e', emissive: c, emissiveIntensity: 0, roughness: 0.3 });
  const head = (x, z, yaw, group) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g); const m = maker(g);
    m.cyl(0.08, 4.6, pole, 0, 2.3, 0, g, 12); const box = m.box(0.36, 1.0, 0.3, S('#2a2d30', { roughness: 0.6 }), 0, 4.0, 0.15, g);
    const red = lampMat('#ff3b2f'), grn = lampMat('#3bff7a'); for (const [mt, y] of [[red, 4.3], [S('#2b2b2b'), 4.0], [grn, 3.7]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), mt); l.rotation.x = Math.PI / 2; l.position.set(0, y, 0.31); g.add(l); }
    lamps[group].push({ red, grn }); };
  head(-8, 8.6, Math.PI / 2, 'main'); head(8, -8.6, -Math.PI / 2, 'main'); head(7.6, 9.2, Math.PI, 'cross'); head(-7.6, -9.2, 0, 'cross');
  // street lights + trees along the sidewalks
  const trunk = S('#5b4a3b', { roughness: 0.9 }), leaf = [S('#56723f', { roughness: 0.9 }), S('#68844b', { roughness: 0.9 }), S('#4b6537', { roughness: 0.9 })];
  const leafGeo = new THREE.IcosahedronGeometry(1, 2); { const p = leafGeo.attributes.position, rr = rng(9); for (let i = 0; i < p.count; i++) { const k = 0.82 + rr() * 0.3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } leafGeo.computeVertexNormals(); }
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0.15, z); root.add(g); const m = maker(g); m.cyl(0.13 * s, 3.0 * s, trunk, 0, 1.5 * s, 0, g, 8);
    for (const a of [0.6, 2.4, 4.3]) { const br = m.cyl(0.05 * s, 1.1 * s, trunk, Math.cos(a) * 0.25 * s, 2.9 * s, Math.sin(a) * 0.25 * s, g, 6); br.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }
    for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(leafGeo, leaf[i % 3]); const a = r0() * Math.PI * 2, rr = r0() * 1.3 * s, sc = (0.55 + r0() * 0.45) * s; c.scale.setScalar(sc); c.position.set(Math.cos(a) * rr, (3.3 + r0() * 1.8) * s, Math.sin(a) * rr); c.castShadow = true; c.receiveShadow = true; g.add(c); } };
  const lamp = (x, z, yaw) => { const g = new THREE.Group(); g.position.set(x, 0.15, z); g.rotation.y = yaw; root.add(g); const m = maker(g); m.cyl(0.07, 7, pole, 0, 3.5, 0, g, 10); m.box(0.12, 0.12, 1.6, pole, 0, 6.95, 0.75, g); m.box(0.4, 0.1, 0.7, S('#e8e6e0', { emissive: '#fff4dc', emissiveIntensity: 0.15 }), 0, 6.88, 1.45, g); };
  for (const sz of [-1, 1]) for (let x = -E + 10; x < E; x += 16) { if (Math.abs(x) < 14) continue; tree(x, sz * 10.3, 0.9 + r0() * 0.2); lamp(x + 8, sz * 7.6, sz > 0 ? Math.PI : 0); }
  // bus stop shelter
  { const g = new THREE.Group(); g.position.set(SP.BUS.x, 0.15, SP.BUS.z - 1.0); root.add(g); const m = maker(g); const fr = S('#5a6168', { roughness: 0.4, metalness: 0.5 });
    for (const x of [-2.4, 2.4]) m.box(0.08, 2.5, 0.08, fr, x, 1.25, -0.25, g); m.box(5.0, 0.08, 1.4, fr, 0, 2.55, 0.2, g); m.box(4.8, 2.0, 0.03, M.glass, 0, 1.3, -0.3, g);
    m.box(2.2, 0.06, 0.45, S('#8b8e90', { metalness: 0.6, roughness: 0.3 }), -0.8, 0.48, -0.05, g);
    const adv = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.06), new THREE.MeshStandardMaterial({ map: signTex([['公交站', 120, 0.3], ['城市 1 路 · 8 路 · 12 路', 56, 0.62]], { w: 512, h: 768, bg: '#f2f2ee' }), emissive: '#ffffff', emissiveIntensity: 0.25, emissiveMap: null }));
    adv.position.set(2.0, 1.3, -0.28); g.add(adv); }

  // ---------------------------------------------------------------- buildings
  building(root, SP.OFFICE.x0, SP.OFFICE.z0, SP.OFFICE.x1, SP.OFFICE.z1, SP.OFFICE.h, 'curtain', 11, { bay: 1.6, storey: 4.0 });
  building(root, SP.WEST.x0, SP.WEST.z0, SP.WEST.x1, SP.WEST.z1, SP.WEST.h, 'office', 21);
  building(root, SP.APT.x0, SP.APT.z0, SP.APT.x1, SP.APT.z1, SP.APT.h, 'apt', 31, { bay: 4, storey: 3.0 });
  building(root, SP.SCHOOL.x0, SP.SCHOOL.z0, SP.SCHOOL.x1, SP.SCHOOL.z1, SP.SCHOOL.h, 'school', 41, { bay: 4.5, storey: 3.6 });
  // entrances (canopies) on the office tower and the school, so the offstage doors read as doors
  const canopy = (x, z, yaw, w = 5) => { const g = new THREE.Group(); g.position.set(x, 0.15, z); g.rotation.y = yaw; root.add(g); const m = maker(g); m.box(w, 0.25, 2.2, S('#3f454b', { metalness: 0.5, roughness: 0.4 }), 0, 3.4, 1.0, g); m.box(w - 1.4, 2.8, 0.06, M.glass, 0, 1.4, -0.02, g); };
  canopy(SP.OFFICE.door[0], SP.OFFICE.z1, 0, 7); canopy(SP.WEST.door[0], SP.WEST.z1, 0, 4); canopy(SP.APT.door[0], SP.APT.z1, 0, 3.5); canopy(SP.SCHOOL.x1, SP.SCHOOL.door[1], Math.PI / 2, 5);
  // extra street doors used by the background crowd (tools/gen-crowd.mjs portals): dark doorway, frame, small canopy
  for (const [x, z] of [[-60, -14], [-40, -14], [-18, -14], [60, -15], [78, -15]]) { const g = new THREE.Group(); g.position.set(x, 0.15, z); root.add(g); const m = maker(g);
    m.box(1.5, 2.4, 0.04, S('#23272b', { roughness: 0.4, metalness: 0.3 }), 0, 1.2, 0.03, g); m.box(1.7, 0.1, 0.12, S('#5d6268', { metalness: 0.5 }), 0, 2.45, 0.06, g);
    for (const sx of [-0.8, 0.8]) m.box(0.08, 2.45, 0.1, S('#5d6268', { metalness: 0.5 }), sx, 1.22, 0.06, g); m.box(2.2, 0.12, 1.0, S('#3f454b', { metalness: 0.4, roughness: 0.4 }), 0, 2.9, 0.5, g); }
  // sign on the school
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.6), new THREE.MeshStandardMaterial({ map: signTex([['第 三 中 学', 150, 0.55, '#7a2a20']], { w: 1536, h: 200, bg: '#f1ece2' }), roughness: 0.6 })); s.position.set(SP.SCHOOL.x1 + 0.05, 11.6, 30); s.rotation.y = Math.PI / 2; root.add(s); }
  // filler city around the block (beyond the cameras' usual reach), varied heights
  const fill = [[-150, -150, -100, -60, 'office'], [-95, -150, -50, -60, 'curtain'], [-45, -150, -14, -60, 'apt'], [14, -150, 60, -60, 'office'], [65, -150, 110, -60, 'curtain'], [115, -150, 150, -60, 'apt'],
    [60, -60, 100, -14, 'office'], [105, -60, 150, -14, 'apt'], [-150, -60, -100, -14, 'apt'], [-150, 14, -118, 60, 'office'], [90, 14, 150, 60, 'apt'],
    [-150, 66, -60, 150, 'apt'], [-55, 66, 10, 150, 'office'], [14, 66, 80, 150, 'apt'], [85, 66, 150, 150, 'curtain']];
  fill.forEach(([x0, z0, x1, z1, k], i) => { const parts = Math.max(1, Math.round((x1 - x0) / 26)); for (let j = 0; j < parts; j++) { const a = x0 + (x1 - x0) * j / parts + 1, b = x0 + (x1 - x0) * (j + 1) / parts - 1;
    building(root, a, z0 + 1, b, z1 - 1, 14 + Math.floor(rng(i * 13 + j)() * 6) * 6, k, 100 + i * 7 + j); } });

  // ---------------------------------------------------------------- track & field
  { const T = SP.TRACK, rOut = T.r + T.lanes * T.laneW, W = 2 * (T.half + rOut) + 4, D = 2 * rOut + 4, px = 30;   // px per metre
    const t = tex(Math.round(W * px / 2) * 2, Math.round(D * px / 2) * 2, (g, w, h) => { const X = x => (x - (T.cx - W / 2)) * px, Z = z => (z - (T.cz - D / 2)) * px;
      g.fillStyle = '#6f8a55'; g.fillRect(0, 0, w, h);
      const oval = (r) => { g.beginPath(); g.moveTo(X(T.cx - T.half), Z(T.cz - r)); g.lineTo(X(T.cx + T.half), Z(T.cz - r)); g.arc(X(T.cx + T.half), Z(T.cz), r * px, -Math.PI / 2, Math.PI / 2); g.lineTo(X(T.cx - T.half), Z(T.cz + r)); g.arc(X(T.cx - T.half), Z(T.cz), r * px, Math.PI / 2, Math.PI * 1.5); g.closePath(); };
      oval(rOut); g.fillStyle = '#b0503c'; g.fill(); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${r0() < 0.5 ? '90,30,20' : '210,110,90'},0.12)`; g.fillRect(r0() * w, r0() * h, 2, 2); }
      oval(T.r); g.fillStyle = '#6c8a52'; g.fill(); for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${60 + r0() * 50},${100 + r0() * 50},${50 + r0() * 30},0.35)`; g.fillRect(X(T.cx - T.half - T.r) + r0() * (2 * (T.half + T.r)) * px, Z(T.cz - T.r) + r0() * 2 * T.r * px, 1.5, 2.5); }
      g.strokeStyle = 'rgba(245,242,235,0.9)'; g.lineWidth = 0.05 * px; for (let i = 0; i <= T.lanes; i++) { oval(T.r + i * T.laneW); g.stroke(); }
      g.fillStyle = 'rgba(245,242,235,0.9)'; g.fillRect(X(T.cx - T.half) - 1, Z(T.cz - rOut), 0.05 * px, T.lanes * T.laneW * px); g.fillRect(X(T.cx + T.half) - 1, Z(T.cz - rOut), 0.05 * px, T.lanes * T.laneW * px);
      g.font = `900 ${0.8 * px}px Bahnschrift`; g.textAlign = 'center'; for (let i = 0; i < T.lanes; i++) g.fillText(String(i + 1), X(T.cx - T.half + 2), Z(T.cz - T.r - (i + 0.5) * T.laneW) + 0.3 * px); });
    t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.rotation.x = -Math.PI / 2; m.position.set(T.cx, 0.16, T.cz); m.receiveShadow = true; root.add(m);
    const goal = S('#f2f2ee', { roughness: 0.5 }); for (const sx of [-1, 1]) { const g = new THREE.Group(); g.position.set(T.cx + sx * (T.half + T.r - 2.5), 0.16, T.cz); root.add(g); const mm = maker(g); for (const z of [-1.8, 1.8]) mm.cyl(0.05, 2.0, goal, 0, 1.0, z, g, 8); mm.box(0.1, 0.1, 3.7, goal, 0, 2.0, 0, g); } }
  // ---------------------------------------------------------------- basketball court (fence, two hoops, bench)
  { const C = SP.COURT, W = C.x1 - C.x0, D = C.z1 - C.z0, px = 40;
    const t = tex(W * px, D * px, (g, w, h) => { g.fillStyle = '#3f6f8f'; g.fillRect(0, 0, w, h); g.fillStyle = '#b5543d'; g.fillRect(1.2 * px, 1.2 * px, w - 2.4 * px, h - 2.4 * px);
      g.strokeStyle = '#f4f2ec'; g.lineWidth = 0.06 * px; g.strokeRect(1.2 * px, 1.2 * px, w - 2.4 * px, h - 2.4 * px); g.beginPath(); g.moveTo(w / 2, 1.2 * px); g.lineTo(w / 2, h - 1.2 * px); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 1.8 * px, 0, 7); g.stroke();
      for (const sx of [0, 1]) { const x = sx ? w - 1.2 * px : 1.2 * px, d = sx ? -1 : 1; g.strokeRect(Math.min(x, x + d * 5.8 * px), h / 2 - 2.45 * px, 5.8 * px, 4.9 * px); g.beginPath(); g.arc(x + d * 1.6 * px, h / 2, 6.75 * px, -Math.PI / 2, Math.PI / 2, !!sx); g.stroke(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set((C.x0 + C.x1) / 2, 0.16, (C.z0 + C.z1) / 2); m.receiveShadow = true; root.add(m);
    const steel = S('#5a6066', { metalness: 0.5, roughness: 0.4 }), board = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 0.1 }), rim = S('#d4502e', { roughness: 0.4, metalness: 0.4 });
    for (const [x, z] of C.hoops) { const d = x < (C.x0 + C.x1) / 2 ? 1 : -1, g = new THREE.Group(); g.position.set(x - d * 1.4, 0.16, z); root.add(g); const mm = maker(g);
      mm.cyl(0.09, 3.3, steel, 0, 1.65, 0, g, 12); mm.box(1.0, 0.1, 0.1, steel, d * 0.5, 3.2, 0, g); mm.box(0.04, 1.05, 1.8, board, d * 1.2, 3.55, 0, g);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.012, 8, 28), rim); ring.rotation.x = Math.PI / 2; ring.position.set(d * 1.45, 3.05, 0); g.add(ring);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.15, 0.4, 16, 3, true), new THREE.MeshStandardMaterial({ color: '#f2f2ee', wireframe: true })); net.position.set(d * 1.45, 2.84, 0); g.add(net); }
    const fence = new THREE.MeshStandardMaterial({ color: '#56606a', transparent: true, opacity: 0.35, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false });
    for (const [w, x, z, ry] of [[W, (C.x0 + C.x1) / 2, C.z0 - 0.2, 0], [D, C.x0 - 0.2, (C.z0 + C.z1) / 2, Math.PI / 2], [D, C.x1 + 0.2, (C.z0 + C.z1) / 2, Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), fence); f.position.set(x, 1.76, z); f.rotation.y = ry; root.add(f); }
    const bench = S('#9a7b56', { roughness: 0.7 }); mk.box(8, 0.08, 0.45, bench, 25.5, 0.45, C.benchZ + 0.4); for (const x of [22, 29]) mk.box(0.08, 0.45, 0.4, steel, x, 0.22, C.benchZ + 0.4); }
  // ---------------------------------------------------------------- construction site: hoarding, concrete frame, scaffold, tower crane, rebar
  { const Sx = SP.SITE, [fx0, fx1, fz0, fz1] = Sx.frame, conc = S('#b8b4ab', { roughness: 0.85 }), scaf = S('#c7a23c', { roughness: 0.5, metalness: 0.4 });
    const dirt = new THREE.Mesh(new THREE.PlaneGeometry(Sx.x1 - Sx.x0, Sx.z1 - Sx.z0), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9b8a72'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { const v = 110 + r0() * 70; g.fillStyle = `rgba(${v},${v - 12},${v - 30},0.35)`; g.fillRect(r0() * w, r0() * h, 2, 2); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(70,60,48,0.12)'; g.beginPath(); g.ellipse(r0() * w, r0() * h, 30 + r0() * 80, 10 + r0() * 30, r0() * 3, 0, 7); g.fill(); } }, [4, 4]), roughness: 0.95 }));
    dirt.rotation.x = -Math.PI / 2; dirt.position.set((Sx.x0 + Sx.x1) / 2, 0.158, (Sx.z0 + Sx.z1) / 2); dirt.receiveShadow = true; root.add(dirt);
    const hoard = S('#d7dbd8', { roughness: 0.7 }); mk.box(Sx.x1 - Sx.x0, 2.4, 0.08, hoard, (Sx.x0 + Sx.x1) / 2, 1.35, Sx.z0); mk.box(0.08, 2.4, 16, hoard, Sx.x0, 1.35, Sx.z0 + 8);
    for (let f = 0; f < 4; f++) { mk.box(fx1 - fx0, 0.25, fz1 - fz0, conc, (fx0 + fx1) / 2, 0.15 + f * 3.4 + 3.3, (fz0 + fz1) / 2); for (let x = fx0; x <= fx1 + 0.01; x += 4) for (let z = fz0; z <= fz1 + 0.01; z += 4) mk.box(0.4, 3.3, 0.4, conc, x, 0.15 + f * 3.4 + 1.65, z); }
    for (let x = fx0 - 1; x <= fx1 + 1; x += 2) for (const z of [fz0 - 1, fz1 + 1]) mk.cyl(0.03, 14, scaf, x, 7.15, z, root, 6); for (let y = 2; y < 14; y += 2) for (const z of [fz0 - 1, fz1 + 1]) mk.box(fx1 - fx0 + 2, 0.05, 0.05, scaf, (fx0 + fx1) / 2, y, z);
    const crane = new THREE.Group(); crane.position.set(fx1 + 6, 0.15, fz0 + 2); root.add(crane); const cm = maker(crane), cy = S('#e3b52b', { roughness: 0.4, metalness: 0.3 });
    cm.box(1.4, 34, 1.4, cy, 0, 17, 0, crane); cm.box(40, 1.0, 1.0, cy, -10, 34.5, 0, crane); cm.box(4, 3, 3, S('#cdd1d4'), 0, 36, 0, crane); cm.box(3, 2.4, 2.4, conc, 8, 33.2, 0, crane); cm.cyl(0.02, 18, S('#222'), -22, 25, 0, crane, 4);
    // a bundle of rebar on two timber sleepers (the worker sits on it): 60 bars, ribbed steel, rusty
    const sleeper = S('#6b5236', { roughness: 0.85 }); for (const x of [-1.8, 1.8]) mk.box(0.16, 0.16, 0.9, sleeper, Sx.rebar[0] + x, 0.23, Sx.rebar[1]);
    const barG = new THREE.CylinderGeometry(0.014, 0.014, 6, 6); barG.rotateZ(Math.PI / 2); const bars = new THREE.InstancedMesh(barG, S('#6e4a35', { roughness: 0.55, metalness: 0.55 }), 60); const bm4 = new THREE.Matrix4(), rb4 = rng(31);
    for (let i = 0; i < 60; i++) { const row = Math.floor(i / 15), col = i % 15; bm4.makeTranslation(Sx.rebar[0] + (rb4() - 0.5) * 0.12, 0.33 + row * 0.028, Sx.rebar[1] - 0.21 + col * 0.03 + (row % 2) * 0.015); bars.setMatrixAt(i, bm4); } bars.castShadow = true; bars.receiveShadow = true; root.add(bars);
    const cont = S('#2f6a9a', { roughness: 0.5 }); mk.box(6, 2.6, 2.4, cont, 76, 1.45, 42); }
  // ---------------------------------------------------------------- park: lawn, path, benches, trees
  { const P = SP.PARK, gr = grass(); const lawn = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0), new THREE.MeshStandardMaterial({ map: gr, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set((P.x0 + P.x1) / 2, 0.165, (P.z0 + P.z1) / 2); lawn.receiveShadow = true; root.add(lawn);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0 - 2, 3.2), new THREE.MeshStandardMaterial({ color: '#c9c1b2', roughness: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.set((P.x0 + P.x1) / 2, 0.17, 43); path.receiveShadow = true; root.add(path);
    const wood = S('#9a7b56', { roughness: 0.7 }), iron = S('#3a3d40', { metalness: 0.5, roughness: 0.4 });
    for (const [x, z] of P.benches) { const g = new THREE.Group(); g.position.set(x, 0.165, z); root.add(g); const m = maker(g); m.box(1.8, 0.06, 0.45, wood, 0, 0.44, 0, g); m.box(1.8, 0.4, 0.05, wood, 0, 0.75, 0.24, g); for (const sx of [-0.8, 0.8]) m.box(0.06, 0.44, 0.45, iron, sx, 0.22, 0, g); }
    for (let i = 0; i < 9; i++) tree(P.x0 + 2 + i * 3.4, P.z1 - 1 - (i % 2) * 1.5, 1.1); for (let i = 0; i < 4; i++) tree(P.x1 - 1.5, P.z0 + 1 + i * 3, 1.0); }
  // lawn strips around the school and inside the infield edges
  { const gl = new THREE.Mesh(new THREE.PlaneGeometry(SP.TRACK.cx - SP.SCHOOL.x1 + 30, 46), new THREE.MeshStandardMaterial({ map: grass(), roughness: 0.95 })); gl.rotation.x = -Math.PI / 2; gl.position.set(-80, 0.155, 36); gl.receiveShadow = true; root.add(gl); }

  // ---------------------------------------------------------------- distant mountains and the water-source mountain (hazy through the fog)
  { const mtn = (x, z, h, rad, col, seed) => { const g = new THREE.ConeGeometry(rad, h, 96, 24); const p = g.attributes.position, r = rng(seed);
      const sd = r() * 10; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x0 = p.getX(i), z0 = p.getZ(i), an = Math.atan2(z0, x0), v = (y + h / 2) / h; if (v > 0.002) { const k = 1 + 0.12 * Math.sin(an * 5 + sd) * Math.cos(v * 6 + sd * 0.7) + 0.05 * Math.sin(an * 13 + v * 9 + sd); p.setX(i, x0 * k); p.setZ(i, z0 * k); p.setY(i, y + h * 0.05 * Math.sin(an * 3 + sd)); } }
      g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 })); m.position.set(x, h / 2 - 2, z); root.add(m); return m; };
    for (let i = 0; i < 11; i++) mtn(-1300 + i * 260, -1750 - (i % 3) * 160, 260 + (i % 4) * 70, 420, '#8b9c94', 500 + i);
    mtn(SP.SOURCE.x, SP.SOURCE.z, SP.SOURCE.h, 520, '#6f8a6a', 777); }

  // ---------------------------------------------------------------- per-frame: signal lamps
  return { root, update(L) { for (const l of lamps.main) { l.red.emissiveIntensity = L.main === 'red' ? 2.2 : 0; l.grn.emissiveIntensity = L.main === 'green' ? 2.2 : 0; }
    for (const l of lamps.cross) { l.red.emissiveIntensity = L.cross === 'red' ? 2.2 : 0; l.grn.emissiveIntensity = L.cross === 'green' ? 2.2 : 0; } } };
}
