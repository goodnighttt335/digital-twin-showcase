// 灌装车间工艺参数（与 docs/工厂_工艺规格.md 一致）。改这里，仿真、模型、验证一起跟着变。
export const SPEC = {
  dt: 0.15,                 // 节拍：秒 / 瓶 → 24,000 瓶 / 小时
  v: 0.70,                  // 直线输送 m/s → 瓶距 0.105 m
  bottle: { d: 0.09, h: 0.31 },
  blow: { N: 16, v: 2.8, sweepDeg: 250, enterDeg: 20 },          // 吹瓶转盘：模腔节距 0.42 m
  air: { len: 9.0 },                                              // 风送道
  star: { N: 16 },
  filler: { N: 60 },
  capper: { N: 18 },
  // monobloc arc sweeps (deg): infeed star (cw), filler (ccw), transfer star (cw), capper (ccw), discharge star (cw)
  mono: { inStar: 90, filler: 250, midStar: 110, capper: 160, outStar: 210 },
  outfeed: { len: 11.5, inspectAt: 1.2, coderAt: 2.6, labelAt: 4.2, tunnel: [5.6, 7.8] },
  pack: { n: 6, delay: 2.0, v: 0.45, len: 7.0, gap: 0.31, size: [0.28, 0.32, 0.19] },  // pack l × h × w
  robot: { perPick: 3, travel: 1.0, grip: 0.25 },
  pallet: { rows: 5, layers: 4, size: [1.2, 0.14, 1.0], outV: 1.0 },
  wrap: { move: 3.4, exitMove: 7.0, clear: 1.6, wrapT: 40.0 },   // move: stack → wrapper (s); clear: time after the move starts until the stack is free
};
export const derived = s => {
  const pitch = s.v * s.dt, R = N => N * pitch / (2 * Math.PI);
  return { pitch, bph: Math.round(3600 / s.dt), Rstar: R(s.star.N), Rfiller: R(s.filler.N), Rcapper: R(s.capper.N), Rblow: s.blow.N * s.blow.v * s.dt / (2 * Math.PI),
    rowsPerPallet: s.pallet.rows * s.pallet.layers, packsPerPallet: s.pallet.rows * s.pallet.layers * s.robot.perPick, pickPeriod: s.robot.perPick * s.pack.n * s.dt };
};
