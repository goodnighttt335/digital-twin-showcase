// 大水工厂 v03 · 小人：带关节的程序化人偶（无脸设计师玩偶风格，统一白模 + 服装色）
// 单位米，身高约 1.75，面朝 +z。关节都是 Group，姿势只改关节旋转，所以手里的瓶子、箱子永远跟着手走。
// 约定：肩/髋 rotation.x 为负 = 向前抬；肘 rotation.x 为负 = 弯曲；膝 rotation.x 为正 = 弯曲。
import * as THREE from 'three';
import { S, rng, smallBottle, mix, clamp } from './materials.js';

const SKIN = ['#e9c4a0', '#d9a882', '#c48c66', '#f1d2b6', '#a8704c'];
const TOPS = ['#f2efe8', '#2f3b4f', '#d8432e', '#e9b53a', '#5f8fb0', '#7c8a6a', '#ffffff', '#b8b2a6', '#e8742a', '#4a4f57'];
const BOTTOMS = ['#2e3440', '#4a5568', '#d6d0c4', '#1f2329', '#6b7a8f', '#8c7b66'];
const HAIR = ['#1d1a18', '#2b211b', '#3d2c22', '#5a4636', '#151515'];

const geoCache = {};
const G = (k, f) => geoCache[k] || (geoCache[k] = f());
function taper(r1, r2, len, seg) { const g = new THREE.CylinderGeometry(r2, r1, len, seg); g.translate(0, -len / 2, 0); return g; } // hangs down from pivot

