// ④ 门店与城市 · 室内：便利店（冷柜 4 门、货架、收银台、纸箱）与健身房（哑铃架、卧推凳、跑步机、瑜伽垫、镜面墙、龙门架）。
// 冷柜正面一排 24 个 1.5 L 槽位由仿真的库存决定显示几个；第 3 扇门在补货/取货时打开。跑步机履带随时间滚动。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, S, maker, signTex } from '../../core/materials.js';
import { bottleProp, dumbbellProp } from '../../core/figure.js';
import * as SP from './spec.js';

const r0 = rng(808);
const tile = (base, line, n = 8, rep = [1, 1]) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${r0() * 0.04})`; g.fillRect(r0() * w, r0() * h, 2, 2); }
  g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } }, rep);
const PROD = ['#b8463b', '#d6b25a', '#4c6f98', '#5c8a68', '#ece8dd', '#8a6f8f', '#d2834a', '#5a5e64', '#d8c9a8', '#a8c6d4', '#c9b9a0', '#e3dccd'];

// shell: floor, three walls, glass front with a door gap, ceiling with light panels, fascia sign. Returns the roof group (hidden for interior shots).
function shell(root, B, { floorTex, wallCol, sign, signBg }) {
  const g = new THREE.Group(); root.add(g); const m = maker(g); const W = B.x1 - B.x0, D = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0.16, cz); fl.receiveShadow = true; g.add(fl);
  const wall = S(wallCol, { roughness: 0.85 });
  m.box(W, B.h, 0.2, wall, cx, B.h / 2 + 0.15, B.z0 - 0.1, g); m.box(0.2, B.h, D, wall, B.x0 - 0.1, B.h / 2 + 0.15, cz, g); m.box(0.2, B.h, D, wall, B.x1 + 0.1, B.h / 2 + 0.15, cz, g);
  // storefront: glass panes either side of the door, aluminium mullions, transom
  const alu = S('#7e868c', { metalness: 0.7, roughness: 0.35 }), glass = new THREE.MeshPhysicalMaterial({ color: '#eef6f8', roughness: 0.03, transparent: true, opacity: 0.07, depthWrite: false, envMapIntensity: 0.35 });   // clear shop glass: faint reflection, no milky haze
  const dx = B.door[0], dw = 1.7, zf = B.z1;
  for (const [a, b] of [[B.x0, dx - dw / 2], [dx + dw / 2, B.x1]]) { const w = b - a; const pane = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, 0.02), glass); pane.position.set((a + b) / 2, 1.45, zf); pane.renderOrder = 3; g.add(pane);
    for (let x = a; x <= b + 1e-6; x += w / Math.max(1, Math.round(w / 2.4))) m.box(0.06, 2.6, 0.1, alu, x, 1.45, zf, g); }
  m.box(W, 0.08, 0.12, alu, cx, 2.78, zf, g); m.box(W, 0.06, 0.12, alu, cx, 0.18, zf, g);
  for (const sx of [-1, 1]) m.box(0.08, 2.6, 0.12, alu, dx + sx * dw / 2, 1.45, zf, g);
  const transom = new THREE.Mesh(new THREE.BoxGeometry(W, B.h - 2.8, 0.2), wall); transom.position.set(cx, 2.8 + (B.h - 2.8) / 2 + 0.15, zf); g.add(transom);
  // fascia sign (generic words only)
  const sg = new THREE.Mesh(new THREE.BoxGeometry(Math.min(W - 1, 7), 0.75, 0.12), new THREE.MeshStandardMaterial({ map: signTex(sign, { w: 1024, h: 110, bg: signBg, fg: '#ffffff' }), emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 0.5 }));
  sg.position.set(cx, B.h - 0.1, zf + 0.12); g.add(sg);
  // ceiling: light panels, plus the roof slab that can be hidden
  const roof = new THREE.Group(); g.add(roof); const rm = maker(roof);
  rm.box(W + 0.4, 0.3, D + 0.4, S('#8a8c8b', { roughness: 0.9 }), cx, B.h + 0.3, cz, roof);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), S('#e9e8e4', { roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, B.h + 0.14, cz); roof.add(ceil);
  const panel = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fffaf0', emissiveIntensity: 1.4 });
  for (let x = B.x0 + 1.6; x < B.x1 - 1; x += 3.2) for (let z = B.z0 + 1.5; z < B.z1 - 1; z += 2.6) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), panel); p.rotation.x = Math.PI / 2; p.position.set(x, B.h + 0.13, z); roof.add(p); }
  for (let x = B.x0 + W * 0.25; x < B.x1; x += W * 0.5) { const L = new THREE.PointLight('#fff4e4', 16, 11, 1.4); L.position.set(x, B.h - 0.3, cz); g.add(L); }
  return { group: g, roof };
}

// ---------------------------------------------------------------- convenience store
export function buildStore(root, M) {
  const B = SP.STORE, sh = shell(root, B, { floorTex: tile('#e9e6df', 'rgba(150,146,138,0.5)', 8, [(B.x1 - B.x0) / 4, (B.z1 - B.z0) / 4]), wallCol: '#eceae4', sign: [['便 利 店  ·  24 小时', 64, 0.55]], signBg: '#2e7d5b' });
  const g = sh.group, m = maker(g);
  // cooler: dark frame, 4 glass doors, lit shelves; 1.5 L bottles on the eye-level shelf, generic drinks elsewhere
  const C = B.cooler, cw = C.x1 - C.x0, dw = cw / C.doors, cz = C.z, frame = S('#2a2d31', { roughness: 0.5, metalness: 0.3 });
  // cabinet as a hollow shell (top, bottom, ends, back) so the lit shelves show through the glass doors
  const ccx = (C.x0 + C.x1) / 2; m.box(cw + 0.2, 0.18, 0.85, frame, ccx, 2.36, cz - 0.15); m.box(cw + 0.2, 0.26, 0.85, frame, ccx, 0.28, cz - 0.15);
  for (const x of [C.x0 - 0.05, C.x1 + 0.05]) m.box(0.1, 2.3, 0.85, frame, x, 1.3, cz - 0.15); for (let d = 1; d < C.doors; d++) m.box(0.05, 2.0, 0.08, frame, C.x0 + d * dw, 1.3, cz + 0.24);
  const inner = S('#f4f6f7', { roughness: 0.4, emissive: '#e8f2ff', emissiveIntensity: 0.25 }); m.box(cw, 2.0, 0.05, inner, (C.x0 + C.x1) / 2, 1.3, cz - 0.52);
  const shelfY = [0.42, 0.8, 1.18, 1.56, 1.94], row15 = 2;
  for (const y of shelfY) m.box(cw, 0.02, 0.6, S('#d9dcde', { metalness: 0.6, roughness: 0.3 }), (C.x0 + C.x1) / 2, y, cz - 0.22);
  // generic drinks on the other shelves (instanced)
  const canG = new THREE.CylinderGeometry(0.033, 0.033, 0.12, 12), canM = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.6 });
  const items = []; shelfY.forEach((y, ri) => { if (ri === row15) return; for (let x = C.x0 + 0.08; x < C.x1 - 0.05; x += 0.075) for (const zz of [-0.05, -0.2, -0.35]) items.push([x, y + 0.07, cz + zz, PROD[(Math.floor(x / dw * 3) + ri) % PROD.length]]); });
  const cans = new THREE.InstancedMesh(canG, canM, items.length); const mt = new THREE.Matrix4(), col = new THREE.Color();
  items.forEach(([x, y, z, c], i) => { mt.makeTranslation(x, y, z); cans.setMatrixAt(i, mt); cans.setColorAt(i, col.set(c)); }); g.add(cans);
  // 1.5 L front row: 24 slots, door 0..2 left→right, door 3 right→left (so the last slots sit by the clerk / customer spot)
  const slots = []; for (let d = 0; d < C.doors; d++) for (let k = 0; k < 6; k++) { const kk = d === 3 ? 5 - k : k; slots.push([C.x0 + d * dw + 0.14 + kk * (dw - 0.28) / 5, shelfY[row15] + 0.01, cz - 0.08]); }
  const slotB = slots.map(([x, y, z]) => { const b = bottleProp(M, { level: 1, cap: true, seg: 16 }); b.obj.rotation.z = Math.PI / 2; b.obj.position.set(x, y + 0.15, z); g.add(b.obj); return b; });
  // rows behind the front row (always full)
  for (const dz of [-0.2, -0.32]) for (const [x, y, z] of slots) { const b = bottleProp(M, { level: 1, cap: true, seg: 12 }); b.obj.rotation.z = Math.PI / 2; b.obj.position.set(x, y + 0.15, z + dz); g.add(b.obj); }
  // doors
  const doorGlass = new THREE.MeshPhysicalMaterial({ color: '#e6f2f6', roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false });
  const doors = []; for (let d = 0; d < C.doors; d++) { const hinge = new THREE.Group(); hinge.position.set(C.x0 + (d + 1) * dw - 0.02, 1.3, cz + 0.27); g.add(hinge);
    const dg = maker(hinge); const pane = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.06, 1.95, 0.02), doorGlass); pane.position.x = -(dw - 0.06) / 2; pane.renderOrder = 3; hinge.add(pane);
    dg.box(0.04, 1.95, 0.04, frame, -dw + 0.08, 0, 0, hinge); dg.box(0.03, 0.7, 0.05, S('#c7cbce', { metalness: 0.8, roughness: 0.25 }), -dw + 0.14, 0, 0.04, hinge); doors.push(hinge); }
  // price strip and a small "矿泉水" label on the 1.5 L shelf
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(cw, 0.05), new THREE.MeshStandardMaterial({ map: signTex([['矿泉水 1.5L　　¥ 2.5', 60, 0.55, '#1b1b1b']], { w: 2048, h: 80, bg: '#f7e04a' }) }));
  strip.position.set((C.x0 + C.x1) / 2, shelfY[row15] - 0.02, cz + 0.02); g.add(strip);
  // gondola shelves with generic packaged goods
  const boxG = new THREE.BoxGeometry(1, 1, 1), boxM = new THREE.MeshStandardMaterial({ roughness: 0.6 }); const goods = [];
  for (const [z0, z1] of [[-18.6, -18.0], [-16.6, -16.0]]) { const zc = (z0 + z1) / 2; m.box(4.8, 0.12, 0.6, S('#c8ccce', { metalness: 0.4, roughness: 0.4 }), 16, 0.22, zc); m.box(4.8, 1.5, 0.04, S('#d8dbdc', { metalness: 0.3 }), 16, 0.9, zc);
    for (const y of [0.3, 0.7, 1.1, 1.45]) { m.box(4.8, 0.02, 0.6, S('#cfd3d5', { metalness: 0.5, roughness: 0.35 }), 16, y, zc); for (let x = 13.7; x < 18.3;) { const kind = r0(), n = 2 + Math.floor(r0() * 4), w = 0.06 + r0() * 0.07, h = kind < 0.5 ? 0.1 + r0() * 0.12 : 0.07 + r0() * 0.06, c = PROD[Math.floor(r0() * PROD.length)];
      for (let j = 0; j < n && x < 18.3; j++) { for (const s of [-1, 1]) for (const dz of [0.07, 0.2]) goods.push([x + w / 2, y + 0.012 + h / 2, zc + s * dz, w, h, 0.11, c]); x += w + 0.008; } x += 0.03; } } }
  const gm = new THREE.InstancedMesh(boxG, boxM, goods.length); goods.forEach(([x, y, z, w, h, d, c], i) => { mt.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)); gm.setMatrixAt(i, mt); gm.setColorAt(i, col.set(c)); }); gm.castShadow = true; g.add(gm);
  // counter with register, card reader and a small display
  const K = B.counter; m.box(K.x1 - K.x0, 1.0, K.z1 - K.z0, S('#cfc8bb', { roughness: 0.6 }), (K.x0 + K.x1) / 2, 0.65, (K.z0 + K.z1) / 2); m.box(K.x1 - K.x0 + 0.1, 0.04, K.z1 - K.z0 + 0.1, S('#3b3f44', { roughness: 0.3 }), (K.x0 + K.x1) / 2, 1.17, (K.z0 + K.z1) / 2);
  m.box(0.36, 0.26, 0.04, M.screen, 20.4, 1.42, -15.0).rotation.y = -0.6; m.box(0.08, 0.14, 0.06, S('#1f2226'), 19.75, 1.27, -15.2); m.box(0.22, 0.1, 0.3, S('#2b2f33'), 20.6, 1.24, -14.75);
  // the clerk's open carton of 1.5 L bottles
  { const cg = new THREE.Group(); cg.position.set(...B.carton); g.add(cg); const cm = maker(cg); const cb = M.cardboard; cm.box(0.42, 0.33, 0.3, cb, 0, 0.32, 0, cg);
    for (const [x, rz] of [[-0.25, 0.9], [0.25, -0.9]]) { const f = cm.box(0.15, 0.01, 0.3, cb, x, 0.5, 0, cg); f.rotation.z = rz; }
    for (let i = 0; i < 4; i++) { const b = bottleProp(M, { seg: 12 }); b.obj.rotation.z = Math.PI / 2; b.obj.position.set(-0.1 + (i % 2) * 0.2, 0.36, -0.06 + Math.floor(i / 2) * 0.12); cg.add(b.obj); } }
  return { roof: sh.roof, slots: slotB, doors, update(stock, doorOpen) { slotB.forEach((b, i) => { b.obj.visible = i < stock; }); doors.forEach((d, i) => { d.rotation.y = i === 3 ? doorOpen * 1.2 : 0; }); } };
}

// ---------------------------------------------------------------- gym
export function buildGym(root, M) {
  const B = SP.GYM, rubber = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2b2d30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { g.fillStyle = r0() < 0.12 ? 'rgba(120,128,134,0.6)' : `rgba(${20 + r0() * 30},${20 + r0() * 30},${22 + r0() * 30},0.6)`; g.fillRect(r0() * w, r0() * h, 2, 2); }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }, [(B.x1 - B.x0) / 4, (B.z1 - B.z0) / 4]);
  const sh = shell(root, B, { floorTex: rubber, wallCol: '#d8dadb', sign: [['健 身 中 心', 70, 0.55]], signBg: '#1f2a36' }), g = sh.group, m = maker(g);
  // mirror wall (dark polished panel reflecting the environment)
  const mirror = new THREE.MeshStandardMaterial({ color: '#dfe6e9', metalness: 0.92, roughness: 0.09, envMapIntensity: 1.6 });
  m.box(11, 2.3, 0.03, mirror, 35.5, 1.45, B.mirrorZ + 0.02); m.box(11.1, 0.06, 0.06, S('#9aa1a6', { metalness: 0.7 }), 35.5, 2.62, B.mirrorZ + 0.04);
  // accent wall graphic (stripes) on the left wall
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.5), S('#e8742a', { roughness: 0.6 })); stripe.position.set(B.x0 + 0.01, 2.7, -20); stripe.rotation.y = Math.PI / 2; g.add(stripe);
  // dumbbell rack: two tiers of pairs, the lifter's 10 kg pair lives in the gap at x 37.0 / 37.6 (top tier)
  const R = B.rack, steel = S('#3a3e43', { metalness: 0.6, roughness: 0.35 });
  m.box(R.x1 - R.x0, 0.05, 0.42, steel, (R.x0 + R.x1) / 2, 0.58, R.z + 0.0); m.box(R.x1 - R.x0, 0.05, 0.42, steel, (R.x0 + R.x1) / 2, 0.3, R.z - 0.1);
  for (const x of [R.x0 + 0.05, (R.x0 + R.x1) / 2, R.x1 - 0.05]) m.box(0.06, 0.62, 0.5, steel, x, 0.31, R.z - 0.05);
  const kgs = [4, 6, 8, 12, 14, 16, 18, 20]; kgs.forEach((kg, i) => { const x = R.x0 + 0.35 + i * 0.55; if (Math.abs(x - 37.6) < 0.5) return; for (const s of [-0.12, 0.12]) { const d = dumbbellProp(M, kg); d.rotation.y = Math.PI / 2; d.position.set(x + s * 1.6, i % 2 ? 0.36 : 0.64, R.z - (i % 2) * 0.1); g.add(d); } });
  // flat bench
  { const bg = new THREE.Group(); bg.position.set(...[SP.GYM.bench[0], 0.16, SP.GYM.bench[1]]); g.add(bg); const bm = maker(bg); bm.add(new RoundedBoxGeometry(1.2, 0.1, 0.32, 3, 0.04), S('#1d1f22', { roughness: 0.55 }), 0, 0.42, 0, bg);
    for (const x of [-0.45, 0.45]) { bm.box(0.06, 0.38, 0.06, steel, x, 0.2, 0, bg); bm.box(0.06, 0.04, 0.5, steel, x, 0.02, 0, bg); } }
  // treadmills facing the windows (south): deck, scrolling belt, side rails, console with a screen and a bottle holder
  const beltTex = canvasTex(64, 256, (gg, w, h) => { gg.fillStyle = '#1a1b1d'; gg.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { gg.fillStyle = 'rgba(80,84,88,0.5)'; gg.fillRect(0, y, w, 2); } }, [1, 4]);
  const belts = [];
  for (const [x, z] of B.treadmills) { const tg = new THREE.Group(); tg.position.set(x, 0.16, z); g.add(tg); const tm = maker(tg);
    tm.box(0.82, 0.18, 1.95, S('#2c2f33', { roughness: 0.5 }), 0, 0.1, 0, tg); const bt = beltTex.clone(); bt.needsUpdate = true; bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1, 4);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.7), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })); belt.rotation.x = -Math.PI / 2; belt.position.y = 0.2; tg.add(belt); belts.push(bt);
    for (const s of [-1, 1]) { tm.box(0.05, 1.1, 0.05, steel, s * 0.38, 0.75, 0.85, tg); tm.box(0.04, 0.04, 0.6, steel, s * 0.38, 1.2, 0.6, tg); }
    tm.box(0.8, 0.32, 0.12, S('#2a2d31'), 0, 1.28, 0.92, tg).rotation.x = -0.5; tm.box(0.42, 0.22, 0.02, M.screen, 0, 1.33, 0.86, tg).rotation.x = -0.5;
    tm.box(0.12, 0.04, 0.1, steel, -0.25, 1.17, 0.78, tg); }
  // yoga mats, a cable machine frame, a plant and a wall clock
  for (const [x, z] of B.mats) { const mat = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.01, 0.62, 2, 0.004), S(['#5d7fa0', '#9a5f8a'][Math.round(z) % 2 ? 0 : 1], { roughness: 0.8 })); mat.position.set(x, 0.17, z); mat.rotation.y = Math.PI / 2; mat.receiveShadow = true; g.add(mat); }
  { const cg = new THREE.Group(); cg.position.set(40.6, 0.16, -20); g.add(cg); const cm = maker(cg); for (const z of [-1, 1]) cm.box(0.1, 2.3, 0.1, steel, 0, 1.15, z, cg); cm.box(0.1, 0.1, 2.1, steel, 0, 2.3, 0, cg); for (const z of [-0.9, 0.9]) cm.box(0.25, 0.6, 0.18, S('#1b1d20'), 0, 0.5, z, cg); }
  // more kit: spin bikes along the windows, a squat rack with plates, kettlebells, a rower, a second bench, a water dispenser
  const black = S('#1d1f22', { roughness: 0.5 }), red = S('#b8432f', { roughness: 0.45, metalness: 0.2 }), chrome = S('#c9cfd3', { metalness: 0.9, roughness: 0.2 });
  for (let i = 0; i < 4; i++) { const bg = new THREE.Group(); bg.position.set(31.4 + i * 1.6, 0.16, -25.2); g.add(bg); const bm = maker(bg);
    bm.box(0.12, 0.08, 1.0, black, 0, 0.04, 0, bg); bm.box(0.08, 0.8, 0.08, black, 0, 0.45, -0.25, bg).rotation.x = 0.35; bm.box(0.08, 0.9, 0.08, black, 0, 0.5, 0.3, bg).rotation.x = -0.25;
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), chrome); fw.rotation.z = Math.PI / 2; fw.position.set(0, 0.42, 0.32); bg.add(fw);
    bm.box(0.2, 0.06, 0.26, black, 0, 0.92, -0.38, bg); bm.box(0.46, 0.04, 0.04, black, 0, 1.08, 0.42, bg); }
  { const rg = new THREE.Group(); rg.position.set(39.5, 0.16, -21.5); g.add(rg); const rm = maker(rg); for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) rm.box(0.08, 2.3, 0.08, red, x, 1.15, z, rg);
    for (const z of [-0.6, 0.6]) rm.box(1.3, 0.08, 0.08, red, 0, 2.3, z, rg); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.1, 10), chrome); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.4, -0.6); rg.add(bar);
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 28), black); p.rotation.z = Math.PI / 2; p.position.set(sx * 0.82, 1.4, -0.6); rg.add(p); }
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 28), black); p.position.set(-0.3 + i * 0.07, 0.25, 0.95); p.rotation.x = Math.PI / 2 - 0.15; rg.add(p); } }
  for (let i = 0; i < 6; i++) { const kb = new THREE.Group(); kb.position.set(24.8 + i * 0.42, 0.16, -26.4); g.add(kb); const s1 = 0.1 + i * 0.012; const ball = new THREE.Mesh(new THREE.SphereGeometry(s1, 18, 12), black); ball.position.y = s1; ball.castShadow = true; kb.add(ball);
    const h = new THREE.Mesh(new THREE.TorusGeometry(s1 * 0.55, 0.014, 8, 16, Math.PI), black); h.position.y = s1 * 1.75; kb.add(h); }
  { const rw = new THREE.Group(); rw.position.set(29, 0.16, -19.5); g.add(rw); const wm = maker(rw); wm.box(0.14, 0.08, 2.4, black, 0, 0.25, 0, rw); wm.box(0.5, 0.6, 0.5, black, 0, 0.4, 1.0, rw); wm.box(0.3, 0.08, 0.36, S('#333'), 0, 0.33, -0.2, rw); }
  { const bg2 = new THREE.Group(); bg2.position.set(36.5, 0.16, -19.8); g.add(bg2); const b2 = maker(bg2); b2.add(new RoundedBoxGeometry(1.2, 0.1, 0.32, 3, 0.04), black, 0, 0.42, 0, bg2); for (const x of [-0.45, 0.45]) b2.box(0.06, 0.38, 0.06, steel, x, 0.2, 0, bg2); }
  { const wd = new THREE.Group(); wd.position.set(24.5, 0.16, -25.6); g.add(wd); const dm = maker(wd); dm.box(0.34, 1.0, 0.34, S('#e9ecee', { roughness: 0.4 }), 0, 0.5, 0, wd); const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 20), new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.05, transparent: true, opacity: 0.5 })); jug.position.y = 1.25; wd.add(jug); }
  // posters with generic words on the side wall
  const poster = (txt, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ map: signTex([[txt, 120, 0.5, '#f2f2ee']], { w: 512, h: 700, bg: '#26313d' }), roughness: 0.7 })); p.position.set(B.x1 - 0.01, 1.8, z); p.rotation.y = -Math.PI / 2; g.add(p); };
  poster('坚持', -18.5); poster('补水', -21.5);
  return { roof: sh.roof, belts, update(t) { belts.forEach((b, i) => { b.offset.y = -(t * (i === 1 ? 1.6 : 1.0)) % 1; }); } };
}

// ---------------------------------------------------------------- vehicles
export function carModel(color) { const g = new THREE.Group(), body = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.1 }), glass = new THREE.MeshPhysicalMaterial({ color: '#1d2a33', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 });
  const b = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.7, 4.4, 4, 0.18), body); b.position.y = 0.62; b.castShadow = true; g.add(b);
  const c = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.58, 2.3, 4, 0.2), glass); c.position.set(0, 1.18, -0.2); c.castShadow = true; g.add(c);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.08, 1.9, 2, 0.04), body); roof.position.set(0, 1.47, -0.25); g.add(roof);
  const tyre = new THREE.MeshStandardMaterial({ color: '#1a1b1c', roughness: 0.85 }), rim = S('#b9bdc0', { metalness: 0.8, roughness: 0.3 });
  for (const sx of [-0.82, 0.82]) for (const z of [-1.35, 1.35]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20), tyre); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.33, z); g.add(w); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12), rim); h.rotation.z = Math.PI / 2; h.position.set(sx * 1.01, 0.33, z); g.add(h); }
  const hl = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4d8', emissiveIntensity: 0.6 }), tl = new THREE.MeshStandardMaterial({ color: '#600', emissive: '#ff2a1a', emissiveIntensity: 0.5 });
  for (const sx of [-0.6, 0.6]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.04), hl); a.position.set(sx, 0.7, 2.2); g.add(a); const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.04), tl); t2.position.set(sx, 0.75, -2.2); g.add(t2); }
  return g; }   // faces +z
export function scooterModel() { const g = new THREE.Group(), m = maker(g), frame = S('#2c3036', { roughness: 0.4, metalness: 0.4 }), tyre = new THREE.MeshStandardMaterial({ color: '#1a1b1c', roughness: 0.85 });
  for (const z of [-0.62, 0.62]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 18), tyre); w.rotation.z = Math.PI / 2; w.position.set(0, 0.26, z); w.castShadow = true; g.add(w); }
  m.box(0.34, 0.12, 1.1, frame, 0, 0.36, 0, g); m.box(0.3, 0.14, 0.62, S('#1c1d1f', { roughness: 0.7 }), 0, 0.66, -0.2, g); m.box(0.3, 0.32, 0.5, frame, 0, 0.5, -0.25, g);
  m.box(0.08, 0.7, 0.08, frame, 0, 0.75, 0.55, g).rotation.x = -0.25; m.box(0.62, 0.04, 0.04, frame, 0, 1.08, 0.48, g);
  m.box(0.46, 0.42, 0.42, S('#e8b625', { roughness: 0.5 }), 0, 0.98, -0.55, g);   // delivery box (no logo)
  return g; }
