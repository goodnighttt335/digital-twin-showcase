// 数字孪生 · 人物动作 v2：每个动作都是「时间/进度 → 姿势字典」的纯函数（见 core/figure.js 的 applyPose）。
// 身体用关节角（步态、弯腰、坐、蹲）；手里拿东西的动作用 ik 目标（握持点 + 物体朝向 + 掌心朝向），由 reachHand 反算整条手臂，
// 所以瓶子永远竖着拿、喝水时瓶口对准嘴、哑铃手柄永远横在掌心里。
// 坐标约定：人物面朝 +z，身体右侧是 −x。ik 目标写在 chest / head 的局部坐标（米，未缩放）。
import { REST, DIM } from './figure.js';

const TAU = Math.PI * 2;
const bump = (p, c, w) => { let d = p - c; d -= Math.round(d); return Math.exp(-(d * d) / (2 * w * w)); };   // periodic gaussian on [0,1)
const fr = x => x - Math.floor(x);
export const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// ---------------------------------------------------------------- gait. p = cycle phase (0 = left heel strike); one cycle = two steps
function legGait(p, run) {
  if (!run) return { hp: -0.36 * Math.cos(TAU * p) - 0.04, kn: 0.06 + 0.2 * bump(p, 0.12, 0.07) + 1.0 * bump(p, 0.72, 0.12), an: 0.32 * bump(p, 0.58, 0.07) - 0.1 * bump(p, 0.03, 0.05) };
  return { hp: -0.62 * Math.cos(TAU * p) - 0.18, kn: 0.32 + 0.25 * bump(p, 0.1, 0.06) + 1.55 * bump(p, 0.68, 0.13), an: 0.45 * bump(p, 0.36, 0.08) };
}
export function gait(p, { run = false, carryR = false, carryL = null, dumbbells = false } = {}) {
  const l = legGait(fr(p), run), r = legGait(fr(p + 0.5), run), c = Math.cos(TAU * p), s = Math.sin(TAU * p);
  const armA = run ? 0.75 : 0.3, el = run ? -1.45 : -0.22;
  const o = Object.assign({}, REST, {
    L_hpX: l.hp, L_knX: l.kn, L_anX: l.an, R_hpX: r.hp, R_knX: r.kn, R_anX: r.an,
    L_shX: armA * c + (run ? -0.1 : 0.02), R_shX: -armA * c + (run ? -0.1 : 0.02),
    L_elX: el - (run ? 0 : 0.18 * Math.max(0, -c)), R_elX: el - (run ? 0 : 0.18 * Math.max(0, c)),
    pelvisY: 0.07 * c, chestY: -0.1 * c, spineZ: 0.02 * s, spineX: run ? 0.16 : 0.03, neckX: run ? -0.1 : -0.02, headY: -0.03 * c,
  });
  if (run) { o.L_elY = o.R_elY = 1.0; o.L_grip = o.R_grip = 0.6; }
  const ik = {};
  if (carryR) { ik.R = carryIK('R', c); o.R_grip = 0.95; o.R_thumb = 0.9; }
  if (carryL === 'case') { o.L_shX = 0.12 * c; o.L_elX = -0.12; o.L_elY = 1.45; o.L_grip = 0.95; o.L_thumb = 0.8; o.L_shZ = 0.14; }   // briefcase: arm hangs, small swing
  if (dumbbells) for (const S of ['L', 'R']) { o[S + '_shX'] *= 0.35; o[S + '_shZ'] = 0.3; o[S + '_elX'] = -0.35; o[S + '_elY'] = 1.45; o[S + '_grip'] = 0.97; o[S + '_thumb'] = 0.95; }   // short swing, arms out, handles fore-aft: plates clear the thighs
  if (Object.keys(ik).length) o.ik = ik;
  return o;
}
// bottle carried at the side: cap forward-up, swinging with the step
const carryIK = (S, c) => { const x = S === 'R' ? -1 : 1; return { at: 'chest', pos: [x * 0.215, -0.36, 0.13 - 0.07 * c * x], axis: [0, 0.55, 0.84], palm: [-x, 0, 0], pole: [x * 0.4, -0.3, -1] }; };

