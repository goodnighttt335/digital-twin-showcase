// ① 水源 · 仿真：纯逻辑。给定模块时间 t，算出「那滴水」的位置、所在介质、已溶入的矿物；以及剖面上的裂隙网、矿脉、
// 含水层里流向井的水流（降落漏斗）、井管、输水管线。画面（view.js）和验证（tools/verify-source.mjs）都只读这里。
import * as SP from './spec.js';
const { SECTION: SEC, SITES, JOURNEY: J, AQUIFER: AQ } = SP;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
let seed = 20260; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// polyline helpers (points [x, y, z]) with arc-length parameterisation
function poly(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const L = cum[cum.length - 1]; return { pts, cum, L, at(k) { const d = clamp(k) * L; let i = 1; while (i < cum.length - 1 && d > cum[i]) i++; const a = pts[i - 1], b = pts[i], f = (d - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; } }; }

export function createSourceSim() {
  const xr = SITES.rock.x, xw = SP.WELL.x, sr = SP.surf(xr);
  // ---- the boulder (shape from SP.rockPoint): its front is cut by the section plane; the drop lands on top, runs down the east-front face to a crack at its foot
  const R0 = SP.ROCK, rock = { x: xr, y: sr, z: R0.z, r: R0.r, cy: sr + R0.lift };
  const onRock = (dx, dy, dz, out = 0.004) => { const p = SP.rockPoint(dx, dy, dz), L = Math.hypot(...p); return [xr + p[0] * (1 + out / L), rock.cy + p[1] * (1 + out / L), R0.z + p[2] * (1 + out / L)]; };
  const d0 = [-0.25, 1, 0.2], d1 = [0.85, -0.2, 0.45], filmPts = [];
  for (let i = 0; i <= 24; i++) { const k = i / 24, d = [lerp(d0[0], d1[0], k), lerp(d0[1], d1[1], k), lerp(d0[2], d1[2], k)]; filmPts.push(onRock(...d)); }
  const fl = filmPts[filmPts.length - 1], cx = fl[0] + 0.14;
  rock.crack = [cx, SP.surf(cx) - 0.02, 0.02]; rock.top = filmPts[0][1]; rock.land = filmPts[0];
  // ---- fracture network on the section plane (z = 0): the hero's fracture from the crack down to the aquifer, plus side fractures
  const hero = [rock.crack.slice()]; let x = rock.crack[0], y = rock.crack[1];
  const target = aqTopAt(xr + 34) - 1.5;
  while (y > target + 0.01) { const d = SP.surf(x) - y; const step = d < 2 ? 0.35 : d < 22 ? 1.6 : 4.2; const nx = x + (rnd() - 0.38) * step * 0.7; const ny = Math.max(target, y - step * (0.7 + rnd() * 0.5)); x = nx; y = ny; hero.push([x, y, 0]); }
  const fractures = [hero];
  for (let i = 0; i < 46; i++) { let fx = SEC.x0 + 20 + rnd() * (SEC.x1 - SEC.x0 - 60), fy = SP.surf(fx) - rnd() * 40; const f = [[fx, fy, 0]]; const bottom = aqTopAt(fx) - 2;
    const n = 4 + Math.floor(rnd() * 9); for (let k = 0; k < n && fy > bottom; k++) { fx += (rnd() - 0.5) * 7; fy = Math.max(bottom, fy - 3 - rnd() * 9); f.push([fx, fy, 0]); } if (f.length > 2) fractures.push(f); }
  function aqTopAt(px) { return SP.aqTop(px); }
  // ---- calcite veins in the bedrock: short bright seams; the hero path crosses three of them (minerals join there)
  const veins = []; const heroPoly = poly(hero);
  for (const k of [0.38, 0.6, 0.82]) { const p = heroPoly.at(k); veins.push({ at: k, x: p[0], y: p[1], len: 9 + rnd() * 8, ang: -0.3 + rnd() * 0.6, hero: true }); }
  for (let i = 0; i < 30; i++) { const vx = SEC.x0 + rnd() * (SEC.x1 - SEC.x0), vy = lerp(SP.surf(vx) - 24, SP.aqTop(vx) + 3, rnd()); veins.push({ x: vx, y: vy, len: 4 + rnd() * 14, ang: -0.5 + rnd(), hero: false }); }
  // ---- aquifer route: mid-plane of the saturated layer from below the crack down-gradient to the well screen; the water table dips into a cone near the well
  const aqMid = px => SP.aqTop(px) - AQ.thick * 0.5;
  const entry = hero[hero.length - 1];
  const aqRoute = poly([[entry[0], entry[1], 0], ...Array.from({ length: 24 }, (_, i) => { const px = lerp(entry[0] + 6, xw - 0.6, (i + 1) / 24); return [px, aqMid(px) + 2.5 * Math.sin(i * 0.9) * (1 - (i + 1) / 24), 0]; })]);
  // ---- casing and pipe
  const wellTop = SP.surf(xw) + 0.5, casing = poly([[xw, aqMid(xw), 0], [xw, wellTop, 0]]);
  const F = SITES.factory, inlet = [F.x - F.w / 2, SP.height(F.x - F.w / 2, F.z) + 1.4, F.z - 10];
  const route = []; { const a = [xw + 2.6, 0, 0.8], N = 60;   // leave the house eastwards, curve south-east down the slope to the hall's west wall
    for (let i = 0; i <= N; i++) { const k = i / N, px = lerp(a[0], inlet[0], k) + Math.sin(k * Math.PI) * 18, pz = lerp(a[2], inlet[2], ss(0, 1, k)) - Math.sin(k * Math.PI) * 22;
      route.push([px, SP.height(px, pz) + 0.75, pz]); } route[route.length - 1] = inlet.slice(); }
  const pipe = poly([[xw, wellTop + 0.2, 0], [xw + 2.6, wellTop + 0.2, 0.8], ...route]);
  const fall = poly([[rock.land[0], rock.land[1] + 25, rock.land[2]], rock.land.slice()]);
  const film = poly([...filmPts, [fl[0] + 0.07, Math.max(rock.crack[1] + 0.05, fl[1] - 0.15), 0.1], rock.crack.slice()]);

  // ---- the hero drop at module time t
  const PH = [['fall', fall], ['film', film], ['shallow', null], ['bedrock', null], ['aquifer', aqRoute], ['casing', casing], ['pipe', pipe]];
  const depthK = (heroPoly.cum.findIndex(c => c > 0) >= 0) ? null : null;
  // split the hero fracture into shallow (≤ 22 m deep) and bedrock parts by arc length
  let kShallow = 0; for (let i = 0; i < hero.length; i++) if (SP.surf(hero[i][0]) - hero[i][1] <= 22) kShallow = heroPoly.cum[i] / heroPoly.L;
  function dropAt(t) {
    if (t < J.fall[0]) return { visible: false, phase: 'cloud', pos: fall.at(0), minerals: [] };
    let phase = 'done', pos = pipe.at(1), u = 1;
    for (const [name, path] of PH) { const [a, b] = J[name]; if (t >= a && t < b) { u = (t - a) / (b - a); phase = name;
      if (name === 'shallow') pos = heroPoly.at(kShallow * ss(0, 1, u) * 0.999 + 0.0005);
      else if (name === 'bedrock') pos = heroPoly.at(lerp(kShallow, 1, u));
      else if (name === 'fall') pos = path.at(u * u);                       // accelerating fall
      else if (name === 'aquifer') pos = path.at(ss(0, 1, u) * 0.6 + u * 0.4);
      else pos = path.at(name === 'casing' ? ss(0, 1, u) : u);
      break; } }
    // minerals picked up where the hero path crosses a vein (bedrock phase), never lost afterwards
    const kNow = t < J.bedrock[0] ? (t >= J.shallow[0] ? kShallow * ss(0, 1, (t - J.shallow[0]) / (J.shallow[1] - J.shallow[0])) : 0) : t < J.bedrock[1] ? lerp(kShallow, 1, (t - J.bedrock[0]) / (J.bedrock[1] - J.bedrock[0])) : 1;
    const crossed = veins.filter(v => v.hero && kNow >= v.at).length, minerals = SP.MINERALS.slice(0, Math.min(SP.MINERALS.length, crossed * 2));
    return { visible: phase !== 'done', phase, u, pos, minerals, medium: phase === 'shallow' || phase === 'bedrock' || phase === 'aquifer' ? SP.layerAt(pos[0], pos[1]) : phase };
  }

  // ---- aquifer flow field: N tracer particles drifting down-gradient; speed rises near the well (cone of depression)
  const tracers = Array.from({ length: 900 }, () => ({ x0: SEC.x0 + rnd() * (SEC.x1 - SEC.x0), f: rnd(), z: (rnd() - 0.5) * 0.4, s: 0.6 + rnd() * 0.8 }));
  const vAt = px => 2.2 + 26 * Math.exp(-(((px - xw) / 45) ** 2));     // m per module-second (time compressed); converges on the well
  function tracerAt(p, t) { let px = p.x0; const dt = 0.25; for (let tt = 0; tt < (t % 30); tt += dt) { const dir = px < xw ? 1 : -1; px += dir * vAt(px) * dt * p.s * 0.5; if (Math.abs(px - xw) < 0.5) px = SEC.x0 + ((p.x0 * 7.31) % (SEC.x1 - SEC.x0)); }
    const top = SP.aqTop(px), cone = 6 * Math.exp(-(((px - xw) / 60) ** 2)); return [px, lerp(SP.aqBot(px) + 0.6, top - 0.6 - cone, p.f), p.z]; }

  return { SP, rock, fractures, hero, heroPoly, kShallow, veins, aqRoute, casing, pipe, route, inlet, fall, film, dropAt, tracers, tracerAt, aqMid, wellTop };
}