export function makePerson(M, opt = {}) {
  const r = rng(opt.seed ?? 1);
  const pick = a => a[Math.floor(r() * a.length)];
  const hi = opt.detail ?? false, seg = hi ? 28 : 10;
  const mSkin = S(opt.skin ?? pick(SKIN), { roughness: 0.65 });
  const mTop = S(opt.top ?? pick(TOPS), { roughness: 0.8 });
  const mBot = S(opt.bottom ?? pick(BOTTOMS), { roughness: 0.8 });
  const mShoe = S(opt.shoe ?? (r() < 0.5 ? '#f4f4f2' : '#26282b'), { roughness: 0.6 });
  const mHair = S(opt.hairColor ?? pick(HAIR), { roughness: 0.7 });
  const sleeves = opt.sleeves ?? (r() < 0.6 ? 'short' : 'long');
  const shorts = opt.shorts ?? false;
  const hair = opt.hair ?? pick(['short', 'short', 'long', 'bun', 'cap']);
  const sc = opt.scale ?? (0.94 + r() * 0.1);
  const cast = opt.shadow ?? true;
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = hi; parent.add(m); return m; };
  const J = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const root = new THREE.Group(); root.scale.setScalar(sc);
  const hips = J(root, 0, 0.93, 0);
  // pelvis
  mesh(G('pelvis' + seg, () => { const g = new THREE.SphereGeometry(0.155, seg, seg >> 1, 0, Math.PI * 2, 0, Math.PI * 0.62); g.scale(1, 0.75, 0.66); g.rotateX(Math.PI); g.translate(0, 0.07, 0); return g; }), mBot, hips);
  const spine = J(hips, 0, 0.05, 0);
  mesh(G('torso' + seg, () => { const p = [[0.148, 0], [0.142, 0.1], [0.135, 0.2], [0.152, 0.32], [0.175, 0.42], [0.17, 0.47], [0.12, 0.5], [0.045, 0.52]].map(([a, b]) => new THREE.Vector2(a, b));
    const g = new THREE.LatheGeometry(p, seg); g.scale(1, 1, 0.62); return g; }), mTop, spine);
  const chest = J(spine, 0, 0.44, 0);
  const neck = J(chest, 0, 0.055, 0);
  mesh(G('neck' + seg, () => taper(0.046, 0.052, 0.07, seg).translate(0, 0.07, 0)), mSkin, neck);
  const head = J(neck, 0, 0.075, 0);
  mesh(G('head' + seg, () => { const g = new THREE.SphereGeometry(0.1, seg, seg); g.scale(0.88, 1.12, 0.98); g.translate(0, 0.1, 0.005); return g; }), mSkin, head);
  if (hi) mesh(G('nose', () => { const g = new THREE.SphereGeometry(0.018, 12, 8); g.scale(0.8, 1.2, 1); return g; }), mSkin, head, 0, 0.1, 0.096);
  if (hi) { // simple designer-toy face: eyes, brows, mouth (only on close-up figures)
    const dark = S('#1d1b1a', { roughness: 0.4 }), brow = S(opt.hairColor ?? '#2b211b', { roughness: 0.7 });
    for (const sx of [-1, 1]) { const e = mesh(G('eye', () => { const g = new THREE.SphereGeometry(0.011, 14, 10); g.scale(0.8, 1.15, 0.5); return g; }), dark, head, sx * 0.034, 0.118, 0.088); e.castShadow = false;
      const b = mesh(G('brow', () => { const g = new THREE.CapsuleGeometry(0.0045, 0.022, 4, 8); g.rotateZ(Math.PI / 2); return g; }), brow, head, sx * 0.035, 0.142, 0.086); b.rotation.z = sx * -0.12; b.castShadow = false; }
    const mo = mesh(G('mouth', () => { const g = new THREE.CapsuleGeometry(0.003, 0.018, 4, 8); g.rotateZ(Math.PI / 2); return g; }), S('#8a4a3c', { roughness: 0.6 }), head, 0, 0.066, 0.093); mo.castShadow = false;
    mesh(G('hairBack' + seg, () => { const g = new THREE.SphereGeometry(0.104, seg, seg, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.3, Math.PI * 0.45); g.translate(0, 0.1, -0.006); return g; }), mHair, head);
  }
  mesh(G('ear' + seg, () => { const g = new THREE.SphereGeometry(0.02, 10, 8); g.scale(0.5, 1, 0.8); return g; }), mSkin, head, 0.088, 0.1, 0);
  mesh(G('ear' + seg), mSkin, head, -0.088, 0.1, 0);
  if (hair === 'short' || hair === 'bun' || hair === 'long') mesh(G('hairS' + seg, () => { const g = new THREE.SphereGeometry(0.106, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.55); g.scale(0.9, 1.1, 1.02); g.rotateX(-0.25); g.translate(0, 0.115, -0.008); return g; }), mHair, head);
  if (hair === 'bun') mesh(G('bun', () => new THREE.SphereGeometry(0.045, 14, 10)), mHair, head, 0, 0.2, -0.07);
  if (hair === 'long') mesh(G('hairL' + seg, () => { const g = new THREE.CylinderGeometry(0.095, 0.085, 0.2, seg, 1, true, Math.PI * 0.6, Math.PI * 0.8); g.translate(0, 0.04, -0.015); return g; }), mHair, head);
  if (hair === 'cap') { mesh(G('cap' + seg, () => { const g = new THREE.SphereGeometry(0.108, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.5); g.scale(0.92, 0.9, 1); g.translate(0, 0.13, 0); return g; }), opt.capMat ?? mTop, head);
    mesh(G('brim', () => { const g = new THREE.CylinderGeometry(0.075, 0.075, 0.012, 16, 1, false, -Math.PI / 2, Math.PI); g.scale(1, 1, 0.9); g.translate(0, 0.14, 0.085); return g; }), opt.capMat ?? mTop, head); }
  if (hair === 'helmet') { mesh(G('helm' + seg, () => { const g = new THREE.SphereGeometry(0.118, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.5); g.translate(0, 0.13, 0); return g; }), opt.helmetMat ?? S('#f5f5f2', { roughness: 0.35 }), head);
    mesh(G('helmR', () => { const g = new THREE.CylinderGeometry(0.135, 0.135, 0.012, 24); g.translate(0, 0.13, 0.01); return g; }), opt.helmetMat ?? S('#f5f5f2', { roughness: 0.35 }), head); }

  // arms
  const arm = s => {
    const sh = J(chest, s * 0.19, 0.0, 0);
    mesh(G('shoulder' + seg, () => new THREE.SphereGeometry(0.058, seg, seg >> 1)), mTop, sh);
    mesh(G('uarm' + seg, () => taper(0.058, 0.048, 0.29, seg)), sleeves === 'long' ? mTop : mSkin, sh);
    if (sleeves === 'short') mesh(G('sleeve' + seg, () => taper(0.07, 0.064, 0.13, seg)), mTop, sh);
    const el = J(sh, 0, -0.29, 0);
    mesh(G('elbow' + seg, () => new THREE.SphereGeometry(0.048, seg, seg >> 1)), sleeves === 'long' ? mTop : mSkin, el);
    mesh(G('farm' + seg, () => taper(0.047, 0.036, 0.25, seg)), sleeves === 'long' ? mTop : mSkin, el);
    const hand = J(el, 0, -0.25, 0);
    if (!hi) {
      mesh(G('hand' + seg, () => { const g = new THREE.SphereGeometry(0.045, seg, seg >> 1); g.scale(0.72, 1.25, 1.05); g.translate(0, -0.04, 0.005); return g; }), mSkin, hand);
      mesh(G('thumb' + seg, () => { const g = new THREE.CapsuleGeometry(0.012, 0.03, 4, 8); g.rotateZ(0.5); g.translate(0, -0.025, 0.03); return g; }), mSkin, hand, s * -0.01, 0, 0);
    } else { // v05: palm + four curled fingers (two joints) + thumb, wrapping whatever the hand holds
      mesh(G('palm', () => { const g = new THREE.CapsuleGeometry(0.03, 0.035, 6, 14); g.scale(1.0, 1.0, 0.55); g.translate(0, -0.045, 0.004); return g; }), mSkin, hand);
      for (let f = 0; f < 4; f++) { const fx = (f - 1.5) * 0.0145 * s, len = [0.026, 0.03, 0.028, 0.022][f];
        const k1 = new THREE.Group(); k1.position.set(fx, -0.082, 0.004); k1.rotation.x = -1.15; hand.add(k1);
        mesh(G('ph1', () => { const g = new THREE.CapsuleGeometry(0.0072, 0.022, 4, 10); g.translate(0, -0.014, 0); return g; }), mSkin, k1).scale.y = len / 0.026;
        const k2 = new THREE.Group(); k2.position.set(0, -0.028 * len / 0.026, 0); k2.rotation.x = -1.0; k1.add(k2);
        mesh(G('ph2', () => { const g = new THREE.CapsuleGeometry(0.0066, 0.016, 4, 10); g.translate(0, -0.011, 0); return g; }), mSkin, k2); }
      const th = new THREE.Group(); th.position.set(-0.026 * s, -0.04, 0.018); th.rotation.set(-0.5, 0, 0.7 * s); hand.add(th);
      mesh(G('thumbH', () => { const g = new THREE.CapsuleGeometry(0.0085, 0.03, 4, 10); g.translate(0, -0.02, 0); return g; }), mSkin, th);
    }
    return { sh, el, hand };
  };
  const L = arm(1), R = arm(-1);   // L = person's left (+x), R = right (-x)
  // legs
  const leg = s => {
    const hp = J(hips, s * 0.085, 0, 0);
    mesh(G('thigh' + seg, () => taper(0.085, 0.064, 0.43, seg)), shorts ? mBot : mBot, hp);
    const kn = J(hp, 0, -0.43, 0);
    mesh(G('knee' + seg, () => new THREE.SphereGeometry(0.062, seg, seg >> 1)), shorts ? mSkin : mBot, kn);
    mesh(G('shin' + seg, () => taper(0.061, 0.045, 0.42, seg)), shorts ? mSkin : mBot, kn);
    if (shorts) mesh(G('short' + seg, () => taper(0.082, 0.078, 0.2, seg)), mBot, hp);
    const an = J(kn, 0, -0.42, 0);
    mesh(G('shoe' + seg, () => { const g = new THREE.CapsuleGeometry(0.042, 0.13, 4, seg >> 1); g.rotateX(Math.PI / 2); g.scale(1, 0.75, 1); g.translate(0, -0.05, 0.045); return g; }), mShoe, an);
    return { hp, kn, an };
  };
  const LL = leg(1), RL = leg(-1);

  const P = { root, hips, spine, chest, neck, head, L, R, LL, RL, mats: { mSkin, mTop, mBot }, held: {} };

  // attach props to hands
  P.hold = (side, obj, offset = [0, -0.07, 0.03], rot = [0, 0, 0]) => { const h = (side === 'R' ? R : L).hand; obj.position.set(...offset); obj.rotation.set(...rot); h.add(obj); P.held[side] = obj; return obj; };
  P.holdBottle = (side = 'R', simple = !hi) => { const b = smallBottle(M, { simple }); b.scale.setScalar(1.0); return P.hold(side, b, [0, -0.17, 0.035], [0, 0, 0]); };
  return P;
}