// ---------------------------------------------------------------- hand targets (chest frame unless noted)
// right hand holds the bottle upright in front of the stomach
export const HOLD_R = { at: 'chest', pos: [-0.07, -0.18, 0.27], axis: [0, 1, 0], palm: [1, 0, -0.3], pole: [-0.5, -0.4, -1] };
// right hand at the mouth: cap at the lips, bottle tipped up by `tip` (0 = level, 1 = steep). Head frame, so it follows the head tilting back.
export const mouthR = (tip) => { const a = 0.1 + 0.25 * tip; const ax = [0.12, -Math.sin(a), -Math.cos(a)], m = Math.hypot(...ax), u = ax.map(v => v / m);
  const cap = [-0.005, 0.058, 0.118]; return { at: 'head', pos: cap.map((v, i) => v - u[i] * 0.157), axis: u, palm: [1, -0.2, 0.2], pole: [-1, -0.6, -0.3] }; };
const blendIK = (a, b, k) => ({ blend: [a, b, k] });

// ---------------------------------------------------------------- stances
export const idle = (t, ph = 0) => Object.assign({}, REST, { spineX: 0.012 * Math.sin(t * 1.6 + ph), headY: 0.1 * Math.sin(t * 0.4 + ph), headX: 0.03 * Math.sin(t * 0.33 + ph), chestY: 0.02 * Math.sin(t * 0.5 + ph),
  L_hpZ: 0.05, R_hpZ: 0.05, L_shX: 0.05 + 0.015 * Math.sin(t * 1.6 + ph), R_shX: 0.05 + 0.015 * Math.sin(t * 1.6 + ph), L_elY: 1.3, R_elY: 1.3 });
export const holdR = (t = 0, ph = 0) => Object.assign(idle(t, ph), { R_grip: 0.95, R_thumb: 0.9, ik: { R: HOLD_R } });

// drink with the right hand. k: 0 hold → 0.5 at the lips → 1 tipped up and head back
export function drink(k, t = 0, { tilt = 1 } = {}) {
  const lift = ss(0, 0.5, k), gulp = ss(0.45, 1, k);
  const o = holdR(t);
  Object.assign(o, { neckX: -0.14 * gulp * tilt, headX: -0.24 * gulp * tilt, spineX: -0.02 * gulp, chestX: -0.03 * gulp, headY: o.headY * (1 - lift),
    L_shX: 0.03, L_elX: -0.25 - 0.1 * gulp });
  o.ik = { R: blendIK(HOLD_R, mouthR(gulp), lift) };
  return o;
}
// twist the cap: bottle upright in the right hand at chest height, left hand grips the cap and turns it (u: 0..1, 3 turns)
export function twistCap(u, t = 0) {
  const turn = Math.sin(u * TAU * 3), phi = 0.5 * turn;
  const hold = { at: 'chest', pos: [-0.07, -0.14, 0.38], axis: [0, 1, 0], palm: [1, 0, -0.2], pole: [-0.5, -0.4, -1] };
  const capP = [-0.07, -0.14 + 0.157 + 0.01 * (0.5 + 0.5 * turn), 0.38];
  const o = Object.assign(idle(t), { headX: 0.25, neckX: 0.12, R_grip: 0.95, R_thumb: 0.9, L_grip: 0.75, L_thumb: 0.85 });
  o.ik = { R: hold, L: { at: 'chest', pos: capP, axis: [0, 1, 0], palm: [-Math.cos(phi), 0, -Math.sin(phi) - 0.3], pole: [1, -0.35, -0.25] } };
  return o;
}
// bent over, hands on knees, breathing hard (after a sprint)
export const bentOver = (t) => { const br = 0.5 + 0.5 * Math.sin(t * 5.2); return Object.assign({}, REST, { spineX: 0.55 + 0.04 * br, chestX: 0.15, neckX: -0.45, headX: -0.15, pelvisX: 0.25,
  L_hpX: -0.55, R_hpX: -0.55, L_knX: 0.6, R_knX: 0.6, L_hpZ: 0.12, R_hpZ: 0.12, L_anX: -0.1, R_anX: -0.1,
  L_shX: -0.65, R_shX: -0.65, L_elX: -0.12, R_elX: -0.12, L_shZ: 0.05, R_shZ: 0.05, L_elY: 0.6, R_elY: 0.6, L_grip: 0.5, R_grip: 0.5 }); };
