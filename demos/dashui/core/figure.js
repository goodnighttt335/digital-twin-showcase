// 数字孪生 · 人物 v2（门店与城市模块用；工厂仍用 core/people.js，保证已录素材可复现）
// 无脸人偶风格，写实比例（约 7.5 头身），单位米，面朝 +z，脚底在 y=0。
// 关节全是 Group：hips → spine → chest → neck → head；chest → 肩 → 肘 → 腕(手) → 四指两节 + 拇指；hips → 髋 → 膝 → 踝 → 鞋。
// 姿势是一个平面字典（见 core/motion.js），applyPose 写入关节；髋高由「较低的那只脚踩地」自动算出，脚永远贴地。
// 手：手掌朝 +z（中立位），四指绕手的 x 轴弯向 +z。握持物的轴线 = 手的 x 轴，位于 GRIP 点（掌心前方）。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, canvasTex } from './materials.js';

// ---------------------------------------------------------------- dimensions (metres, before per-person scale)
export const DIM = { hipY: 0.95, thigh: 0.44, shin: 0.43, ankle: 0.075, upper: 0.285, fore: 0.25, shX: 0.175, hipX: 0.083, shY: 0.165, hipJ: 0.03 };   // hipJ: hip joints sit 3 cm below the pelvis origin
export const GRIP = { y: -0.082, z: 0.036 };   // grip axis point in the hand frame

const SKIN = ['#efcfb1', '#e2b896', '#cf9f7a', '#b98262', '#f3d9c2', '#9c6a4e'];
const HAIR = ['#1b1816', '#2a201a', '#3a2a20', '#4e3a2c', '#141414', '#5a4636'];

// ---------------------------------------------------------------- shared geometry
const GC = new Map();
const G = (k, f) => { if (!GC.has(k)) GC.set(k, f()); return GC.get(k); };
const lathe = (pts, seg = 28, phiStart = 0, phiLen = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLen);
const hang = (r1, r2, len, seg = 20) => { const g = new THREE.CylinderGeometry(r2, r1, len, seg, 1); g.translate(0, -len / 2, 0); return g; };   // hangs down from its pivot
const limb = (pts, seg = 22) => lathe(pts.slice().reverse(), seg);   // pts top→bottom [radius, y<=0]; lathe wants bottom→top for outward normals
const sph = (r, sx = 1, sy = 1, sz = 1, seg = 24) => { const g = new THREE.SphereGeometry(r, seg, Math.max(10, seg * 0.7 | 0)); g.scale(sx, sy, sz); return g; };

