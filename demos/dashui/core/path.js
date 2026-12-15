// 连续路径：直线段 + 圆弧段，每段有自己的速度。纯逻辑，不依赖 three.js，可在 Node 里测试。
// 平面坐标用 (x, z)，与 three.js 地面一致（y 向上）。航向角 θ：方向向量 (cos θ, sin θ)。
// 圆弧 sense：+1 = 航向角递增（在 x–z 平面里逆时针），-1 = 递减。
// 转盘（rotary）：圆弧可以挂一个「N 个槽」的转盘，转盘的相位由路径自动推出，保证瓶子永远落在槽里。

export class Path {
  constructor(x, z, heading) { this.x = x; this.z = z; this.h = heading; this.segs = []; this.len = 0; this.time = 0; }

  line(len, v, tag = 'line', extra = {}) {
    const s = { type: 'line', tag, v, len, T: len / v, x0: this.x, z0: this.z, h: this.h, s0: this.len, t0: this.time, ...extra };
    this.x += Math.cos(this.h) * len; this.z += Math.sin(this.h) * len; this._push(s); return s;
  }

  // sweep in radians (> 0), sense ±1
  arc(R, sense, sweep, v, tag = 'arc', extra = {}) {
    const nx = -Math.sin(this.h) * sense, nz = Math.cos(this.h) * sense;      // normal towards the centre
    const cx = this.x + nx * R, cz = this.z + nz * R;
    const phi0 = Math.atan2(this.z - cz, this.x - cx);
    const s = { type: 'arc', tag, v, R, sense, sweep, len: R * sweep, T: R * sweep / v, cx, cz, phi0, h0: this.h, s0: this.len, t0: this.time, ...extra };
    const phi1 = phi0 + sense * sweep; this.x = cx + R * Math.cos(phi1); this.z = cz + R * Math.sin(phi1); this.h += sense * sweep; this._push(s); return s;
  }

  _push(s) { this.segs.push(s); this.len += s.len; this.time += s.T; }

  // position after travelling for tau seconds from the start (clamped to [0, total time])
  at(tau) {
    if (tau <= 0) return this._eval(this.segs[0], 0);
    for (const s of this.segs) if (tau < s.t0 + s.T) return this._eval(s, (tau - s.t0) / s.T);
    const last = this.segs[this.segs.length - 1]; return this._eval(last, 1);
  }
  _eval(s, u) {
    if (s.type === 'line') { const d = s.len * u; return { x: s.x0 + Math.cos(s.h) * d, z: s.z0 + Math.sin(s.h) * d, h: s.h, seg: s, u }; }
    const a = s.phi0 + s.sense * s.sweep * u; return { x: s.cx + s.R * Math.cos(a), z: s.cz + s.R * Math.sin(a), h: s.h0 + s.sense * s.sweep * u, seg: s, u, phi: a };
  }
  segByTag(tag) { return this.segs.find(s => s.tag === tag); }
}

// A rotary machine riding on an arc segment: N pockets on radius R, angular speed v / R.
// Pocket k angle at time t: phase + sense * ω * t + 2πk / N.  For items born every Δ seconds at t_n = n·Δ and entering the arc
// at t_n + seg.t0, choosing phase = phi0 - sense·ω·seg.t0 puts item n exactly in pocket (-n mod N) — valid because ω·Δ = 2π / N.
export function rotaryPhase(seg, N, dt) {
  const w = seg.v / seg.R; const err = Math.abs(w * dt - 2 * Math.PI / N);
  if (err > 1e-6) throw new Error(`rotary ${seg.tag}: pitch mismatch, ω·Δ=${(w * dt).toFixed(6)} vs 2π/N=${(2 * Math.PI / N).toFixed(6)}`);
  return { N, w, sense: seg.sense, phase: seg.phi0 - seg.sense * w * seg.t0, cx: seg.cx, cz: seg.cz, R: seg.R };
}
export const rotaryAngle = (rot, t) => rot.phase + rot.sense * rot.w * t;   // pocket 0 angle at time t
