// 大水工厂 · 交互演示版主程序。
// 一个墙钟（交互时 = 真实时间；录制时 = 逐帧推进的虚拟时间）→ 产线状态机（line.js）给出生产时间 τ → 仿真（sim.js）→ 画面。
// 录制：demo.html?capture=1。录制脚本（script.js）只发出真实的指针、点击、滚轮事件，页面用和交互时完全相同的处理函数响应。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderer } from '../core/render.js';
import { buildFactory } from '../modules/factory/view.js';
import { stations } from '../modules/factory/stations.js';
import { createLine, signals, fmtClock, LINE } from './line.js';
import { DEVICES } from './devices.js';
import { BRAND, stripedWordmark, sleeveCanvas, filmPrintCanvas, ICON, FAVICON } from './brand.js';

const qs = new URLSearchParams(location.search), CAPTURE = qs.has('capture');
const $ = id => document.getElementById(id), canvas = $('c'), V = (x, y, z) => new THREE.Vector3(x, y, z);
if (CAPTURE) document.body.classList.add('capture');
if (qs.has('show')) document.body.classList.add('show');   // 展示模式：面板收紧，3D 为主（录给短视频用）
let WALL = 0; const now = () => CAPTURE ? WALL * 1000 : performance.now();

// ---------------------------------------------------------------- renderer: 实时交互默认轻量化 60FPS 直出，?capture=1 保留全套电影后处理
const PR = CAPTURE ? Math.min(2, devicePixelRatio) * 1.25 : Math.min(1.25, devicePixelRatio || 1);
const R = createRenderer(canvas, innerWidth * PR, innerHeight * PR, { capture: CAPTURE, quality: CAPTURE ? 'high' : 'balanced', grain: 0, vig: 0.06, exposure: 0.92 });
const defects = new Map();
const world = buildFactory({ hall: R.hall, defects }), { sim, parts, M } = world;
world.roof().visible = false; world.south().visible = false;
const ST = stations(sim), DEV = DEVICES(sim, world);
// ---------------------------------------------------------------- brand: wordmark, icons, favicon; 1.5 L sleeve, pack-film print, wall banner
{ const mk = stripedWordmark('大水', { size: 120 }); const img = new Image(); img.src = mk.toDataURL(); $('brandmark').appendChild(img);
  const big = new Image(); big.src = stripedWordmark('大水', { size: 260 }).toDataURL(); document.querySelector('#splash .mk').appendChild(big);
  document.querySelectorAll('[data-ic]').forEach(e => e.innerHTML = ICON[e.dataset.ic]);
  const fav = document.createElement('link'); fav.rel = 'icon'; fav.href = FAVICON; document.head.appendChild(fav);
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const sleeve = new THREE.MeshStandardMaterial({ map: tex(sleeveCanvas()), roughness: 0.4, side: THREE.DoubleSide });
  world.instanced.iSleeve.material = sleeve; world.instanced.pSleeve.material = sleeve;
  const pr = world.instanced.pPrint.material; pr.map = tex(filmPrintCanvas()); pr.visible = true; pr.needsUpdate = true;
  // banner on the north wall, above the pipe rack: paper panel with the striped wordmark
  const bc = document.createElement('canvas'); bc.width = 2400; bc.height = 520; const g = bc.getContext('2d'); g.fillStyle = BRAND.paper; g.fillRect(0, 0, 2400, 520);
  const wm = stripedWordmark('大水工厂', { size: 300 }); g.drawImage(wm, 80, (520 - wm.height) / 2);
  g.fillStyle = BRAND.ink; g.font = '800 92px "Microsoft YaHei"'; g.textBaseline = 'middle'; g.fillText('从山里，到你手里', 80 + wm.width + 60, 210);
  g.fillStyle = BRAND.red; g.fillRect(80 + wm.width + 60, 300, 520, 14); g.fillStyle = '#55606a'; g.font = '700 60px Bahnschrift, "Microsoft YaHei"'; g.fillText('24,000 瓶/时 · 1.5 L', 80 + wm.width + 60, 380);
  const H = world.HALL, banner = new THREE.Mesh(new THREE.PlaneGeometry(14, 14 * 520 / 2400), new THREE.MeshStandardMaterial({ map: tex(bc), roughness: 0.8 }));
  banner.position.set(15, 8.0, H.z0 + 0.14); world.scene.add(banner); }
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400);
const line = createLine(sim, 2400);   // τ0 = 40 min into the shift: the line is full and has made a few pallets
let playing = true;