// fabric: faint weave so large cloth areas are not flat plastic
let _weave; const weave = () => _weave || (_weave = (() => { const r = rng(17); const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`; g.fillRect(0, y, w, 1); }
  for (let i = 0; i < 3000; i++) { const v = 100 + r() * 60; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(r() * w, r() * h, 1.5, 1.5); } }, [6, 6]); t.colorSpace = THREE.NoColorSpace; return t; })());
const cloth = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.88, roughnessMap: weave(), metalness: 0 }, o));
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0 }, o));

// ---------------------------------------------------------------- outfits per role (colours vary by seed)
// top: shirt | polo | tee | tank | jersey | cardigan | jacket | work ; bottom: trousers | shorts | skirt | track
export const ROLES = {
  office:  { label: '上班族', top: 'shirt', tops: ['#f4f4f1', '#d9e6f2', '#eef0f2'], bottom: 'trousers', bottoms: ['#2b3140', '#3a3f47', '#4a4f58'], shoe: 'leather', hair: ['short', 'side', 'bob'], tie: true, badge: true },
  teacher: { label: '老师', top: 'cardigan', tops: ['#8a6f5a', '#5f6f7d', '#9a8c72'], inner: '#f1efe9', bottom: 'trousers', bottoms: ['#3d3a36', '#2f3644'], shoe: 'leather', hair: ['bob', 'bun', 'side'], glasses: true, badge: true },
  runner:  { label: '运动员', top: 'tank', tops: ['#d8432e', '#1f5fa8', '#f0f0ec'], bottom: 'shorts', bottoms: ['#1d1f24', '#283a5c'], shoe: 'spike', hair: ['buzz', 'short', 'ponytail'], bib: true, headband: true },
  baller:  { label: '打篮球的人', top: 'jersey', tops: ['#e9b53a', '#2f6db3', '#f2f2ef', '#c8372b'], bottom: 'shorts', long: true, bottoms: null, shoe: 'sneaker', hair: ['buzz', 'short'], number: true },
  worker:  { label: '建筑工人', top: 'work', tops: ['#4d5a68', '#6b6f73'], bottom: 'trousers', bottoms: ['#3b4552', '#4f4a42'], shoe: 'boot', hat: 'hardhat', vest: true, hair: ['buzz'] },
  rider:   { label: '外卖骑手', top: 'jacket', tops: ['#e8b625', '#2c7fd0'], bottom: 'trousers', bottoms: ['#2a2d33'], shoe: 'sneaker', hat: 'helmet', hair: ['short'] },
  gym:     { label: '健身的人', top: 'tank', tops: ['#2b2e33', '#5b6470', '#e6e3dc'], bottom: 'shorts', bottoms: ['#1c1e22', '#3a3f48'], shoe: 'sneaker', hair: ['buzz', 'short', 'ponytail'], towel: true },
  clerk:   { label: '店员', top: 'polo', tops: ['#2f7d6b', '#c4452f'], bottom: 'trousers', bottoms: ['#24272d'], shoe: 'sneaker', hair: ['bun', 'short', 'ponytail'], apron: true, badge: true },
  student: { label: '学生', top: 'track', tops: ['#2e5fa6', '#f0f0ee'], bottom: 'track', bottoms: ['#2e5fa6'], shoe: 'sneaker', hair: ['short', 'ponytail', 'bob'], backpack: true, scale: 0.9 },
  elder:   { label: '老人', top: 'cardigan', tops: ['#7d6e5c', '#5d6a5b'], inner: '#e7e2d6', bottom: 'trousers', bottoms: ['#4a4741', '#555a60'], shoe: 'sneaker', hair: ['short'], hairCol: ['#c9c4bb', '#a9a49c'], hat: 'cap', scale: 0.96 },
};

// number / stripe textures
const numTex = (n, bg, fg) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '900 150px Bahnschrift, "Microsoft YaHei"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 8); });
const bibTex = (n) => canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; g.font = '900 110px Bahnschrift, "Microsoft YaHei"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 6);
  g.fillStyle = '#c8372b'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18); for (const x of [14, w - 14]) for (const y of [30, h - 30]) { g.fillStyle = '#9a9a96'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
let _vest; const vestTex = () => _vest || (_vest = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ef6c1f'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9dcdc'; g.fillRect(0, h * 0.30, w, h * 0.09); g.fillRect(0, h * 0.58, w, h * 0.09); }));

// ---------------------------------------------------------------- figure
export function makeFigure(M, role = 'office', opt = {}) {
  const R0 = ROLES[role] || ROLES.office, r = rng(opt.seed ?? 1), pick = a => a[Math.floor(r() * a.length)];
  const hi = opt.detail ?? true, seg = hi ? 28 : 14, cast = opt.shadow ?? true;
  const skin = mat(opt.skin ?? pick(SKIN), { roughness: 0.6 });
  const topC = opt.top ?? pick(R0.tops), botC = opt.bottom ?? (R0.bottoms ? pick(R0.bottoms) : topC);
  const mTop = cloth(topC), mBot = cloth(botC), mHair = mat(opt.hairColor ?? pick(R0.hairCol || HAIR), { roughness: 0.75 });
  const hairStyle = opt.hair ?? pick(R0.hair);
  const sleeve = { shirt: 'long', polo: 'short', tee: 'short', tank: 'none', jersey: 'none', cardigan: 'long', jacket: 'long', work: 'long', track: 'long' }[R0.top];
  const legStyle = R0.bottom === 'shorts' ? (R0.long ? 'long-shorts' : 'shorts') : 'long';
  const all = [];
  const add = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); all.push(o); return o; };
  const J = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const root = new THREE.Group(); root.scale.setScalar((opt.scale ?? R0.scale ?? 1) * (0.95 + r() * 0.08));
  const hips = J(root, 0, DIM.hipY, 0), spine = J(hips, 0, 0.1, 0), chest = J(spine, 0, 0.22, 0), neck = J(chest, 0, 0.205, 0), head = J(neck, 0, 0.05, 0);

  // ---- torso (pelvis / abdomen / chest are separate so the spine can bend)
  const zs = 0.68;
  add(G('pelvis', () => { const g = lathe([[0.001, -0.11], [0.09, -0.105], [0.138, -0.07], [0.15, -0.01], [0.143, 0.06], [0.137, 0.11]], seg); g.scale(1, 1, 0.74); return g; }), mBot, hips);
  const topMat = R0.top === 'cardigan' ? cloth(R0.inner) : mTop;
  add(G('abd', () => { const g = lathe([[0.137, -0.02], [0.131, 0.06], [0.134, 0.14], [0.145, 0.24]], seg); g.scale(1, 1, zs); return g; }), topMat, spine);
  add(G('chest', () => { const g = lathe([[0.145, -0.03], [0.154, 0.04], [0.162, 0.1], [0.164, 0.14], [0.157, 0.17], [0.136, 0.193], [0.1, 0.211], [0.062, 0.222], [0.05, 0.224]], seg); g.scale(1, 1, zs); return g; }), topMat, chest);
  if (R0.top === 'cardigan' || R0.top === 'jacket' || R0.top === 'work') {   // open cardigan / jacket shell over the inner layer
    const front = R0.top === 'cardigan' ? 0.42 : 0.0;
    add(G('shellC' + front, () => { const g = lathe([[0.153, -0.03], [0.162, 0.04], [0.17, 0.1], [0.172, 0.14], [0.165, 0.17], [0.143, 0.195], [0.104, 0.214], [0.07, 0.224]], seg, front / 2, Math.PI * 2 - front); g.scale(1, 1, zs); return g; }), mTop, chest);
    add(G('shellA' + front, () => { const g = lathe([[0.15, -0.11], [0.14, 0.06], [0.143, 0.14], [0.153, 0.25]], seg, front / 2, Math.PI * 2 - front); g.scale(1, 1, zs); return g; }), mTop, spine);
  }
  if (R0.top === 'shirt' || R0.top === 'polo') add(G('collar', () => { const g = new THREE.TorusGeometry(0.06, 0.012, 8, 24); g.rotateX(Math.PI / 2 - 0.25); g.scale(1, 1, 0.9); return g; }), topMat, chest, 0, 0.215, 0.006);
  if (R0.tie) { const tie = mat(pick(['#7a2430', '#2c3e66', '#3b3b3b']), { roughness: 0.5 });
    const t = add(G('tie', () => { const s = new THREE.Shape(); s.moveTo(-0.018, 0); s.lineTo(0.018, 0); s.lineTo(0.03, -0.3); s.lineTo(0, -0.34); s.lineTo(-0.03, -0.3); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }); return g; }), tie, chest, 0, 0.205, 0.088);
    t.rotation.x = -0.2; add(G('knot', () => { const g = new THREE.CylinderGeometry(0.017, 0.011, 0.024, 10); g.scale(1, 1, 0.6); return g; }), tie, chest, 0, 0.198, 0.09).rotation.x = -0.3; }
  if (R0.vest) { const vm = new THREE.MeshStandardMaterial({ map: vestTex(), roughness: 0.6 });
    add(G('vestC', () => { const g = lathe([[0.156, -0.03], [0.165, 0.04], [0.173, 0.1], [0.175, 0.14], [0.168, 0.17], [0.146, 0.195]], seg); g.scale(1, 1, zs + 0.02); return g; }), vm, chest);
    add(G('vestA', () => { const g = lathe([[0.152, -0.11], [0.142, 0.06], [0.146, 0.14], [0.155, 0.24]], seg); g.scale(1, 1, zs + 0.02); return g; }), vm, spine); }
  if (R0.apron) { const am = cloth('#2a2d31');
    add(G('apron', () => { const g = new THREE.CylinderGeometry(0.15, 0.16, 0.5, seg, 1, true, -0.95, 1.9); g.scale(1, 1, 0.74); return g; }), am, spine, 0, 0.05, 0); }
  if (R0.bib || R0.number) {   // number on the chest: a patch that follows the torso curvature
    const n = opt.number ?? (1 + Math.floor(r() * 98));
    const tex = R0.bib ? bibTex(n) : numTex(n, topC, ['#f2f2ef', '#e9b53a'].includes(topC) ? '#1d1f24' : '#f4f4f1');
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    add(G('bib' + (R0.bib ? 1 : 0), () => { const ph = R0.bib ? 0.55 : 0.8; const g = lathe([[0.148, 0.0], [0.156, 0.05], [0.163, 0.11]], 16, -ph / 2, ph); g.scale(1.012, 1, zs * 1.03); return g; }), m, chest, 0, R0.bib ? -0.01 : 0.0, 0); }
  if (R0.badge) {   // ID card clipped to the left chest
    add(G('card', () => new RoundedBoxGeometry(0.05, 0.072, 0.004, 2, 0.004)), mat('#f4f4f0', { roughness: 0.4 }), chest, 0.075, 0.09, 0.1).rotation.set(-0.15, 0.25, 0);
    add(G('clip', () => new THREE.BoxGeometry(0.014, 0.012, 0.006)), mat('#9aa0a6', { roughness: 0.3, metalness: 0.7 }), chest, 0.075, 0.13, 0.098).rotation.set(-0.15, 0.25, 0); }
  if (R0.backpack) { const bm = cloth(pick(['#c8372b', '#2b2f36', '#3f6e4f']));
    add(G('pack', () => new RoundedBoxGeometry(0.28, 0.34, 0.13, 4, 0.04)), bm, chest, 0, 0.0, -0.17); }

  // ---- neck & head (faceless: smooth skull, chin, nose bump, ears)
  add(G('neck', () => hang(0.052, 0.048, 0.085, 18).translate(0, 0.07, 0)), skin, neck);
  add(G('skull', () => { const g = lathe([[0.001, 0.0], [0.03, 0.004], [0.058, 0.022], [0.078, 0.055], [0.093, 0.1], [0.101, 0.145], [0.099, 0.185], [0.086, 0.215], [0.058, 0.236], [0.001, 0.245]], seg); g.scale(0.86, 1, 0.98); g.translate(0, 0.0, 0.0); return g; }), skin, head);
  add(G('nose', () => sph(0.016, 0.75, 1.25, 1, 12)), skin, head, 0, 0.11, 0.094);
  // minimal face (designer-toy style): eyes, brows, a mouth line — enough to read which way the head points, even when it tips back to drink
  { const eyeM = mat('#1e1b19', { roughness: 0.35 }), browM = mat(opt.hairColor ?? '#2b211b', { roughness: 0.7 }), lipM = mat('#9a5a4a', { roughness: 0.6 });
    for (const sx of [-1, 1]) { const e = add(G('eye', () => sph(0.0105, 0.85, 1.15, 0.45, 12)), eyeM, head, sx * 0.031, 0.13, 0.092); e.castShadow = false;
      const b = add(G('brow', () => { const g = new THREE.CapsuleGeometry(0.0042, 0.02, 4, 8); g.rotateZ(Math.PI / 2); return g; }), browM, head, sx * 0.032, 0.152, 0.089); b.rotation.set(-0.15, 0, sx * -0.1); b.castShadow = false; }
    const m = add(G('mouth', () => { const g = new THREE.CapsuleGeometry(0.0032, 0.02, 4, 8); g.rotateZ(Math.PI / 2); return g; }), lipM, head, 0, 0.074, 0.088); m.rotation.x = -0.25; m.castShadow = false; }
  for (const s of [-1, 1]) add(G('ear', () => sph(0.021, 0.45, 1, 0.8, 12)), skin, head, s * 0.083, 0.125, -0.005);
  const hair = (k) => {
    const shell = (off, cut) => { const g = lathe([[0.101 + off, cut], [0.101 + off, 0.145], [0.099 + off, 0.185], [0.086 + off, 0.215], [0.058 + off * 0.8, 0.236 + off * 0.6], [0.001, 0.245 + off]], seg);
      g.scale(0.86 + off, 1, 0.98 + off * 0.5); g.translate(0, -0.165, 0); g.rotateX(-0.42); g.translate(0, 0.165, -0.004); return g; };
    if (k === 'buzz') add(G('hBuzz', () => shell(0.004, 0.125)), mHair, head);
    else add(G('hTop', () => shell(0.009, 0.115)), mHair, head);
    if (k === 'side') add(G('hSide', () => { const g = sph(0.05, 1.4, 0.55, 1.1, 16); g.translate(0.035, 0.225, 0.025); return g; }), mHair, head);
    if (k === 'bob') add(G('hBob', () => { const g = new THREE.CylinderGeometry(0.106, 0.112, 0.15, seg, 1, true, Math.PI * 0.62, Math.PI * 0.76); g.scale(0.9, 1, 1.0); g.translate(0, 0.1, -0.01); return g; }), mHair, head);
    if (k === 'bun') add(G('hBun', () => sph(0.045, 1, 0.9, 1, 16)), mHair, head, 0, 0.215, -0.09);
    if (k === 'ponytail') { add(G('hTieB', () => sph(0.03, 1, 1, 1, 12)), mHair, head, 0, 0.18, -0.1); const t = add(G('hTail', () => { const g = new THREE.CapsuleGeometry(0.026, 0.12, 6, 12); g.translate(0, -0.07, 0); return g; }), mHair, head, 0, 0.18, -0.11); t.rotation.x = 0.35; }
  };
  hair(hairStyle);
  const hat = opt.hat ?? R0.hat;
  if (hat === 'hardhat') { const hm = mat(opt.hatColor ?? pick(['#f0c419', '#f5f5f2', '#e8742a']), { roughness: 0.35 });
    add(G('hhDome', () => { const g = new THREE.SphereGeometry(0.118, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.5); g.scale(0.92, 0.9, 1.02); g.translate(0, 0.16, 0); return g; }), hm, head);
    add(G('hhBrim', () => { const g = new THREE.CylinderGeometry(0.122, 0.128, 0.01, seg); g.scale(0.96, 1, 1.1); g.translate(0, 0.165, 0.01); return g; }), hm, head);
    add(G('hhRidge', () => { const g = new THREE.BoxGeometry(0.03, 0.02, 0.22); g.translate(0, 0.265, 0); return g; }), hm, head); }
  if (hat === 'helmet') { const hm = mat(opt.hatColor ?? topC, { roughness: 0.3 });
    add(G('hlDome', () => { const g = new THREE.SphereGeometry(0.122, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.55); g.scale(0.92, 0.95, 1.1); g.translate(0, 0.15, -0.01); return g; }), hm, head);
    add(G('hlVisor', () => { const g = new THREE.SphereGeometry(0.128, seg, 10, -0.9, 1.8, Math.PI * 0.5, Math.PI * 0.12); g.scale(0.92, 1, 1.1); g.translate(0, 0.15, -0.01); return g; }), mat('#30353b', { roughness: 0.15, metalness: 0.4 }), head); }
  if (hat === 'cap') { const hm = cloth(pick(['#5a5a55', '#2f3d4f']));
    add(G('capD', () => { const g = new THREE.SphereGeometry(0.108, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.48); g.scale(0.9, 0.86, 1.0); g.translate(0, 0.152, -0.005); return g; }), hm, head);
    add(G('capB', () => { const g = new THREE.CylinderGeometry(0.075, 0.075, 0.01, 18, 1, false, -Math.PI / 2, Math.PI); g.scale(1, 1, 0.95); g.translate(0, 0.157, 0.09); return g; }), hm, head).rotation.x = 0.08; }
  if (R0.headband) add(G('band', () => { const g = new THREE.TorusGeometry(0.1, 0.012, 8, 32); g.rotateX(Math.PI / 2 - 0.15); g.scale(0.88, 1, 1.0); return g; }), mat('#f4f4f0', { roughness: 0.8 }), head, 0, 0.165, 0.0);
  if (R0.glasses || opt.glasses) { const gm = mat('#222', { roughness: 0.3, metalness: 0.5 });
    for (const s of [-1, 1]) add(G('lens', () => new THREE.TorusGeometry(0.02, 0.0028, 6, 20)), gm, head, s * 0.032, 0.13, 0.104);
    add(G('bridge', () => new THREE.BoxGeometry(0.022, 0.003, 0.003)), gm, head, 0, 0.133, 0.106);
    for (const s of [-1, 1]) add(G('temple', () => new THREE.BoxGeometry(0.003, 0.003, 0.09)), gm, head, s * 0.056, 0.132, 0.06); }

  // ---- arms
  const armMat = sleeve === 'long' ? (R0.top === 'cardigan' ? mTop : topMat) : skin;
  const arm = (s) => {
    const sh = J(chest, s * DIM.shX, DIM.shY, 0);
    add(G('shCap', () => { const g = sph(0.06, 1.0, 0.95, 1.0, seg); g.translate(-0.008 * s, -0.01, 0); return g; }), sleeve === 'none' ? skin : (R0.top === 'cardigan' ? mTop : topMat), sh);
    add(G('upper', () => limb([[0.057, 0], [0.056, -0.05], [0.052, -0.13], [0.046, -0.23], [0.044, -DIM.upper]], seg)), armMat, sh);
    if (sleeve === 'short') add(G('sleeveS', () => limb([[0.064, 0.01], [0.063, -0.05], [0.06, -0.14], [0.058, -0.15]], seg)), topMat, sh);
    const el = J(sh, 0, -DIM.upper, 0);
    add(G('elbow', () => sph(0.044, 1, 1, 1, seg)), armMat, el);
    const fa = J(el, 0, 0, 0);   // forearm twist (pronation/supination) lives below the hinge, so it turns the hand without swinging the forearm
    add(G('fore', () => limb([[0.044, 0], [0.046, -0.04], [0.042, -0.12], [0.034, -0.21], [0.03, -DIM.fore]], seg)), sleeve === 'long' ? armMat : skin, fa);
    if (sleeve === 'long') add(G('cuff', () => hang(0.04, 0.039, 0.03, seg).translate(0, -DIM.fore + 0.03, 0)), armMat, fa);
    const wr = J(fa, 0, -DIM.fore, 0);
    // hand: palm + 4 fingers (2 joints each) + 2-joint thumb on the radial side
    add(G('palm', () => { const g = new RoundedBoxGeometry(0.074, 0.088, 0.03, 3, 0.012); g.translate(0, -0.05, 0.002); return g; }), skin, wr);
    const fingers = [];
    for (let f = 0; f < 4; f++) { const len = [0.044, 0.05, 0.047, 0.037][f], fx = (0.026 - f * 0.0173) * -s;
      const k1 = J(wr, fx, -0.094, 0.002); add(G('ph1' + f, () => { const g = new THREE.CapsuleGeometry(0.0088, len * 0.55, 4, 10); g.translate(0, -len * 0.28, 0); return g; }), skin, k1);
      const k2 = J(k1, 0, -len * 0.58, 0); add(G('ph2' + f, () => { const g = new THREE.CapsuleGeometry(0.008, len * 0.42, 4, 10); g.translate(0, -len * 0.22, 0); return g; }), skin, k2);
      fingers.push([k1, k2]); }
    const t1 = J(wr, s * 0.034, -0.03, 0.012); add(G('th1', () => { const g = new THREE.CapsuleGeometry(0.0115, 0.03, 4, 10); g.translate(0, -0.02, 0); return g; }), skin, t1);
    const t2 = J(t1, 0, -0.04, 0); add(G('th2', () => { const g = new THREE.CapsuleGeometry(0.0098, 0.024, 4, 10); g.translate(0, -0.016, 0); return g; }), skin, t2);
    const grip = J(wr, 0, GRIP.y, GRIP.z);   // props attach here; their long axis along local x
    return { sh, el, fa, wr, fingers, thumb: [t1, t2], grip, s };
  };
  const L = arm(1), Rr = arm(-1);

  // ---- legs
  const shoeKind = R0.shoe;
  const shoeM = { leather: mat('#2a2421', { roughness: 0.32 }), sneaker: mat(pick(['#f2f2ef', '#e6e6e2', '#2a2c30']), { roughness: 0.6 }), spike: mat(pick(['#e8742a', '#3b8fd6', '#f0f0ec']), { roughness: 0.4 }), boot: mat('#5a4632', { roughness: 0.7 }) }[shoeKind];
  const sole = mat(shoeKind === 'leather' ? '#1a1615' : '#d9d6cf', { roughness: 0.8 });
  const leg = (s) => {
    const hp = J(hips, s * DIM.hipX, -0.03, 0);
    const longLeg = legStyle === 'long';
    add(G('thigh', () => limb([[0.04, 0.1], [0.075, 0.06], [0.085, 0.0], [0.085, -0.05], [0.078, -0.18], [0.066, -0.36], [0.059, -DIM.thigh]], seg)), longLeg ? mBot : skin, hp);
    if (legStyle === 'shorts') add(G('shorts', () => limb([[0.05, 0.1], [0.08, 0.06], [0.09, 0.0], [0.09, -0.06], [0.087, -0.16], [0.086, -0.2], [0.081, -0.205]], seg)), mBot, hp);
    if (legStyle === 'long-shorts') add(G('shortsL', () => limb([[0.05, 0.1], [0.085, 0.06], [0.095, 0.0], [0.095, -0.08], [0.09, -0.24], [0.085, -0.36], [0.08, -0.365]], seg)), mBot, hp);
    const kn = J(hp, 0, -DIM.thigh, 0);
    add(G('knee', () => sph(0.059, 1, 1, 1, seg)), longLeg ? mBot : skin, kn);
    add(G('shin', () => limb([[0.059, 0], [0.062, -0.07], [0.058, -0.15], [0.044, -0.3], [0.037, -DIM.shin]], seg)), longLeg ? mBot : skin, kn);
    if (shoeKind === 'boot') add(G('bootTop', () => hang(0.056, 0.05, 0.14, seg).translate(0, -DIM.shin + 0.14, 0)), shoeM, kn);
    if (R0.top === 'tank' && R0.bib) add(G('sock', () => hang(0.046, 0.044, 0.06, seg).translate(0, -DIM.shin + 0.06, 0)), mat('#f2f2ef', { roughness: 0.9 }), kn);
    const an = J(kn, 0, -DIM.shin, 0);
    add(G('shoe' + shoeKind, () => { const len = shoeKind === 'boot' ? 0.27 : 0.26, h = shoeKind === 'leather' ? 0.065 : 0.075; const g = new RoundedBoxGeometry(0.095, h, len, 4, 0.03); g.translate(0, -DIM.ankle + h / 2 + 0.012, 0.055); return g; }), shoeM, an);
    add(G('sole', () => { const g = new RoundedBoxGeometry(0.1, 0.016, 0.27, 2, 0.007); g.translate(0, -DIM.ankle + 0.008, 0.055); return g; }), sole, an);
    return { hp, kn, an };
  };
  const LL = leg(1), RL = leg(-1);

  if (R0.towel && opt.towel !== false) { const tw = cloth('#f1efe9');   // towel draped over the left shoulder
    const t = add(G('towel', () => { const g = new THREE.CylinderGeometry(0.085, 0.085, 0.13, 16, 1, true, -Math.PI * 0.55, Math.PI * 1.1); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); return g; }), tw, chest, 0.12, 0.18, 0.0); t.rotation.y = 0.3; }

  const F = { root, hips, spine, chest, neck, head, L, R: Rr, LL, RL, role, label: R0.label, meshes: all, scale: root.scale.x, props: {} };
  F.attach = (side, obj, { along = 0, spin = 0 } = {}) => { const g = (side === 'L' ? L : Rr).grip; obj.position.set(side === 'L' ? along : -along, 0, 0); obj.rotation.set(0, side === 'L' ? 0 : Math.PI, 0); obj.rotateX(spin); g.add(obj); F.props[side] = obj; return obj; };   // prop +x (bottle cap) always on the thumb side
  F.release = (side) => { const o = F.props[side]; if (o && o.parent) o.parent.remove(o); F.props[side] = null; return o; };
  return F;
}

// ---------------------------------------------------------------- pose application
// pose keys (radians): hipY? (override), pelvisX, pelvisY, pelvisZ, spineX, spineY, spineZ, chestX, chestY, neckX, neckY, headX, headY, headZ,
// per side S in L|R: S_shX (−fwd), S_shZ (abduction, +out), S_shY (twist), S_elX (−bend), S_elY (forearm twist, +supinate), S_wrX (flex), S_wrZ, S_grip (0..1), S_thumb (0..1)
// per leg S in L|R: S_hpX (−fwd), S_hpZ (+out), S_hpY, S_knX (+bend), S_anX (+toe down)
export const REST = { pelvisX: 0, pelvisY: 0, pelvisZ: 0, spineX: 0, spineY: 0, spineZ: 0, chestX: 0, chestY: 0, neckX: 0, neckY: 0, headX: 0, headY: 0, headZ: 0,
  L_shX: 0.04, L_shZ: 0.1, L_shY: 0, L_elX: -0.15, L_elY: 1.25, L_wrX: 0.05, L_wrZ: 0, L_grip: 0.35, L_thumb: 0.3,
  R_shX: 0.04, R_shZ: 0.1, R_shY: 0, R_elX: -0.15, R_elY: 1.25, R_wrX: 0.05, R_wrZ: 0, R_grip: 0.35, R_thumb: 0.3,
  L_hpX: 0, L_hpZ: 0.02, L_hpY: 0, L_knX: 0.03, L_anX: 0, R_hpX: 0, R_hpZ: 0.02, R_hpY: 0, R_knX: 0.03, R_anX: 0 };
export const mixPose = (a, b, k) => { const o = {}; for (const key in a) o[key] = a[key] + ((b[key] ?? a[key]) - a[key]) * k; for (const key in b) if (!(key in a)) o[key] = b[key]; return o; };
export const pose = (over = {}) => Object.assign({}, REST, over);

// height of the hip joint above the foot sole for one leg (pelvis upright)
// lowest point of the shoe below the hip joint (pelvis upright): thigh + shin, then the sole — heel (z −0.08) or toe (z +0.19), whichever is lower
export const legDrop = (hp, kn, an = 0) => { const F = hp + kn + an, sole = (zf) => DIM.ankle * Math.cos(F) + zf * Math.sin(F);
  return DIM.thigh * Math.cos(hp) + DIM.shin * Math.cos(hp + kn) + Math.max(sole(-0.08), sole(0.19)) + 0.004; };

export function applyPose(F, p) {
  const P = Object.assign({}, REST, p);
  F.hips.rotation.set(P.pelvisX, P.pelvisY, P.pelvisZ);
  F.spine.rotation.set(P.spineX, P.spineY, P.spineZ); F.chest.rotation.set(P.chestX, P.chestY, 0);
  F.neck.rotation.set(P.neckX, P.neckY, 0); F.head.rotation.set(P.headX, P.headY, P.headZ);
  for (const [S, A] of [['L', F.L], ['R', F.R]]) { const s = A.s;
    A.sh.rotation.set(P[S + '_shX'], s * P[S + '_shY'], s * P[S + '_shZ'], 'ZXY');
    A.el.rotation.set(P[S + '_elX'], 0, 0); A.fa.rotation.set(0, -s * P[S + '_elY'], 0);
    A.wr.rotation.set(P[S + '_wrX'], 0, s * P[S + '_wrZ']);
    const g = P[S + '_grip'], th = P[S + '_thumb'];
    A.fingers.forEach(([k1, k2], i) => { k1.rotation.x = -(0.15 + 1.25 * g) * (1 + i * 0.04); k2.rotation.x = -(0.2 + 1.35 * g); });
    A.thumb[0].rotation.set(-0.35 - 0.45 * th, 0, s * (0.75 - 0.35 * th)); A.thumb[1].rotation.x = -0.2 - 0.9 * th; }
  for (const [S, A] of [['L', F.LL], ['R', F.RL]]) { const s = S === 'L' ? 1 : -1;
    A.hp.rotation.set(P[S + '_hpX'], s * P[S + '_hpY'], s * P[S + '_hpZ']); A.kn.rotation.x = P[S + '_knX']; A.an.rotation.x = P[S + '_anX']; }
  // keep the lower foot on the ground (pelvis tilt ignored: small in all poses)
  const dl = legDrop(P.L_hpX + P.pelvisX, P.L_knX, P.L_anX) * Math.cos(P.L_hpZ) + DIM.hipJ, dr = legDrop(P.R_hpX + P.pelvisX, P.R_knX, P.R_anX) * Math.cos(P.R_hpZ) + DIM.hipJ;
  F.hips.position.y = P.hipY ?? Math.max(dl, dr);
  if (P.ik) { F.root.updateMatrixWorld(true); for (const S of ['L', 'R']) if (P.ik[S]) reachHand(F, S, P.ik[S]); }
}

// ---------------------------------------------------------------- arm IK
// ik = { at: 'chest'|'head'|'hips'|'root', pos: [x,y,z] grip point, axis: [x,y,z] direction the held object's +x (bottle cap) points,
//        palm: [x,y,z] rough palm normal, pole?: [x,y,z] where the elbow should point } — all in the 'at' bone's local frame (unscaled metres)
const _v = () => new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
function ikTarget(F, spec) {   // spec → world-space grip point, object axis, palm normal; plus the pole in chest space
  if (spec.blend) { const [a, b, k] = spec.blend, A = ikTarget(F, a), B = ikTarget(F, b);
    return { gp: A.gp.lerp(B.gp, k), ax: A.ax.lerp(B.ax, k).normalize(), pa: A.pa.lerp(B.pa, k).normalize(), pole: A.pole.lerp(B.pole, k).normalize() }; }
  const bone = { chest: F.chest, head: F.head, hips: F.hips, root: F.root }[spec.at || 'chest']; bone.updateMatrixWorld(true);
  const bq = bone.getWorldQuaternion(new THREE.Quaternion());
  return { gp: new THREE.Vector3(...spec.pos).applyMatrix4(bone.matrixWorld), ax: new THREE.Vector3(...spec.axis).normalize().applyQuaternion(bq),
    pa: new THREE.Vector3(...(spec.palm || [0, 0, 1])).normalize().applyQuaternion(bq), pole: new THREE.Vector3(...(spec.pole || [0, -0.5, -1])).normalize() };
}
function reachHand(F, S, ik) {
  const A = F[S], s = A.s, tg = ikTarget(F, ik), gp = tg.gp, ax = tg.ax, pa = tg.pa;
  // hand basis: x = grip axis (cap toward the thumb: +x on the left hand, −x on the right), z = palm normal ⟂ x, y = z × x
  const hx = ax.clone().multiplyScalar(s > 0 ? 1 : -1), hz = pa.clone().sub(hx.clone().multiplyScalar(pa.dot(hx))).normalize(), hy = hz.clone().cross(hx).normalize();
  const handQ = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(hx, hy, hz));
  // wrist position = grip point minus the grip offset (in hand frame), all in chest-local space
  const sc = F.root.scale.x;
  const wristW = gp.clone().sub(new THREE.Vector3(0, GRIP.y, GRIP.z).multiplyScalar(sc).applyQuaternion(handQ));
  const chestInv = new THREE.Matrix4().copy(F.chest.matrixWorld).invert();
  const T = wristW.applyMatrix4(chestInv), Sp = A.sh.position.clone();
  const a = DIM.upper, b = DIM.fore; let D = T.clone().sub(Sp); let d = D.length();
  d = Math.min(Math.max(d, Math.abs(a - b) + 1e-3), a + b - 1e-3); const dir = D.normalize();
  const pole = tg.pole;
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  let perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))); if (perp.lengthSq() < 1e-6) perp = new THREE.Vector3(0, -1, 0); perp.normalize();
  const E = Sp.clone().add(dir.clone().multiplyScalar(x)).add(perp.clone().multiplyScalar(h)), Tc = Sp.clone().add(dir.clone().multiplyScalar(d));
  const u = E.clone().sub(Sp).normalize(), f = Tc.clone().sub(E).normalize();
  // shoulder frame: arm along −y, forearm bends toward +z
  const yA = u.clone().negate(); let zA = f.clone().sub(u.clone().multiplyScalar(f.dot(u)));
  if (zA.lengthSq() < 1e-6) zA = perp.clone().negate(); zA.normalize(); const xA = yA.clone().cross(zA).normalize();
  A.sh.quaternion.setFromRotationMatrix(_m.makeBasis(xA, yA, zA));
  A.el.rotation.set(-Math.acos(Math.min(1, Math.max(-1, u.dot(f)))), 0, 0);
  // forearm twist + wrist: whatever rotation is left between the forearm frame and the target hand frame
  A.fa.quaternion.identity(); A.wr.quaternion.identity(); F.root.updateMatrixWorld(true);
  const faQ = A.fa.getWorldQuaternion(new THREE.Quaternion());
  const loc = faQ.clone().invert().multiply(handQ);   // = twist(y) * swing
  const tw = new THREE.Quaternion(0, loc.y, 0, loc.w).normalize(), sw = tw.clone().invert().multiply(loc);
  A.fa.quaternion.copy(tw); A.wr.quaternion.copy(sw);
}
export { reachHand };

// ---------------------------------------------------------------- props
// 1.5 L bottle whose long axis lies along local x (as held), centre at origin; level 0..1, cap on/off, droplets for close-ups
export function bottleProp(M, { level = 1, cap = true, drops = false, seg = 28 } = {}) {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.rotation.z = -Math.PI / 2; g.add(inner);   // y-up bottle turned so +y → +x
  const prof = [[0.001, 0], [0.04, 0.002], [0.045, 0.012], [0.045, 0.2], [0.04, 0.235], [0.022, 0.275], [0.0135, 0.29], [0.0135, 0.305]];
  const off = -0.15;   // grip at the upper body of the bottle
  const body = new THREE.Mesh(lathe(prof, seg), M.pet); body.position.y = off; body.renderOrder = 2; inner.add(body);
  const water = new THREE.Mesh(lathe([[0.001, 0.004], [0.043, 0.006], [0.043, 1]], seg), M.water); water.position.y = off; water.renderOrder = 1; inner.add(water);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.017, seg), M.blue); capM.position.y = off + 0.307; capM.castShadow = true; inner.add(capM);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0148, 0.0018, 6, seg), M.blue); ring.rotation.x = Math.PI / 2; ring.position.y = off + 0.293; inner.add(ring);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0458, 0.0458, 0.06, seg, 1, true), M.label); label.position.y = off + 0.13; inner.add(label);
  if (drops) { const dm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.55, clearcoat: 1 }), r = rng(5);
    const dg = sph(0.0026, 1, 1.25, 0.55, 8); for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, y = 0.02 + r() * 0.19, d = new THREE.Mesh(dg, dm);
      d.position.set(Math.sin(a) * 0.0458, off + y, Math.cos(a) * 0.0458); d.lookAt(Math.sin(a) * 2, off + y, Math.cos(a) * 2); d.scale.setScalar(0.6 + r() * 0.9); inner.add(d); } }
  const B = { obj: g, setLevel: k => { const h = 0.004 + 0.228 * Math.max(0, Math.min(1, k)); water.scale.y = 1; water.geometry.dispose?.(); water.geometry = lathe(h > 0.2 ? [[0.001, 0.004], [0.043, 0.006], [0.043, 0.2], [0.043 - (h - 0.2) * 0.17, h], [0.001, h]] : [[0.001, 0.004], [0.043, 0.006], [0.043, h], [0.001, h]], seg); water.visible = k > 0.002; },
    setCap: on => { capM.visible = on; }, cap: capM };
  B.setLevel(level); B.setCap(cap); g.userData.bottle = B; return B;
}
export const capProp = (M) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.017, 20), M.blue); c.rotation.z = Math.PI / 2; return c; };
export function dumbbellProp(M, kg = 10) {
  const g = new THREE.Group(), w = 0.02 + kg * 0.0035, steel = M.steel, rub = new THREE.MeshStandardMaterial({ color: '#202225', roughness: 0.7 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 16), steel); bar.rotation.z = Math.PI / 2; g.add(bar);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, w, 6), rub); h.rotation.z = Math.PI / 2; h.position.x = s * (0.07 + w / 2); h.castShadow = true; g.add(h); }
  return g;
}
export function briefcaseProp() {   // handle along x (as held), case hangs below: long side along x, thin along z
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: 0.45 });
  const b = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.31, 0.1, 3, 0.02), m); b.position.set(0, -0.2, 0); b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 18, Math.PI), m); h.position.y = -0.05; g.add(h); return g; }
export function bookProp() { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.26, 0.19, 2, 0.004), new THREE.MeshStandardMaterial({ color: '#2f5d8a', roughness: 0.6 })); b.position.y = -0.06; b.castShadow = true; g.add(b); return g; }
