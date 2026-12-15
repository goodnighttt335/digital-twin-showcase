// 录制脚本（演示分镜）：每一步都是真实的鼠标操作，由 runner.js 在指针位置发出 DOM 事件。
// chapter 写给剪辑用的章节字幕（runner 输出到 window.__chapters）。坐标单位：CSS 像素（页面按 1280×720 排版）。
export const FPS = 60;
const W = (s) => ({ wait: s });
export const SCRIPT = [
  // 01 总览：车间在运转，拖动旋转、滚轮推近
  { chapter: '这座工厂，是一个网页', sub: '可交互的灌装线数字孪生 · Three.js', move: { screen: [700, 400] }, dur: 0.8 },
  { drag: [-150, -12], dur: 2.8 },
  { wheel: -500, dur: 1.6 },
  W(0.6),
  // 02 点选设备：灌装旋盖三合一，右侧面板实时参数
  { chapter: '点哪台设备，看哪台的实时数据', sub: '转速、灌装压力、驱动功率随生产时钟变化', move: '#nav button[data-id="filler"]', dur: 1.0 },
  { click: true }, W(2.2),
  { move: { screen: [640, 380] }, dur: 0.8 },
  { drag: [180, 20], dur: 2.2 }, W(0.6),
  // 03 透视 + 拆解：60 个灌装阀
  { chapter: '透视外壳，拆开结构', sub: '60 个灌装阀、18 个旋盖头，边转边灌', move: '#b-xray', dur: 1.0 },
  { click: true }, W(0.8),
  { slide: '#b-explode', to: 0.85, dur: 2.4 }, W(1.6),
  { slide: '#b-explode', to: 0, dur: 1.4 },
  { move: '#b-xray', dur: 0.8 }, { click: true }, W(0.4),
  // 04 单瓶追溯
  { chapter: '点一个瓶子，追溯它的一生', sub: '镜头跟随，工位时间戳逐个点亮', move: '#b-trace', dur: 0.9 },
  { click: true }, W(0.3),
  { move: { bottle: { seg: 'filler', d: 1.2 } }, dur: 1.9 },   // the pointer locks onto one bottle and follows it before clicking
  { click: true }, W(9.0),
  // 05 质检剔除
  { chapter: '故障演练：灯检发现缺盖', sub: '推杆把次品推到剔除台，不进包装', move: '#nav button[data-id="inspect"]', dur: 1.0 },
  { click: true }, W(1.6),
  { move: '#b-defect', dur: 1.0 }, { click: true }, W(8.0),
  // 06 灌装阀故障 → 全线降速
  { chapter: '单阀报警，整条线一起降速', sub: '同一个生产时钟：降速 60%，产能和 OEE 随之变化', move: '#nav button[data-id="filler"]', dur: 1.0 },
  { click: true }, W(1.4),
  { move: '#b-valve', dur: 1.0 }, { click: true }, W(4.5),
  { move: '#b-reset', dur: 0.8 }, { click: true }, W(2.2),
  // 07 急停
  { chapter: '急停：全线停住，复位后爬坡', sub: '吹瓶、灌装、码垛同时停，再从停住的地方继续', move: '#nav button[data-id="overview"]', dur: 0.9 },
  { click: true }, W(1.8),
  { move: '#b-estop', dur: 1.0 }, { click: true }, W(3.4),
  { move: '#b-reset', dur: 0.8 }, { click: true }, W(3.2),
  // 08 码垛 + 小地图
  { chapter: '码垛、缠膜、出车间', sub: '小地图点击定位 · 一键回到总览', move: '#nav button[data-id="robot"]', dur: 1.0 },
  { click: true }, W(4.0),
  { move: '#mm', dur: 1.0 }, { click: true }, W(2.4),
  { move: '#nav button[data-id="overview"]', dur: 1.0 }, { click: true }, W(2.6),
];