// ---------------------------------------------------------------- controls (synthetic pointers have no active pointer id: capture is a no-op in recording)
if (CAPTURE) { canvas.setPointerCapture = () => { }; canvas.releasePointerCapture = () => { }; canvas.hasPointerCapture = () => false; }
const controls = new OrbitControls(cam, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.085, maxPolarAngle: Math.PI * 0.48, minDistance: 0.6, maxDistance: 70, rotateSpeed: 0.7, zoomSpeed: 0.8, screenSpacePanning: true });
let fly = null, follow = null, sel = null;
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function flyTo(p, l, dur = 1500) { follow = null; fly = { from: { p: cam.position.clone(), l: controls.target.clone() }, to: { p: V(...p), l: V(...l) }, t0: now(), dur }; }

// ---------------------------------------------------------------- top nav, device selection, labels
const NAV = [['overview', '总览'], ['water', '水处理'], ['blow', '吹瓶'], ['filler', '灌装旋盖'], ['inspect', '检测剔除'], ['label', '套标热缩'], ['robot', '码垛缠膜']];
for (const [id, name] of NAV) { const b = document.createElement('button'); b.textContent = name; b.dataset.id = id; b.onclick = () => select(id, true); $('nav').appendChild(b); }
const labels = DEV.filter(d => d.anchor).map(d => { const el = document.createElement('div'); el.className = 'tag3d'; el.textContent = d.short || d.name; $('labels').appendChild(el); return { d, el }; });
function select(id, flyCam = true) {
  const d = DEV.find(x => x.id === id); if (!d) return; sel = { kind: 'device', d }; trace = null; $('b-trace').classList.remove('on'); document.body.classList.remove('picking');
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.id === id || (d.nav && b.dataset.id === d.nav)));
  if (flyCam && d.cam) flyTo(d.cam.p, d.cam.l, 1600); chartBuf.length = 0; renderDetail(true);
}

// ---------------------------------------------------------------- picking: bottles first, then device hit boxes
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const hitGroup = new THREE.Group(); world.scene.add(hitGroup);
for (const d of DEV) if (d.box) { const [x0, y0, z0, x1, y1, z1] = d.box, mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ visible: false }));
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); mesh.userData.dev = d; hitGroup.add(mesh); }
const selBox = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#2c6fe6')); selBox.visible = false; world.scene.add(selBox);
function pick(cx, cy, includeBottles = true) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
  if (includeBottles) {
    const bh = ray.intersectObject(world.instanced.iBody, false)[0];
    if (bh && bh.instanceId != null) { const b = world.bottleIndex()[bh.instanceId]; if (b) return { bottle: b, dist: bh.distance }; }
  }
  const h = ray.intersectObjects(hitGroup.children, false)[0]; return h ? { dev: h.object.userData.dev } : null;
}
let downAt = null, hover = null, lastHoverT = 0;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => {
  if (e.buttons) return;
  const t = performance.now();
  if (!CAPTURE && t - lastHoverT < 60) return; // 节流 60ms，平时仅测轻量设备盒，告别晃鼠标掉帧
  lastHoverT = t;
  const p = pick(e.clientX, e.clientY, traceArmed);
  hover = p && p.dev ? p.dev : null;
  canvas.style.cursor = p ? 'pointer' : '';
});
canvas.addEventListener('pointerup', e => { if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) { downAt = null; return; } downAt = null;
  const p = pick(e.clientX, e.clientY, true); if (!p) return;
  if (p.bottle && (traceArmed || !p.dev)) return startTrace(p.bottle.n);
  if (p.dev) select(p.dev.id, true); });