// ---------------------------------------------------------------- poses
const Z = { hip: [0, 0], knee: [0, 0], sh: [0, 0], el: [0, 0], shZ: [0, 0] };
export function resetPose(P) {
  for (const j of [P.hips, P.spine, P.chest, P.neck, P.head, P.L.sh, P.R.sh, P.L.el, P.R.el, P.L.hand, P.R.hand, P.LL.hp, P.RL.hp, P.LL.kn, P.RL.kn, P.LL.an, P.RL.an]) j.rotation.set(0, 0, 0);
  P.hips.position.y = 0.93; P.L.sh.rotation.z = 0.08; P.R.sh.rotation.z = -0.08;
}
// generic setter: arrays are [left, right]
export function setPose(P, p) {
  resetPose(P);
  const a2 = (v, f) => { if (v === undefined) return; const [l, r] = Array.isArray(v) ? v : [v, v]; f(l, r); };
  a2(p.hip, (l, r) => { P.LL.hp.rotation.x = l; P.RL.hp.rotation.x = r; });
  a2(p.hipZ, (l, r) => { P.LL.hp.rotation.z = l; P.RL.hp.rotation.z = -r; });
  a2(p.knee, (l, r) => { P.LL.kn.rotation.x = l; P.RL.kn.rotation.x = r; });
  a2(p.ankle, (l, r) => { P.LL.an.rotation.x = l; P.RL.an.rotation.x = r; });
  a2(p.sh, (l, r) => { P.L.sh.rotation.x = l; P.R.sh.rotation.x = r; });
  a2(p.shZ, (l, r) => { P.L.sh.rotation.z = 0.08 + l; P.R.sh.rotation.z = -0.08 - r; });
  a2(p.shY, (l, r) => { P.L.sh.rotation.y = l; P.R.sh.rotation.y = -r; });
  a2(p.el, (l, r) => { P.L.el.rotation.x = l; P.R.el.rotation.x = r; });
  a2(p.elY, (l, r) => { P.L.el.rotation.y = l; P.R.el.rotation.y = -r; });
  a2(p.wrist, (l, r) => { P.L.hand.rotation.x = l; P.R.hand.rotation.x = r; });
  if (p.spine) P.spine.rotation.x = p.spine;
  if (p.twist) P.spine.rotation.y = p.twist;
  if (p.lean) P.spine.rotation.z = p.lean;
  if (p.neck) P.neck.rotation.x = p.neck;
  if (p.headY) P.head.rotation.y = p.headY;
  if (p.headX) P.head.rotation.x = p.headX;
  if (p.y !== undefined) P.hips.position.y = p.y;
}
// leg length used to keep feet on the ground when knees bend
const groundY = (hip, knee) => 0.93 - (0.43 * (1 - Math.cos(hip)) + 0.42 * (1 - Math.cos(hip + knee)));

