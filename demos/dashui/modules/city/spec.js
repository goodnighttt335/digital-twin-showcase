import { CROWD } from './crowd.js';
// ④ 门店与城市 · 规格：街区布局 + 每个人的行程表（与 docs/门店与城市_规格.md 一致）。纯数据，不依赖 three.js。
// 坐标：米。x 向东，z 向南（three.js 地面），y 向上。人物朝向 yaw：方向向量 (sin yaw, cos yaw)，yaw=0 面朝 +z（南）。
// 时间：整个街区按 PERIOD 秒循环（红绿灯、车流、每个人的行程都以它为周期），瓶子水位等累计量只减不增。

export const PERIOD = 60;
const N = Math.PI, E = Math.PI / 2, S = 0, W = -Math.PI / 2;   // yaw facing north / east / south / west

// ---------------------------------------------------------------- layout
export const ROAD = { main: { z0: -7, z1: 7, lanes: [-5.25, -1.75, 1.75, 5.25] }, cross: { x0: -6, x1: 6, lanes: [-3, 3] }, walk: 4, ext: 150 };
export const LIGHT = { mainGreen: [0, 45], crossGreen: [45, 60], stopMain: 9.5, stopCross: 9.5 };   // stop lines: |x| = stopMain (main road), |z| = stopCross (cross road)
export const STORE = { x0: 12, x1: 22, z0: -21, z1: -13, h: 3.4, door: [15.5, -13], cooler: { x0: 13.2, x1: 18.8, z: -20.4, doors: 4, slots: 6 * 4, rows: 5 }, counter: { x0: 19.4, x1: 21.0, z0: -15.8, z1: -14.4 }, carton: [18.15, 0, -19.6] };
export const APT = { x0: 44, x1: 52, z0: -30, z1: -14, h: 21, door: [47, -13.7] };   // apartment block east of the gym (where the store customer lives)
export const WEST = { x0: -96, x1: -50, z0: -44, z1: -14, h: 30, door: [-80, -13.7] };  // offices west of the tower
export const GYM = { x0: 24, x1: 42, z0: -27, z1: -13, h: 4.2, door: [26.5, -13], rack: { x0: 35.6, x1: 39.6, z: -16.6 }, bench: [35.2, -14.4], mirrorZ: -26.95,
  treadmills: [[26.5, -16.2], [28.4, -16.2], [30.3, -16.2], [32.2, -16.2]], mats: [[26, -22.5], [26, -24.6]] };
export const OFFICE = { x0: -44, x1: -14, z0: -44, z1: -14, h: 62, door: [-27, -14] };
export const BUS = { x: -32, z: -9.6 };
export const SCHOOL = { x0: -112, x1: -80, z0: 14, z1: 46, h: 14, door: [-80, 24] };
export const TRACK = { cx: -44, cz: 29, half: 16, r: 10, lanes: 6, laneW: 1.22 };   // oval: straights along x (|x−cx| ≤ half), inner radius r
export const COURT = { x0: 14, x1: 42, z0: 14, z1: 29, hoops: [[16.2, 21.5], [39.8, 21.5]], benchZ: 30.2 };
export const SITE = { x0: 50, x1: 84, z0: 14, z1: 46, frame: [58, 70, 22, 38], rebar: [55, 42.5] };
export const PARK = { x0: 14, x1: 44, z0: 32, z1: 46, benches: [[19, 36.5], [27, 36.5]] };
export const SOURCE = { x: 160, z: -1500, h: 430 };   // the water-source mountain on the northern horizon (cf. ① 水源)

// solid footprints people must not walk through (x0, z0, x1, z1); openings are handled by doors
export const SOLIDS = [
  ['office', OFFICE.x0, OFFICE.z0, OFFICE.x1, OFFICE.z1], ['school', SCHOOL.x0, SCHOOL.z0, SCHOOL.x1, SCHOOL.z1],
  ['storeCooler', 12.0, -21, 19.0, -20.0], ['storeShelf1', 13.6, -18.6, 18.4, -18.0], ['storeShelf2', 13.6, -16.6, 18.4, -16.0], ['storeCounter', 19.4, -15.8, 21.0, -14.4],
  ['apt', 44, -30, 52, -14], ['west', -96, -44, -50, -14],
  ['gymRack', 35.4, -16.9, 39.8, -16.25], ['gymBench', 34.6, -14.6, 35.8, -14.2], ['gymTread0', 26.0, -17.2, 27.0, -15.2], ['gymTread1', 27.9, -17.2, 28.9, -15.2], ['gymTread2', 29.8, -17.2, 30.8, -15.2], ['gymTread3', 31.7, -17.2, 32.7, -15.2],
  ['busShelter', -34.5, -10.9, -29.5, -10.3], ['siteFrame', 58, 22, 70, 38],
];

