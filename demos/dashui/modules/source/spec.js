// ① 水源 · 规格：地形、地层（剖面示意）、取水井、保护区、输水管、水量，以及「那滴水」的旅程分段。纯数据 + 纯函数，不依赖 three.js。
// 坐标：米。x 向东，z 向南，y 向上。剖面就是竖直平面 z = 0（镜头在南侧 z > 0 往北看）。
// 时间：模块时间 t = 0 对应正片的 WIPE_UP[1]（≈ 8.07 s），一镜到底到 E1 车间全景前（≈ 42.96 s）结束，共约 34.9 s。
// 地下的行程做了「时间压缩」（真实是几年到几十年），画面上标「剖面示意 · 时间压缩」。

// ---------------------------------------------------------------- deterministic noise (value noise + fbm)
const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);
export function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = smooth(x - i), fz = smooth(z - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1; }
export function fbm(x, z, oct = 5) { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * vnoise(x * f + o * 17.3, z * f - o * 9.1); f *= 2.03; a *= 0.5; } return s; }
const ridge = (x, z) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 4; o++) { s += a * (1 - Math.abs(vnoise(x * f + 3.7 * o, z * f + 1.3 * o))); f *= 2.1; a *= 0.5; } return s; };

// ---------------------------------------------------------------- terrain: the source mountain to the north-west, foothills, a plain to the south-east
export function height(x, z) {
  const m1 = 470 * Math.exp(-(((x + 160) / 560) ** 2 + ((z + 340) / 620) ** 2));          // the source mountain
  const m2 = 230 * Math.exp(-(((x - 520) / 520) ** 2 + ((z + 980) / 480) ** 2));          // north-east shoulder
  const m3 = 160 * Math.exp(-(((x + 900) / 420) ** 2 + ((z - 200) / 520) ** 2));         // western foothill
  const mask = Math.min(1, (m1 + m2 + m3) / 180);
  const rug = (ridge(x / 300, z / 300) - 0.55) * 95 * mask + fbm(x / 90, z / 90, 4) * 9 * mask + fbm(x / 400, z / 400, 3) * 6;
  const valley = -26 * Math.exp(-(((x - 0.35 * z - 520) / 46) ** 2)) * Math.min(1, Math.max(0, (900 - z) / 900)) * mask;   // a stream valley down the south-east flank
  return Math.max(-2, m1 + m2 + m3 + rug + valley);
}

// ---------------------------------------------------------------- section (z = 0) and strata. Depths are schematic (compressed), plausible in order and kind.
export const SECTION = { z: 0, x0: -140, x1: 820, bottom: -170 };
export const SITES = {
  rock: { x: 40 },                 // mossy boulder on the slope where the hero raindrop lands; a crack at its foot leads underground
  well: { x: 380, depth: 'aquifer' },
  factory: { x: 760, z: 190, w: 120, d: 70, h: 14 },   // filling hall at the foot of the hill (same building as the factory twin)
};
export const LAYERS = [   // from the surface down (depth below ground, metres) until the aquifer, which is a dipping slab in absolute elevation
  { id: 'soil', name: '土壤与树根', d0: 0, d1: 1.4, color: '#5e4733' },
  { id: 'weathered', name: '风化带（裂隙发育）', d0: 1.4, d1: 22, color: '#8a7864' },
  { id: 'bedrock', name: '基岩（石灰岩，含方解石脉）', d0: 22, d1: null, color: '#a39d8f' },
];
export const AQUIFER = { thick: 30, dip: 0.2, depthAtWell: 95, name: '含水层（饱水砂砾与裂隙）', color: '#6f8fa3' };
export const AQUICLUDE = { thick: 60, name: '隔水层（泥岩）', color: '#5d5550' };
// aquifer top elevation along the section: depthAtWell below ground at the well, dipping gently to the east
export const aqTop = x => height(SITES.well.x, SECTION.z) - AQUIFER.depthAtWell - AQUIFER.dip * (x - SITES.well.x);
export const aqBot = x => aqTop(x) - AQUIFER.thick;
export const surf = x => height(x, SECTION.z);
export function layerAt(x, y) {   // which layer a point of the section belongs to
  const s = surf(x); if (y > s) return 'air'; if (y < aqBot(x) - AQUICLUDE.thick) return 'deep'; if (y < aqBot(x)) return 'aquiclude'; if (y <= aqTop(x)) return 'aquifer';
  const d = s - y; for (const L of LAYERS) if (d >= L.d0 && (L.d1 === null || d < L.d1)) return L.id; return 'bedrock';
}

// ---------------------------------------------------------------- protection zones, well house, pipe, water balance
export const WELL = { x: SITES.well.x, z: 0, casingR: 0.16, screen: 18, pump: 'submersible', houseW: 5, houseD: 4, houseH: 3.2 };
export const ZONES = [{ name: '一级保护区', r: 40, fence: 'chain' }, { name: '二级保护区', r: 190, fence: 'posts' }];
// one line of demand from the filling hall: 24,000 bottles/h × 1.5 L = 36 m³/h (= scripts/twin/modules/factory/spec.js throughput)
export const FLOW = { m3h: 24000 * 1.5 / 1000, pipeDN: 0.1 };
FLOW.speed = FLOW.m3h / 3600 / (Math.PI * (FLOW.pipeDN / 2) ** 2);    // ≈ 1.27 m/s in a DN100 main
export const BALANCE = { catchment_km2: 6.0, rain_mm_y: 900, runoff: 0.48, evap: 0.30, recharge: 0.22 };   // fractions of rain; recharge feeds the aquifer
BALANCE.recharge_m3h = BALANCE.catchment_km2 * 1e6 * BALANCE.rain_mm_y / 1000 * BALANCE.recharge / 8760;

// ---------------------------------------------------------------- the hero drop's journey (module time, seconds) — tied to the narration (see header)
export const NARR = { L03: [0.35, 2.80], L04: [4.40, 9.61], L05: [10.51, 14.32], L06: [15.62, 19.22], L07: [20.32, 23.95], L08: [24.85, 28.23], L09: [29.33, 34.08], END: 34.88 };
export const JOURNEY = {
  fall: [5.0, 7.6],         // falls the last 25 m through the rain onto the boulder
  film: [7.6, 9.4],         // splashes, slides down the rock face into the crack at its foot
  shallow: [9.4, 12.2],     // soil and weathered zone, down a fracture
  bedrock: [12.2, 16.4],    // through the bedrock: fractures and calcite veins (minerals join)
  aquifer: [16.4, 25.2],    // joins the saturated layer, drifts down-gradient towards the well
  casing: [25.2, 28.6],     // drawn into the well screen, pumped up the casing
  pipe: [28.6, 34.6],       // through the well house into the main, down to the filling hall
};
// ---------------------------------------------------------------- the hero boulder's shape (shared by the view and the drop's path over it)
export const ROCK = { r: 1.5, squash: 0.72, lift: 0.55, z: -0.5 };
export function rockPoint(dx, dy, dz) { const L = Math.hypot(dx, dy, dz), vx = dx / L * ROCK.r, vy = dy / L * ROCK.r, vz = dz / L * ROCK.r, k = 1 + fbm(vx * 1.3 + 4, vz * 1.3 + vy, 4) * 0.16; return [vx * k, vy * k * ROCK.squash, vz * k]; }
export const MINERALS = ['Ca²⁺', 'Mg²⁺', 'HCO₃⁻', 'K⁺', 'Na⁺', 'SiO₂'];