// dumbbell curl with both hands (c: 0 down → 1 up). Palms forward (supinated): the handle lies across the palm, left-right.
export const curl = (c, t = 0) => Object.assign(idle(t), { L_shX: -0.08 - 0.12 * c, R_shX: -0.08 - 0.12 * c, L_shZ: 0.12, R_shZ: 0.12, L_elX: -0.18 - 2.05 * c, R_elX: -0.18 - 2.05 * c, L_elY: 0, R_elY: 0,
  L_wrX: 0.15 * c, R_wrX: 0.15 * c, L_grip: 0.97, R_grip: 0.97, L_thumb: 0.95, R_thumb: 0.95, spineX: -0.03 * c, L_hpZ: 0.08, R_hpZ: 0.08 });
// crouch to shelve (k: 0 stand → 1 crouched, reaching forward)
export const crouchReach = (k, t = 0) => Object.assign(idle(t), { L_hpX: -1.2 * k, R_hpX: -1.25 * k, L_knX: 2.0 * k, R_knX: 2.05 * k, L_anX: -0.75 * k, R_anX: -0.8 * k, spineX: 0.45 * k,
  L_shX: -0.95 * k, R_shX: -1.1 * k, L_elX: -0.5, R_elX: -0.45, L_elY: 0.9, R_elY: 0.9, L_grip: 0.85, R_grip: 0.85 });
// seated legs: pelvis origin at hipY above the feet' floor (unscaled metres); thighs near horizontal, knees solved so the soles land on the floor
// floorL / floorR: height of each foot's support relative to the root (0 = ground; a scooter deck is higher)
export function seatedLegs(hipY, { hp = -1.42, floorL = 0, floorR = 0, hpL = hp, hpR = hp, spread = 0.14 } = {}) {
  const leg = (h, floor) => { const kneeH = hipY - DIM.hipJ - DIM.thigh * Math.cos(h) - floor; const c = Math.min(0.999, Math.max(-0.2, (kneeH - DIM.ankle) / DIM.shin));
    const sh = -Math.acos(c); return { kn: Math.max(0.2, sh - h), an: -(sh) * 0.6 }; };   // shin leans forward by acos(c); ankle flexes to keep the sole flat
  const l = leg(hpL, floorL), r = leg(hpR, floorR);
  return { hipY, L_hpX: hpL, R_hpX: hpR, L_knX: l.kn, R_knX: r.kn, L_anX: l.an, R_anX: r.an, L_hpZ: spread, R_hpZ: spread };
}
const sitLegs = seatedLegs(0.47);
export const sit = (t = 0, ph = 0, legs = sitLegs) => Object.assign(idle(t, ph), legs, { L_shX: -0.4, R_shX: -0.4, L_elX: -0.9, R_elX: -0.9, L_elY: 0.8, R_elY: 0.8, spineX: 0.06 });
export const sitDrink = (k, t = 0, legs = sitLegs) => { const o = Object.assign(drink(k, t), legs, { L_shX: -0.45, L_elX: -0.85, L_elY: 0.8 }); o.ik = { R: { blend: [SIT_HOLD_R, mouthR(ss(0.45, 1, k)), ss(0, 0.5, k)] } }; return o; };
// throw / catch with the right hand (u 0..1)
export const throwR = (u, t = 0) => { const wind = ss(0, 0.45, u), rel = ss(0.45, 0.7, u); return Object.assign(idle(t), { R_shX: -0.6 - 0.9 * wind + 1.4 * rel, R_shZ: 0.25, R_elX: -1.6 + 1.3 * rel, R_elY: 1.2, R_wrX: 0.4 - 0.8 * rel, R_grip: 0.9 - 0.7 * rel, chestY: 0.3 * wind - 0.35 * rel, L_hpX: -0.25 * rel, R_knX: 0.15 }); };
export const catchR = (u, t = 0) => { const reach = ss(0, 0.5, u), pull = ss(0.6, 1, u); return Object.assign(idle(t), { R_shX: -1.35 * reach + 0.85 * pull, R_shZ: 0.2, R_elX: -0.3 - 0.9 * pull, R_elY: 1.2, R_grip: 0.3 + 0.62 * ss(0.45, 0.6, u), L_shX: -0.6 * reach + 0.4 * pull, L_elX: -0.5, L_elY: 1.0 }); };
// rider on a scooter: seated, left foot down, hands on the bar; drinks with the right hand
// rider seated on the scooter (seat top 0.73 m): left foot down on the road, right foot on the deck (0.42 m)
const scooterBody = Object.assign(seatedLegs(0.86, { hpL: -0.75, hpR: -1.25, floorL: 0, floorR: 0.42, spread: 0.12 }), { L_hpZ: 0.28, R_hpZ: 0.1, spineX: 0.1 });
export const scooter = (t = 0) => Object.assign(idle(t), scooterBody, { L_shX: -0.95, R_shX: -0.95, L_elX: -0.55, R_elX: -0.55, L_elY: 0.2, R_elY: 0.2, L_grip: 0.9, R_grip: 0.9 });
export const scooterDrink = (k, t = 0) => Object.assign(drink(k, t), scooterBody, { L_shX: -0.95, L_elX: -0.55, L_elY: 0.2, L_grip: 0.9 });
// teacher: book held against the chest with the left hand
export const holdBookL = () => ({ L_shX: 0.02, L_shZ: 0.12, L_elX: -0.3, L_elY: 1.45, L_wrX: 0.0, L_grip: 0.85, L_thumb: 0.9 });   // book carried at the side
// arm forward (scanning at the till / pushing a door)
export const reachR = (k, t = 0) => Object.assign(idle(t), { R_shX: -1.1 * k, R_elX: -0.25 - 0.3 * (1 - k), R_elY: 0.3, R_grip: 0.4 });

