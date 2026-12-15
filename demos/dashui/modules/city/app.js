// ④ 门店与城市 · 应用（与工厂共用 index.html 外壳；?m=city 或 shot.json 里 "module":"city" 进入）
// 视图：city（默认）= 街区数字孪生：地点列表、信息面板（实时：库存、喝掉的水、红绿灯）、播放/倍速、屋顶开关；cast = 人物检视台。
// 录制：shot.json { module:'city', view, width, height, fps, duration, t0, speed, ss, ui, keys:[{at, p, l, fov} | {at, station}] }
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderer } from '../../core/render.js';
import { materials } from '../../core/materials.js';
import { makeFigure, applyPose, bottleProp, capProp, dumbbellProp, briefcaseProp, bookProp } from '../../core/figure.js';
import * as MO from '../../core/motion.js';
import { buildCity } from './view.js';

export const STATIONS = [
  { id: 'overview', name: '街区俯瞰', cam: { p: [55, 130, 105], l: [0, 0, 8] }, desc: '一个完整街区：写字楼、便利店、健身房、学校操场、篮球场、工地、公园和十字路口。远处北边是水源山。' },
  { id: 'store', name: '便利店', cam: { p: [21.5, 2.3, -16.8], l: [16.6, 1.15, -19.8], fov: 50 }, desc: '店员从纸箱里取出 1.5 L 补进冷柜；住在隔壁公寓的上班族进店，从同一扇柜门拿走一瓶，到收银台付款。冷柜库存随之加减。' },
  { id: 'gym', name: '健身房', cam: { p: [29.5, 2.9, -17.6], l: [35.5, 0.9, -24.6], fov: 50 }, desc: '临街落地窗边：做完一组哑铃弯举，把哑铃放回身后的架子，从凳子上拿起水，拧开瓶盖喝几口再拧上。跑步机上的人边走边从杯架取水。' },
  { id: 'gymClose', name: '健身房 · 窗边喝水', cam: { p: [35.9, 1.62, -11.9], l: [35.2, 1.42, -15.1], fov: 36 }, desc: '瓶身挂着水珠，喝一口，水位下降。' },
  { id: 'bus', name: '写字楼 · 公交站', cam: { p: [-27, 2.4, -4.6], l: [-32.5, 1.2, -10] }, desc: '等车的上班族拧开瓶盖喝水；同事从写字楼出来，沿人行道边走边喝。' },
  { id: 'track', name: '学校操场', cam: { p: [-34, 5, 12.4], l: [-46, 0.8, 21] }, desc: '体育课的学生绕跑道慢跑；运动员冲刺 32 米后弯腰喘气，拿起场边的水；老师在场边看着，也喝一口。' },
  { id: 'court', name: '篮球场', cam: { p: [22, 5.5, 13.2], l: [31, 1, 25] }, desc: '两个人在打球；场边休息的人把一瓶水抛给队友，队友接住喝完再抛回来。' },
  { id: 'site', name: '工地', cam: { p: [60, 3.2, 47], l: [55, 0.9, 41.5] }, desc: '工人坐在钢筋上歇一会儿，喝水。' },
  { id: 'junction', name: '十字路口', cam: { p: [5.2, 3.0, 24], l: [2.6, 1.0, 10.5] }, desc: '外卖骑手在红灯前停下，喝一口，绿灯亮了再走。主路车流按信号通行。' },
  { id: 'park', name: '公园', cam: { p: [24, 2.6, 30.5], l: [20, 0.9, 37] }, desc: '老人坐在长椅上慢慢喝水；另一位沿小路散步。' },
];