// ---------------------------------------------------------------- people
// v08 one-take: hero phases are set so each gulp lands when the camera passes (shots/make_ep1_v08city.mjs). The rider keeps phase 0 (tied to the lights).
// step kinds:
//   walk {to:[[x,z],…], v, gait:'walk'|'run', carry?:bool, drink?:bool}   — moves along the polyline, duration = length / v
//   act  {a, d, face}                                                       — stands (or sits) at the current point doing action a for d seconds
//   grab {hand, obj} / put {hand, obj, at:[x,y,z], rot?} / take {hand, from:'cooler'} / stock {from hand into 'cooler'}   — instant events
//   cap  {on:bool}                                                          — screw the cap on / off (instant; animation lives in the 'twist' act before it)
//   off  {d}                                                                 — offstage (inside a door): invisible, does not move
//   ride {to, v}                                                            — rider on the scooter (vehicle moves with them)
//   fill {a, face}                                                          — act that fills the remaining time of the period
// Every script must end where it started, holding what it started with (except bottles bought or emptied offstage).
const P = (id, role, seed, phase, start, hands, steps, extra = {}) => ({ id, role, seed, phase, start, hands, steps, ...extra });
const sip = (d = 5, face) => ({ k: 'act', a: 'drink', d, face });

export const PEOPLE = [
  // ---- convenience store
  P('clerk', 'clerk', 3, 4.57, [17.6, -19.25], {}, [
    { k: 'act', a: 'crouch', d: 2.6, face: N }, { k: 'take', hand: 'R', from: 'carton' }, { k: 'act', a: 'stock', d: 2.4, face: N }, { k: 'stock', hand: 'R' },
    { k: 'act', a: 'idle', d: 1.5, face: N }, { k: 'walk', to: [[19.05, -19.25], [19.05, -17.2], [21.5, -17.2], [21.5, -15.1]], v: 1.0 },
    { k: 'until', t: 'pay', a: 'idle', face: W }, { k: 'act', a: 'scan', d: 2.6, face: W },
    { k: 'walk', to: [[21.5, -17.2], [19.05, -17.2], [19.05, -19.25], [17.6, -19.25]], v: 1.0 }, { k: 'fill', a: 'idle', face: N },
  ]),
  P('buyer1', 'office', 21, 4.57, [47, -13.7], {}, [
    { k: 'walk', to: [[47, -12.2], [15.5, -12.2], [15.5, -15.3], [19.0, -15.3], [19.0, -19.3], [17.3, -19.3]], v: 1.7 },
    { k: 'act', a: 'reach', d: 1.8, face: N }, { k: 'take', hand: 'R', from: 'cooler' },
    { k: 'walk', to: [[19.0, -19.3], [19.0, -16.4], [18.9, -15.2]], v: 1.2, carry: true }, { k: 'act', a: 'pay', d: 2.6, face: E, mark: 'pay' },
    { k: 'walk', to: [[15.5, -15.3], [15.5, -12.2], [47, -12.2], [47, -13.7]], v: 1.7, carry: true }, { k: 'fill', a: 'off' },
  ]),
  // ---- gym
  // lifter works out right behind the street window, facing out: the long take outside the glass sees him twist the cap and drink
  P('lifter', 'gym', 7, 54.17, [37.6, -15.1], { L: 'dbL', R: 'dbR' }, [
    { k: 'act', a: 'curl', d: 9.0, face: S },
    { k: 'walk', to: [[37.6, -15.7]], v: 0.8 }, { k: 'act', a: 'crouch', d: 1.6, face: N }, { k: 'put', hand: 'L', obj: 'dbL', at: [37.3, 0.665, -16.45] }, { k: 'put', hand: 'R', obj: 'dbR', at: [37.9, 0.665, -16.45] },
    { k: 'walk', to: [[36.4, -15.4], [35.2, -15.1]], v: 1.0 }, { k: 'act', a: 'crouch', d: 1.4, face: S }, { k: 'grab', hand: 'R', obj: 'bLifter' },
    { k: 'act', a: 'twist', d: 2.4, face: S }, { k: 'cap', obj: 'bLifter', on: false }, sip(5.0, S), { k: 'act', a: 'twistOn', d: 2.0, face: S }, { k: 'cap', obj: 'bLifter', on: true },
    { k: 'act', a: 'crouch', d: 1.4, face: S }, { k: 'put', hand: 'R', obj: 'bLifter', at: [35.2, 0.63, -14.4] },
    { k: 'walk', to: [[36.4, -15.4], [37.6, -15.7]], v: 1.0 }, { k: 'act', a: 'crouch', d: 1.6, face: N }, { k: 'grab', hand: 'L', obj: 'dbL' }, { k: 'grab', hand: 'R', obj: 'dbR' },
    { k: 'walk', to: [[37.6, -15.1]], v: 0.8 }, { k: 'fill', a: 'curl', face: S },
  ], { cap: { bLifter: true }, startObj: { bLifter: [35.2, 0.63, -14.4] } }),
  P('treadRunner', 'gym', 13, 0, [28.4, -16.2], {}, [
    { k: 'act', a: 'treadmill', d: 18, face: S }, { k: 'act', a: 'treadWalk', d: 3, face: S }, { k: 'grab', hand: 'R', obj: 'bTread' }, { k: 'act', a: 'treadDrink', d: 5, face: S },
    { k: 'put', hand: 'R', obj: 'bTread', at: [28.15, 1.36, -15.42] }, { k: 'act', a: 'treadWalk', d: 3, face: S }, { k: 'fill', a: 'treadmill', face: S },
  ], { cap: { bTread: false }, ground: 0.22, startObj: { bTread: [28.15, 1.36, -15.42] }, on: 'gymTread1' }),
  P('stretcher', 'gym', 19, 0, [26, -22.5], {}, [{ k: 'act', a: 'stretch', d: 20, face: E }, { k: 'act', a: 'squat', d: 12, face: E }, { k: 'fill', a: 'stretch', face: E }]),
  P('coach', 'gym', 29, 0, [30, -21], {}, [{ k: 'walk', to: [[30, -24.6], [31.4, -24.6]], v: 0.8 }, { k: 'act', a: 'idle', d: 14, face: E }, { k: 'walk', to: [[30, -24.6], [30, -21]], v: 0.8 }, { k: 'fill', a: 'idle', face: S }]),
  // ---- office workers / bus stop
  P('office1', 'office', 31, 0, [-27, -13.7], { R: 'bOffice1' }, [
    { k: 'off', d: 6 }, { k: 'walk', to: [[-27, -12.2], [-40, -12.2], [-58, -12.2]], v: 1.3, carry: true }, { k: 'walk', to: [[-70, -12.2]], v: 1.2, drink: true },
    { k: 'walk', to: [[-80, -12.2], [-80, -13.7]], v: 1.3, carry: true }, { k: 'fill', a: 'off', relocate: [-27, -13.7] },
  ], { cap: { bOffice1: false } }),
  P('office2', 'office', 37, 11.39, [-31, -9.6], { R: 'bOffice2' }, [{ k: 'act', a: 'hold', d: 8, face: S }, { k: 'act', a: 'twist', d: 2.4, face: S }, { k: 'cap', obj: 'bOffice2', on: false }, sip(5, S), { k: 'act', a: 'twistOn', d: 2.0, face: S }, { k: 'cap', obj: 'bOffice2', on: true }, { k: 'fill', a: 'hold', face: S }], { cap: { bOffice2: true } }),
  P('office3', 'office', 41, 0, [-34.0, -9.65], {}, [{ k: 'fill', a: 'phone', face: S }]),
  // ---- school: teacher at the track, PE class jogging, athlete sprinting
  P('teacher', 'teacher', 43, 0, [-52, 21.2], { R: 'bTeacher' }, [{ k: 'act', a: 'hold', d: 10, face: S }, sip(6, S), { k: 'act', a: 'hold', d: 14, face: S }, sip(6, S), { k: 'fill', a: 'hold', face: S }], { cap: { bTeacher: false }, book: true }),
  ...[0, 1, 2, 3, 4].map(i => P('student' + i, 'student', 50 + i, i * 0.7, null, {}, [], { lap: { lane: 5 + (i % 2) } })),
  P('athlete', 'runner', 61, 6.09, [-60, 18.39], {}, [
    { k: 'walk', to: [[-28, 18.39]], v: 8.0, gait: 'run' }, { k: 'act', a: 'bent', d: 6, face: E }, { k: 'walk', to: [[-27.4, 19.4]], v: 0.9 },
    { k: 'act', a: 'crouch', d: 1.4, face: S }, { k: 'grab', hand: 'R', obj: 'bAthlete' }, sip(5, W), { k: 'act', a: 'crouch', d: 1.4, face: S }, { k: 'put', hand: 'R', obj: 'bAthlete', at: [-27.4, 0.16, 20.1] },
    { k: 'walk', to: [[-28, 18.39], [-60, 18.39]], v: 2.4, gait: 'run' }, { k: 'fill', a: 'idle', face: E },
  ], { cap: { bAthlete: false }, startObj: { bAthlete: [-27.4, 0.16, 20.1] } }),
  // ---- basketball court: two shooting, two resting on the bench; one tosses a bottle to a teammate
  P('baller0', 'baller', 71, 0, [36.5, 21.5], {}, [{ k: 'fill', a: 'dribble', face: E }]),
  P('baller1', 'baller', 73, 0, [38.2, 21.5], {}, [{ k: 'fill', a: 'defend', face: W }]),
  P('baller2', 'baller', 77, 2.81, [24.0, 30.6], { R: 'bBall' }, [{ k: 'act', a: 'sitHold', d: 12, face: N }, { k: 'act', a: 'sitThrow', d: 0.8, face: N }, { k: 'throwTo', hand: 'R', obj: 'bBall', to: 'baller3', flight: 0.8 }, { k: 'until', t: 'back', a: 'sit', face: N }, { k: 'act', a: 'sitCatch', d: 1.4, face: N }, { k: 'fill', a: 'sitHold', face: N }], { cap: { bBall: false }, seatY: 0.45 }),
  P('baller3', 'baller', 79, 2.81, [27.5, 28.4], {}, [{ k: 'act', a: 'idle', d: 12.6, face: W }, { k: 'act', a: 'catch', d: 1.4, face: W }, sip(5, N), { k: 'act', a: 'hold', d: 20, face: N }, { k: 'act', a: 'throw', d: 0.8, face: W }, { k: 'throwTo', hand: 'R', obj: 'bBall', to: 'baller2', flight: 0.8, mark: 'back' }, { k: 'fill', a: 'idle', face: N }]),
  // ---- construction site
  P('worker0', 'worker', 81, 0, [55, 42.5], { R: 'bWorker' }, [{ k: 'act', a: 'sit', d: 9, face: N }, { k: 'act', a: 'sitDrink', d: 6, face: N }, { k: 'act', a: 'sit', d: 20, face: N }, { k: 'act', a: 'sitDrink', d: 6, face: N }, { k: 'fill', a: 'sit', face: N }], { cap: { bWorker: false }, seatY: 0.45 }),
  P('worker1', 'worker', 83, 0, [62, 41], {}, [{ k: 'walk', to: [[66, 41], [66, 44]], v: 1.0 }, { k: 'act', a: 'idle', d: 18, face: W }, { k: 'walk', to: [[66, 41], [62, 41]], v: 1.0 }, { k: 'fill', a: 'idle', face: N }]),
  // ---- intersection: delivery rider waits at the red light, drinks, rides on when it turns green
  P('rider', 'rider', 89, 0, [3, 100], { R: 'bRider' }, [
    { k: 'ride', to: [[3, 10.8]], v: 9.5 }, { k: 'act', a: 'scooter', d: 6, face: N }, { k: 'act', a: 'scooterDrink', d: 6, face: N }, { k: 'until', t: 45.4, a: 'scooter', face: N },
    { k: 'ride', to: [[3, -100]], v: 9.5 }, { k: 'fill', a: 'off', relocate: [3, 100] },
  ], { cap: { bRider: false } }),
  // ---- park
  P('elder0', 'elder', 91, 0, [19, 36.9], { R: 'bElder' }, [{ k: 'act', a: 'sit', d: 15, face: N }, { k: 'act', a: 'sitDrink', d: 7, face: N }, { k: 'fill', a: 'sit', face: N }], { cap: { bElder: false }, seatY: 0.45 }),
  P('elder1', 'elder', 93, 0, [16, 42], {}, [{ k: 'walk', to: [[40, 42], [40, 44], [16, 44], [16, 42]], v: 0.9 }, { k: 'fill', a: 'idle', face: E }]),
  ...CROWD,
];

// cars on the main road: one per lane, each passes the intersection once per 30 s inside the main-green window (see verify)
export const CARS = [
  { id: 'car0', lane: 1.75, dir: 1, v: 9, tPass: 5, color: '#c9ccd0' }, { id: 'car1', lane: 5.25, dir: 1, v: 8, tPass: 11, color: '#2f3b52' },
  { id: 'car2', lane: -1.75, dir: -1, v: 9, tPass: 8, color: '#8e2a26' }, { id: 'car3', lane: -5.25, dir: -1, v: 8, tPass: 3, color: '#eeeeea' },
];
export const PARKED = [];
// seat tops (absolute y, metres) — the pelvis rests on these, legs are solved down to the floor
export const SEAT_TOP = { baller2: 0.49, elder0: 0.635, worker0: 0.44 };   // no kerbside parking on this block (the outer lanes carry traffic)
