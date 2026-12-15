// ④ 门店与城市 · 仿真状态 → 人物姿势（画面 view.js 与穿模检测 tools/clipcheck-city.mjs 共用同一份，检测的就是实际渲染的姿势）
import * as MO from '../../core/motion.js';
import * as SP from './spec.js';
export const pulse = u => MO.ss(0, 0.45, u) * (1 - MO.ss(0.55, 1, u));   // down-and-up within an act (crouch, reach)
export const onRoad = (x, z) => (Math.abs(z) < SP.ROAD.main.z1 && Math.abs(x) < SP.ROAD.ext) || (Math.abs(x) < SP.ROAD.cross.x1 && Math.abs(z) < SP.ROAD.ext);
export const groundAt = (q, p) => (onRoad(q.x, q.z) ? 0 : 0.15) + (p.on ? 0.21 : 0);
// world point → this figure's root frame (unscaled metres)
const toRoot = (q, p, scale, g) => { const dx = p[0] - q.x, dz = p[2] - q.z, c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [(dx * c - dz * s) / scale, (p[1] - g) / scale, (dx * s + dz * c) / scale]; };
export function poseFor(q, t, scale = 1) {
  if (q.reach && ['crouch', 'stock', 'reach'].includes(q.act)) { const g = groundAt(q, {}); return MO.reachTo(q.reach.map(r => ({ hand: r.hand, kind: r.kind, pos: toRoot(q, r.pos, scale, g) })), pulse(q.u), t); }
  const ph = q.seed * 0.37, R = q.hands.R, holdsBottle = R && !R.startsWith('db');
  const seat = SP.SEAT_TOP[q.id], legs = seat !== undefined ? MO.seatedLegs((seat - groundAt(q, {}) + 0.115 * scale) / scale) : undefined;
  if (q.mode === 'walk' || q.mode === 'run') { const g = MO.gait(q.gaitPhase, { run: q.mode === 'run', carryR: holdsBottle && (q.carry || q.drinkU == null), dumbbells: !!(R && R.startsWith('db')) });
    if (q.phone) return MO.compose(g, Object.assign(MO.phone(t, ph), { L_shX: g.L_shX, L_elX: g.L_elX }));
    return q.drinkU != null ? MO.compose(g, MO.drink(MO.sipCurve(q.drinkU), t)) : g; }
  if (q.mode === 'ride') return MO.scooter(t);
  const u = q.u, a = q.act;
  switch (a) {
    case 'idle': return holdsBottle ? MO.holdR(t, ph) : MO.idle(t, ph);
    case 'hold': return MO.holdR(t, ph);
    case 'drink': return MO.drink(MO.sipCurve(u), t);
    case 'twist': case 'twistOn': return MO.twistCap(u, t);
    case 'crouch': return MO.crouchReach(pulse(u), t);
    case 'stock': return MO.stockShelf(pulse(u), t);
    case 'reach': return MO.compose(MO.idle(t), MO.reachR(pulse(u), t));
    case 'scan': return MO.reachR(0.55 * pulse(u), t);
    case 'pay': return MO.pay(pulse(u), t);
    case 'curl': return MO.curl(0.5 - 0.5 * Math.cos(t * 2.6 + ph), t);
    case 'treadmill': return MO.gait(t * 1.35 + ph, { run: true });
    case 'treadWalk': return MO.gait(t * 0.8 + ph);
    case 'treadDrink': return MO.compose(MO.gait(t * 0.8 + ph), MO.drink(MO.sipCurve(u), t));
    case 'stretch': return MO.stretch(t, ph); case 'squat': return MO.squat(t, ph); case 'phone': return MO.phone(t, ph);
    case 'bent': return MO.bentOver(t);
    case 'sit': return holdsBottle ? MO.sitHold(t, legs) : MO.sit(t, ph, legs); case 'sitHold': return MO.sitHold(t, legs); case 'sitDrink': return MO.sitDrink(MO.sipCurve(u), t, legs);
    case 'sitThrow': return MO.sitThrow(u, t, legs); case 'sitCatch': return MO.sitCatch(u, t, legs);
    case 'throw': return MO.throwR(u, t); case 'catch': return MO.catchR(u, t);
    case 'dribble': return MO.dribble(t, ph); case 'defend': return MO.defend(t, ph);
    case 'scooter': return holdsBottle ? MO.compose(MO.scooter(t), MO.holdR(t)) : MO.scooter(t); case 'scooterDrink': return MO.scooterDrink(MO.sipCurve(u), t);
    default: return MO.idle(t, ph);
  }
}