// ---------------------------------------------------------------- more stances used by the city scenes
// legs from one pose, everything above the hips from another (walking while drinking, treadmill drinking)
const LEG_KEYS = ['L_hpX', 'L_hpZ', 'L_hpY', 'L_knX', 'L_anX', 'R_hpX', 'R_hpZ', 'R_hpY', 'R_knX', 'R_anX', 'hipY', 'pelvisX', 'pelvisY', 'pelvisZ'];
export const compose = (legs, upper) => { const o = Object.assign({}, upper); for (const k of LEG_KEYS) if (k in legs) o[k] = legs[k]; else delete o[k]; return o; };
export const sipCurve = u => ss(0.1, 0.35, u) * (1 - ss(0.78, 0.95, u));
export const stretch = (t, ph = 0) => { const k = 0.5 + 0.5 * Math.sin(t * 0.6 + ph); return Object.assign(idle(t, ph), { L_shX: -2.9, R_shX: -2.9, L_shZ: -0.1, R_shZ: -0.1, L_elX: -0.2, R_elX: -0.2, L_elY: 0.2, R_elY: 0.2, spineZ: 0.22 * (k - 0.5), chestY: 0.1 * (k - 0.5) }); };
export const squat = (t, ph = 0) => { const c = 0.5 - 0.5 * Math.cos((t * 0.45 + ph) * Math.PI * 2); return Object.assign(idle(t, ph), { L_hpX: -1.25 * c, R_hpX: -1.25 * c, L_knX: 2.1 * c, R_knX: 2.1 * c, L_anX: -0.8 * c, R_anX: -0.8 * c, L_hpZ: 0.18, R_hpZ: 0.18, spineX: 0.4 * c, L_shX: -1.45 * c - 0.1, R_shX: -1.45 * c - 0.1, L_elX: -0.2, R_elX: -0.2, L_elY: 0.6, R_elY: 0.6 }); };
export const phone = (t, ph = 0) => Object.assign(idle(t, ph), { R_shX: -0.25, R_shZ: 0.05, R_elX: -1.9, R_elY: 1.0, R_wrX: 0.3, R_grip: 0.7, headX: 0.35, neckX: 0.15, headY: 0.05 * Math.sin(t * 0.3 + ph) });
export const dribble = (t, ph = 0) => { const a = Math.sin((t * 1.7 + ph) * Math.PI * 2); return Object.assign(idle(t, ph), { L_hpX: -0.5, R_hpX: -0.25, L_knX: 0.7, R_knX: 0.55, L_hpZ: 0.15, R_hpZ: 0.15, spineX: 0.3, neckX: -0.2,
  R_shX: -0.35 - 0.12 * a, R_elX: -0.7 + 0.35 * a, R_elY: 0.2, R_wrX: 0.3 * a, R_grip: 0.2, L_shX: -0.5, L_shZ: 0.3, L_elX: -0.9, L_elY: 1.0 }); };
