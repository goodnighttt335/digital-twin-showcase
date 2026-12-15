// ④ 门店与城市 · 画面：把仿真（sim.js）每一帧的状态画出来——人物姿势、手里的东西、瓶子水位与瓶盖、冷柜库存与柜门、车流、红绿灯、跑步机履带。
import * as THREE from 'three';
import { materials, skyTex, S } from '../../core/materials.js';
import { makeFigure, applyPose, bottleProp, capProp, dumbbellProp, bookProp } from '../../core/figure.js';
import * as MO from '../../core/motion.js';
import { createCitySim, DRINK_ACTS } from './sim.js';
import { poseFor, pulse, groundAt } from './poses.js';
import { buildWorld } from './world.js';
import { buildStore, buildGym, carModel, scooterModel } from './interiors.js';
import * as SP from './spec.js';


export function buildCity({ hall }) {
  const scene = new THREE.Scene(), M = materials(), sim = createCitySim();
  scene.background = skyTex('#a9bfcc', '#e9ecea', '#d9dad5'); scene.environment = hall; scene.environmentIntensity = 0.7;
  scene.fog = new THREE.Fog('#dfe5e6', 320, 2600);
  scene.add(new THREE.HemisphereLight('#eef3f6', '#8f8b80', 1.0));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const SUN_DIR = new THREE.Vector3(-0.45, 1, 0.35).normalize();

  const world = buildWorld(scene, M), store = buildStore(scene, M), gym = buildGym(scene, M);
  // ---------------------------------------------------------------- people
  const figs = {}; for (const p of SP.PEOPLE) { const F = makeFigure(M, p.role, { seed: p.seed, detail: true }); scene.add(F.root); figs[p.id] = F;
    if (p.book) F.attach('L', bookProp()); if (p.id === 'office3' || (p.crowd && p.steps.some(st => st.phone))) F.attach('R', phoneProp()); }
  const scooter = scooterModel(); scene.add(scooter);
  // ---------------------------------------------------------------- props
  const props = {};
  for (const id of Object.keys(sim.objs)) { if (id.startsWith('db')) props[id] = { obj: dumbbellProp(M, 10), kind: 'db' }; else { const b = bottleProp(M, { drops: id === 'bLifter' }); props[id] = { obj: b.obj, b, kind: 'bottle' }; } scene.add(props[id].obj); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshStandardMaterial({ color: '#c8642c', roughness: 0.7 })); ball.castShadow = true; scene.add(ball);
  const cars = {}; for (const c of SP.CARS) { cars[c.id] = carModel(c.color); scene.add(cars[c.id]); }
  for (const [x, z, yaw] of SP.PARKED) { const c = carModel(['#9aa3a8', '#283346', '#e7e6e1', '#6b2d2a'][Math.abs(Math.round(x)) % 4]); c.position.set(x, 0, z); c.rotation.y = yaw; scene.add(c); }

  // ---------------------------------------------------------------- pose from the simulated state
  const gripWorld = (who, t) => { const q = sim.personAt(who, t); const sit = q.mode === 'act' && /^sit/.test(q.act); return new THREE.Vector3(q.x + Math.sin(q.yaw) * 0.3, (sit ? 0.95 : 1.25) + 0.15, q.z + Math.cos(q.yaw) * 0.3); };

  // ---------------------------------------------------------------- frame
  function update(t, cam) {
    const L = sim.light(t); world.update(L); gym.update(t);
    // people
    let doorOpen = 0;
    for (const p of SP.PEOPLE) { const q = sim.personAt(p.id, t), F = figs[p.id]; F.root.visible = q.visible; if (!q.visible) continue;
      F.root.position.set(q.x, groundAt(q, p), q.z); F.root.rotation.y = q.yaw;
      applyPose(F, poseFor(q, t, F.root.scale.x));
      if ((p.id === 'clerk' && q.act === 'stock') || (p.id === 'buyer1' && q.act === 'reach')) doorOpen = Math.max(doorOpen, pulse(q.u));
      if (p.id === 'rider') { scooter.visible = true; scooter.position.set(q.x, 0, q.z); scooter.rotation.y = q.yaw; F.root.position.set(q.x - Math.cos(q.yaw) * 0.0, 0, q.z - Math.cos(q.yaw) * 0.12); }
      if (p.id === 'baller0') { const hand = 0.5 + 0.5 * Math.sin((t * 1.7 + q.seed * 0.37) * Math.PI * 2); ball.position.set(q.x + Math.sin(q.yaw) * 0.45 - Math.cos(q.yaw) * 0.22, 0.28 + 0.62 * hand, q.z + Math.cos(q.yaw) * 0.45 + Math.sin(q.yaw) * 0.22); }
    }
    const rq = sim.personAt('rider', t); scooter.visible = rq.visible;
    store.update(sim.stockAt(t), doorOpen);
    // props: hand / rest / flight; level, cap, drops
    for (const [id, P] of Object.entries(props)) { const o = sim.objectAt(id, t), h = o.holder, obj = P.obj;
      obj.visible = h.type !== 'gone';
      if (h.type === 'hand') { const F = figs[h.who], g = F[h.hand].grip; if (obj.parent !== g) F.attach(h.hand, obj); obj.visible = F.root.visible; }
      else if (h.type === 'rest') { if (obj.parent !== scene) scene.attach(obj); obj.position.set(h.at[0], h.at[1] + (P.kind === 'bottle' ? 0.15 : 0), h.at[2]); obj.rotation.set(0, P.kind === 'db' ? Math.PI / 2 : 0, P.kind === 'bottle' ? Math.PI / 2 : 0); }
      else if (h.type === 'flight') { if (obj.parent !== scene) scene.attach(obj); const k = (sim.light(t).tau - h.t0 + 600) % 60 / (h.t1 - h.t0), a = gripWorld(h.from.who, h.t0 + Math.floor(t / 60) * 60), b = gripWorld(h.to.who, h.t1 + Math.floor(t / 60) * 60);
        obj.position.lerpVectors(a, b, Math.min(1, k)); obj.position.y += Math.sin(Math.min(1, k) * Math.PI) * 1.1; obj.rotation.set(k * 7, 0.3, Math.PI / 2 + k * 5); }
      if (P.b) { P.b.setLevel(o.level); P.b.setCap(o.cap); } }
    // traffic
    for (const c of sim.cars(t)) { const m = cars[c.id]; m.position.set(c.x, 0, c.z); m.rotation.y = c.yaw; m.visible = Math.abs(c.x) < SP.ROAD.ext + 30; }
    // sun shadow frustum follows what the camera looks at (keeps shadow texels small at any scale)
    if (cam) { const tg = cam.userData.target || new THREE.Vector3(); const d = Math.min(220, Math.max(10, cam.position.distanceTo(tg) * 0.9));
      sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(SUN_DIR, 260); const sc = sun.shadow.camera; sc.left = -d; sc.right = d; sc.top = d; sc.bottom = -d; sc.near = 10; sc.far = 600; sc.updateProjectionMatrix(); }
  }

  // stats for the info panel
  const litresPerLoop = sim.sips.filter(w => w.obj).length * 0.06 * 1.5;
  const stats = t => ({ stock: sim.stockAt(t), litres: litresPerLoop * (Math.floor(t / sim.PERIOD) + 1), light: sim.light(t), people: SP.PEOPLE.length });
  return { scene, sim, update, stats, roofs: [store.roof, gym.roof], figs };
}
function phoneProp() { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.15, 0.072), new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.3, metalness: 0.4 })); p.position.set(0, -0.02, 0.0); g.add(p); return g; }