// ---------------------------------------------------------------- single-bottle traceability
let trace = null, traceArmed = false;
$('b-trace').onclick = () => { traceArmed = !traceArmed; $('b-trace').classList.toggle('on', traceArmed); document.body.classList.toggle('picking', traceArmed); };
const STEPS = (() => { const S = sim.seg, O = sim.SPEC.outfeed, v = sim.SPEC.v, o = d => S.outfeed.t0 + d / v;
  return [['吹瓶成型', 0], ['风送', S.air.t0], ['灌装', S.filler.t0], ['旋盖', S.capper.t0], ['灯检', o(O.inspectAt)], ['喷码', o(O.coderAt)], ['套标', o(O.labelAt)], ['热缩', o(O.tunnel[0])], ['膜包成包', sim.T_LINE]]; })();
function startTrace(n) { trace = { n, t0: line.S.tau }; traceArmed = false; $('b-trace').classList.add('on'); document.body.classList.remove('picking'); sel = { kind: 'bottle' }; follow = { n }; fly = null; renderDetail(true); }

// ---------------------------------------------------------------- x-ray and exploded view of the monobloc
const XRAY_MATS = [M.white, M.offwhite, M.wall].filter(Boolean); let xray = false;
$('b-xray').onclick = () => { xray = !xray; $('b-xray').classList.toggle('on', xray);
  for (const m of XRAY_MATS) { m.transparent = xray; m.opacity = xray ? 0.16 : 1; m.depthWrite = !xray; m.needsUpdate = true; } M.glass.opacity = xray ? 0.04 : 0.12; };
let explode = 0; const EX = { done: false };
function initExplode() { if (EX.done) return; EX.done = true; const F = sim.rot.filler, C = sim.rot.capper;
  EX.center = V((F.cx + C.cx) / 2, 0, (F.cz + C.cz) / 2); EX.items = [];
  const push = (o, dir, up) => EX.items.push({ o, p0: o.position.clone(), dir, up });
  push(parts.filler, V(0, 0, 0), 0.9); push(parts.capper, V(0, 0, 0), 0.55); for (const k in parts.stars) push(parts.stars[k], V(0, 0, 0), 0.25);
  for (const v of parts.valves) { const g = v.parent, d = V(g.position.x, 0, g.position.z).normalize(); push(v, d.multiplyScalar(0.32), 0); }
  for (const h of parts.heads) { const g = h.parent, d = V(g.position.x, 0, g.position.z).normalize(); push(h, d.multiplyScalar(0.18), 0); }
  for (const o of parts.monoParts) { if (o.position.y < 1.0) continue; const d = V(o.position.x - EX.center.x, 0, o.position.z - EX.center.z); const len = d.length() || 1; push(o, d.multiplyScalar(0.9 / len), o.position.y > 2.6 ? 1.3 : 0.15); } }
function applyExplode(k) { initExplode(); const e = ease(k); for (const it of EX.items) { it.o.position.x = it.p0.x + it.dir.x * e; it.o.position.z = it.p0.z + it.dir.z * e; if (it.up) it.o.position.y = it.p0.y + it.up * e; } }
$('b-explode').addEventListener('input', e => { explode = +e.target.value; });

// ---------------------------------------------------------------- fault drills
const VALVE = 23; let valveMats = null, pendingDefect = null;
function valveRed(on) { const v = parts.valves[VALVE]; if (!valveMats) { valveMats = []; v.traverse(o => { if (o.isMesh) { valveMats.push([o, o.material]); } }); }
  for (const [o, m0] of valveMats) o.material = on ? new THREE.MeshStandardMaterial({ color: '#ff4a3d', emissive: '#ff2a1a', emissiveIntensity: 1.4 }) : m0; }
$('b-defect').onclick = () => { const S = sim.seg, tauMid = S.midStar.t0 + S.midStar.T * 0.3, n = Math.floor((line.S.tau - tauMid) / sim.SPEC.dt);
  defects.set(n, 'nocap'); pendingDefect = { n, stage: 0 }; line.log('warn', `旋盖：#${n} 漏盖（演练注入）`); toast('warn', `演练：瓶 #${n} 将漏盖`); };
$('b-valve').onclick = () => { const on = line.S.mode !== 'slow'; if (line.S.mode === 'estop') return;
  if (on) { line.setMode('slow', { text: `${VALVE + 1}# 灌装阀压力低 → 降速 60%` }); line.S.valveFault = VALVE; valveRed(true); toast('warn', `${VALVE + 1}# 灌装阀压力低：全线降速 60%`); }
  else { line.setMode('run'); line.S.valveFault = null; valveRed(false); toast('ok', '灌装阀恢复：回到额定速度'); }
  $('b-valve').classList.toggle('on', on); };