export const defend = (t, ph = 0) => { const a = Math.sin(t * 2.1 + ph); return Object.assign(idle(t, ph), { L_hpX: -0.45, R_hpX: -0.45, L_knX: 0.8, R_knX: 0.8, L_hpZ: 0.3, R_hpZ: 0.3, spineX: 0.25, L_shX: -0.4, R_shX: -0.4, L_shZ: 0.7 + 0.1 * a, R_shZ: 0.7 - 0.1 * a, L_elX: -0.5, R_elX: -0.5, L_elY: 0.3, R_elY: 0.3 }); };
// seated: the bottle rests higher and further forward so it clears the thighs
export const SIT_HOLD_R = { at: 'chest', pos: [-0.1, -0.06, 0.33], axis: [0, 0.96, 0.28], palm: [1, 0, -0.3], pole: [-0.5, -0.4, -1] };
export const sitHold = (t = 0, legs = sitLegs) => Object.assign(holdR(t), legs, { L_shX: -0.45, L_elX: -0.85, L_elY: 0.8, ik: { R: SIT_HOLD_R } });
export const sitThrow = (u, t = 0, legs = sitLegs) => Object.assign(throwR(u, t), legs);
export const sitCatch = (u, t = 0, legs = sitLegs) => Object.assign(catchR(u, t), legs);
// the clerk puts a bottle onto the cooler shelf: arm forward at chest height (k 0..1..0)
export const stockShelf = (k, t = 0) => Object.assign(idle(t), { R_shX: -0.4 - 0.9 * k, R_shZ: 0.1, R_elX: -1.2 + 0.8 * k, R_elY: 1.35, R_wrX: 0.0, R_grip: 0.95, R_thumb: 0.9, L_shX: -0.6 * k, L_elX: -0.3, L_elY: 1.2, spineX: 0.06 * k });
// paying: phone held out to the scanner with the left hand, bottle in the right
export const pay = (k, t = 0) => Object.assign(holdR(t), { L_shX: -0.9 * k, L_shZ: 0.0, L_elX: -0.5 - 0.3 * (1 - k), L_elY: 0.5, L_wrX: 0.2, L_grip: 0.7 });

// reach for objects at given points (root-local, unscaled): bend at hips/knees by how low the lowest target is, hands go exactly there.
// targets: [{ hand:'L'|'R', pos:[x,y,z], kind:'bottle'|'db' }]; k: 0 standing → 1 at the object
export function reachTo(targets, k, t = 0, base = null) {
  const lowY = Math.min(...targets.map(g => g.pos[1])), depth = Math.min(1, Math.max(0, (1.05 - lowY) / 0.8)) * k, o = Object.assign(base || idle(t), {
    L_hpX: -1.15 * depth, R_hpX: -1.2 * depth, L_knX: 1.9 * depth, R_knX: 1.95 * depth, L_anX: -0.7 * depth, R_anX: -0.75 * depth, L_hpZ: 0.22 * depth, R_hpZ: 0.22 * depth,
    spineX: 0.35 * depth + 0.25 * k * (1 - depth), neckX: 0.15 * k, headX: 0.2 * k });
  o.ik = Object.assign({}, o.ik || {});
  for (const g of targets) { const x = g.hand === 'L' ? 1 : -1;
    const tgt = { at: 'root', pos: g.pos, axis: g.kind === 'db' ? [0, 0, 1] : [0, 1, 0], palm: g.kind === 'db' ? [0, -1, 0] : [-x, 0, -0.35], pole: [x * 0.6, -0.2, -1] };
    const near = { at: 'root', pos: [x * 0.24, 0.92, 0.16], axis: tgt.axis, palm: tgt.palm, pole: tgt.pole };   // hand at the hip before reaching
    o.ik[g.hand] = { blend: [near, tgt, k] }; o[g.hand + '_grip'] = 0.95; o[g.hand + '_thumb'] = 0.9; }
  return o;
}
