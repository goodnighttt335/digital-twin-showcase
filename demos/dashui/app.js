// 应用外壳：一个仿真时钟、轨道相机、工位列表与信息面板、播放控制、跟随瓶子；以及录制模式。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderer } from './core/render.js';
import { buildFactory } from './modules/factory/view.js';
import { stations } from './modules/factory/stations.js';

const $ = id => document.getElementById(id), canvas = $('c');
let shot = null; try { const r = await fetch('./capture/shot.json', { cache: 'no-store' }); if (r.ok) shot = await r.json(); } catch (e) { }
const SS = shot ? (shot.ss || 1) : 1, W = shot ? shot.width * SS : innerWidth, H = shot ? shot.height * SS : innerHeight;   // ss: supersampling (render big, scale down) removes edge crawl on thin parts
if (shot) { document.body.classList.add('capture'); if (shot.ui) document.body.classList.add('ui-on'); Object.assign(document.body.style, { width: W + 'px', height: H + 'px' }); }
const R = createRenderer(canvas, W, H);
const world = buildFactory({ hall: R.hall }); const { sim } = world;
const ST = stations(sim);
const cam = new THREE.PerspectiveCamera(42, W / H, 0.05, 400);
const V = a => new THREE.Vector3(...a);

// ---------------------------------------------------------------- clock (one simulation time for everything)
const T0 = 300;                       // start with a full line
const clock = { t: T0, speed: 1, playing: true };
const fmt = s => { s = Math.max(0, Math.floor(s)); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };

// ---------------------------------------------------------------- UI
let sel = ST[0];
ST.forEach((s, i) => { const b = document.createElement('button'); b.innerHTML = `<i>${String(i + 1).padStart(2, '0')}</i>${s.name}`; b.onclick = () => selectStation(s, true); s.btn = b; $('list').appendChild(b); });
$('bph').textContent = sim.D.bph.toLocaleString() + ' 瓶/时';
function renderInfo(t) {
  $('info').querySelector('.name').textContent = sel.name; $('info').querySelector('.desc').textContent = sel.desc;
  $('info').querySelector('.params').innerHTML = sel.params.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  const c = sim.countersAt(t); const live = [['已灌装', c.bottlesPacked.toLocaleString() + ' 瓶'], ['成包', c.packs.toLocaleString() + ' 包'], ['出托', c.pallets + ' 托']];
  if (sel.live) live.unshift(sel.live(t)); $('info').querySelector('.live').innerHTML = live.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  $('clock').textContent = fmt(t); $('cnt-b').textContent = c.bottlesPacked.toLocaleString(); $('cnt-p').textContent = c.packs.toLocaleString(); $('cnt-t').textContent = c.pallets;
}

// ---------------------------------------------------------------- camera: orbit + fly-to + follow a bottle
const controls = shot ? null : new OrbitControls(cam, canvas);
if (controls) { controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 0.4; controls.maxDistance = 90; }
let fly = null, follow = null;
function selectStation(s, animate) { sel = s; ST.forEach(x => x.btn.classList.toggle('on', x === s)); follow = null; $('follow').classList.remove('on');
  const to = { p: V(s.cam.p), l: V(s.cam.l) }; if (!animate || !controls) { cam.position.copy(to.p); controls?.target.copy(to.l); cam.lookAt(to.l); return; }
  fly = { from: { p: cam.position.clone(), l: controls.target.clone() }, to, t0: performance.now(), dur: 1400 }; }
$('play').onclick = () => { clock.playing = !clock.playing; $('play').textContent = clock.playing ? '暂停' : '播放'; $('play').classList.toggle('on', clock.playing); };
document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { clock.speed = +b.dataset.speed; document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); });
$('roof').onclick = () => { const r = world.roof(); r.visible = !r.visible; $('roof').classList.toggle('on', r.visible); };
$('follow').onclick = () => { follow = follow ? null : { n: Math.floor(clock.t / sim.SPEC.dt) - 40 }; $('follow').classList.toggle('on', !!follow); };
world.roof().visible = false; world.south().visible = false;   // cut-away by default (like 05): look into the hall
$('south').onclick = () => { const s = world.south(); s.visible = !s.visible; $('south').classList.toggle('on', s.visible); };

