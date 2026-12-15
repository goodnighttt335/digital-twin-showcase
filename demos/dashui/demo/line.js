// 产线状态机（纯逻辑，不依赖 three.js / DOM）：把「墙钟时间」换算成「生产时间 τ」。
// 全线所有设备（吹瓶、灌装、码垛、缠膜……）都读同一个 τ，所以降速、急停时整条线一起慢下来或停住，恢复后从停住的状态继续。
// 状态：run（额定）→ slow（故障降速 60%）→ estop（急停，0.6 s 内停住）→ 复位后 2.5 s 爬坡回到额定。
// 指标（近 10 分钟滚动窗口，开场时按「已稳定运行 10 分钟」预置）：OEE = 可用率 × 性能 × 质量。
export const LINE = { slowRate: 0.6, rampUp: 2.5, rampDown: 1.2, estopStop: 0.6, window: 600, shiftStart: 8 * 3600 };

export function createLine(sim, tau0) {
  const S = { tau: tau0, rate: 1, target: 1, mode: 'run', speed: 1, wall: 0, alarms: [], log: [], valveFault: null,
    win: [] };   // win: per-second buckets { planned, run, prod } for the rolling OEE
  for (let i = 0; i < LINE.window; i++) S.win.push({ planned: 1, run: 0.93, prod: 0.93 * 0.96 });   // before the demo: typical availability 93 %, performance 96 % (changeovers, micro-stops)
  let acc = { planned: 0, run: 0, prod: 0 }, accT = 0;

  function setMode(mode, info = {}) {
    if (mode === S.mode) return;
    S.mode = mode; S.target = mode === 'run' ? 1 : mode === 'slow' ? LINE.slowRate : 0;
    const msg = { run: '产线恢复额定速度', slow: info.text || '故障降速 60%', estop: '急停：全线停机' }[mode];
    log(mode === 'run' ? 'ok' : mode === 'slow' ? 'warn' : 'alarm', msg);
  }
  function log(level, text) { S.log.unshift({ at: S.wall, tau: S.tau, level, text }); S.log.length = Math.min(S.log.length, 12); }

  // advance by dtWall seconds of wall time (speed = playback multiplier, 0 when paused)
  function step(dtWall, playing = true) {
    const dt = dtWall * (playing ? S.speed : 0); S.wall += dtWall;
    if (dt <= 0) return S;
    const up = 1 / LINE.rampUp, down = S.mode === 'estop' ? 1 / LINE.estopStop : 1 / LINE.rampDown;
    S.rate = S.rate < S.target ? Math.min(S.target, S.rate + up * dt) : Math.max(S.target, S.rate - down * dt);
    S.tau += dt * S.rate;
    acc.planned += dt; acc.run += S.rate > 0.02 ? dt : 0; acc.prod += dt * S.rate; accT += dt;
    while (accT >= 1) { S.win.push({ planned: acc.planned / accT, run: acc.run / accT, prod: acc.prod / accT }); S.win.shift(); acc = { planned: 0, run: 0, prod: 0 }; accT -= 1; }
    return S;
  }

  function kpi() {
    let pl = 0, run = 0, prod = 0; for (const b of S.win) { pl += b.planned; run += b.run; prod += b.prod; }
    const c = sim.countersAt(S.tau), made = c.bottlesStarted, rej = c.rejects;
    const A = run / pl, P = run > 0 ? prod / run : 0, Q = made > 0 ? (made - rej) / made : 1;
    const shiftSec = S.tau;                     // production seconds since the shift started (08:00)
    return { A, P, Q, OEE: A * P * Q, bph: Math.round(sim.D.bph * S.rate), made, good: Math.max(0, c.bottlesPacked), rejects: rej, packs: c.packs, pallets: c.pallets,
      waterM3: made * 1.5 * 1.08 / 1000, powerKWh: shiftSec / 3600 * 385 * (0.35 + 0.65 * S.rate), clock: fmtClock(LINE.shiftStart + shiftSec) };
  }
  return { S, step, setMode, log, kpi };
}

export const fmtClock = s => { s = Math.max(0, Math.floor(s)); return [s / 3600 % 24 | 0, (s / 60 | 0) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };

// deterministic process signals (functions of τ and the line state) for the live charts
export function signals(tau, rate, fault) {
  const w = (f, a = 1) => Math.sin(tau * f) * a;
  return {
    fillP: (0.32 + 0.01 * w(2.1) + 0.006 * w(7.3)) * (0.6 + 0.4 * rate) - (fault ? 0.06 + 0.02 * w(5) : 0),   // bar
    bowl: 62 + 1.2 * w(0.21) + 0.4 * w(1.3),                                                                      // % level in the filler bowl
    blowP: rate > 0.05 ? 36 + 2.5 * Math.max(0, w(Math.PI * 2 / 0.15 * 0.02)) + 0.6 * w(0.7) : 0,               // bar, blowing pressure
    tunnel: 178 + 3 * w(0.11) + 1 * w(0.9),                                                                       // °C shrink tunnel
    motor: 42 * rate + 1.5 * w(0.5),                                                                              // filler drive kW
  };
}