export const POSES = {
  stand: (P, t, ph = 0) => setPose(P, { sh: [0.03, 0.03], el: [-0.12, -0.12], headY: 0.15 * Math.sin(t * 0.6 + ph), spine: 0.01 * Math.sin(t * 1.3 + ph) }),
  holdBottle: (P, t, ph = 0) => setPose(P, { sh: [0.02, -0.25], el: [-0.12, -0.75], wrist: [0, 0.2], headY: 0.2 * Math.sin(t * 0.5 + ph) }),
  walk: (P, t, ph = 0, f = 0.9) => { const a = Math.sin((t * f + ph) * Math.PI * 2), b = Math.cos((t * f + ph) * Math.PI * 2);
    setPose(P, { hip: [-0.42 * a, 0.42 * a], knee: [0.55 * Math.max(0, -b) + 0.12, 0.55 * Math.max(0, b) + 0.12], ankle: [0.15 * a, -0.15 * a],
      sh: [0.32 * a, -0.32 * a], el: [-0.25 - 0.12 * Math.max(0, a), -0.25 - 0.12 * Math.max(0, -a)], y: 0.925 + 0.018 * Math.abs(b), twist: 0.06 * a }); },
  walkBottle: (P, t, ph = 0, f = 0.9) => { POSES.walk(P, t, ph, f); P.R.sh.rotation.x = -0.15; P.R.el.rotation.x = -0.6; },
  run: (P, t, ph = 0, f = 1.4) => { const a = Math.sin((t * f + ph) * Math.PI * 2), b = Math.cos((t * f + ph) * Math.PI * 2);
    setPose(P, { hip: [-0.75 * a - 0.1, 0.75 * a - 0.1], knee: [0.3 + 1.1 * Math.max(0, -b), 0.3 + 1.1 * Math.max(0, b)], sh: [0.7 * a, -0.7 * a], el: [-1.45, -1.45], spine: 0.15, y: 0.9 + 0.05 * Math.abs(b) }); },
  // drink: k 0..1 raise; bottle in right hand reaches the mouth at k=1
  drink: (P, t, k = 1, ph = 0) => setPose(P, { sh: [0.05, mix(-0.25, -1.45, k)], shZ: [0, mix(0, -0.42, k)], el: [-0.15, mix(-0.75, -1.9, k)], elY: [0, mix(0, -0.2, k)], wrist: [0, mix(0.2, 1.75, k)],
    neck: mix(0, -0.3, k), headX: mix(0, -0.2, k), spine: mix(0, -0.06, k), headY: (1 - k) * 0.15 * Math.sin(t * 0.5 + ph) }),
  carry: (P, t, ph = 0, f = 0.8) => { POSES.walk(P, t, ph, f); P.L.sh.rotation.x = P.R.sh.rotation.x = -0.75; P.L.el.rotation.x = P.R.el.rotation.x = -0.75; P.L.sh.rotation.z = 0.25; P.R.sh.rotation.z = -0.25; },
  carryStill: (P, t) => { setPose(P, { sh: [-0.75, -0.75], shZ: [0.17, 0.17], el: [-0.75, -0.75] }); },
  curl: (P, t, ph = 0) => { const c = 0.5 - 0.5 * Math.cos((t * 0.55 + ph) * Math.PI * 2); setPose(P, { sh: [-0.1, -0.1], el: [-0.2 - 1.9 * c, -0.2 - 1.9 * c], spine: 0.04, hip: [-0.05, -0.05], knee: [0.08, 0.08] }); },
  sit: (P, t, ph = 0) => setPose(P, { hip: [-1.5, -1.5], knee: [1.5, 1.5], y: 0.47, sh: [-0.35, -0.35], el: [-0.9, -0.9], headY: 0.25 * Math.sin(t * 0.4 + ph) }),
  sitDrink: (P, t, k = 1, ph = 0) => { POSES.drink(P, t, k, ph); P.LL.hp.rotation.x = P.RL.hp.rotation.x = -1.5; P.LL.kn.rotation.x = P.RL.kn.rotation.x = 1.5; P.hips.position.y = 0.47; },
  bike: (P, t, ph = 0, f = 1.1) => { const a = (t * f + ph) * Math.PI * 2;
    setPose(P, { y: 0.98, spine: 0.55, neck: -0.45, sh: [-1.1, -1.1], el: [-0.35, -0.35], hip: [-1.25 + 0.35 * Math.sin(a), -1.25 - 0.35 * Math.sin(a)], knee: [1.2 + 0.4 * Math.cos(a), 1.2 - 0.4 * Math.cos(a)] }); },
  phone: (P, t, ph = 0) => setPose(P, { sh: [0.02, -0.3], shZ: [0, 0.3], el: [-0.12, -2.3], headY: 0.1, neck: 0.08 }),
  stretch: (P, t, ph = 0) => { const k = 0.5 + 0.5 * Math.sin(t * 0.6 + ph); setPose(P, { sh: [-2.9, -2.9], shZ: [-0.1, -0.1], el: [-0.2, -0.2], lean: 0.25 * (k - 0.5) }); },
  squat: (P, t, ph = 0) => { const c = 0.5 - 0.5 * Math.cos((t * 0.45 + ph) * Math.PI * 2); const hip = -1.2 * c, knee = 2.0 * c; setPose(P, { hip, knee, ankle: -0.8 * c, spine: 0.45 * c, sh: [-1.4 * c - 0.1, -1.4 * c - 0.1], el: [-0.2, -0.2], y: 0.93 - 0.42 * c }); },
  dribble: (P, t, ph = 0) => { const a = Math.sin((t * 1.6 + ph) * Math.PI * 2); setPose(P, { hip: [-0.35, -0.1], knee: [0.45, 0.3], y: 0.88, spine: 0.25, sh: [0.1, -0.45 - 0.2 * a], el: [-0.2, -0.6 + 0.3 * a] }); },
  dance: (P, t, ph = 0) => { const a = Math.sin((t * 0.7 + ph) * Math.PI * 2); setPose(P, { sh: [-0.4 + 0.3 * a, -0.4 - 0.3 * a], shZ: [0.5, 0.5], el: [-0.6, -0.6], lean: 0.1 * a, hip: [0.1 * a, -0.1 * a], twist: 0.2 * a }); },
  push: (P, t, ph = 0, f = 0.7) => { POSES.walk(P, t, ph, f); P.L.sh.rotation.x = P.R.sh.rotation.x = -1.2; P.L.el.rotation.x = P.R.el.rotation.x = -0.3; P.spine.rotation.x = 0.15; },
  shelve: (P, t, ph = 0) => { const k = 0.5 - 0.5 * Math.cos((t * 0.5 + ph) * Math.PI * 2); setPose(P, { sh: [-0.4 - 1.0 * k, -0.4 - 1.0 * k], el: [-1.2 + 0.9 * k, -1.2 + 0.9 * k], spine: 0.1 + 0.15 * (1 - k), headX: 0.1 }); },
};
export { groundY };
