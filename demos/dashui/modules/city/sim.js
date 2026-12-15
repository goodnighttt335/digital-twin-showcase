// ④ 门店与城市 · 仿真：纯逻辑，任意时刻 t 算出每个人（位置、朝向、动作、手里的东西）、每个瓶子（在谁手里/放在哪/飞行中、水位、瓶盖）、
// 冷柜库存、车流、红绿灯。不依赖 three.js，Node 里可直接验证（tools/verify-city.mjs）。
import * as SP from './spec.js';
const { PERIOD } = SP;
const mod = (a, n) => ((a % n) + n) % n;
const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const DRINK_ACTS = new Set(['drink', 'treadDrink', 'sitDrink', 'scooterDrink']);
export const SIP = { lift: [0.1, 0.35], gulp: [0.4, 0.75], down: [0.78, 0.95], amount: 0.06 };   // one sip inside a drink act (u = progress)
export const STRIDE = { walk: 1.45, run: 2.6 };
export const EVENT_AT = { crouch: 0.5, reach: 0.55, stock: 0.55, throw: 0.6, sitThrow: 0.6 };   // where inside the preceding act an instant event happens

// ---------------------------------------------------------------- compile one person's script into contiguous segments over [0, PERIOD)
function compile(p, marks) {
  if (p.lap) return compileLap(p);
  const segs = [], ev = [], localMarks = {};
  let t = 0, pos = p.start.slice(), yaw = 0, walked = 0;
  const faceYaw = f => (Array.isArray(f) ? Math.atan2(f[0] - pos[0], f[1] - pos[1]) : (f ?? yaw));
  for (const st of p.steps) {
    if (st.k === 'walk' || st.k === 'ride') {
      const pts = [pos.slice(), ...st.to], cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
      const L = cum[cum.length - 1], d = L / st.v;
      segs.push({ k: st.k, t0: t, t1: t + d, pts, cum, L, v: st.v, gait: st.gait || 'walk', carry: !!st.carry, drink: !!st.drink, phone: !!st.phone, walked0: walked });
      walked += L; t += d; pos = pts[pts.length - 1].slice(); const a = pts[pts.length - 2], b = pts[pts.length - 1]; yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    } else if (st.k === 'act' || st.k === 'until' || st.k === 'fill') {
      let d = st.d;
      if (st.k === 'until') { const tt = typeof st.t === 'number' ? st.t : (marks[st.t] === undefined ? undefined : mod(marks[st.t] - p.phase, PERIOD)); d = tt === undefined ? 0 : tt - t; if (d < -1e-9) throw new Error(`${p.id}: 'until ${st.t}' is ${(-d).toFixed(2)} s in the past`); d = Math.max(0, d); }
      if (st.k === 'fill') d = PERIOD - t;
      if (st.mark) localMarks[st.mark] = t;
      const off = st.a === 'off';
      yaw = off ? yaw : faceYaw(st.face);
      segs.push({ k: off ? 'off' : 'act', a: st.a, t0: t, t1: t + d, pos: pos.slice(), yaw });
      t += d; if (st.relocate) pos = st.relocate.slice();
    } else if (st.k === 'off') { segs.push({ k: 'off', t0: t, t1: t + st.d, pos: pos.slice(), yaw }); t += st.d; }
    else { // instant events happen at the bottom of a crouch / the reach of an arm / the release of a throw, not after the act
      const prev = segs[segs.length - 1], at = prev && prev.k === 'act' && Math.abs(prev.t1 - t) < 1e-9 ? EVENT_AT[prev.a] : undefined;
      const te = at !== undefined ? prev.t0 + (prev.t1 - prev.t0) * at : t; ev.push({ ...st, t: te, who: p.id }); if (st.mark) localMarks[st.mark] = te;
      if (at !== undefined && ['grab', 'put', 'take', 'stock'].includes(st.k)) (prev.evs || (prev.evs = [])).push({ ...st, t: te }); }
  }
  return { segs, ev, end: pos, total: t, marks: localMarks };
}
// students jog laps of the track in their lane; speed chosen so one lap = one period
function laneGeom(lane) { const T = SP.TRACK, r = T.r + (lane - 0.5) * T.laneW, L = 4 * T.half + 2 * Math.PI * r; return { r, L }; }
function compileLap(p) { const g = laneGeom(p.lap.lane); return { segs: [{ k: 'lap', t0: 0, t1: PERIOD, lane: p.lap.lane, r: g.r, L: g.L, v: g.L / PERIOD }], ev: [], end: null, total: PERIOD, marks: {} }; }
export function lapPos(r, s) {   // counter-clockwise seen from above (+y): north straight runs east→… (x,z) and heading
  const T = SP.TRACK, h = T.half, L = 4 * h + 2 * Math.PI * r; s = mod(s, L);
  if (s < 2 * h) return { x: T.cx - h + s, z: T.cz - r, yaw: Math.PI / 2 };                       // north straight, heading east
  s -= 2 * h; if (s < Math.PI * r) { const a = -Math.PI / 2 + s / r; return { x: T.cx + h + r * Math.cos(a), z: T.cz + r * Math.sin(a), yaw: Math.PI / 2 - s / r }; }   // east bend
  s -= Math.PI * r; if (s < 2 * h) return { x: T.cx + h - s, z: T.cz + r, yaw: -Math.PI / 2 };   // south straight, heading west
  s -= 2 * h; const a = Math.PI / 2 + s / r; return { x: T.cx - h + r * Math.cos(a), z: T.cz + r * Math.sin(a), yaw: -Math.PI / 2 - s / r };   // west bend
}