export async function startCity(shot) {
  const qs = new URLSearchParams(location.search), view = shot?.view || qs.get('view') || 'city';
  if (view === 'cast') return startCast(shot, qs);
  document.body.classList.add('city-on');
  const SSm = shot ? (shot.ss || 1) : 1, W = shot ? shot.width * SSm : innerWidth, H = shot ? shot.height * SSm : innerHeight;
  if (shot) { document.body.classList.add('capture'); if (shot.ui) document.body.classList.add('ui-on'); Object.assign(document.body.style, { width: W + 'px', height: H + 'px' }); }
  const R = createRenderer(document.getElementById('c'), W, H);
  const city = buildCity({ hall: R.hall }), V = a => new THREE.Vector3(...a);
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.05, 4000); cam.userData.target = new THREE.Vector3();
  const roofsOff = () => city.roofs.forEach(r => { r.visible = !(cam.position.y > 6); });   // looking down from above: lift the roofs off the shop and the gym
  const nearFor = d => Math.min(1.0, Math.max(0.03, d * 0.012));
  // ---------------------------------------------------------------- UI (reuses the factory panels)
  const $ = id => document.getElementById(id);
  $('top').innerHTML = `<div class="brand">大水 <b>·</b> 门店与城市数字孪生</div><div class="kv">仿真时间<span id="clock">00:00:00</span></div><div class="kv">冷柜库存<span id="cnt-s">0</span></div>
    <div class="kv">喝掉的水<span id="cnt-l">0</span></div><div class="kv">信号灯<span id="cnt-g">—</span></div><div class="kv">人物<span id="cnt-p">0</span></div><div class="grow"></div><div class="tag">Three.js · 程序化建模 · 示意</div>`;
  $('list').innerHTML = '<h4>地 点</h4>'; $('info').innerHTML = '<h4>地 点 信 息</h4><div class="name"></div><div class="desc"></div>';
  $('bar').innerHTML = `<button id="play" class="on">暂停</button><span class="sep"></span>${[0.25, 0.5, 1, 2, 4].map(s => `<button data-speed="${s}" class="${s === 1 ? 'on' : ''}">${s}×</button>`).join('')}<span class="sep"></span><button id="roof">屋顶</button>`;
  let sel = STATIONS[0];
  for (const [i, s] of STATIONS.entries()) { const b = document.createElement('button'); b.innerHTML = `<i>${String(i + 1).padStart(2, '0')}</i>${s.name}`; b.onclick = () => select(s, true); s.btn = b; $('list').appendChild(b); }
  const fmt = s => { s = Math.max(0, Math.floor(s)); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };
  const info = t => { const st = city.stats(t); $('clock').textContent = fmt(t); $('cnt-s').textContent = st.stock + ' 瓶'; $('cnt-l').textContent = st.litres.toFixed(1) + ' L'; $('cnt-g').textContent = st.light.main === 'green' ? '主路绿灯' : '支路绿灯'; $('cnt-p').textContent = st.people;
    $('info').querySelector('.name').textContent = sel.name; $('info').querySelector('.desc').textContent = sel.desc; };

  // ---------------------------------------------------------------- capture mode
  if (shot) {
    window.__info = { fps: shot.fps || 30, duration: shot.duration, frames: Math.round((shot.fps || 30) * shot.duration) };
    const keys = (shot.keys || []).map(k => { const s = k.station && STATIONS.find(x => x.id === k.station); return { at: k.at, p: V(k.p || s.cam.p), l: V(k.l || s.cam.l), fov: k.fov || s?.cam.fov || 42, stop: !!k.stop }; });
    if (shot.station) sel = STATIONS.find(x => x.id === shot.station) || sel;
    const ease = k => k * k * (3 - 2 * k);
    // spline: non-uniform Catmull-Rom (Hermite) through every key — position, target and fov keep continuous velocity (one-take flights)
    const herm = (u, get) => { let i = 0; while (i < keys.length - 2 && u > keys[i + 1].at) i++; const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
      const h = k2.at - k1.at, s = Math.min(1, Math.max(0, (u - k1.at) / h)), a = get(k1), b = get(k2);
      const m1 = i === 0 || k1.stop ? a.clone().multiplyScalar(0) : get(k2).clone().sub(get(k0)).multiplyScalar(h / (k2.at - k0.at));
      const m2 = i + 2 >= keys.length || k2.stop ? a.clone().multiplyScalar(0) : get(k3).clone().sub(get(k1)).multiplyScalar(h / (k3.at - k1.at));
      // tclamp: a tangent may not be longer than the shorter neighbouring chord (rescaled to this interval) — no overshoot where slow arcs meet fast moves
      if (shot.tclamp) { const ab = b.distanceTo(a), c1 = Math.min(ab, i > 0 ? a.distanceTo(get(k0)) * h / Math.max(1e-6, k1.at - k0.at) : ab) * shot.tclamp,
        c2 = Math.min(ab, i + 2 < keys.length ? get(k3).distanceTo(b) * h / Math.max(1e-6, k3.at - k2.at) : ab) * shot.tclamp;
        if (m1.length() > c1) m1.setLength(c1); if (m2.length() > c2) m2.setLength(c2); }
      const s2 = s * s, s3 = s2 * s; return a.clone().multiplyScalar(2 * s3 - 3 * s2 + 1).add(m1.multiplyScalar(s3 - 2 * s2 + s)).add(b.clone().multiplyScalar(-2 * s3 + 3 * s2)).add(m2.multiplyScalar(s3 - s2)); };
    if (shot.spline) for (const k of keys) k.f = new THREE.Vector3(k.fov, 0, 0);
    const camAt0 = u => { if (keys.length === 1) return keys[0]; let i = 0; while (i < keys.length - 2 && u > keys[i + 1].at) i++;
      const a = keys[i], b = keys[i + 1], k = ease(Math.min(1, Math.max(0, (u - a.at) / (b.at - a.at)))); return { p: a.p.clone().lerp(b.p, k), l: a.l.clone().lerp(b.l, k), fov: a.fov + (b.fov - a.fov) * k }; };
    const camAt = u => shot.spline && keys.length > 2 ? { p: herm(u, k => k.p), l: herm(u, k => k.l), fov: herm(u, k => k.f).x } : camAt0(u);
    window.__render = tt => { const t = (shot.t0 ?? 0) + tt * (shot.speed ?? 1), c = camAt(tt / shot.duration);
      cam.position.copy(c.p); cam.lookAt(c.l); cam.userData.target.copy(c.l); cam.fov = c.fov; cam.aspect = W / H; const d = c.p.distanceTo(c.l); cam.near = nearFor(d); cam.updateProjectionMatrix(); roofsOff();
      city.update(t, cam); R.render(city.scene, cam, { ao: shot.ao !== false, aoRadius: Math.min(2.0, Math.max(0.15, d * 0.06)) }); if (shot.ui) info(t); return { t: t.toFixed(2) }; };
    document.fonts.ready.then(() => { window.__render(0); window.__ready = true; });
    return;
  }
  // ---------------------------------------------------------------- interactive
  const controls = new OrbitControls(cam, R.renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 0.4; controls.maxDistance = 600;
  let fly = null; const clock = { t: +(qs.get('t') || 0), speed: 1, playing: !qs.has('t') };
  function select(s, animate) { sel = s; STATIONS.forEach(x => x.btn.classList.toggle('on', x === s)); const to = { p: V(s.cam.p), l: V(s.cam.l), fov: s.cam.fov || 42 };
    if (!animate) { cam.position.copy(to.p); controls.target.copy(to.l); cam.fov = to.fov; cam.updateProjectionMatrix(); return; }
    fly = { from: { p: cam.position.clone(), l: controls.target.clone(), fov: cam.fov }, to, t0: performance.now(), dur: 1600 }; }
  $('play').onclick = () => { clock.playing = !clock.playing; $('play').textContent = clock.playing ? '暂停' : '播放'; $('play').classList.toggle('on', clock.playing); };
  document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { clock.speed = +b.dataset.speed; document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); });
  let roofForce = null; $('roof').onclick = () => { roofForce = roofForce === null ? false : roofForce ? null : true; $('roof').classList.toggle('on', roofForce !== false); };
  select(STATIONS.find(s => s.id === qs.get('station')) || STATIONS[0], false);
  addEventListener('resize', () => { R.resize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  window.__city = { cam, controls, clock, city, select: id => select(STATIONS.find(s => s.id === id), false), look: (p, l, fov) => { cam.position.set(...p); controls.target.set(...l); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } } };
  const ease = k => k * k * (3 - 2 * k); let last = performance.now(), frame = 0;
  (function loop(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (clock.playing) clock.t += dt * clock.speed;
    if (fly) { const k = ease(Math.min(1, (now - fly.t0) / fly.dur)); cam.position.lerpVectors(fly.from.p, fly.to.p, k); controls.target.lerpVectors(fly.from.l, fly.to.l, k); cam.fov = fly.from.fov + (fly.to.fov - fly.from.fov) * k; cam.updateProjectionMatrix(); if (k >= 1) fly = null; }
    controls.update(); cam.userData.target.copy(controls.target); const d = cam.position.distanceTo(controls.target); const nr = nearFor(d); if (Math.abs(cam.near - nr) > 1e-3) { cam.near = nr; cam.updateProjectionMatrix(); }
    roofsOff(); if (roofForce !== null) city.roofs.forEach(r => { r.visible = roofForce; });
    city.update(clock.t, cam); R.render(city.scene, cam, { aoRadius: Math.min(2.0, Math.max(0.15, d * 0.06)) }); if (frame++ % 6 === 0) info(clock.t);
    requestAnimationFrame(loop); })(performance.now());
  window.__ready = true;
}

