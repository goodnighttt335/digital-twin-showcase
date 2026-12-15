// 录制脚本执行器：按时间移动一个画出来的鼠标指针，并在指针下方的元素上发出真实的 DOM 事件
// （pointermove / pointerdown / pointerup / click / wheel / input）。页面对这些事件的处理与真人操作时完全相同。
// 步骤（按顺序执行，时间累加）：
//   { move: 目标, dur }          目标：'CSS 选择器' | { device: id } | { world: [x,y,z] } | { bottle: { seg, d } } | { screen: [x,y] } | { thumb: '#range', value }
//   { click: true }               在当前位置按下并松开（含点击光圈）
//   { drag: [dx, dy], dur, button }  按住拖动（0 = 旋转，2 = 平移）
//   { wheel: 总量, dur }          滚轮（正数 = 拉远）
//   { slide: '#range', to, dur }  拖动滑杆到某个值（指针跟着滑块走，触发 input 事件）
//   { wait: 秒 }
// 每步可带 chapter: '…'，给剪辑用（输出到 window.__chapters）。
export function createRunner({ script, toScreen, sim, line, devices }) {
  const cur = { x: 900, y: 520, buttons: 0 }, cursorEl = document.getElementById('cursor'), rippleEl = document.getElementById('ripple');
  let t = 0; const steps = script.map(s => { const d = s.dur ?? s.wait ?? (s.click ? 0.16 : 0); const st = { ...s, t0: t, t1: t + d, started: false, done: false }; t += d; return st; });
  const duration = t; window.__chapters = steps.filter(s => s.chapter).map(s => ({ t: +s.t0.toFixed(3), title: s.chapter, sub: s.sub || '' }));
  window.__clicks = steps.filter(s => s.click || s.slide).map(s => +s.t0.toFixed(3));
  let ripple = -1e9;
  const ez = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

  function fire(type, x, y, extra = {}) {
    const el = extra.target || document.elementFromPoint(x, y); if (!el) return;
    const init = { clientX: x, clientY: y, screenX: x, screenY: y, bubbles: true, cancelable: true, composed: true, view: window, pointerId: 1, pointerType: 'mouse', isPrimary: true,
      button: extra.button ?? 0, buttons: extra.buttons ?? cur.buttons, deltaY: extra.deltaY ?? 0, deltaMode: 0 };
    const E = type.startsWith('pointer') ? PointerEvent : type === 'wheel' ? WheelEvent : MouseEvent; el.dispatchEvent(new E(type, init));
  }
  function resolve(spec, st) {
    if (typeof spec === 'string') { const r = document.querySelector(spec).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    if (spec.screen) return spec.screen;
    if (spec.device) { const d = devices.find(x => x.id === spec.device); return toScreen(d.anchor); }
    if (spec.world) return toScreen(spec.world);
    if (spec.thumb) { const el = document.querySelector(spec.thumb), r = el.getBoundingClientRect(), v = spec.value ?? +el.value; return [r.left + 8 + (r.width - 16) * v, r.top + r.height / 2]; }
    if (spec.bottle) {   // lock onto one bottle when the step starts, then track it as it moves
      if (st.n == null) { const O = sim.seg[spec.bottle.seg], vis = b => { const [x, y] = toScreen([b.x, 1.12, b.z]); return x > (document.body.classList.contains("show") ? 180 : 290) && x < (document.body.classList.contains("show") ? 1050 : 960) && y > 110 && y < 600; };   // between the side panels, above the bar
        let all = sim.bottlesAt(line.S.tau).filter(b => b.seg === spec.bottle.seg && !b.defect && vis(b)); if (!all.length) all = sim.bottlesAt(line.S.tau).filter(b => !b.defect && vis(b));
        all.sort((a, b) => Math.abs(a.u * (O.len || 1) - spec.bottle.d) - Math.abs(b.u * (O.len || 1) - spec.bottle.d)); st.n = all[0].n; window.__tracedBottle = st.n; }
      const b = sim.bottleState(st.n, line.S.tau); return toScreen([b.x, 0.95 + 0.17, b.z]);
    }
    return [cur.x, cur.y];
  }
  function move(x, y) { cur.x = x; cur.y = y; fire('pointermove', x, y); fire('mousemove', x, y); }

  function at(T) {   // advance the script to time T (seconds)
    for (const s of steps) {
      if (s.done || T < s.t0) continue;
      const k = s.t1 > s.t0 ? Math.min(1, (T - s.t0) / (s.t1 - s.t0)) : 1;
      if (!s.started) { s.started = true; s.from = [cur.x, cur.y];
        if (s.drag) { cur.buttons = s.button === 2 ? 2 : 1; fire('pointerdown', cur.x, cur.y, { button: s.button || 0 }); fire('mousedown', cur.x, cur.y, { button: s.button || 0 }); }
        if (s.slide) { const p = resolve({ thumb: s.slide }); move(p[0], p[1]); s.from = p; s.v0 = +document.querySelector(s.slide).value; cur.buttons = 1; ripple = performance.now(); rippleAt(); }
        if (s.click) { fire('pointerdown', cur.x, cur.y, { buttons: 1 }); fire('mousedown', cur.x, cur.y, { buttons: 1 }); fire('pointerup', cur.x, cur.y, { buttons: 0 }); fire('mouseup', cur.x, cur.y, { buttons: 0 }); fire('click', cur.x, cur.y, { buttons: 0 }); rippleAt(); } }
      if (s.move) { const to = resolve(s.move, s), e = ez(k); move(s.from[0] + (to[0] - s.from[0]) * e, s.from[1] + (to[1] - s.from[1]) * e); }
      if (s.drag) { const e = ez(k); move(s.from[0] + s.drag[0] * e, s.from[1] + s.drag[1] * e); }
      if (s.wheel) { const n = Math.max(1, Math.round((s.t1 - s.t0) * 60)), done = s.wsent || 0, want = Math.round(k * n); for (let i = done; i < want; i++) fire('wheel', cur.x, cur.y, { deltaY: s.wheel / n, target: document.getElementById('c') }); s.wsent = want; }
      if (s.slide) { const el = document.querySelector(s.slide), v = s.v0 + (s.to - s.v0) * ez(k); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); const p = resolve({ thumb: s.slide, value: v }); move(p[0], p[1]); }
      if (k >= 1) { s.done = true;
        if (s.drag) { cur.buttons = 0; fire('pointerup', cur.x, cur.y, { button: s.button || 0, buttons: 0 }); fire('mouseup', cur.x, cur.y, { buttons: 0 }); }
        if (s.slide) cur.buttons = 0; }
    }
    cursorEl.style.transform = `translate(${(cur.x - 1).toFixed(1)}px, ${(cur.y - 1).toFixed(1)}px)`;
    const rk = (T - rippleT) / 0.45; rippleEl.style.opacity = rk >= 0 && rk < 1 ? (1 - rk).toFixed(3) : 0; rippleEl.style.left = rippleX + 'px'; rippleEl.style.top = rippleY + 'px';
    rippleEl.style.transform = `scale(${(0.4 + 1.1 * Math.max(0, Math.min(1, rk))).toFixed(3)})`; lastT = T;
  }
  let rippleT = -9, rippleX = 0, rippleY = 0, lastT = 0; function rippleAt() { rippleT = lastT; rippleX = cur.x; rippleY = cur.y; }
  return { at, duration };
}