function followCam(t) {   // a camera that rides beside bottle n through the whole line, then hands over to its pack
  const b = sim.bottleState(follow.n, t); if (!b) { follow.n = Math.floor(t / sim.SPEC.dt) - 2; return; }
  const p = V([b.x, world.Y0 + 0.2, b.z]), side = V([-Math.sin(b.h), 0, Math.cos(b.h)]).multiplyScalar(1.1), back = V([Math.cos(b.h), 0, Math.sin(b.h)]).multiplyScalar(-0.5);
  const want = p.clone().add(side).add(back).add(V([0, 0.35, 0])); cam.position.lerp(want, 0.08); controls.target.lerp(p, 0.15);
}

// ---------------------------------------------------------------- interactive loop
const ease = k => k * k * (3 - 2 * k);
if (!shot) {
  selectStation(ST[0], false);
  addEventListener('resize', () => { R.resize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  let last = performance.now(), frame = 0;
  (function loop(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (clock.playing) clock.t += dt * clock.speed;
    if (fly) { const k = ease(Math.min(1, (now - fly.t0) / fly.dur)); cam.position.lerpVectors(fly.from.p, fly.to.p, k); controls.target.lerpVectors(fly.from.l, fly.to.l, k); if (k >= 1) fly = null; }
    if (follow) followCam(clock.t);
    controls.update(); world.update(clock.t);
    const dist = cam.position.distanceTo(controls.target);
    const nr = Math.min(1.0, Math.max(0.03, dist * 0.012)); if (Math.abs(cam.near - nr) > 1e-3) { cam.near = nr; cam.updateProjectionMatrix(); }   // depth precision scales with distance
    R.render(world.scene, cam, { aoRadius: Math.min(2.0, Math.max(0.15, dist * 0.06)), frame: frame++ });
    if (frame % 6 === 0) renderInfo(clock.t);
    requestAnimationFrame(loop); })(performance.now());
  window.__ready = true;
}

// ---------------------------------------------------------------- capture mode (deterministic, code-video page contract)
// shot.json: { width, height, fps, duration, t0, speed, ui, station?, keys: [{ at: 0..1, p:[..], l:[..], fov? } | { at, station:'id' }], follow?: n }
if (shot) {
  window.__info = { fps: shot.fps || 30, duration: shot.duration, frames: Math.round((shot.fps || 30) * shot.duration) };
  const keys = (shot.keys || []).map(k => { const s = k.station && ST.find(x => x.id === k.station); return { at: k.at, p: V(k.p || s.cam.p), l: V(k.l || s.cam.l), fov: k.fov || 42 }; });
  if (shot.station) sel = ST.find(x => x.id === shot.station) || ST[0];
  const camAt = u => { if (keys.length === 1) return keys[0]; let i = 0; while (i < keys.length - 2 && u > keys[i + 1].at) i++;
    const a = keys[i], b = keys[i + 1], k = ease(Math.min(1, Math.max(0, (u - a.at) / (b.at - a.at)))); return { p: a.p.clone().lerp(b.p, k), l: a.l.clone().lerp(b.l, k), fov: a.fov + (b.fov - a.fov) * k }; };
  window.__render = tt => {
    const t = (shot.t0 ?? T0) + tt * (shot.speed ?? 1), u = tt / shot.duration; world.update(t);
    const c = camAt(u); cam.position.copy(c.p); cam.lookAt(c.l); cam.fov = c.fov; cam.aspect = W / H; cam.near = Math.min(1.0, Math.max(0.03, c.p.distanceTo(c.l) * 0.012)); cam.updateProjectionMatrix();
    R.render(world.scene, cam, { ao: shot.ao !== false, aoRadius: Math.min(2.0, Math.max(0.15, c.p.distanceTo(c.l) * 0.06)), frame: Math.round(tt * 30) });
    if (shot.ui) renderInfo(t); return { seg: sel.id, t: t.toFixed(2) };
  };
  document.fonts.ready.then(() => { window.__render(0); window.__ready = true; });
}
