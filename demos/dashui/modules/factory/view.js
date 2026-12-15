// 灌装车间画面层：把 sim.js 的状态画出来。这里不做任何「流程判断」，所有位置、角度、状态都来自仿真。
// 坐标：米；产品输送面 y = Y0。转盘组 rotation.y = -rotaryAngle(...)（three.js 绕 y 轴正转使 x–z 平面角度减小）。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, maker, S, materials, canvasTex, signTex, boxGeo } from '../../core/materials.js';
import { makePerson, POSES } from '../../core/people.js';
import { createFactorySim } from './sim.js';
import { rotaryAngle } from '../../core/path.js';
import { addDetails } from './details.js';

const Y0 = 0.95;
const BOTTLE = [[0.001, 0], [0.04, 0.002], [0.045, 0.012], [0.045, 0.2], [0.04, 0.235], [0.022, 0.275], [0.0135, 0.29], [0.0135, 0.305]];
const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

export function buildFactory(ctx) {
  const sim = createFactorySim(undefined, undefined, { defects: ctx.defects }); const { SPEC, D, rot } = sim;
  const M = materials();
  // anti-shimmer: high-frequency roughness maps + clear coat make speculars crawl when the camera moves (measured by tools/flicker_check.py).
  // In the twin every hard-surface material is smooth-uniform; detail comes from geometry, not from noise maps.
  for (const k of ['white', 'offwhite', 'steel', 'stainless', 'dark', 'orange', 'yellow', 'red', 'blue', 'blueGray', 'label', 'cardboard']) { const mm = M[k]; if (!mm) continue;
    mm.roughnessMap = null; if ('clearcoat' in mm) mm.clearcoat = Math.min(mm.clearcoat, 0.1); mm.needsUpdate = true; }
  M.steel.roughness = 0.45; M.stainless.roughness = 0.36; M.dark.roughness = 0.58; M.dark.metalness = 0.0; M.white.roughness = 0.55; M.offwhite.roughness = 0.6;
  const scene = new THREE.Scene(); scene.environment = ctx.hall; scene.environmentIntensity = 0.7;
  scene.background = new THREE.Color('#c5cacd'); scene.fog = new THREE.Fog('#c5cacd', 45, 140);
  M.glass = new THREE.MeshStandardMaterial({ color: '#dbe8ee', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 0.3, depthWrite: false, side: THREE.DoubleSide });   // guard glass: plain transparent (transmission glass caused white glare)
  const root = new THREE.Group(); scene.add(root); const m = maker(root);
  let ROOF, INSPECT_LIGHT, LABEL_ROLL, SOUTH;
  const HALL = { x0: -9, x1: 39, z0: -12, z1: 9, h: 9.5 };

  // ================================================================ lights
  scene.add(new THREE.HemisphereLight('#f2f6fa', '#8d908b', 0.8));
  const key = new THREE.DirectionalLight('#fff3e2', 2.4); key.position.set(-14, 26, 14); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 2.5;
  key.target.position.set(15, 0, -1); Object.assign(key.shadow.camera, { left: -30, right: 30, top: 18, bottom: -18, near: 1, far: 90 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03; scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#dfe8f2', 0.7); fill.position.set(20, 10, 20); scene.add(fill);

  // ================================================================ hall: epoxy floor, walls with windows, columns, roof + skylights, walkways
  { const ep = M.epoxy.clone(); ep.map = M.epoxy.map.clone(); ep.roughnessMap = M.epoxy.roughnessMap.clone(); for (const t of [ep.map, ep.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 6); t.needsUpdate = true; }
    const W = HALL.x1 - HALL.x0, Dp = HALL.z1 - HALL.z0, cx = (HALL.x0 + HALL.x1) / 2, cz = (HALL.z0 + HALL.z1) / 2;
    const fl = m.add(new THREE.PlaneGeometry(W, Dp), ep, cx, 0, cz, root, false); fl.rotation.x = -Math.PI / 2;
    const wall = M.wall.clone(); wall.normalMap = M.wall.normalMap.clone(); wall.normalMap.repeat.set(W / 1.2, 1); wall.normalMap.needsUpdate = true;
    m.box(W, HALL.h, 0.25, wall, cx, HALL.h / 2, HALL.z0); m.box(0.25, HALL.h - 0.02, Dp - 0.26, wall, HALL.x0, HALL.h / 2 - 0.01, cz + 0.13);
    const sideWallInto = (G, z) => { const g = maker(G); g.box(W, 1.1, 0.25, wall, cx, 1.65, z); g.box(W, 3.3, 0.25, wall, cx, HALL.h - 1.65, z);
      for (let x = HALL.x0 + 2; x < HALL.x1 - 1; x += 4) { g.add(new THREE.BoxGeometry(3.6, 3.9, 0.06), M.glass, x + 1.8, 4.15, z, G, false); g.box(0.12, 4.0, 0.3, M.dark, x, 4.15, z); } g.box(W, 0.12, 0.3, M.dark, cx, 2.2, z); g.box(W, 0.12, 0.3, M.dark, cx, 6.15, z); };
    SOUTH = new THREE.Group(); root.add(SOUTH);
    sideWallInto(SOUTH, HALL.z1);
    m.box(W, 1.1, 0.25, wall, cx, 0.55, HALL.z1);   // cut-away parapet that stays when the south wall is hidden
    // east wall with the dock door at the pallet exit
    m.box(0.25, HALL.h, (sim.EXIT.z - 1.6) - HALL.z0, wall, HALL.x1, HALL.h / 2, (HALL.z0 + sim.EXIT.z - 1.6) / 2); m.box(0.25, HALL.h, HALL.z1 - (sim.EXIT.z + 1.6), wall, HALL.x1, HALL.h / 2, (HALL.z1 + sim.EXIT.z + 1.6) / 2);
    m.box(0.25, HALL.h - 3.2, 3.2, wall, HALL.x1, 3.2 + (HALL.h - 3.2) / 2, sim.EXIT.z); m.box(0.3, 0.2, 3.4, M.yellow, HALL.x1 - 0.05, 3.2, sim.EXIT.z);
    for (const s of [-1, 1]) m.box(0.3, 3.2, 0.2, M.yellow, HALL.x1 - 0.05, 1.6, sim.EXIT.z + s * 1.6);
    // columns + roof trusses
    for (let x = HALL.x0 + 6; x < HALL.x1; x += 8) { m.box(0.45, HALL.h, 0.45, M.steel, x, HALL.h / 2, HALL.z0 + 0.4); maker(SOUTH).box(0.45, HALL.h, 0.45, M.steel, x, HALL.h / 2, HALL.z1 - 0.4); }   // south columns belong to the cut-away wall
    ROOF = new THREE.Group(); root.add(ROOF); const rf = maker(ROOF);
    for (let x = HALL.x0 + 6; x < HALL.x1; x += 8) { rf.box(0.25, 0.7, Dp, M.steel, x, HALL.h - 0.35, cz); }
    rf.box(W, 0.3, Dp, M.offwhite, cx, HALL.h + 0.15, cz);
    for (let x = HALL.x0 + 2; x < HALL.x1; x += 8) rf.add(new THREE.BoxGeometry(3.5, 0.05, Dp - 4), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 1.2 }), x + 2, HALL.h - 0.02, cz, ROOF, false);
    // LED high-bay lights
    for (let x = HALL.x0 + 3; x < HALL.x1; x += 6) for (const z of [-7, -1, 5]) { rf.cyl(0.35, 0.12, M.dark, x, HALL.h - 1.2, z, ROOF, 20); rf.cyl(0.02, 1.0, M.steel, x, HALL.h - 0.65, z, ROOF, 6); rf.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 20), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff8ee', emissiveIntensity: 2.4 }), x, HALL.h - 1.27, z, ROOF, false); }
    // walkways: yellow lines around the production line, green pedestrian lane along the south wall
    const lineM = new THREE.MeshStandardMaterial({ color: '#e3ad2c', roughness: 0.6 });
    const stripe = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), s = m.add(new THREE.PlaneGeometry(l, 0.1), lineM, (x0 + x1) / 2, 0.006, (z0 + z1) / 2, root, false); s.rotation.x = -Math.PI / 2; s.rotation.z = -Math.atan2(z1 - z0, x1 - x0); };
    stripe(-3, -3.4, 25, -3.4); stripe(-3, 2.6, 25, 2.6); stripe(25, -3.4, 25, 2.6); stripe(-3, -3.4, -3, 2.6);
    const lane = m.add(new THREE.PlaneGeometry(W - 2, 1.6), new THREE.MeshStandardMaterial({ color: '#5f8a63', roughness: 0.6 }), cx, 0.005, HALL.z1 - 1.6, root, false); lane.rotation.x = -Math.PI / 2;
  }

  // ================================================================ water treatment area (north): raw tank, sand + carbon filters, cartridge, UV/ozone, product tank; stainless pipe to the filler bowl
  { const tanks = [[-6, -8.8, 1.3, 4.2, M.stainless, '原水罐'], [-2.4, -9.4, 0.8, 3.0, M.white, '砂滤'], [-0.2, -9.4, 0.8, 3.0, M.white, '炭滤'], [2.2, -9.6, 0.35, 1.4, M.stainless, '精滤'], [4.2, -9.6, 0.3, 2.0, M.stainless, '杀菌'], [7.2, -8.8, 1.2, 4.0, M.stainless, '成品水罐']];
    for (const [x, z, r, h, mat, name] of tanks) { m.cyl(r, h, mat, x, 0.5 + h / 2, z, root, 40); m.add(new THREE.SphereGeometry(r, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat, x, 0.5 + h, z);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; m.cyl(0.06, 0.5, M.steel, x + Math.cos(a) * r * 0.8, 0.25, z + Math.sin(a) * r * 0.8, root, 10); }
      m.cyl(r * 1.01, 0.12, M.blueGray, x, 0.5 + h * 0.62, z, root, 40);
      const tag = m.add(new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshStandardMaterial({ map: signTex([[name, 150, 0.5, '#111']], { w: 512, h: 170, bg: '#f4f2ec' }) }), x, 0.5 + h * 0.42, z + r + 0.01, root, false); }
    // pipes: satin (rougher) metal so the long thin highlight is wide and stable instead of a 1-px line that crawls
    const pipeSS = M.stainless.clone(); pipeSS.roughness = 0.6; pipeSS.metalness = 0.8;
    const pipe = (pts, r = 0.07) => m.tube(pts.map(p => V(...p)), r, pipeSS, root, 200, 0.05);
    pipe([[-6, 1.0, -7.5], [-6, 1.0, -6.6], [-2.4, 1.0, -6.6], [-2.4, 1.0, -8.6]]); pipe([[-2.4, 3.1, -9.4], [-2.4, 3.9, -9.4], [-0.2, 3.9, -9.4], [-0.2, 3.1, -9.4]]);
    pipe([[-0.2, 1.0, -8.6], [-0.2, 1.0, -7.6], [2.2, 1.0, -7.6], [2.2, 1.0, -9.25]]); pipe([[2.2, 1.9, -9.6], [2.2, 2.4, -9.6], [4.2, 2.4, -9.6], [4.2, 2.5, -9.6]]);
    pipe([[4.2, 0.9, -9.3], [4.2, 0.9, -7.6], [6.0, 0.9, -7.6]]);
    // product water: tank → overhead rack → filler bowl
    const F = rot.filler; pipe([[7.2, 4.5, -8.8], [7.2, 6.2, -8.8], [7.2, 6.2, -4.0], [F.cx, 6.2, -4.0], [F.cx, 6.2, F.cz], [F.cx, Y0 + 1.75, F.cz]], 0.08);
    // pipe rack along the north side
    for (let x = -7; x < 37; x += 4) { m.box(0.14, 6.6, 0.14, M.steel, x, 3.3, -4.6); m.box(0.14, 0.14, 1.4, M.steel, x, 6.5, -4.2); }
    for (const [z, mat, r] of [[-4.0, pipeSS, 0.08], [-4.35, M.blueGray.clone(), 0.1], [-4.7, M.orange.clone(), 0.05]]) { mat.roughness = 0.65; const p = m.add(new THREE.CylinderGeometry(r, r, 44, 32), mat, 15, 6.6 + r, z); p.rotation.z = Math.PI / 2; }
  }

  // ================================================================ blow moulder: cabinet with glass, rotating 16-cavity wheel, preform rail + heating oven
  const B = rot.blow; const blowWheel = new THREE.Group(); blowWheel.position.set(B.cx, 0, B.cz); root.add(blowWheel); const bw = maker(blowWheel);
  { bw.cyl(B.R + 0.35, 0.12, M.stainless, 0, Y0 - 0.08, 0, blowWheel, 64); bw.cyl(0.35, 2.2, M.stainless, 0, 1.4, 0, blowWheel, 32); bw.cyl(B.R + 0.3, 0.1, M.steel, 0, 2.3, 0, blowWheel, 64);
    for (let k = 0; k < SPEC.blow.N; k++) { const a = k / SPEC.blow.N * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * B.R, 0, Math.sin(a) * B.R); g.rotation.y = -a; blowWheel.add(g); const q = maker(g);
      q.box(0.05, 1.35, 0.05, M.steel, 0.22, Y0 + 0.62, 0); q.cyl(0.02, 0.5, M.stainless, 0, Y0 + 0.75, 0, g, 10); q.box(0.12, 0.08, 0.12, M.dark, 0, Y0 + 1.0, 0);
      const L = new THREE.Group(), R = new THREE.Group(); g.add(L, R); for (const [grp, s] of [[L, -1], [R, 1]]) { const h = maker(grp); h.box(0.16, 0.36, 0.06, M.stainless, 0, Y0 + 0.17, s * 0.075); h.box(0.17, 0.05, 0.07, M.dark, 0, Y0 + 0.36, s * 0.075); }
      g.userData.halves = [L, R]; } }
  const blowCab = new THREE.Group(); root.add(blowCab); const bc = maker(blowCab);
  { const x0 = B.cx - 1.9, x1 = B.cx + 1.9, z0 = B.cz - 1.9, z1 = B.cz + 1.9, cx = B.cx, cz = B.cz;
    bc.box(3.9, 0.9, 3.9, M.white, cx, 0.45, cz); bc.box(3.92, 0.1, 3.92, M.orange, cx, 0.55, cz); bc.box(3.86, 0.02, 3.86, M.stainless, cx, 0.905, cz); bc.box(3.9, 0.35, 3.9, M.white, cx, 2.95, cz); bc.box(3.92, 0.06, 3.92, M.dark, cx, 2.78, cz);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) bc.box(0.1, 2.0, 0.1, M.dark, x, 1.9, z);
    for (const z of [z0, z1]) bc.add(new THREE.PlaneGeometry(3.7, 1.8), M.glass, cx, 1.9, z, blowCab, false);
    { const p = bc.add(new THREE.PlaneGeometry(3.7, 1.8), M.glass, x0, 1.9, cz, blowCab, false); p.rotation.y = Math.PI / 2; }
    bc.box(0.5, 1.6, 0.45, M.white, x1 + 0.45, 0.8, z1 - 0.4); bc.box(0.6, 0.45, 0.08, M.dark, x1 + 0.45, 1.85, z1 - 0.4); bc.box(0.52, 0.36, 0.02, M.screen, x1 + 0.45, 1.86, z1 - 0.35); }
  // preform oven (U-shaped heater) + infeed rail on the west side
  const preRail = new THREE.CatmullRomCurve3([V(B.cx - 5.5, Y0 + 0.2, B.cz + 2.6), V(B.cx - 2.6, Y0 + 0.2, B.cz + 2.6), V(B.cx - 1.6, Y0 + 0.2, B.cz + 1.5), V(B.cx + Math.cos(0.35) * B.R, Y0 + 0.2, B.cz + Math.sin(0.35) * B.R)], false, 'catmullrom', 0.3);
  { m.tube(preRail.getPoints(40).map(p => p.clone().add(V(0, 0.07, 0))), 0.012, M.steel, root, 80, 0.3);
    m.box(3.4, 1.3, 0.9, M.white, B.cx - 4.0, 0.65 + 0.6, B.cz + 2.6); m.box(3.42, 0.1, 0.92, M.orange, B.cx - 4.0, 1.95, B.cz + 2.6);
    m.add(new THREE.BoxGeometry(3.2, 0.25, 0.02), new THREE.MeshStandardMaterial({ color: '#3a1a0a', emissive: '#ff5a1a', emissiveIntensity: 1.8 }), B.cx - 4.0, 1.25, B.cz + 3.06, root, false);
    m.box(1.6, 2.0, 1.6, M.stainless, B.cx - 6.8, 1.0, B.cz + 2.6); m.add(new THREE.ConeGeometry(0.8, 0.6, 4), M.stainless, B.cx - 6.8, 2.3, B.cz + 2.6).rotation.y = Math.PI / 4; }
  const PRE_N = 60, pre = new THREE.InstancedMesh(lathe([[0.001, 0.19], [0.008, 0.192], [0.0115, 0.2], [0.012, 0.25], [0.012, 0.272], [0.0125, 0.282], [0.0135, 0.29], [0.0135, 0.305]], 12).translate(0, -0.19, 0),
    new THREE.MeshStandardMaterial({ color: '#9ec7e6', roughness: 0.14, metalness: 0.0, transparent: true, opacity: 0.72, depthWrite: false }), PRE_N); pre.castShadow = false; root.add(pre);
  const preLen = preRail.getLength(), PRE_V = 0.32;

  // ================================================================ air conveyor (neck-guided) along the air segment
  { const A = sim.seg.air, len = A.len, cx = A.x0 + Math.cos(A.h) * len / 2, cz = A.z0 + Math.sin(A.h) * len / 2;
    m.box(len - 1.8, 0.22, 0.34, M.stainless, cx + 0.9, Y0 + 0.5, cz); m.box(len - 1.8, 0.04, 0.36, M.orange, cx + 0.9, Y0 + 0.63, cz);
    for (const s of [-1, 1]) m.box(len - 1.8, 0.012, 0.012, M.steel, cx + 0.9, Y0 + 0.285, cz + s * 0.026);
    for (let x = A.x0 + 2.4; x < A.x0 + len; x += 1.6) { m.box(0.07, Y0 + 0.62, 0.07, M.steel, x, (Y0 + 0.62) / 2, cz - 0.42); m.box(0.07, 0.07, 0.48, M.steel, x, Y0 + 0.58, cz - 0.2); }
    for (let x = A.x0 + 3.0; x < A.x0 + len - 0.8; x += 2.8) { m.box(0.6, 0.34, 0.5, M.white, x, Y0 + 0.82, cz); m.cyl(0.15, 0.06, M.dark, x, Y0 + 1.0, cz, root, 24); } }

  // ================================================================ monobloc: base, guards, stars, filler carousel (60 valves + bowl), capper (18 heads + cap sorter)
  const wheelGroups = {};
  const star = (key) => { const w = rot[key], g = new THREE.Group(); g.position.set(w.cx, 0, w.cz); root.add(g); const q = maker(g);
    const disk = new THREE.Shape(); const N = w.N, R = w.R + 0.06; for (let i = 0; i <= N * 8; i++) { const a = i / (N * 8) * Math.PI * 2, k = (i % 8) / 8; const r = (k > 0.15 && k < 0.85) ? R : w.R - 0.03;
      const x = Math.cos(a) * r, z = Math.sin(a) * r; i ? disk.lineTo(x, z) : disk.moveTo(x, z); }
    for (const yy of [Y0 + 0.05, Y0 + 0.2]) { const geo = new THREE.ExtrudeGeometry(disk, { depth: 0.025, bevelEnabled: false }); geo.rotateX(Math.PI / 2); const d = q.add(geo, M.stainless, 0, yy, 0, g); }
    q.cyl(0.05, 0.5, M.steel, 0, Y0 + 0.05, 0, g, 16); wheelGroups[key] = g; return g; };
  for (const k of ['inStar', 'midStar', 'outStar']) star(k);
  const F = rot.filler, filler = new THREE.Group(); filler.position.set(F.cx, 0, F.cz); root.add(filler); const fq = maker(filler);
  fq.cyl(F.R + 0.2, 0.06, M.stainless, 0, Y0 - 0.03, 0, filler, 72); fq.cyl(0.3, 2.0, M.stainless, 0, Y0 + 1.0, 0, filler, 32);
  fq.cyl(F.R * 0.62, 0.42, M.stainless, 0, Y0 + 1.55, 0, filler, 64); fq.add(new THREE.SphereGeometry(F.R * 0.62, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.stainless, 0, Y0 + 1.76, 0).scale.y = 0.3;
  const valves = []; for (let k = 0; k < SPEC.filler.N; k++) { const a = k / SPEC.filler.N * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * F.R, 0, Math.sin(a) * F.R); filler.add(g); const q = maker(g);
    q.cyl(0.012, 0.7, M.stainless, 0, Y0 + 1.0, 0, g, 8); const v_ = new THREE.Group(); g.add(v_); const vq = maker(v_); vq.cyl(0.03, 0.12, M.stainless, 0, Y0 + 0.46, 0, v_, 14); vq.cyl(0.01, 0.06, M.dark, 0, Y0 + 0.37, 0, v_, 8);
    valves.push(v_); }
  const C = rot.capper, capper = new THREE.Group(); capper.position.set(C.cx, 0, C.cz); root.add(capper); const cq = maker(capper);
  cq.cyl(C.R + 0.15, 0.05, M.stainless, 0, Y0 - 0.03, 0, capper, 48); cq.cyl(0.14, 1.6, M.stainless, 0, Y0 + 0.8, 0, capper, 24); cq.cyl(C.R + 0.08, 0.25, M.white, 0, Y0 + 1.25, 0, capper, 48);
  const heads = []; for (let k = 0; k < SPEC.capper.N; k++) { const a = k / SPEC.capper.N * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * C.R, 0, Math.sin(a) * C.R); capper.add(g);
    const sp = new THREE.Group(); g.add(sp); const sq = maker(sp); sq.cyl(0.01, 0.6, M.stainless, 0, Y0 + 0.95, 0, sp, 8); sq.cyl(0.028, 0.08, M.stainless, 0, Y0 + 0.4, 0, sp, 16); sq.cyl(0.022, 0.015, M.rubber, 0, Y0 + 0.355, 0, sp, 16); heads.push(sp); }
  // cap sorter bowl + chute above the capper
  { const bx = C.cx + 0.9, bz = C.cz + 0.9; m.cyl(0.5, 0.35, M.stainless, bx, 2.85, bz, root, 40); m.cyl(0.05, 1.7, M.steel, bx, 1.85, bz, root, 10);
    m.tube([V(bx - 0.2, 2.7, bz - 0.2), V(C.cx + 0.4, 2.2, C.cz + 0.3), V(C.cx + 0.2, Y0 + 0.5, C.cz + 0.25)], 0.025, M.stainless, root, 60, 0.4); }
  // monobloc frame, glass guards, top canopy, HMI
  const monoStart = root.children.length; let BEACON;
  { const bb = { x0: rot.inStar.cx - 0.7, x1: Math.max(F.cx + F.R, C.cx + C.R) + 0.75, z0: F.cz - F.R - 0.6, z1: rot.outStar.cz + 0.75 }, cx = (bb.x0 + bb.x1) / 2, cz = (bb.z0 + bb.z1) / 2, w = bb.x1 - bb.x0, d = bb.z1 - bb.z0;
    m.box(w, Y0 - 0.06, d, M.white, cx, (Y0 - 0.06) / 2, cz); m.box(w + 0.02, 0.1, d + 0.02, M.orange, cx, 0.5, cz); m.box(w + 0.03, 0.02, d + 0.03, M.stainless, cx, Y0 - 0.05, cz);
    const GH = 2.0, gy = Y0 + GH / 2; for (const [x, z] of [[bb.x0, bb.z0], [bb.x1, bb.z0], [bb.x0, bb.z1], [bb.x1, bb.z1]]) m.box(0.08, GH + 0.6, 0.08, M.dark, x, gy + 0.3, z);
    m.add(new THREE.PlaneGeometry(w, GH), M.glass, cx, gy, bb.z0, root, false); m.add(new THREE.PlaneGeometry(w, GH), M.glass, cx, gy, bb.z1, root, false);
    { const p = m.add(new THREE.PlaneGeometry(d, GH), M.glass, bb.x1, gy, cz, root, false); p.rotation.y = Math.PI / 2; }
    for (const z of [bb.z0, bb.z1]) { m.box(w, 0.07, 0.07, M.dark, cx, Y0 + GH, z); m.box(w, 0.07, 0.07, M.dark, cx, Y0 + 0.02, z); }
    m.box(w + 0.1, 0.12, d + 0.1, M.white, cx, Y0 + GH + 0.66, cz); m.box(w + 0.12, 0.04, d + 0.12, M.orange, cx, Y0 + GH + 0.58, cz);
    m.box(0.7, 0.5, 0.08, M.dark, bb.x0 - 0.45, 1.6, bb.z1 + 0.2); m.box(0.6, 0.38, 0.02, M.screen, bb.x0 - 0.45, 1.62, bb.z1 + 0.25); m.box(0.08, 1.4, 0.08, M.steel, bb.x0 - 0.45, 0.7, bb.z1 + 0.2);   // west side: keeps the outfeed follow-shot clear
    // stack light (green / amber / red), driven by the line state from the app
    BEACON = {}; m.cyl(0.03, 0.5, M.steel, bb.x0 + 0.1, Y0 + GH + 0.85, bb.z0 + 0.1, root, 10);
    [['red', '#ff3b30', 1.32], ['amber', '#ffb020', 1.2], ['green', '#3ddc6a', 1.08]].forEach(([k, c, y]) => { const mat = new THREE.MeshStandardMaterial({ color: '#333', emissive: c, emissiveIntensity: 0 });
      BEACON[k] = mat; m.cyl(0.065, 0.11, mat, bb.x0 + 0.1, Y0 + GH + y, bb.z0 + 0.1, root, 20); }); BEACON.green.emissiveIntensity = 2; }
  const monoParts = root.children.slice(monoStart);

  // ================================================================ outfeed conveyor + inspection + coder + labeller + shrink tunnel
  const O = sim.seg.outfeed, oX = d => O.x0 + Math.cos(O.h) * d, oZ = d => O.z0 + Math.sin(O.h) * d;
  const conveyorStraight = (x0, z0, len, w = 0.2, y = Y0, legs = 1.2) => { const cx = x0 + len / 2; m.box(len, 0.08, w + 0.06, M.stainless, cx, y - 0.04, z0);
    m.box(len, 0.012, w, S('#3a3d40', { roughness: 0.6 }), cx, y - 0.003, z0); for (const s of [-1, 1]) { m.box(len, 0.035, 0.012, M.stainless, cx, y + 0.11, z0 + s * (0.058)); m.box(len, 0.12, 0.03, M.stainless, cx, y - 0.1, z0 + s * (w / 2 + 0.03)); }
    for (let x = x0 + 0.3; x < x0 + len; x += legs) for (const s of [-1, 1]) m.box(0.05, y - 0.15, 0.05, M.steel, x, (y - 0.15) / 2, z0 + s * (w / 2 + 0.03)); };
  conveyorStraight(O.x0 - 0.15, O.z0, O.len + 0.15);
  { const O_ = SPEC.outfeed;
    const xi = oX(O_.inspectAt); m.add(new THREE.BoxGeometry(0.6, 0.4, 0.03), new THREE.MeshStandardMaterial({ color: '#dfe9ef', emissive: '#eef6ff', emissiveIntensity: 0.12 }), xi, Y0 + 0.24, O.z0 - 0.3, root, false);
    m.box(0.7, 0.5, 0.06, M.dark, xi, Y0 + 0.24, O.z0 - 0.34); m.box(0.25, 0.18, 0.28, M.dark, xi, Y0 + 0.4, O.z0 + 0.62); m.cyl(0.05, 0.1, M.rubber, xi, Y0 + 0.4, O.z0 + 0.46, root, 16).rotation.x = Math.PI / 2;
    m.box(0.06, 0.9, 0.06, M.steel, xi, (Y0 + 0.3) / 2, O.z0 + 0.62); INSPECT_LIGHT = new THREE.PointLight('#e8f4ff', 0, 1.5, 2); INSPECT_LIGHT.position.set(xi, Y0 + 0.4, O.z0 + 0.3); root.add(INSPECT_LIGHT);
    const xc = oX(O_.coderAt); m.box(0.32, 0.24, 0.22, M.white, xc, Y0 + 0.36, O.z0 + 0.24); m.box(0.07, 0.06, 0.1, M.dark, xc, Y0 + 0.33, O.z0 + 0.1); m.box(0.16, 0.1, 0.02, M.screen, xc, Y0 + 0.4, O.z0 + 0.36);
    m.box(0.45, 0.8, 0.4, M.white, xc, 0.4, O.z0 + 0.75); m.tube([V(xc, Y0 + 0.45, O.z0 + 0.3), V(xc, Y0 + 0.6, O.z0 + 0.6), V(xc, 0.8, O.z0 + 0.75)], 0.012, M.dark, root, 20, 0.4);
    const xl = oX(O_.labelAt); m.box(0.7, 1.0, 0.7, M.white, xl, Y0 + 0.95, O.z0); m.box(0.72, 0.08, 0.72, M.orange, xl, Y0 + 0.5, O.z0); m.add(new THREE.PlaneGeometry(0.5, 0.35), M.glass, xl, Y0 + 0.95, O.z0 + 0.36, root, false);
    for (const s of [-1, 1]) m.box(0.06, Y0 + 0.5, 0.06, M.steel, xl + s * 0.3, (Y0 + 0.5) / 2, O.z0 + 0.3);
    const roll = m.cyl(0.22, 0.2, M.label, xl - 0.2, Y0 + 1.6, O.z0 - 0.45, root, 32); roll.rotation.x = Math.PI / 2; LABEL_ROLL = roll;
    const t0 = oX(O_.tunnel[0]), t1 = oX(O_.tunnel[1]), tl = t1 - t0, tx = (t0 + t1) / 2;
    m.box(tl, 0.08, 0.6, M.stainless, tx, Y0 + 0.62, O.z0); m.box(tl, 0.55, 0.04, M.stainless, tx, Y0 + 0.33, O.z0 - 0.3);
    for (const x of [t0, t1]) m.box(0.05, 0.62, 0.6, M.stainless, x, Y0 + 0.31, O.z0);
    m.add(new THREE.PlaneGeometry(tl - 0.1, 0.5), M.glass, tx, Y0 + 0.33, O.z0 + 0.3, root, false);
    m.add(new THREE.BoxGeometry(tl - 0.1, 0.03, 0.4), new THREE.MeshStandardMaterial({ color: '#3a1a0a', emissive: '#ff8a4a', emissiveIntensity: 1.1 }), tx, Y0 + 0.57, O.z0, root, false);
    m.box(1.0, 1.6, 0.6, M.white, tx, 0.8, O.z0 - 0.75); m.box(0.4, 0.3, 0.02, M.screen, tx, 1.25, O.z0 - 0.44); }

  // ================================================================ reject gate (pusher on the -z side) and reject table (+z side)
  const REJ = sim.REJ, gx = oX(REJ.at); let PUSHER;
  { m.box(0.22, 0.16, 0.16, M.blueGray, gx, Y0 + 0.13, O.z0 - 0.3); m.cyl(0.02, 0.3, M.steel, gx, Y0 + 0.13, O.z0 - 0.18, root, 12).rotation.x = Math.PI / 2;
    PUSHER = new THREE.Group(); PUSHER.position.set(gx, Y0 + 0.13, O.z0 - 0.08); root.add(PUSHER); maker(PUSHER).box(0.12, 0.1, 0.02, M.orange, 0, 0, 0, PUSHER);
    const tz = O.z0 + REJ.side + 0.06, tw = REJ.table.slots * 0.105 + 0.45, tx = gx + 0.03 + (0.2 + (REJ.table.slots - 1) * 0.105) / 2; m.box(tw, 0.04, 0.3, M.stainless, tx, Y0 - 0.02, tz); m.box(tw, 0.06, 0.02, M.red, tx, Y0 + 0.03, tz + 0.16);
    for (const sx of [-1, 1]) m.box(0.04, Y0, 0.04, M.steel, tx + sx * tw / 2, Y0 / 2, tz); m.box(0.3, 0.12, 0.25, M.stainless, gx, Y0 - 0.05, O.z0 + 0.2);
    const sign = m.add(new THREE.PlaneGeometry(0.32, 0.12), new THREE.MeshStandardMaterial({ map: signTex([['剔除', 120, 0.55, '#fff']], { w: 256, h: 96, bg: '#c0392b' }) }), tx, Y0 + 0.12, tz + 0.175, root, false); }
  // ================================================================ shrink packer (END → packStart) + pack conveyor (rollers) + robot cell + pallet line + wrapper
  { const x0 = sim.END.x, x1 = sim.packStart.x, cx = (x0 + x1) / 2, z = sim.END.z, L = x1 - x0;
    m.box(L, 0.95, 1.3, M.white, cx, 0.475, z); m.box(L + 0.02, 0.1, 1.32, M.orange, cx, 0.6, z); m.box(L, 1.0, 1.3, M.white, cx, 1.95, z); m.box(L + 0.02, 0.06, 1.32, M.dark, cx, 1.45, z);
    for (const s of [-1, 1]) { const g = m.add(new THREE.PlaneGeometry(L - 0.2, 0.45), new THREE.MeshStandardMaterial({ color: '#1b2026', roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.85 }), cx, 1.2, z + s * 0.655, root, false); g.rotation.y = s < 0 ? Math.PI : 0;
      m.add(new THREE.BoxGeometry(L - 0.3, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: '#3a1a0a', emissive: '#ff8a4a', emissiveIntensity: 0.9 }), cx, 1.05, z + s * 0.66, root, false); }
    for (const [x, zz] of [[x0, z - 0.65], [x1, z - 0.65], [x0, z + 0.65], [x1, z + 0.65]]) m.box(0.08, 2.45, 0.08, M.dark, x, 1.22, zz);
    m.cyl(0.25, 1.1, M.wrap, cx - 0.4, 2.9, z, root, 24).rotation.x = Math.PI / 2; m.box(0.5, 0.35, 0.03, M.screen, cx + 0.5, 2.2, z + 0.66);
    // pack conveyor: rollers
    const P0 = sim.packStart, PL_ = SPEC.pack.len; m.box(PL_ + 0.4, 0.12, 0.62, M.dark, P0.x + PL_ / 2 + 0.2, 0.8, P0.z); for (const s of [-1, 1]) m.box(PL_ + 0.4, 0.08, 0.04, M.yellow, P0.x + PL_ / 2 + 0.2, 0.9, P0.z + s * 0.33);
    const RN = Math.floor(PL_ / 0.1), rollers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 12), M.stainless, RN); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
    for (let i = 0; i < RN; i++) { m4.compose(V(P0.x + 0.05 + i * 0.1, 0.855, P0.z), q, V(1, 1, 1)); rollers.setMatrixAt(i, m4); } rollers.receiveShadow = true; root.add(rollers);
    for (let x = P0.x + 0.4; x < P0.x + PL_; x += 1.4) for (const s of [-1, 1]) m.box(0.06, 0.75, 0.06, M.steel, x, 0.37, P0.z + s * 0.28);
    // pallet roller line: stack → wrapper → exit (door)
    const zP = sim.STACK.z, xa = sim.STACK.x - 1.0, xb = sim.EXIT.x + 1.0; m.box(xb - xa, 0.12, 1.1, M.dark, (xa + xb) / 2, 0.08, zP);
    const PRN = Math.floor((xb - xa) / 0.16), prol = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 12), M.steel, PRN);
    for (let i = 0; i < PRN; i++) { m4.compose(V(xa + 0.08 + i * 0.16, 0.13, zP), q, V(1, 1, 1)); prol.setMatrixAt(i, m4); } root.add(prol);
    // robot cell fence (mesh panels + posts), with an opening for the pack line and the pallet line
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.5, metalness: 0.4, transparent: true, opacity: 0.55, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, [6, 3]), alphaTest: 0.3 });
    const fx0 = sim.ROBOT.x - 1.6, fx1 = sim.STACK.x + 1.3, fz0 = sim.packStart.z - 0.7, fz1 = sim.STACK.z + 1.0;
    const fence = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); const p = m.add(new THREE.PlaneGeometry(l, 2.0), fenceMat, (x0 + x1) / 2, 1.1, (z0 + z1) / 2, root, false); p.rotation.y = -Math.atan2(z1 - z0, x1 - x0); p.material.side = THREE.DoubleSide;
      for (let k = 0; k <= Math.ceil(l / 1.5); k++) { const u = k / Math.ceil(l / 1.5); m.box(0.06, 2.2, 0.06, M.yellow, x0 + (x1 - x0) * u, 1.1, z0 + (z1 - z0) * u); } };
    fence(fx0, fz0 - 0.0, fx0, fz1); fence(fx0, fz1, fx1 - 1.0, fz1); fence(fx0, fz0, sim.packStart.x + 4.0, fz0);
    // wrapper: turntable + mast + carriage
    const Wp = sim.WRAP; m.cyl(1.0, 0.12, M.dark, Wp.x, 0.06, Wp.z, root, 48); m.box(0.24, 3.0, 0.24, M.white, Wp.x, 1.5, Wp.z - 1.25); m.box(0.26, 0.12, 0.26, M.orange, Wp.x, 3.05, Wp.z - 1.25);
    m.box(0.6, 1.4, 0.5, M.white, Wp.x + 1.1, 0.7, Wp.z - 1.2); m.box(0.4, 0.3, 0.02, M.screen, Wp.x + 1.1, 1.1, Wp.z - 0.94); }
  const WRAP_CARRIAGE = new THREE.Group(); root.add(WRAP_CARRIAGE); { const c = maker(WRAP_CARRIAGE); c.box(0.4, 0.5, 0.35, M.stainless, 0, 0, 0); c.cyl(0.08, 0.55, M.wrap, 0, 0, 0.25, WRAP_CARRIAGE, 20); }
  WRAP_CARRIAGE.position.set(sim.WRAP.x, 0.6, sim.WRAP.z - 1.0);

  // ================================================================ palletising robot (IK on the sim's gripper path)
  const R0 = sim.ROBOT, robot = new THREE.Group(); robot.position.set(R0.x, 0, R0.z); root.add(robot); const ro = maker(robot);
  ro.cyl(0.42, 0.4, M.dark, 0, 0.2, 0, robot, 32); const turret = new THREE.Group(); turret.position.y = 0.4; robot.add(turret); const tq = maker(turret);
  tq.cyl(0.36, 0.5, M.orange, 0, 0.25, 0, turret, 32); tq.box(0.5, 0.4, 0.5, M.orange, 0, 0.55, 0);
  const SH_Y = 0.8, L1 = 1.35, L2 = 1.3; const sh = new THREE.Group(); sh.position.y = SH_Y; turret.add(sh); { const s = maker(sh); s.cyl(0.2, 0.46, M.dark, 0, 0, 0, sh, 24).rotation.x = Math.PI / 2; s.box(L1, 0.26, 0.26, M.orange, L1 / 2, 0, 0); }
  const el = new THREE.Group(); el.position.x = L1; sh.add(el); { const s = maker(el); s.cyl(0.16, 0.4, M.dark, 0, 0, 0, el, 24).rotation.x = Math.PI / 2; s.box(L2, 0.2, 0.2, M.orange, L2 / 2, 0, 0); s.cyl(0.03, L2 * 0.9, M.dark, L2 / 2, 0.12, 0, el, 8).rotation.z = Math.PI / 2; }
  const wr = new THREE.Group(); wr.position.x = L2; el.add(wr); { const s = maker(wr); s.cyl(0.11, 0.24, M.dark, 0, 0, 0, wr, 20).rotation.x = Math.PI / 2; s.cyl(0.08, 0.22, M.steel, 0, -0.12, 0, wr, 16); }
  const gripper = new THREE.Group(); root.add(gripper); { const g = maker(gripper); g.box(0.95, 0.08, 0.32, M.steel, 0, 0.04, 0); g.box(0.9, 0.06, 0.26, M.dark, 0, 0.12, 0); for (const s of [-1, 1]) g.box(0.95, 0.24, 0.02, M.steel, 0, -0.1, s * 0.15); g.cyl(0.07, 0.1, M.steel, 0, 0.2, 0, gripper, 16); }
  const GRIP_H = 0.27;
  function solveRobot(target) {   // target = gripper top point
    const dx = target.x - R0.x, dz = target.z - R0.z, yaw = Math.atan2(dz, dx); turret.rotation.y = -yaw;
    const r = Math.hypot(dx, dz), hgt = target.y + 0.24 - (0.4 + SH_Y); const Dd = Math.min(Math.hypot(r, hgt), L1 + L2 - 0.02);
    const a1 = Math.atan2(hgt, r) + Math.acos((L1 * L1 + Dd * Dd - L2 * L2) / (2 * L1 * Dd)), a2 = -(Math.PI - Math.acos((L1 * L1 + L2 * L2 - Dd * Dd) / (2 * L1 * L2)));
    sh.rotation.z = a1; el.rotation.z = a2; wr.rotation.z = -(a1 + a2) - Math.PI / 2 + Math.PI / 2; }

  // ================================================================ instanced product: bottles, packs, pallets
  const MAXB = Math.ceil(sim.T_LINE / SPEC.dt) + 8;
  const petClear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.06, transparent: true, opacity: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.9, depthWrite: false });
  const waterM = new THREE.MeshPhysicalMaterial({ color: '#79c3e6', roughness: 0.05, transparent: true, opacity: 0.62, clearcoat: 1, emissive: '#2a86b8', emissiveIntensity: 0.14 });
  const iBody = new THREE.InstancedMesh(lathe(BOTTLE), petClear, MAXB); iBody.renderOrder = 2;
  const iWater = new THREE.InstancedMesh(lathe([[0.001, 0.004], [0.043, 0.006], [0.043, 0.2], [0.038, 0.232], [0.02, 0.27], [0.001, 0.27]]), waterM, MAXB); iWater.renderOrder = 1;
  const iCap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 18), M.blue, MAXB);
  const iSleeve = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0465, 0.0465, 0.07, 28, 1, true), M.label, MAXB);
  const codeTex = signTex([['2026.10.28  A1', 120, 0.5, '#111']], { w: 512, h: 96, bg: '#d9e9f2' });
  const iCode = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, 0.008), new THREE.MeshBasicMaterial({ map: codeTex, transparent: true }), MAXB);
  const iNG = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 20, 1, true).translate(0, 0.16, 0), new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), MAXB);
  iNG.renderOrder = 6;
  for (const im of [iBody, iWater, iCap, iSleeve, iCode, iNG]) { im.frustumCulled = false; im.castShadow = false; root.add(im); }
  // pack = 6 bottles + film (merged geometry per material)
  const packParts = (() => { const b = [], w = [], c = [], s = []; const bg = lathe(BOTTLE, 14), wg = lathe([[0.001, 0.004], [0.043, 0.006], [0.043, 0.2], [0.038, 0.232], [0.001, 0.232]], 14), cg = new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 12), sg = new THREE.CylinderGeometry(0.0465, 0.0465, 0.07, 18, 1, true);
    for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.092, z = (Math.floor(i / 3) - 0.5) * 0.092; b.push(bg.clone().translate(x, 0, z)); w.push(wg.clone().translate(x, 0, z)); c.push(cg.clone().translate(x, 0.316, z)); s.push(sg.clone().translate(x, 0.13, z)); }
    return { body: mergeGeometries(b), water: mergeGeometries(w), cap: mergeGeometries(c), sleeve: mergeGeometries(s), film: new THREE.BoxGeometry(0.285, 0.33, 0.195).translate(0, 0.165, 0) }; })();
  const MAXP = 520; const filmM = new THREE.MeshPhysicalMaterial({ color: '#eef4f6', roughness: 0.15, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false });
  const pBody = new THREE.InstancedMesh(packParts.body, M.white, MAXP), pWater = new THREE.InstancedMesh(packParts.water, waterM, MAXP), pCap = new THREE.InstancedMesh(packParts.cap, M.blue, MAXP),
    pSleeve = new THREE.InstancedMesh(packParts.sleeve, M.label, MAXP), pFilm = new THREE.InstancedMesh(packParts.film, filmM, MAXP);
  // print on the two long sides of the shrink film (texture set by the page; invisible until then)
  const pPrint = new THREE.InstancedMesh(mergeGeometries([new THREE.PlaneGeometry(0.24, 0.12).translate(0, 0.2, 0.0985), new THREE.PlaneGeometry(0.24, 0.12).rotateY(Math.PI).translate(0, 0.2, -0.0985)]),
    new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, roughness: 0.4, visible: false }), MAXP); pPrint.frustumCulled = false; root.add(pPrint);
  pBody.material = new THREE.MeshPhysicalMaterial({ color: '#e8f3f8', roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false });
  for (const im of [pBody, pWater, pCap, pSleeve, pFilm]) { im.frustumCulled = false; root.add(im); }
  const palletGeo = (() => { const g = []; const top = new THREE.BoxGeometry(1.2, 0.022, 0.1); for (let i = 0; i < 7; i++) g.push(top.clone().translate(0, 0.129, -0.45 + i * 0.15));
    for (const z of [-0.45, 0, 0.45]) g.push(new THREE.BoxGeometry(1.2, 0.078, 0.1).translate(0, 0.079, z)); for (const x of [-0.55, 0, 0.55]) for (const z of [-0.45, 0, 0.45]) g.push(new THREE.BoxGeometry(0.1, 0.04, 0.12).translate(x, 0.02, z)); return mergeGeometries(g); })();
  const iPallet = new THREE.InstancedMesh(palletGeo, M.cardboard, 6); iPallet.castShadow = iPallet.receiveShadow = true; iPallet.frustumCulled = false; root.add(iPallet);
  const iWrapFilm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.24, 1, 1.04).translate(0, 0.5, 0), filmM, 6); iWrapFilm.frustumCulled = false; root.add(iWrapFilm);

  // ================================================================ people (operators)
  const people = [];
  const addP = (o, x, z, ry, pose) => { const P = makePerson(M, Object.assign({ hair: 'helmet', sleeves: 'long', top: '#f2efe8', bottom: '#2e3440' }, o)); P.root.position.set(x, 0, z); P.root.rotation.y = ry; root.add(P.root); people.push([P, pose]); };
  addP({ seed: 61 }, F.cx + 2.7, F.cz - 2.2, -Math.PI * 0.6, 'stand'); addP({ seed: 62, top: '#5f8fb0' }, oX(3.4), O.z0 - 1.35, 0, 'stand'); addP({ seed: 63 }, sim.END.x - 1.6, sim.END.z + 1.5, Math.PI * 0.8, 'stand');
  addP({ seed: 64, top: '#e8742a' }, -4.6, -6.0, 0.6, 'phone');

  const details = addDetails({ root, M, sim, HALL, Y0 });
  // ---- anti-flicker pass: (a) floor decals get polygon offset, (b) transparent layers get a fixed draw order so the
  //      painter's sort never flips between frames: water < product PET < pack film / wrap < guard glass
  root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material];
    const flat = o.geometry.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 1e-6;
    if (flat) { const pos = new THREE.Vector3(); o.getWorldPosition(pos); if (pos.y < 0.03) { o.material = mats[0].clone(); o.material.polygonOffset = true; o.material.polygonOffsetFactor = -2; o.material.polygonOffsetUnits = -4; o.renderOrder = -1; } }
    if (mats.some(mm => mm.transparent)) { if (o.renderOrder === 0) o.renderOrder = mats.some(mm => mm === M.glass || mm.opacity <= 0.2) ? 10 : 5; } });
  iWater.renderOrder = 1; iBody.renderOrder = 2; pWater.renderOrder = 1; pBody.renderOrder = 2; pFilm.renderOrder = 3; iWrapFilm.renderOrder = 4; pre.renderOrder = 2;

  // ================================================================ per-frame update from the simulation
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qy = new THREE.Quaternion(), one = V(1, 1, 1), tmp = V(0, 0, 0), sc = V(1, 1, 1), Yax = V(0, 1, 0);
  const hide = (im, i) => { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); };
  let lastBs = [];
  function update(t) {
    // rotary machines
    blowWheel.rotation.y = -rotaryAngle(rot.blow, t);
    for (const k of ['inStar', 'midStar', 'outStar']) wheelGroups[k].rotation.y = -rotaryAngle(rot[k], t);
    filler.rotation.y = -rotaryAngle(rot.filler, t); capper.rotation.y = -rotaryAngle(rot.capper, t);
    // blow moulds open/close by where each cavity is relative to the product arc
    const bA = rotaryAngle(rot.blow, t), seg = sim.seg.blow;
    let ci = 0; for (const g of blowWheel.children) { if (!g.userData.halves) continue; const a = bA + ci * 2 * Math.PI / SPEC.blow.N; ci++;
      let u = ((a - seg.phi0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / seg.sweep; const closed = u > 0.12 && u < 0.82 ? 1 : 0; const open = 1 - closed;
      g.userData.halves[0].position.z = -0.06 * open; g.userData.halves[1].position.z = 0.06 * open; }
    // valves down / capper heads spin
    const fA = rotaryAngle(rot.filler, t), fs = sim.seg.filler; valves.forEach((v_, k) => { const a = fA + k * 2 * Math.PI / SPEC.filler.N; const u = ((a - fs.phi0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / fs.sweep;
      v_.position.y = u > 0.03 && u < 0.92 ? -0.035 : 0; });
    const cA = rotaryAngle(rot.capper, t), cs = sim.seg.capper; heads.forEach((h, k) => { const a = cA + k * 2 * Math.PI / SPEC.capper.N; const u = ((a - cs.phi0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / cs.sweep;
      const on = u > 0.0 && u < 1.0; h.position.y = on ? -0.03 * Math.sin(Math.min(1, u) * Math.PI) : 0.02; h.rotation.y = on ? t * 25 : 0; });
    LABEL_ROLL.rotation.y = t * 1.5;
    // preforms on the infeed rail: bottle n's preform is at the rail end exactly when n enters the wheel
    { const nNext = Math.floor(t / SPEC.dt) + 1; for (let j = 0; j < PRE_N; j++) { const n = nNext + j; const back = (n * SPEC.dt - t) * PRE_V; if (back > preLen) { hide(pre, j); continue; }
        const p = preRail.getPointAt(1 - back / preLen); m4.compose(V(p.x, Y0 + 0.19 + 0.0, p.z), q0, one); pre.setMatrixAt(j, m4); } pre.instanceMatrix.needsUpdate = true; }
    // bottles
    const Bs = sim.bottlesAt(t); lastBs = Bs; let flash = 0;
    let push = 0; for (let i = 0; i < MAXB; i++) { const b = Bs[i]; if (!b) { for (const im of [iBody, iWater, iCap, iSleeve, iCode, iNG]) hide(im, i); continue; }
      if (b.ng) { m4.compose(V(b.x, Y0, b.z), q0, one); iNG.setMatrixAt(i, m4); } else hide(iNG, i); if (b.pusher) push = Math.max(push, b.pusher);
      const br = 0.3 + 0.7 * b.blown, bh = 0.62 + 0.38 * b.blown; tmp.set(b.x, Y0 + 0.002, b.z);
      sc.set(br, bh, br); m4.compose(tmp, q0, sc); iBody.setMatrixAt(i, m4);
      if (b.fill > 0.01) { sc.set(1, b.fill, 1); m4.compose(tmp, q0, sc); iWater.setMatrixAt(i, m4); } else hide(iWater, i);
      if (b.cap > 0) { m4.compose(V(b.x, Y0 + 0.316 + 0.05 * (1 - b.cap), b.z), qy.setFromAxisAngle(Yax, b.capTurn * 9), one); iCap.setMatrixAt(i, m4); } else hide(iCap, i);
      if (b.sleeve > 0) { const s = 1.16 - 0.16 * b.shrink; m4.compose(V(b.x, Y0 + 0.13 + 0.25 * (1 - b.sleeve), b.z), q0, V(s, 1, s)); iSleeve.setMatrixAt(i, m4); } else hide(iSleeve, i);
      if (b.coded) { m4.compose(V(b.x, Y0 + 0.262, b.z + 0.03), qy.setFromAxisAngle(V(1, 0, 0), -0.38), one); iCode.setMatrixAt(i, m4); } else hide(iCode, i);
      flash = Math.max(flash, b.inspect); }
    for (const im of [iBody, iWater, iCap, iSleeve, iCode, iNG]) im.instanceMatrix.needsUpdate = true; PUSHER.position.z = O.z0 - 0.08 + 0.3 * push;
    INSPECT_LIGHT.intensity = 0.4 * flash;
    // packs: on the line, held by the robot, on pallets (stack / moving / wrapping / to exit)
    let pi = 0; const putPack = (x, y, z, yaw) => { if (pi >= MAXP) return; m4.compose(V(x, y, z), qy.setFromAxisAngle(Yax, -yaw), one); for (const im of [pBody, pWater, pCap, pSleeve, pFilm, pPrint]) im.setMatrixAt(pi, m4); pi++; };
    for (const p of sim.packsAt(t)) putPack(p.x, 0.88, p.z, 0);
    const { pallets, robot: rb } = sim.palletsAt(t);
    const gp = rb.grip; gripper.position.set(gp.x, gp.y + 0.0, gp.z); gripper.rotation.y = -gp.yaw; solveRobot(gp);
    if (rb.holding) for (const j of [-1, 0, 1]) putPack(gp.x + Math.cos(gp.yaw) * j * 0.31, gp.y - SPEC.pack.size[1], gp.z + Math.sin(gp.yaw) * j * 0.31, gp.yaw);
    let pli = 0, wfi = 0;
    for (const pl of pallets) { const spin = pl.stage === 'wrapping' ? pl.wrap * Math.PI * 2 * 12 : 0, cS = Math.cos(spin), sS = Math.sin(spin);
      m4.compose(V(pl.x, 0.15, pl.z), qy.setFromAxisAngle(Yax, -spin), one); iPallet.setMatrixAt(pli++, m4);
      for (let q = 0; q < pl.rowsPlaced; q++) { const s = sim.slotOf(pl.p * D.rowsPerPallet + q); const rx = s.x - sim.STACK.x, rz = s.z - sim.STACK.z;
        for (const j of [-1, 0, 1]) { const lx = rx, lz = rz + j * 0.31; putPack(pl.x + lx * cS - lz * sS, 0.15 + s.y, pl.z + lx * sS + lz * cS, Math.PI / 2 + spin); } }
      if (pl.wrap > 0) { m4.compose(V(pl.x, 0.15 + 0.14, pl.z), qy.setFromAxisAngle(Yax, -spin), V(1, Math.min(1, pl.wrap * 1.15) * 1.35, 1)); iWrapFilm.setMatrixAt(wfi++, m4); }
      if (pl.stage === 'wrapping') WRAP_CARRIAGE.position.y = 0.45 + 1.1 * (0.5 - 0.5 * Math.cos(pl.wrap * Math.PI * 4)); }
    for (let i = pi; i < MAXP; i++) for (const im of [pBody, pWater, pCap, pSleeve, pFilm, pPrint]) hide(im, i);
    for (let i = pli; i < 6; i++) hide(iPallet, i); for (let i = wfi; i < 6; i++) hide(iWrapFilm, i);
    for (const im of [pBody, pWater, pCap, pSleeve, pFilm, pPrint, iPallet, iWrapFilm]) im.instanceMatrix.needsUpdate = true;
    for (const [P, pose] of people) POSES[pose](P, t);
    details.update(t);
  }
  update(200);
  return { scene, sim, update, roof: () => ROOF, south: () => SOUTH, HALL, Y0, rot, M, root, parts: { filler, capper, stars: wheelGroups, valves, heads, blowWheel, blowCab, monoParts, BEACON, people },
    instanced: { iBody, iWater, iCap, iSleeve, pSleeve, pFilm, pPrint }, MAXB, bottleIndex: () => lastBs };
}
