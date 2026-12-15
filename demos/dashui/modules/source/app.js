// ① 水源 · 应用（与工厂、城市共用 index.html 外壳；?m=source 或 shot.json 里 "module":"source"）
// 交互：地点列表、信息面板（实时：那滴水所在介质、已溶入的矿物、抽水量、补给量）、播放/倍速、剖面开关。录制：shot.json（支持 spline 一镜到底）。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderer } from '../../core/render.js';
import { buildSource } from './view.js';
import * as SP from './spec.js';

const xr = SP.SITES.rock.x, xw = SP.WELL.x;
export const STATIONS = [
  { id: 'aerial', name: '水源山俯瞰', t: 2, cam: { p: [700, 620, 1150], l: [-60, 250, -250] }, desc: '雨中的水源山：林地覆盖，山脚是灌装车间。山体、地层和井都按比例示意。' },
  { id: 'rock', name: '岩石与岩缝', t: 7.45, cam: { p: [xr + 1.7, SP.surf(xr) + 2.3, 2.3], l: [xr + 0.1, SP.surf(xr) + 1.0, 0] }, desc: '雨点落在长苔藓的岩石上，顺着岩面流进脚下的岩缝。' },
  { id: 'section', name: '剖面 · 渗流', t: 13, cut: 1, cam: { p: [xr + 25, SP.surf(xr) - 40, 70], l: [xr + 5, SP.surf(xr) - 60, 0] }, desc: '剖面示意：土壤、风化带、石灰岩基岩。水沿裂隙往下渗，经过方解石脉时溶进钙、镁等矿物。（时间压缩）' },
  { id: 'aquifer', name: '含水层', t: 20, cut: 1, cam: { p: [230, 130, 240], l: [210, 70, 0] }, desc: '地下深处的饱水砂砾层，夹在石灰岩和隔水泥岩之间。水顺着地层缓慢流向取水井，井周围水位下降形成漏斗。' },
  { id: 'zones', name: '保护区', t: 22, cut: 0, zones: 1, cam: { p: [xw + 40, SP.surf(xw) + 260, 330], l: [xw, SP.surf(xw) - 10, 10] }, desc: '水源保护区：一级保护区（井周围 40 m，围栏封闭）和二级保护区（190 m 范围，界桩与告示牌）。' },
  { id: 'well', name: '取水井', t: 26.5, cut: 1, cam: { p: [xw + 5, SP.surf(xw) - 72, 9], l: [xw, SP.surf(xw) - 76, 0] }, desc: '深井：钢制井管穿过上部地层，在含水层段是滤水管；潜水泵把水抽上来。抽水量 36 m³/h，正好是灌装线每小时 24,000 瓶 × 1.5 L。' },
  { id: 'pipe', name: '输水管', t: 31, cut: 0, cam: { p: [520, 115, 125], l: [470, 85, 40] }, desc: 'DN100 不锈钢管沿山坡下到车间，流速约 1.27 m/s。（画面上的流动加速了）' },
  { id: 'factory', name: '灌装车间', t: 34, cut: 0, cam: { p: [640, 70, 290], l: [720, 20, 190] }, desc: '工厂就建在水源旁边，管道直接接进车间。' },
];