// ---------------------------------------------------------------- cast: one figure per role, each looping its signature action (character check bench)
async function startCast(shot, qs) {
  document.body.classList.add('city');
  const SSm = shot ? (shot.ss || 1) : 1, W = shot ? shot.width * SSm : innerWidth, H = shot ? shot.height * SSm : innerHeight;
  if (shot) Object.assign(document.body.style, { width: W + 'px', height: H + 'px' });
  const R = createRenderer(document.getElementById('c'), W, H), M = materials();
  const scene = new THREE.Scene(); scene.environment = R.hall; scene.environmentIntensity = 0.75; scene.background = new THREE.Color('#d9dcdc');
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);
  const world = buildCast(scene, M);
  const keyCam = { p: new THREE.Vector3(...(shot?.keys?.[0]?.p || [0, 1.45, 9.5])), l: new THREE.Vector3(...(shot?.keys?.[0]?.l || [0, 0.95, 0])), fov: shot?.keys?.[0]?.fov || 32 };
  cam.position.copy(keyCam.p); cam.lookAt(keyCam.l); cam.fov = keyCam.fov; cam.updateProjectionMatrix();
  const frame = (t) => { world.update(t); const d = cam.position.distanceTo(keyCam.l); cam.near = Math.max(0.02, d * 0.01); cam.updateProjectionMatrix(); R.render(scene, cam, { aoRadius: Math.min(0.6, Math.max(0.08, d * 0.05)) }); };
  if (shot) { window.__info = { fps: shot.fps || 30, duration: shot.duration, frames: Math.round((shot.fps || 30) * shot.duration) };
    window.__render = tt => { frame((shot.t0 ?? 0) + tt); return {}; }; document.fonts.ready.then(() => { window.__render(0); window.__ready = true; }); return; }
  const controls = new OrbitControls(cam, R.renderer.domElement); controls.target.copy(keyCam.l); controls.enableDamping = true;
  const t0 = performance.now(); let freeze = qs.has('t') ? +qs.get('t') : null;
  window.__city = { cam, controls, setT: v => { freeze = v; }, look: (p, l, fov) => { cam.position.set(...p); controls.target.set(...l); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } } };
  (function loop() { controls.update(); keyCam.l.copy(controls.target); frame(freeze ?? (performance.now() - t0) / 1000); requestAnimationFrame(loop); })();
  window.__ready = true;
}
function buildCast(scene, M) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#cfd1cf', roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight('#f2f4f6', '#9a9890', 0.9));
  const sun = new THREE.DirectionalLight('#fff6ea', 2.2); sun.position.set(4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 5, bottom: -2, near: 1, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
  const roles = ['office', 'teacher', 'runner', 'baller', 'worker', 'rider', 'gym', 'gym', 'clerk', 'student', 'elder'];
  const cast = roles.map((role, i) => { const F = makeFigure(M, role, { seed: 11 + i * 7 }); F.root.position.set((i - (roles.length - 1) / 2) * 0.9, 0, 0); scene.add(F.root); return F; });
  const [office, teacher, runner, baller, worker, rider, lifter, gymDrink, clerk, student, elder] = cast; window.__cast = { office, teacher, runner, baller, worker, rider, lifter, gymDrink, clerk, student, elder };
  const bottle = F => { const b = bottleProp(M, { level: 0.85, cap: F !== gymDrink }); F.attach('R', b.obj); return b; };
  [office, teacher, worker, rider, gymDrink, elder].forEach(bottle);
  office.attach('L', briefcaseProp()); teacher.attach('L', bookProp());
  lifter.attach('L', dumbbellProp(M, 10)); lifter.attach('R', dumbbellProp(M, 10)); gymDrink.attach('L', capProp(M));
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.4), M.cardboard); crate.position.set(worker.root.position.x, 0.225, -0.2); crate.castShadow = crate.receiveShadow = true; scene.add(crate);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.6), M.dark); seat.position.set(rider.root.position.x, 0.3, -0.1); seat.castShadow = true; scene.add(seat);
  const loop = (t, len) => (t % len) / len, sip = u => MO.ss(0.2, 0.45, u) * (1 - MO.ss(0.75, 0.95, u));
  return { update(t) {
    applyPose(office, MO.gait(t * 0.9, { carryR: true, carryL: 'case' }));
    applyPose(teacher, Object.assign(MO.drink(sip(loop(t, 6)), t), MO.holdBookL()));
    applyPose(runner, MO.bentOver(t)); applyPose(baller, MO.catchR(loop(t, 3), t));
    applyPose(worker, MO.sitDrink(sip(loop(t, 5)), t)); applyPose(rider, MO.scooterDrink(sip(loop(t, 5)), t));
    applyPose(lifter, MO.curl(0.5 - 0.5 * Math.cos(t * 2.4), t));
    { const u = loop(t, 8); applyPose(gymDrink, u < 0.3 ? MO.twistCap(u / 0.3, t) : MO.drink(MO.ss(0.32, 0.5, u) * (1 - MO.ss(0.8, 0.95, u)), t)); }
    applyPose(clerk, MO.crouchReach(MO.ss(0.1, 0.4, loop(t, 4)) * (1 - MO.ss(0.6, 0.9, loop(t, 4))), t));
    applyPose(student, MO.gait(t * 0.95 + 0.3)); applyPose(elder, MO.holdR(t, 2));
  } };
}
