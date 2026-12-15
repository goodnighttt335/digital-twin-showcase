// 车间细节层（05 级密度）：电缆桥架与下线、电控柜列、立柱防撞护角、跨线检修天桥、输送线导轨支架与电机、
// 水处理阀门 / 压力表 / 泵组、瓶坯料箱与提升机、瓶盖提升机、安全标识、灭火器、叉车、巡检工人。
// 只放静态或由时间驱动的附属物，不参与生产逻辑；位置全部由仿真坐标推出。
import * as THREE from 'three';
import { V, maker, S, signTex, canvasTex } from '../../core/materials.js';
import { makePerson, POSES } from '../../core/people.js';

export function addDetails({ root, M, sim, HALL, Y0 }) {
  const g = new THREE.Group(); root.add(g); const m = maker(g);
  const r = sim.rot, O = sim.seg.outfeed, oX = d => O.x0 + Math.cos(O.h) * d;
  const black = S('#1d1f22', { roughness: 0.6 }), grate = S('#7d848a', { metalness: 0.7, roughness: 0.45 });
  const hazard = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#e3ad2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b';
    for (let i = -64; i < 128; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 11, 0); c.lineTo(i + 11 - 64, 64); c.lineTo(i - 64, 64); c.fill(); } }, [2, 1]), roughness: 0.6 });
  const tick = [];

  // ---------------- cable tray along the line (y 3.6) with drops to every machine
  const TY = 3.6, TZ = -2.9;
  const tray = (x0, x1, z) => { const L = x1 - x0, cx = (x0 + x1) / 2; m.box(L, 0.02, 0.4, M.steel, cx, TY, z); for (const s of [-1, 1]) m.box(L, 0.1, 0.02, M.steel, cx, TY + 0.05, z + s * 0.2);
    for (let x = x0 + 0.4; x < x1; x += 2.4) { m.box(0.04, HALL.h - TY - 0.3, 0.04, M.steel, x, (TY + HALL.h - 0.3) / 2, z); m.box(0.04, 0.04, 0.46, M.steel, x, TY - 0.03, z); }
    for (let k = 0; k < 3; k++) m.box(L, 0.03, 0.05, k === 1 ? M.orange : black, cx, TY + 0.03, z - 0.1 + k * 0.1); };
  tray(-3, 32, TZ);
  const drop = (x, z, y1) => { m.box(0.12, TY - y1, 0.06, black, x, (TY + y1) / 2, z); m.box(0.12, 0.06, Math.abs(z - TZ) + 0.06, black, x, TY - 0.04, (z + TZ) / 2); };
  drop(r.blow.cx + 1.9, -1.9, 3.1); drop(r.filler.cx + 0.4, -2.55, Y0 + 2.7); drop(oX(SPEC_LABEL()), O.z0 - 0.45, Y0 + 1.5);
  drop(sim.END.x + 1.1, sim.END.z - 0.7, 2.45); drop(sim.ROBOT.x, -0.6, 2.2);
  function SPEC_LABEL() { return 4.2; }

  // ---------------- electrical cabinet row on the north wall (doors, handles, status lamps, vent grilles)
  const cabX0 = 12, nCab = 9;
  for (let i = 0; i < nCab; i++) { const x = cabX0 + i * 0.82, z = HALL.z0 + 0.55;
    m.box(0.8, 2.1, 0.6, M.offwhite, x, 1.05, z); m.box(0.8, 0.1, 0.62, black, x, 0.05, z); m.box(0.78, 0.04, 0.02, M.dark, x, 2.08, z + 0.31);
    m.box(0.02, 1.9, 0.02, M.dark, x - 0.39, 1.05, z + 0.31); m.box(0.03, 0.22, 0.04, M.steel, x + 0.3, 1.15, z + 0.32);
    for (let k = 0; k < 6; k++) m.box(0.3, 0.012, 0.012, M.dark, x, 0.35 + k * 0.03, z + 0.305);
    const lamp = m.cyl(0.018, 0.02, new THREE.MeshStandardMaterial({ color: '#222', emissive: ['#3f3', '#3f3', '#fb3'][i % 3], emissiveIntensity: 1.4 }), x - 0.2, 1.85, z + 0.31, g, 12); lamp.rotation.x = Math.PI / 2;
    const tag = m.add(new THREE.PlaneGeometry(0.3, 0.08), new THREE.MeshStandardMaterial({ map: signTex([[`MCC-${String(i + 1).padStart(2, '0')}`, 150, 0.5, '#111']], { w: 512, h: 140, bg: '#f4f2ec' }) }), x - 0.1, 1.95, z + 0.311, g, false); }
  m.box(nCab * 0.82, 0.2, 0.6, M.steel, cabX0 + (nCab - 1) * 0.41, 2.25, HALL.z0 + 0.55);

  // ---------------- column protection: yellow/black guards at the base of every inner column + extinguishers on some
  for (let x = HALL.x0 + 6; x < HALL.x1; x += 8) for (const z of [HALL.z0 + 0.4, HALL.z1 - 0.4]) {
    m.add(new THREE.BoxGeometry(0.6, 1.0, 0.6), hazard, x, 0.5, z); }
  for (const [x, z] of [[HALL.x0 + 6, HALL.z1 - 0.75], [HALL.x0 + 22, HALL.z1 - 0.75], [HALL.x0 + 38, HALL.z1 - 0.75], [5, HALL.z0 + 0.5]]) {
    m.cyl(0.08, 0.5, M.red, x, 1.25, z, g, 16); m.cyl(0.03, 0.08, black, x, 1.54, z, g, 8); m.box(0.32, 0.4, 0.02, new THREE.MeshStandardMaterial({ map: signTex([['灭火器', 160, 0.5, '#fff']], { w: 512, h: 512, bg: '#c93a28' }) }), x, 2.0, z + (z > 0 ? -0.02 : 0.02)); }

  // ---------------- crossover bridge over the outfeed (stairs both sides + grating deck + handrails)
  { const bx = oX(9.4), z = O.z0, deckY = 2.3, span = 2.6, w = 0.9;
    m.box(w, 0.06, span, grate, bx, deckY, z); for (const s of [-1, 1]) { m.box(0.04, 1.0, span, M.yellow, bx + s * w / 2, deckY + 0.5, z); m.box(0.05, 0.05, span, M.yellow, bx + s * w / 2, deckY + 1.0, z); }
    for (const sz of [-1, 1]) { const z1 = z + sz * span / 2; for (const s of [-1, 1]) m.box(0.08, deckY, 0.08, M.yellow, bx + s * w / 2, deckY / 2, z1);
      const n = 12, run = 2.4; for (let k = 0; k < n; k++) m.box(w, 0.04, 0.24, grate, bx, deckY - (k + 1) * deckY / (n + 1), z1 + sz * (k + 0.5) * run / n);
      for (const s of [-1, 1]) { const rail = m.box(0.05, 0.05, Math.hypot(run, deckY), M.yellow, bx + s * w / 2, deckY / 2 + 0.95, z1 + sz * run / 2); rail.rotation.x = sz * Math.atan2(deckY, run); } } }

  // ---------------- outfeed: guide-rail brackets every 0.6 m + drive motors with orange covers
  for (let d = 0.3; d < O.len; d += 0.6) for (const s of [-1, 1]) { m.box(0.02, 0.18, 0.02, M.steel, oX(d), Y0 + 0.08, O.z0 + s * 0.09); }
  for (const d of [0.6, 6.0, 11.0]) { m.cyl(0.09, 0.32, M.blueGray, oX(d), Y0 - 0.2, O.z0 - 0.26, g, 20).rotation.x = Math.PI / 2; m.box(0.22, 0.22, 0.18, M.orange, oX(d), Y0 - 0.2, O.z0 - 0.44); }

  // ---------------- preform bulk bin + inclined elevator into the hopper; cap elevator to the sorter bowl
  { const B = r.blow, hx = B.cx - 6.8, hz = B.cz + 2.6; m.box(1.2, 1.1, 1.2, S('#b99a6b', { roughness: 0.85 }), hx - 1.9, 0.55, hz); m.box(1.22, 0.05, 1.22, S('#8f7652'), hx - 1.9, 1.1, hz);
    const inc = m.box(0.4, 0.06, 2.6, M.stainless, hx - 1.3, 1.6, hz); inc.rotation.z = 0; inc.rotation.y = Math.PI / 2; inc.rotation.x = 0;
    const el = m.box(2.4, 0.08, 0.42, M.stainless, hx - 1.05, 1.75, hz); el.rotation.z = 0.55; m.box(0.08, 1.4, 0.08, M.steel, hx - 1.9, 0.7, hz + 0.25); }
  { const bx = r.capper.cx + 0.9, bz = r.capper.cz + 0.9; const el = m.box(0.3, 0.06, 2.8, M.stainless, bx + 0.25, 2.0, bz + 1.4); el.rotation.x = 0.62;
    m.box(0.9, 0.9, 0.9, M.white, bx + 0.25, 0.45, bz + 2.6); m.box(0.92, 0.06, 0.92, M.orange, bx + 0.25, 0.75, bz + 2.6); }

  // ---------------- water treatment: handwheel valves, pressure gauges, a twin-pump skid
  const valve = (x, y, z, axis = 'z') => { m.box(0.16, 0.16, 0.16, M.blueGray, x, y, z); m.cyl(0.02, 0.18, M.steel, x, y + 0.16, z, g, 8);
    const w = m.add(new THREE.TorusGeometry(0.09, 0.012, 8, 24), M.red, x, y + 0.25, z); w.rotation.x = Math.PI / 2; };
  const gauge = (x, y, z) => { m.cyl(0.012, 0.12, M.steel, x, y + 0.06, z, g, 8); const d = m.cyl(0.05, 0.03, M.white, x, y + 0.15, z + 0.015, g, 20); d.rotation.x = Math.PI / 2; m.cyl(0.055, 0.02, black, x, y + 0.15, z, g, 20).rotation.x = Math.PI / 2; };
  for (const [x, z] of [[-4.2, -6.6], [-1.3, -7.6], [1.0, -7.6], [3.1, -9.6], [5.1, -7.6]]) valve(x, 1.0, z);
  for (const [x, z] of [[-2.4, -8.6], [-0.2, -8.6], [2.2, -9.25]]) gauge(x + 0.45, 1.1, z + 0.4);
  { const px = 5.4, pz = -10.6; m.box(2.2, 0.15, 1.1, M.steel, px, 0.08, pz);
    for (const s of [-1, 1]) { m.cyl(0.18, 0.5, M.blueGray, px + s * 0.55, 0.42, pz, g, 24).rotation.z = Math.PI / 2; m.cyl(0.16, 0.4, M.stainless, px + s * 0.55 + 0.42, 0.42, pz, g, 24).rotation.z = Math.PI / 2; }
    m.tube([V(px - 0.1, 0.55, pz), V(px - 0.1, 1.1, pz), V(4.2, 1.1, -9.6)], 0.05, M.stainless, g, 40, 0.2); }

  // ---------------- wall signs (safety / process) on the north wall
  const sign = (txt, sub, x, y, w, col) => { const p = m.add(new THREE.PlaneGeometry(w, w * 0.45), new THREE.MeshStandardMaterial({ map: signTex([[txt, 120, 0.42, '#fff'], [sub, 52, 0.74, '#fff']], { w: 1024, h: 460, bg: col }) }), x, y, HALL.z0 + 0.14, g, false); };
  sign('食品生产区', '进入请穿戴工作服 · 洗手消毒', -3, 3.2, 2.0, '#2b62c9'); sign('当心机械伤人', '设备运行时请勿打开防护门', 10.3, 3.2, 2.0, '#c93a28');
  sign('灌装车间', '安全生产 · 质量第一（示意）', 20, 3.4, 2.6, '#3a4046'); sign('叉车通道', '注意避让', 30, 3.2, 1.6, '#c9822a');

  // ---------------- drain grates near the filler, bins, a parked reach truck, a hand-wash station by the door
  for (const [x, z] of [[r.filler.cx - 1.6, 1.9], [oX(5), O.z0 + 0.9]]) m.box(1.6, 0.012, 0.25, grate, x, 0.007, z);
  { const fx = 25.5, fz = 6.3; m.box(1.0, 0.9, 1.6, M.yellow, fx, 0.55, fz); m.box(0.9, 0.08, 0.9, black, fx, 2.2, fz - 0.1); for (const s of [-1, 1]) m.box(0.06, 2.2, 0.06, black, fx + s * 0.4, 1.2, fz + 0.75);
    for (const s of [-0.25, 0.25]) m.box(0.1, 0.05, 1.0, M.steel, fx + s, 0.1, fz + 1.35); for (const [x, z] of [[-0.5, 0.6], [0.5, 0.6], [-0.5, -0.6], [0.5, -0.6]]) { const w = m.cyl(0.18, 0.14, M.rubber, fx + x, 0.18, fz + z, g, 16); w.rotation.z = Math.PI / 2; } }
  { const hx = HALL.x0 + 1.4, hz = HALL.z1 - 3.2; m.box(1.2, 0.85, 0.5, M.stainless, hx, 0.42, hz); for (const s of [-0.3, 0.3]) m.cyl(0.015, 0.25, M.stainless, hx + s, 0.95, hz - 0.12, g, 8); m.box(0.5, 0.6, 0.03, S('#cfd6da', { metalness: 0.9, roughness: 0.08 }), hx, 1.4, hz - 0.24); }

  // ---------------- monobloc guide rails: two stainless rails on the outer side of every star / carousel arc, with posts
  { const railM = M.stainless.clone(); railM.roughness = 0.45; railM.roughnessMap = null;
    for (const key of ['inStar', 'filler', 'midStar', 'capper', 'outStar']) { const seg = sim.seg[key], w = r[key], pts = [];
      for (let k = 0; k <= 40; k++) { const u = 0.12 + 0.76 * k / 40, q = sim.path._eval(seg, u), dx = q.x - w.cx, dz = q.z - w.cz, L = Math.hypot(dx, dz);
        pts.push([q.x + dx / L * 0.062, q.z + dz / L * 0.062]); }
      for (const hy of [0.09, 0.2]) m.tube(pts.map(([x, z]) => V(x, Y0 + hy, z)), 0.007, railM, g, 80, 0.2);
      for (const k of [0, 20, 40]) { const [x, z] = pts[k]; m.box(0.015, 0.2, 0.015, railM, x, Y0 + 0.11, z); } }
    // straight guide rails along the outfeed (both sides, two heights)
    for (const s of [-1, 1]) for (const hy of [0.12, 0.24]) m.box(O.len - 0.2, 0.012, 0.008, railM, oX(O.len / 2), Y0 + hy, O.z0 + s * 0.052); }

  // ---------------- people: a QA inspector walking the green lane, a technician at the cabinets with a tablet
  const walker = makePerson(M, { seed: 81, hair: 'helmet', top: '#5f8fb0', sleeves: 'long', bottom: '#2e3440' }); g.add(walker.root);
  const tech = makePerson(M, { seed: 82, hair: 'helmet', top: '#e8742a', sleeves: 'long', bottom: '#2e3440' }); tech.root.position.set(cabX0 + 2.6, 0, HALL.z0 + 1.6); tech.root.rotation.y = Math.PI; g.add(tech.root);
  const LANE = { x0: HALL.x0 + 3, x1: HALL.x1 - 4, z: HALL.z1 - 1.6 }, PER = 2 * (LANE.x1 - LANE.x0) / 1.1;
  tick.push(t => { const ph = ((t % PER) + PER) % PER / PER, fwd = ph < 0.5, k = fwd ? ph * 2 : 2 - ph * 2;
    walker.root.position.set(LANE.x0 + (LANE.x1 - LANE.x0) * k, 0, LANE.z + (fwd ? 0.25 : -0.25)); walker.root.rotation.y = fwd ? Math.PI / 2 : -Math.PI / 2; POSES.walk(walker, t, 0.3, 0.9);
    POSES.phone(tech, t); });
  return { update: t => tick.forEach(f => f(t)) };
}