export async function startSource(shot) {
  const qs = new URLSearchParams(location.search);
  document.body.classList.add('city-on');
  const SSm = shot ? (shot.ss || 1) : 1, W = shot ? shot.width * SSm : innerWidth, H = shot ? shot.height * SSm : innerHeight;
  if (shot) { document.body.classList.add('capture'); if (shot.ui) document.body.classList.add('ui-on'); Object.assign(document.body.style, { width: W + 'px', height: H + 'px' }); }
  const R = createRenderer(document.getElementById('c'), W, H);
  const world = buildSource({ hall: R.hall, renderer: R.renderer }), V = a => new THREE.Vector3(...a);
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.01, 8000); cam.userData.target = new THREE.Vector3();
  const nearFor = d => Math.min(2.0, Math.max(0.004, d * 0.01));
  const $ = id => document.getElementById(id);
  $('top').innerHTML = `<div class="brand">大水 <b>·</b> 水源数字孪生</div><div class="kv">时间<span id="clock">0.0 s</span></div><div class="kv">那滴水<span id="cnt-m">—</span></div><div class="kv">矿物<span id="cnt-i">0</span></div>
    <div class="kv">抽水<span>${SP.FLOW.m3h} m³/h</span></div><div class="kv">补给<span>${SP.BALANCE.recharge_m3h.toFixed(0)} m³/h</span></div><div class="grow"></div><div class="tag">剖面示意 · 时间压缩</div>`;
  $('list').innerHTML = '<h4>地 点</h4>'; $('info').innerHTML = '<h4>地 点 信 息</h4><div class="name"></div><div class="desc"></div>';
  $('bar').innerHTML = `<button id="play" class="on">暂停</button><span class="sep"></span>${[0.25, 0.5, 1, 2].map(s => `<button data-speed="${s}" class="${s === 1 ? 'on' : ''}">${s}×</button>`).join('')}<span class="sep"></span><button id="cutb">剖面</button>`;
  const MED = { cloud: '云里', fall: '雨点', film: '岩面', soil: '土壤', weathered: '风化带', bedrock: '基岩', aquifer: '含水层', casing: '井管', pipe: '输水管', done: '车间' };
  let sel = STATIONS[0];
  const info = (t, st) => { $('clock').textContent = t.toFixed(1) + ' s'; $('cnt-m').textContent = MED[st.drop.medium] || MED[st.drop.phase] || '—'; $('cnt-i').textContent = st.drop.minerals.join(' ') || '0';
    $('info').querySelector('.name').textContent = sel.name; $('info').querySelector('.desc').textContent = sel.desc; };
  // ---------------------------------------------------------------- capture
  if (shot) {
    window.__info = { fps: shot.fps || 30, duration: shot.duration, frames: Math.round((shot.fps || 30) * shot.duration) };
    const keys = (shot.keys || []).map(k => { const s = k.station && STATIONS.find(x => x.id === k.station); return { at: k.at, p0: V(k.p || s.cam.p), l0: V(k.l || s.cam.l), rel: !!k.rel, p: new THREE.Vector3(), l: new THREE.Vector3(), fov: k.fov || 42, stop: !!k.stop, f: new THREE.Vector3(k.fov || 42, 0, 0) }; });
    const D = new THREE.Vector3(); const place = t => { D.set(...world.sim.dropAt(t).pos); for (const k of keys) { k.p.copy(k.p0); k.l.copy(k.l0); if (k.rel) { k.p.add(D); k.l.add(D); } } };
    const herm = (u, get) => { let i = 0; while (i < keys.length - 2 && u > keys[i + 1].at) i++; const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
      const h = k2.at - k1.at, s = Math.min(1, Math.max(0, (u - k1.at) / h)), a = get(k1), b = get(k2);
      const m1 = i === 0 || k1.stop ? a.clone().multiplyScalar(0) : get(k2).clone().sub(get(k0)).multiplyScalar(h / (k2.at - k0.at));
      const m2 = i + 2 >= keys.length || k2.stop ? a.clone().multiplyScalar(0) : get(k3).clone().sub(get(k1)).multiplyScalar(h / (k3.at - k1.at));
      const s2 = s * s, s3 = s2 * s; return a.clone().multiplyScalar(2 * s3 - 3 * s2 + 1).add(m1.multiplyScalar(s3 - 2 * s2 + s)).add(b.clone().multiplyScalar(-2 * s3 + 3 * s2)).add(m2.multiplyScalar(s3 - s2)); };
    const camAt = u => keys.length === 1 ? keys[0] : { p: herm(u, k => k.p), l: herm(u, k => k.l), fov: herm(u, k => k.f).x };
    const stn = shot.station && STATIONS.find(x => x.id === shot.station); if (stn) { shot.t0 ??= stn.t; if (shot.cut === undefined && stn.cut !== undefined) shot.cut = stn.cut; if (shot.zones === undefined && stn.zones !== undefined) shot.zones = stn.zones; }
    window.__render = tt => { const t = (shot.t0 ?? 0) + tt * (shot.speed ?? 1); place(t); const c = camAt(tt / shot.duration);
      cam.position.copy(c.p); cam.lookAt(c.l); cam.userData.target.copy(c.l); cam.fov = c.fov; cam.aspect = W / H; const d = c.p.distanceTo(c.l); cam.near = nearFor(d); cam.far = Math.max(6000, d * 50); cam.updateProjectionMatrix();
      const st = world.update(t, cam, { cutOpen: shot.cut ?? null, zonesOn: shot.zones ?? null }); R.render(world.scene, cam, { ao: false }); if (shot.ui) info(t, st); return { t: t.toFixed(2) }; };
    document.fonts.ready.then(() => { window.__render(0); window.__ready = true; });
    return;
  }
  // ---------------------------------------------------------------- interactive
  const controls = new OrbitControls(cam, R.renderer.domElement); controls.enableDamping = true; controls.maxDistance = 4000; controls.minDistance = 0.05;
  const clock = { t: +(qs.get('t') || 2), speed: 1, playing: !qs.has('t') }; let fly = null, cutForce = null, zoneForce = null;
  for (const [i, s] of STATIONS.entries()) { const b = document.createElement('button'); b.innerHTML = `<i>${String(i + 1).padStart(2, '0')}</i>${s.name}`; b.onclick = () => select(s, true); s.btn = b; $('list').appendChild(b); }
  function select(s, animate) { sel = s; STATIONS.forEach(x => x.btn.classList.toggle('on', x === s)); clock.t = s.t; cutForce = s.cut ?? null; zoneForce = s.zones ?? null; const to = { p: V(s.cam.p), l: V(s.cam.l) };
    if (!animate) { cam.position.copy(to.p); controls.target.copy(to.l); return; } fly = { from: { p: cam.position.clone(), l: controls.target.clone() }, to, t0: performance.now(), dur: 1800 }; }
  $('play').onclick = () => { clock.playing = !clock.playing; $('play').textContent = clock.playing ? '暂停' : '播放'; $('play').classList.toggle('on', clock.playing); };
  document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { clock.speed = +b.dataset.speed; document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); });
  $('cutb').onclick = () => { cutForce = cutForce === null ? 1 : cutForce ? 0 : null; $('cutb').classList.toggle('on', cutForce === 1); };
  select(STATIONS.find(s => s.id === qs.get('station')) || STATIONS[0], false);
  addEventListener('resize', () => { R.resize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  window.__src = { cam, controls, clock, world, select: id => select(STATIONS.find(s => s.id === id), false), look: (p, l) => { cam.position.set(...p); controls.target.set(...l); }, setCut: v => { cutForce = v; } };
  const ease = k => k * k * (3 - 2 * k); let last = performance.now(), frame = 0;
  (function loop(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (clock.playing) clock.t = (clock.t + dt * clock.speed) % SP.NARR.END;
    if (fly) { const k = ease(Math.min(1, (now - fly.t0) / fly.dur)); cam.position.lerpVectors(fly.from.p, fly.to.p, k); controls.target.lerpVectors(fly.from.l, fly.to.l, k); if (k >= 1) fly = null; }
    controls.update(); cam.userData.target.copy(controls.target); const d = cam.position.distanceTo(controls.target); cam.near = nearFor(d); cam.far = Math.max(6000, d * 50); cam.updateProjectionMatrix();
    const st = world.update(clock.t, cam, { cutOpen: cutForce, zonesOn: zoneForce }); R.render(world.scene, cam, { ao: false }); if (frame++ % 6 === 0) info(clock.t, st);
    requestAnimationFrame(loop); })(performance.now());
  window.__ready = true;
}