export function createCitySim() {
  // two passes so 'until <mark>' can refer to marks set in other people's scripts
  let C = Object.fromEntries(SP.PEOPLE.map(p => [p.id, compile(p, {})]));
  const marks = {}; for (const p of SP.PEOPLE) for (const [k, v] of Object.entries(C[p.id].marks)) marks[k] = mod(v + p.phase, PERIOD);
  C = Object.fromEntries(SP.PEOPLE.map(p => [p.id, compile(p, marks)]));
  const byId = Object.fromEntries(SP.PEOPLE.map(p => [p.id, p]));

  // ---------------------------------------------------------------- objects: holder timeline over one period (global loop time)
  const objs = {};   // id → { tl: [{t, h}], cap0, level0, dyn }
  const O = (id) => objs[id] || (objs[id] = { id, tl: [], capEv: [], cap0: false, level0: 0.95, dyn: false });
  for (const p of SP.PEOPLE) {
    for (const [hand, id] of Object.entries(p.hands || {})) O(id).tl.push({ t: 0, h: { type: 'hand', who: p.id, hand } });
    for (const [id, at] of Object.entries(p.startObj || {})) O(id).tl.push({ t: 0, h: { type: 'rest', at } });
    for (const [id, on] of Object.entries(p.cap || {})) O(id).cap0 = on;
    for (const e of C[p.id].ev) { const t = mod(e.t + p.phase, PERIOD);
      if (e.k === 'grab') O(e.obj).tl.push({ t, h: { type: 'hand', who: p.id, hand: e.hand } });
      if (e.k === 'put') O(e.obj).tl.push({ t, h: { type: 'rest', at: e.at } });
      if (e.k === 'cap') O(e.obj).capEv.push({ t, on: e.on });
      if (e.k === 'throwTo') { O(e.obj).tl.push({ t, h: { type: 'flight', from: { who: p.id, hand: e.hand || 'R' }, to: { who: e.to, hand: 'R' }, t0: t, t1: t + e.flight } }); O(e.obj).tl.push({ t: t + e.flight, h: { type: 'hand', who: e.to, hand: 'R' } }); }
      if (e.k === 'take') { const id = `${p.id}:${e.from}`; const o = O(id); o.dyn = true; o.cap0 = true; o.level0 = 1; o.from = e.from;
        o.tl.push({ t: 0, h: { type: 'gone' } }, { t, h: { type: 'hand', who: p.id, hand: e.hand } }); }
      if (e.k === 'stock') { const id = `${p.id}:carton`; O(id).tl.push({ t, h: { type: 'gone' } }); }
    }
  }
  // a bought bottle disappears when its buyer goes offstage
  for (const o of Object.values(objs)) if (o.dyn && o.from === 'cooler') { const who = o.tl[1].h.who, segs = C[who].segs; const off = segs.find(s => s.k === 'off' && s.t0 >= o.tl[1].t); if (off) o.tl.push({ t: off.t0, h: { type: 'gone' } }); }
  for (const o of Object.values(objs)) { o.tl.sort((a, b) => a.t - b.t); o.capEv.sort((a, b) => a.t - b.t); }

  // drink windows per period: [t0, t1, objId] where the level falls by SIP.amount (linear)
  const sips = [];
  for (const p of SP.PEOPLE) for (const s of C[p.id].segs) {
    if (s.k === 'act' && DRINK_ACTS.has(s.a)) { const d = s.t1 - s.t0; sips.push({ who: p.id, t0: mod(s.t0 + p.phase + d * SIP.gulp[0], PERIOD), t1: mod(s.t0 + p.phase + d * SIP.gulp[1], PERIOD) }); }
    if (s.k === 'walk' && s.drink) { const d = s.t1 - s.t0; sips.push({ who: p.id, t0: mod(s.t0 + p.phase + d * SIP.gulp[0], PERIOD), t1: mod(s.t0 + p.phase + d * SIP.gulp[1], PERIOD) }); }
  }
  const holderAt = (id, tau) => { const o = objs[id]; let h = o.tl[0].h; for (const e of o.tl) if (e.t <= tau) h = e.h; return h; };   // same boundary rule as segments: an event at t applies from t on
  for (const w of sips) { const h = holderAt0(w); w.obj = h; }
  function holderAt0(w) { for (const o of Object.values(objs)) { const h = holderAt(o.id, (w.t0 + w.t1) / 2); if (h.type === 'hand' && h.who === w.who && h.hand === 'R') return o.id; } return null; }
  const perLoop = {}; for (const w of sips) if (w.obj) perLoop[w.obj] = (perLoop[w.obj] || 0) + SIP.amount;

  function objectAt(id, t) {
    const o = objs[id], tau = mod(t, PERIOD), loops = Math.floor(t / PERIOD), h = holderAt(id, tau);
    let cap = o.cap0; for (const e of o.capEv) if (e.t <= tau) cap = e.on;
    let level = o.level0;
    if (!o.dyn) { level -= (perLoop[id] || 0) * loops; for (const w of sips) if (w.obj === id) level -= SIP.amount * Math.min(1, Math.max(0, (tau - w.t0) / (w.t1 - w.t0))); level = Math.max(0.08, level); }
    return { id, holder: h, cap, level, dyn: o.dyn };
  }

  // ---------------------------------------------------------------- people
  function personAt(id, t) {
    const p = byId[id], c = C[id], tau = mod(t - p.phase, PERIOD);
    let s = c.segs[c.segs.length - 1]; for (const x of c.segs) if (tau >= x.t0 && tau < x.t1) { s = x; break; }
    const u = s.t1 > s.t0 ? (tau - s.t0) / (s.t1 - s.t0) : 0;
    const out = { id, role: p.role, seed: p.seed, t: tau, seg: s, visible: s.k !== 'off', y: p.ground || 0 };
    if (s.k === 'lap') { const q = lapPos(s.r, s.v * mod(t, PERIOD) + p.phase * s.v); Object.assign(out, { x: q.x, z: q.z, yaw: q.yaw, mode: 'run', gaitPhase: (s.v * tau) / STRIDE.run }); }
    else if (s.k === 'walk' || s.k === 'ride') { const d = (tau - s.t0) * s.v; let i = 1; while (i < s.cum.length - 1 && d > s.cum[i]) i++;
      const a = s.pts[i - 1], b = s.pts[i], k = (d - s.cum[i - 1]) / Math.max(1e-9, s.cum[i] - s.cum[i - 1]);
      Object.assign(out, { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), mode: s.k === 'ride' ? 'ride' : s.gait, gaitPhase: (s.walked0 + d) / STRIDE[s.gait === 'run' ? 'run' : 'walk'], carry: s.carry, phone: s.phone, drinkU: s.drink ? u : null }); }
    else Object.assign(out, { x: s.pos[0], z: s.pos[1], yaw: s.yaw, mode: s.k === 'off' ? 'off' : 'act', act: s.a, u, dur: s.t1 - s.t0 });
    // where the hands go during a hand-over act: the object's real position (bottle centre / dumbbell handle), per hand
    if (s.evs) out.reach = s.evs.map(e => { const tg = e.t + p.phase, hand = e.hand || 'R';
      if (e.k === 'put') return { hand, kind: e.obj.startsWith('db') ? 'db' : 'bottle', pos: [e.at[0], e.at[1] + (e.obj.startsWith('db') ? 0 : 0.15), e.at[2]] };
      if (e.k === 'grab') { const h = holderAt(e.obj, mod(tg - 1e-3, PERIOD)); const a = h.type === 'rest' ? h.at : [out.x, 0.6, out.z]; return { hand, kind: e.obj.startsWith('db') ? 'db' : 'bottle', pos: [a[0], a[1] + (e.obj.startsWith('db') ? 0 : 0.15), a[2]] }; }
      if (e.k === 'take' && e.from === 'carton') { const c = SP.STORE.carton; return { hand, kind: 'bottle', pos: [c[0], 0.5, c[2]] }; }
      return { hand, kind: 'bottle', pos: [17.55, SP.STORE.cooler.shelf15 ?? 1.34, SP.STORE.cooler.z - 0.08] };   // a slot on the 1.5 L cooler shelf
    });
    if (p.seatY && out.mode === 'act' && /^sit/.test(out.act)) out.seat = p.seatY;
    // what each hand holds right now
    out.hands = { L: null, R: null };
    const tg = mod(t, PERIOD);
    for (const o of Object.values(objs)) { const h = holderAt(o.id, tg); if (h.type === 'hand' && h.who === id) out.hands[h.hand] = o.id; }
    return out;
  }

  // ---------------------------------------------------------------- store stock (front row of the cooler; slot index 0..23, last slot nearest the right-hand door)
  const stockEv = []; for (const p of SP.PEOPLE) for (const e of C[p.id].ev) { if (e.k === 'stock') stockEv.push({ t: mod(e.t + p.phase, PERIOD), d: +1 }); if (e.k === 'take' && e.from === 'cooler') stockEv.push({ t: mod(e.t + p.phase, PERIOD), d: -1 }); }
  stockEv.sort((a, b) => a.t - b.t);
  const STOCK0 = SP.STORE.cooler.slots - 1;
  const stockAt = t => { const tau = mod(t, PERIOD); let s = STOCK0; for (const e of stockEv) if (e.t <= tau) s += e.d; return s; };
  // ---------------------------------------------------------------- traffic
  const light = t => { const tau = mod(t, PERIOD); return { main: tau >= SP.LIGHT.mainGreen[0] && tau < SP.LIGHT.mainGreen[1] ? 'green' : 'red', cross: tau >= SP.LIGHT.crossGreen[0] && tau < SP.LIGHT.crossGreen[1] ? 'green' : 'red', tau }; };
  const carAt = (c, t) => { const Lc = c.v * 30, s = mod(c.v * (t - c.tPass) + Lc / 2, Lc) - Lc / 2; return { id: c.id, x: c.dir * s, z: c.lane, yaw: c.dir > 0 ? Math.PI / 2 : -Math.PI / 2, s, Lc }; };

  return { SPEC: SP, PERIOD, compiled: C, marks, objs, sips, people: SP.PEOPLE, personAt, objectAt, stockAt, light, cars: t => SP.CARS.map(c => carAt(c, t)), carAt, laneGeom };
}
