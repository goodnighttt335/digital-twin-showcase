// 灌装车间生产仿真：纯函数，给定仿真时间 t（秒），算出每个瓶子、每包、机器人、每个托盘的位置与状态。
// 不依赖 three.js；画面（view.js）和验证脚本（tools/verify-factory.mjs）都只读这里的结果。
// 瓶子 n 在 t_n = n·Δ 进入吹瓶转盘；所有后续事件都由节拍推出，所以任何时刻、任何角度看都是同一个状态。
import { Path, rotaryPhase, rotaryAngle } from '../../core/path.js';
import { SPEC as DEFAULT_SPEC, derived } from './spec.js';

const deg = d => d * Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// opts.defects: Map n → 'nocap' | 'lowfill'，由交互页面写入（故障演练「注入缺盖」）。另有低概率的自然次品（按瓶号哈希，确定性）。
// 次品在灯检被识别（ng），过剔除口时被推杆推到剔除台；下游少一瓶由膜包机前的缓存台吸收（见 docs/工厂_工艺规格.md「剔除与缓存」）。
export function createFactorySim(SPEC = DEFAULT_SPEC, origin = { x: 0, z: 0 }, opts = {}) {
  const injected = opts.defects || new Map();
  const NATURAL = opts.naturalRate ?? 1 / 1400;
  const hashN = n => { let h = Math.imul(n, 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; };
  const defectOf = n => injected.get(n) || (n > 0 && hashN(n) < NATURAL ? 'lowfill' : null);
  const D = derived(SPEC), dt = SPEC.dt, v = SPEC.v;
  // ---------------------------------------------------------------- bottle path
  const Bx = origin.x, Bz = origin.z, Rb = D.Rblow, a0 = deg(SPEC.blow.enterDeg);
  const P = new Path(Bx + Rb * Math.cos(a0), Bz + Rb * Math.sin(a0), a0 + Math.PI / 2);
  const S = {};
  S.blow = P.arc(Rb, +1, deg(SPEC.blow.sweepDeg), SPEC.blow.v, 'blow');
  S.air = P.line(SPEC.air.len, v, 'air');
  S.inStar = P.arc(D.Rstar, -1, deg(SPEC.mono.inStar), v, 'inStar');
  S.filler = P.arc(D.Rfiller, +1, deg(SPEC.mono.filler), v, 'filler');
  S.midStar = P.arc(D.Rstar, -1, deg(SPEC.mono.midStar), v, 'midStar');
  S.capper = P.arc(D.Rcapper, +1, deg(SPEC.mono.capper), v, 'capper');
  S.outStar = P.arc(D.Rstar, -1, deg(SPEC.mono.outStar), v, 'outStar');
  S.outfeed = P.line(SPEC.outfeed.len, v, 'outfeed');
  const ROT = { blow: rotaryPhase(S.blow, SPEC.blow.N, dt), inStar: rotaryPhase(S.inStar, SPEC.star.N, dt), filler: rotaryPhase(S.filler, SPEC.filler.N, dt),
    midStar: rotaryPhase(S.midStar, SPEC.star.N, dt), capper: rotaryPhase(S.capper, SPEC.capper.N, dt), outStar: rotaryPhase(S.outStar, SPEC.star.N, dt) };
  const T_LINE = P.time;                       // seconds from blow-wheel entry to the packer
  const END = { x: P.x, z: P.z, h: P.h };      // packer infeed

  // ---------------------------------------------------------------- packs, robot rows, pallets
  const PK = SPEC.pack, PACKER_LEN = 2.2;
  const packStart = { x: END.x + Math.cos(END.h) * PACKER_LEN, z: END.z + Math.sin(END.h) * PACKER_LEN, h: END.h };
  const tPackOut = k => (PK.n * k + PK.n - 1) * dt + T_LINE + PK.delay;
  const rowPerPallet = D.rowsPerPallet, perPick = SPEC.robot.perPick;
  const packPos = (k, t) => { const j = k % perPick; const stop = PK.len - j * PK.gap; const d = Math.min(PK.v * (t - tPackOut(k)), stop);
    return { x: packStart.x + Math.cos(END.h) * d, z: packStart.z + Math.sin(END.h) * d, d, stopped: d >= stop }; };
  const tRowReady = r => tPackOut(perPick * r + perPick - 1) + (PK.len - (perPick - 1) * PK.gap) / PK.v;
  const R_ = SPEC.robot, tPick = r => tRowReady(r) + 0.05;
  const rowCenterPick = { x: packStart.x + Math.cos(END.h) * (PK.len - PK.gap), z: packStart.z + Math.sin(END.h) * (PK.len - PK.gap) };
  // pallet stack station beside the end of the pack line (+z side); length (1.2) along x, width (1.0) along z
  const PL = SPEC.pallet, STACK = { x: rowCenterPick.x - 0.1, z: rowCenterPick.z + 2.1 }, ROBOT = { x: rowCenterPick.x - 1.55, z: rowCenterPick.z + 1.0 };
  const WRAP = { x: STACK.x + 3.4, z: STACK.z }, EXIT = { x: WRAP.x + 8.6, z: WRAP.z };   // beyond the dock door (hall wall at x = 39): pallets leave the hall before they are removed
  const slotOf = r => { const q = r % rowPerPallet, layer = Math.floor(q / PL.rows), row = q % PL.rows;
    return { layer, row, x: STACK.x - 0.48 + row * 0.24, y: PL.size[1] + layer * (PK.size[1] + 0.005), z: STACK.z }; };
  const tReleased = r => tPick(r) + R_.grip + R_.travel + R_.grip;
  const tFull = p => tReleased(rowPerPallet * p + rowPerPallet - 1);
  const W = SPEC.wrap;
  const tAppear = p => p === 0 ? tPick(0) - 2.0 : tFull(p - 1) + 0.3 + W.clear;

  // ---------------------------------------------------------------- queries
  const REJ = { at: SPEC.outfeed.inspectAt + 0.45, push: 0.1, side: 0.42, table: { len: 0.9, slots: 8 } };
  REJ.tau = () => S.outfeed.t0 + REJ.at / v;                 // seconds after birth when a bottle reaches the reject gate
  const KEEP = 90;                                           // rejected bottles stay on the table this long, then the operator clears them
  function bottleState(n, t) {
    const tau = t - n * dt, defect = defectOf(n); if (tau < 0 || tau > (defect ? REJ.tau() + KEEP : T_LINE)) return null;
    if (defect && tau >= REJ.tau()) { // the table holds REJ.table.slots bottles: when a new reject would take this slot, the operator has cleared this one
      let c = 0; for (let m = n + 1; m <= n + Math.ceil(KEEP / dt); m++) if (defectOf(m) && ++c === REJ.table.slots) { if (t >= m * dt + REJ.tau()) return null; break; }
      return rejectState(n, t, tau - REJ.tau(), defect); }
    const q = P.at(tau), s = q.seg, u = q.u, out = { n, x: q.x, z: q.z, h: q.h, seg: s.tag, u };
    const after = tag => q.seg.s0 > S[tag].s0;
    out.blown = s.tag === 'blow' ? ss(0.28, 0.46, u) : 1;              // preform → bottle
    out.fill = s.tag === 'filler' ? ss(0.08, 0.86, u) : after('filler') ? 1 : 0;
    out.valve = s.tag === 'filler' ? (u > 0.03 && u < 0.92 ? 1 : 0) : 0;
    out.cap = s.tag === 'capper' ? ss(0.05, 0.25, u) : after('capper') ? 1 : 0;     // cap seated
    out.capTurn = s.tag === 'capper' ? ss(0.25, 0.7, u) : after('capper') ? 1 : 0; // screwed
    const d = s.tag === 'outfeed' ? u * s.len : -1, O = SPEC.outfeed;
    out.inspect = d >= O.inspectAt - 0.15 && d <= O.inspectAt + 0.15 ? 1 - Math.abs(d - O.inspectAt) / 0.15 : 0;
    out.coded = d >= O.coderAt ? 1 : 0;
    out.sleeve = d >= O.labelAt ? ss(O.labelAt, O.labelAt + 0.25, d) : 0;
    out.shrink = d >= O.tunnel[0] ? ss(O.tunnel[0], O.tunnel[1], d) : 0;
    if (defect) { out.defect = defect; if (defect === 'nocap') { out.cap = 0; out.capTurn = 0; } if (defect === 'lowfill') out.fill = Math.min(out.fill, 0.7);
      out.ng = d >= O.inspectAt ? 1 : 0; }
    return out;
  }
  // after the gate: the pusher shoves it sideways (+z) onto the reject table, it slides to the next free slot and stays there
  function rejectState(n, t, e, defect) {
    const O = S.outfeed, gx = O.x0 + Math.cos(O.h) * REJ.at, gz = O.z0 + Math.sin(O.h) * REJ.at, k = rejectIndex(n) % REJ.table.slots;
    // pushed onto the front lane of the table, carried downstream along the lane at line speed to its slot, then steps back into the slot row.
    // Same speed as the conveyor and every slot downstream of the gate: a later reject can never catch up with an earlier one.
    const push = ss(0, REJ.push, e), ride0 = REJ.push * v, L = 0.2 + k * 0.105, run = Math.max(0, e - REJ.push) * v, along = ride0 * Math.min(1, e / REJ.push) + Math.min(L, run);
    const back = ss(0, 0.05, (run - L) / v), sx = gx + Math.cos(O.h) * along;
    const base = { n, x: sx, z: gz + Math.sin(O.h) * along + REJ.side * push + 0.12 * back, h: O.h, seg: 'reject', u: e, blown: 1, fill: defect === 'lowfill' ? 0.7 : 1, valve: 0,
      cap: defect === 'nocap' ? 0 : 1, capTurn: defect === 'nocap' ? 0 : 1, inspect: 0, coded: 0, sleeve: 0, shrink: 0, defect, ng: 1, rejected: 1, pusher: e < REJ.push * 2 ? Math.sin(Math.PI * Math.min(1, e / (REJ.push * 2))) : 0 };
    return base;
  }
  // defects in birth order (cached per scan window): index among rejects, and how many have been rejected by time t
  const defectList = (n0, n1) => { const r = []; for (let n = Math.max(0, n0); n <= n1; n++) if (defectOf(n)) r.push(n); return r; };
  function rejectIndex(n) { let c = 0; for (let m = Math.max(0, n - 4000); m < n; m++) if (defectOf(m)) c++; return c; }
  function rejectsBy(t) { const nMax = Math.floor((t - REJ.tau()) / dt); let c = 0; for (let n = 0; n <= nMax; n++) if (defectOf(n)) c++; return c; }
  function bottlesAt(t) { const a = Math.ceil((t - T_LINE) / dt), b = Math.floor(t / dt), r = []; for (let n = a; n <= b; n++) { const s = bottleState(n, t); if (s) r.push(s); }
    for (const n of defectList(Math.ceil((t - REJ.tau() - KEEP) / dt), a - 1)) { const s = bottleState(n, t); if (s) r.push(s); }   // older rejects still on the table
    return r; }

  // robot pose: where the gripper is and which row it holds
  function robotAt(t) {
    const r = Math.floor((t - tPick(0)) / D.pickPeriod) + 1; let best = null;
    for (const rr of [r - 1, r]) { const t0 = tPick(rr); if (t >= t0 && t < t0 + D.pickPeriod) best = rr; }
    const home = { x: rowCenterPick.x, y: 1.2, z: rowCenterPick.z, yaw: 0 };
    if (best === null) return { row: null, grip: home, holding: false, phase: 'idle' };
    const t0 = tPick(best), sl = slotOf(best), place = { x: sl.x, y: 0.0 + sl.y + PK.size[1], z: sl.z, yaw: Math.PI / 2 };
    const pick = { x: rowCenterPick.x, y: 0.88 + PK.size[1], z: rowCenterPick.z, yaw: 0 };
    const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + (b.yaw - a.yaw) * k });
    const arcUp = (a, b, k, lift) => { const p = lerp(a, b, ss(0, 1, k)); p.y += lift * Math.sin(Math.PI * k); return p; };
    const g1 = R_.grip, g2 = g1 + R_.travel, g3 = g2 + R_.grip, g4 = g3 + R_.travel, e = t - t0;
    if (e < g1) return { row: best, grip: pick, holding: true, phase: 'grip' };
    if (e < g2) return { row: best, grip: arcUp(pick, place, (e - g1) / R_.travel, 0.55), holding: true, phase: 'move' };
    if (e < g3) return { row: best, grip: place, holding: false, phase: 'release' };
    if (e < g4) return { row: best, grip: arcUp(place, pick, (e - g3) / R_.travel, 0.55), holding: false, phase: 'return' };
    return { row: best, grip: pick, holding: false, phase: 'wait' };
  }

  // packs on the line (not yet picked), plus packs held / placed
  function packsAt(t) {
    const res = [], kHi = Math.floor((t - T_LINE - PK.delay) / (PK.n * dt) + 1);
    for (let k = kHi; k >= Math.max(0, kHi - 40); k--) { if (tPackOut(k) > t) continue; const r = Math.floor(k / perPick); if (t >= tPick(r)) continue;
      const p = packPos(k, t); res.push({ k, x: p.x, z: p.z, y: 0.88, yaw: END.h, where: 'line' }); }
    return res;
  }
  // which rows are on which pallet at time t; pallet positions (stack → wrapper → exit)
  function palletsAt(t) {
    const out = [], rob = robotAt(t);
    const rNow = Math.floor((t - tPick(0)) / D.pickPeriod) + 1, pNow = Math.max(0, Math.floor(rNow / rowPerPallet));
    for (let p = Math.max(0, pNow - 2); p <= pNow + 1; p++) {
      const firstRow = rowPerPallet * p, tf = tFull(p); if (tAppear(p) > t) continue;     // a fresh pallet appears once the previous one has cleared the stack
      let x = STACK.x, z = STACK.z, stage = 'stack', wrap = 0;
      const tMove = tf + 0.3, tAtWrap = tMove + W.move, tWrapDone = tAtWrap + W.wrapT, tGone = tWrapDone + W.exitMove;
      if (t > tGone) continue;
      if (t >= tMove && t < tAtWrap) { const k = ss(0, 1, (t - tMove) / W.move); x = STACK.x + (WRAP.x - STACK.x) * k; stage = 'toWrap'; }
      else if (t >= tAtWrap && t < tWrapDone) { x = WRAP.x; stage = 'wrapping'; wrap = (t - tAtWrap) / W.wrapT; }
      else if (t >= tWrapDone) { const k = ss(0, 1, (t - tWrapDone) / W.exitMove); x = WRAP.x + (EXIT.x - WRAP.x) * k; stage = 'toExit'; wrap = 1; }
      // rows placed on this pallet so far
      let placed = 0; for (let q = 0; q < rowPerPallet; q++) { const r = firstRow + q; const rel = tPick(r) + R_.grip + R_.travel; if (t >= rel) placed = q + 1; else break; }
      out.push({ p, x, z, stage, wrap, rowsPlaced: placed, tFull: tf });
    }
    return { pallets: out, robot: rob };
  }
  function countersAt(t) {
    const made = Math.max(0, Math.floor(t / dt) + 1), packed = Math.max(0, Math.floor((t - T_LINE - PK.delay) / (PK.n * dt)));
    let pallets = 0; for (let p = 0; tFull(p) < t; p++) pallets++;
    const rejects = rejectsBy(t);
    return { bottlesStarted: made, bottlesPacked: Math.max(0, Math.floor((t - T_LINE) / dt) + 1 - rejects), packs: packed, pallets, rejects, bph: D.bph };
  }

  return { tAppear, SPEC, D, path: P, seg: S, rot: ROT, T_LINE, END, packStart, STACK, ROBOT, WRAP, EXIT, slotOf, tPick, tPackOut, tFull, rowCenterPick,
    bottleState, bottlesAt, robotAt, packsAt, palletsAt, countersAt, rotaryAngle, defectOf, injected, REJ, rejectsBy };
}