$('b-estop').onclick = () => { line.setMode('estop'); toast('bad', '急停：全线停机'); };
$('b-reset').onclick = () => { if (line.S.mode === 'run') return; line.setMode('run'); line.S.valveFault = null; valveRed(false); $('b-valve').classList.remove('on'); toast('ok', '复位：产线爬坡恢复'); };
let toastT = -1e9; function toast(level, text) { const a = $('alarm'); a.className = 'alarm show ' + level; a.textContent = text; toastT = now(); }

// ---------------------------------------------------------------- play / speed
$('b-play').onclick = () => { playing = !playing; $('b-play').classList.toggle('on', playing); $('b-play').textContent = playing ? '❚❚' : '▶'; };
document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { line.S.speed = +b.dataset.speed; document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); });

// ---------------------------------------------------------------- minimap (top view): click to fly there
const MM = { x0: -10, x1: 40, z0: -12.5, z1: 9.5 }, mm = $('mm'), mg = mm.getContext('2d');
const mmXY = (x, z) => [(x - MM.x0) / (MM.x1 - MM.x0) * mm.width, (z - MM.z0) / (MM.z1 - MM.z0) * mm.height];
const mmBase = document.createElement('canvas'); mmBase.width = mm.width; mmBase.height = mm.height;
{ const g = mmBase.getContext('2d'); g.fillStyle = '#eef1f3'; g.fillRect(0, 0, mm.width, mm.height); g.strokeStyle = '#9aa4ad'; g.lineWidth = 3; const [a, b] = mmXY(-9, -12), [c, d] = mmXY(39, 9); g.strokeRect(a, b, c - a, d - b);
  g.strokeStyle = '#2c6fe6'; g.lineWidth = 4; g.beginPath(); for (let tau = 0; tau <= sim.T_LINE; tau += 0.25) { const q = sim.path.at(tau), [x, y] = mmXY(q.x, q.z); tau ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.fillStyle = '#c9d2da'; for (const d of DEV) if (d.box) { const [x0, , z0, x1, , z1] = d.box, [p, q] = mmXY(x0, z0), [r, s] = mmXY(x1, z1); g.fillRect(p, q, r - p, s - q); }
  g.fillStyle = '#44505a'; g.font = 'bold 15px Microsoft YaHei'; for (const d of DEV) if (d.box && d.mm) { const [x0, , z0, x1, , z1] = d.box, [p, q] = mmXY((x0 + x1) / 2, (z0 + z1) / 2); g.textAlign = 'center'; g.fillText(d.mm, p, q + 5); } }
mm.addEventListener('click', e => { const r = mm.getBoundingClientRect(), x = MM.x0 + (e.clientX - r.left) / r.width * (MM.x1 - MM.x0), z = MM.z0 + (e.clientY - r.top) / r.height * (MM.z1 - MM.z0);
  const off = cam.position.clone().sub(controls.target).normalize().multiplyScalar(11); flyTo([x + off.x, Math.max(4, 1 + off.y), z + off.z], [x, 1, z], 1300); });
function drawMinimap() { mg.drawImage(mmBase, 0, 0); for (const b of world.bottleIndex()) if (b.ng) { const [x, y] = mmXY(b.x, b.z); mg.fillStyle = '#d93025'; mg.beginPath(); mg.arc(x, y, 5, 0, 7); mg.fill(); }
  const [cx, cy] = mmXY(cam.position.x, cam.position.z), [tx, ty] = mmXY(controls.target.x, controls.target.z), a = Math.atan2(ty - cy, tx - cx);
  mg.fillStyle = 'rgba(44,111,230,.22)'; mg.beginPath(); mg.moveTo(cx, cy); mg.arc(cx, cy, 60, a - 0.4, a + 0.4); mg.fill(); mg.fillStyle = '#2c6fe6'; mg.beginPath(); mg.arc(cx, cy, 7, 0, 7); mg.fill(); }

// ---------------------------------------------------------------- charts
const spark = $('spark').getContext('2d'), sparkBuf = [], chartBuf = []; let lastSample = -1;
function drawLine(g, buf, lo, hi, color, w, h) { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(20,30,40,.08)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(0, h * k / 4); g.lineTo(w, h * k / 4); g.stroke(); }
  if (buf.length < 2) return; g.strokeStyle = color; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
  buf.forEach((v, i) => { const x = i / (buf.length - 1) * w, y = h - 6 - (v - lo) / (hi - lo) * (h - 12); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = color + '22'; g.fill(); }

// ---------------------------------------------------------------- detail panel
const pct = x => (x * 100).toFixed(1) + '%', num = x => Math.round(x).toLocaleString();
function renderDetail(full) {
  const S = line.S, sg = signals(S.tau, S.rate, S.valveFault != null);
  if (sel && sel.kind === 'bottle' && trace) {
    const n = trace.n, b = sim.bottleState(n, S.tau), born = n * sim.SPEC.dt, rel = S.tau - born, def = sim.defectOf(n);
    if (full) { $('d-kind').textContent = '单瓶追溯'; $('d-name').textContent = `#${n}`; $('d-desc').textContent = `批次 L1-261029-A · 喷码 ${fmtClock(LINE.shiftStart + born + STEPS[5][1]).replace(/:/g, '')}-${String(n % 100000).padStart(5, '0')}`; $('d-chart-wrap').style.display = 'none'; }
    const status = b && b.rejected ? ['bad', '已剔除'] : def && b && b.ng ? ['bad', '灯检 NG'] : rel >= sim.T_LINE ? ['ok', '已入包'] : ['ok', '生产中'];
    $('d-status').className = 'pill ' + status[0]; $('d-status').textContent = status[1];
    const k = Math.floor((n - sim.rejectsBy(born + sim.T_LINE)) / 6);
    $('d-params').innerHTML = [['当前工位', b ? ({ blow: '吹瓶', air: '风送道', inStar: '进瓶星轮', filler: '灌装', midStar: '中转星轮', capper: '旋盖', outStar: '出瓶星轮', outfeed: '输送', reject: '剔除台' }[b.seg] || b.seg) : '膜包机'],
      ['液位', b ? pct(b.fill) : '100.0%'], ['瓶盖', b ? (b.cap >= 1 && b.capTurn >= 1 ? '已旋紧' : b.cap > 0 ? '旋盖中' : '无') : '已旋紧'], ['所属包 / 托', rel >= sim.T_LINE && !def ? `第 ${k.toLocaleString()} 包 / 第 ${Math.floor(k / 60) + 1} 托` : '—']]
      .map(([a, c]) => `<tr><td>${a}</td><td>${c}</td></tr>`).join('');
    $('d-trace').innerHTML = STEPS.map(([name, at], i) => { const done = rel >= at, nowS = done && (i === STEPS.length - 1 || rel < STEPS[i + 1][1]);
      const skip = def && b && b.rejected && at > STEPS[4][1]; return `<li class="${skip ? '' : nowS ? 'now' : done ? 'done' : ''}"><i></i>${name}<b>${skip ? '—' : done ? fmtClock(LINE.shiftStart + born + at) : ''}</b></li>`; }).join('');
    return;
  }
  const d = sel ? sel.d : DEV[0];
  if (full) { $('d-kind').textContent = d.kind || '设备'; $('d-name').textContent = d.name; $('d-desc').textContent = d.desc; $('d-trace').innerHTML = ''; $('d-chart-wrap').style.display = d.chart ? '' : 'none'; if (d.chart) $('d-chart-name').textContent = d.chart.name; }
  const st = d.status ? d.status(S) : ['ok', S.mode === 'estop' ? '停机' : '运行'];
  $('d-status').className = 'pill ' + (S.mode === 'estop' ? 'bad' : st[0]); $('d-status').textContent = S.mode === 'estop' ? '急停' : st[1];
  $('d-params').innerHTML = d.rows(S, sg).map(([a, c, hot]) => `<tr><td>${a}</td><td class="${hot ? 'hot' : ''}">${c}</td></tr>`).join('');
}

// ---------------------------------------------------------------- per-frame
let lastDom = -1, lastExplode = -1, splashT0 = null;
function tick(dt) {
  WALL += CAPTURE ? dt : 0;
  const S = line.step(dt, playing); world.update(S.tau);
  if (explode !== lastExplode) { lastExplode = explode; applyExplode(explode); }
  // beacon
  const B = parts.BEACON, blink = Math.floor(now() / 400) % 2; B.green.emissiveIntensity = S.mode === 'run' ? 2 : 0; B.amber.emissiveIntensity = S.mode === 'slow' ? 2.4 : 0; B.red.emissiveIntensity = S.mode === 'estop' ? (blink ? 3 : 0.3) : 0;
  // defect drill follow-up
  if (pendingDefect) { const b = sim.bottleState(pendingDefect.n, S.tau);
    if (pendingDefect.stage === 0 && b && b.ng) { pendingDefect.stage = 1; line.log('alarm', `灯检 NG：#${pendingDefect.n} 缺盖`); toast('bad', `灯检 NG：瓶 #${pendingDefect.n} 缺盖 → 剔除`); }
    if (pendingDefect.stage === 1 && b && b.rejected && b.u > 0.4) { pendingDefect.stage = 2; line.log('ok', `#${pendingDefect.n} 已推入剔除台`); pendingDefect = null; } }
  // camera
  if (fly) { const k = ease(Math.min(1, (now() - fly.t0) / fly.dur)); cam.position.lerpVectors(fly.from.p, fly.to.p, k); controls.target.lerpVectors(fly.from.l, fly.to.l, k); if (k >= 1) fly = null; }
  if (follow) { const b = sim.bottleState(follow.n, S.tau); if (!b) follow = null; else {
    const p = V(b.x, world.Y0 + 0.18, b.z), side = V(-Math.sin(b.h), 0, Math.cos(b.h)).multiplyScalar(1.15), back = V(Math.cos(b.h), 0, Math.sin(b.h)).multiplyScalar(-0.7);
    cam.position.lerp(p.clone().add(side).add(back).add(V(0, 0.95, 0)), 0.07); controls.target.lerp(p, 0.14); } }
  controls.update();
  const dist = cam.position.distanceTo(controls.target), nr = Math.min(0.5, Math.max(0.03, dist * 0.01)); if (Math.abs(cam.near - nr) > 1e-3) { cam.near = nr; cam.updateProjectionMatrix(); }
  // selection box
  const box = sel && sel.kind === 'device' ? sel.d.box : hover ? hover.box : null; selBox.visible = !!box; if (box) selBox.box.set(V(box[0], box[1], box[2]), V(box[3], box[4], box[5]));
  // charts sample every 0.25 s of wall time
  const ws = now() / 1000; if (ws - lastSample >= 0.25) { lastSample = ws; const k = line.kpi(); sparkBuf.push(k.bph); if (sparkBuf.length > 240) sparkBuf.shift();
    if (sel && sel.kind === 'device' && sel.d.chart) { chartBuf.push(sel.d.chart.get(signals(S.tau, S.rate, S.valveFault != null))); if (chartBuf.length > 80) chartBuf.shift(); } }
}
const _lblV = new THREE.Vector3(), _lblTmp = new THREE.Vector3();
function drawUI(force = false) {
  const S = line.S;
  { const ws = now() / 1000; if (splashT0 === null) splashT0 = ws; const e = ws - splashT0, sp = $('splash'); if (sp) { sp.querySelector('.bar i').style.width = Math.min(100, e / 0.8 * 100) + '%'; sp.style.opacity = Math.max(0, Math.min(1, (1.25 - e) / 0.35)); if (e > 1.3) sp.remove(); } }
  // 3D 标签每帧跟紧相机（直接操样式，零 innerHTML）
  const w = innerWidth, h = innerHeight;
  for (const { d, el } of labels) {
    _lblV.set(...d.anchor).project(cam);
    const vis = _lblV.z < 1 && Math.abs(_lblV.x) < 1.05 && Math.abs(_lblV.y) < 1.05;
    const dd = cam.position.distanceTo(_lblTmp.set(...d.anchor));
    el.style.display = vis && dd < 38 && dd > 1.5 ? '' : 'none';
    if (!vis) continue;
    el.style.left = ((_lblV.x + 1) / 2 * w).toFixed(1) + 'px';
    el.style.top = ((1 - _lblV.y) / 2 * h).toFixed(1) + 'px';
    el.classList.toggle('sel', !!(sel && sel.d === d));
    el.classList.toggle('bad', (d.id === 'filler' && S.valveFault != null) || (d.id === 'inspect' && pendingDefect && pendingDefect.stage >= 1));
  }
  // 面板数字、图表与小地图节流到 5Hz（200ms），彻底告别每帧 60 次 DOM 重建与 Canvas 重绘
  const tNow = now();
  if (!CAPTURE && !force && tNow - lastDom < 200) return;
  lastDom = tNow;
  const k = line.kpi();
  $('clock').textContent = k.clock; $('k-oee').textContent = pct(k.OEE); $('k-a').textContent = pct(k.A); $('k-p').textContent = pct(k.P); $('k-q').textContent = pct(k.Q);
  $('k-bph').textContent = num(k.bph); $('k-made').textContent = num(k.made); $('k-packs').textContent = num(k.packs); $('k-rej').textContent = num(k.rejects); $('k-pal').textContent = num(k.pallets);
  $('k-water').textContent = k.waterM3.toFixed(1); $('k-power').textContent = num(k.powerKWh);
  const st = $('state'); st.className = 'state ' + S.mode; st.querySelector('span').textContent = { run: '运行中', slow: '故障降速', estop: '急停' }[S.mode];
  drawLine(spark, sparkBuf, 8000, 26000, '#2c6fe6', 460, 120);
  if (sel && sel.kind === 'device' && sel.d.chart) drawLine($('d-chart').getContext('2d'), chartBuf, sel.d.chart.lo, sel.d.chart.hi, sel.d.chart.color || '#2c6fe6', 520, 150);
  renderDetail(false);
  $('log').innerHTML = S.log.slice(0, 3).map(e => `<div class="${e.level}"><b>${fmtClock(LINE.shiftStart + e.tau)}</b>${e.text}</div>`).join('');
  if (tNow - toastT > 3200) $('alarm').classList.remove('show');
  drawMinimap();
}
function render() { const dist = cam.position.distanceTo(controls.target); R.render(world.scene, cam, { aoRadius: Math.min(1.6, Math.max(0.12, dist * 0.05)) }); }

select('overview', false); const OV = DEV.find(d => d.id === 'overview'); cam.position.set(...OV.cam.p); controls.target.set(...OV.cam.l); controls.update();
addEventListener('resize', () => { R.resize(innerWidth * PR, innerHeight * PR); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();

window.__demo = { line, sim, world, select, startTrace, cam, controls, pick, state: () => ({ trace, traceArmed, follow, sel: sel && (sel.d ? sel.d.id : sel.kind) }) };
window.__twin = {
  play: () => { playing = true; },
  pause: () => { playing = false; },
  speed: (m) => { line.S.speed = m; },
  quality: (q) => R.setQuality(q),
  debug: () => ({ tau: line.S.tau, quality: R.getQuality(), drawCalls: R.renderer.info.render.calls, triangles: R.renderer.info.render.triangles }),
};
if (!CAPTURE) {
  let last = performance.now();
  (function loop(t) { const dt = Math.max(0, Math.min(0.1, (t - last) / 1000)); last = t; tick(dt); drawUI(); render(); requestAnimationFrame(loop); })(last);
  window.__ready = true;
} else {
  // recording: fixed 1/fps steps; the script drives the cursor and dispatches real DOM events at the right instants
  const { createRunner } = await import('./runner.js'); const { SCRIPT, FPS } = await import('./script.js');
  const runner = createRunner({ script: SCRIPT, cam, sim, line, world, devices: DEV, toScreen: (p) => { const v = V(...p).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } });
  window.__info = { fps: FPS, duration: runner.duration, frames: Math.round(runner.duration * FPS) };
  let simT = 0;
  window.__advance = tt => { while (simT < tt - 1e-6) { const d = 1 / FPS; runner.at(simT + d); tick(d); simT += d; } };   // fast-forward without drawing (parallel workers)
  window.__render = tt => { window.__advance(tt); runner.at(tt); drawUI(); render(); return { t: tt.toFixed(3), tau: line.S.tau.toFixed(2), mode: line.S.mode }; };
  document.fonts.ready.then(() => { window.__render(0); window.__ready = true; });
}
