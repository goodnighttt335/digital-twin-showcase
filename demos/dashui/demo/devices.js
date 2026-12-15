// 设备台账：名称、说明、机位、点选范围（包围盒）、3D 标签位置、实时参数行、曲线。位置全部由仿真坐标推出。
import { stations } from '../modules/factory/stations.js';
import { LINE } from './line.js';

export function DEVICES(sim, world) {
  const ST = Object.fromEntries(stations(sim).map(s => [s.id, s])), r = sim.rot, O = sim.seg.outfeed, oX = d => O.x0 + Math.cos(O.h) * d, Y0 = world.Y0, SP = sim.SPEC, D = sim.D;
  const F = r.filler, C = r.capper, B = r.blow, rpm = (v, R) => (v / R * 60 / (2 * Math.PI));
  const run = S => S.mode === 'estop' ? 0 : S.rate;
  const st = S => S.mode === 'slow' ? ['warn', '降速'] : ['ok', '运行'];
  return [
    { id: 'overview', name: '灌装车间总览', kind: '车间', desc: '一条 1.5 L 饮用水灌装线：水处理 → 吹瓶 → 灌装旋盖 → 灯检剔除 → 喷码套标 → 膜包 → 码垛缠膜 → 出货。所有设备共用一个生产时钟。',
      cam: { p: [13, 19, 25], l: [16, 0.5, -1.0] }, rows: (S, g) => [['额定产能', `${D.bph.toLocaleString()} 瓶/时`], ['节拍', `${SP.dt} 秒/瓶`], ['线速度', `${(SP.v * run(S)).toFixed(2)} m/s`, true], ['瓶型', '1.5 L PET']] },
    { id: 'water', name: '水处理', short: '水处理', kind: '工艺段', mm: '水处理', desc: '原水罐 → 砂滤 → 炭滤 → 精滤 → 杀菌 → 成品水罐，管廊送到灌装机储液缸。参数为示意。',
      cam: ST.water.cam, box: [-7.5, 0, -10.6, 8.6, 5, -7.2], anchor: [0.5, 4.3, -8.6], status: st,
      rows: (S, g) => [['供水流量', `${(36 * run(S)).toFixed(1)} m³/h`, true], ['成品水罐液位', `${g.bowl.toFixed(1)}%`], ['工序', '过滤 · 杀菌']], chart: { name: '储液缸液位 %', get: g => g.bowl, lo: 55, hi: 70 } },
    { id: 'blow', name: '吹瓶机', short: '吹瓶', kind: '设备', mm: '吹瓶', desc: '瓶坯经加热炉升温，进入 16 腔转盘：合模、拉伸、高压吹胀成瓶，开模送出。',
      cam: ST.blow.cam, box: [B.cx - 2.0, 0, B.cz - 2.0, B.cx + 2.4, 3.2, B.cz + 2.0], anchor: [B.cx, 3.5, B.cz], status: st,
      rows: (S, g) => [['模腔', `${SP.blow.N} 个`], ['转速', `${(rpm(SP.blow.v, D.Rblow) * run(S)).toFixed(1)} 转/分`, true], ['吹气压力', `${g.blowP.toFixed(1)} bar`, true]], chart: { name: '吹气压力 bar', get: g => g.blowP, lo: 0, hi: 42 } },
    { id: 'filler', name: '灌装旋盖三合一', short: '灌装旋盖', kind: '设备', nav: 'filler', mm: '灌装', desc: '进瓶星轮把瓶子交给 60 阀灌装转盘，边转边灌；中转星轮送到 18 头旋盖机拧紧瓶盖。',
      cam: ST.filler.cam, box: [r.inStar.cx - 0.7, 0, F.cz - F.R - 0.6, Math.max(F.cx + F.R, C.cx + C.R) + 0.75, 3.4, r.outStar.cz + 0.75], anchor: [F.cx, 3.7, F.cz],
      status: S => S.valveFault != null ? ['warn', `${S.valveFault + 1}# 阀报警`] : st(S),
      rows: (S, g) => [['灌装阀', `${SP.filler.N} 个`], ['转速', `${(rpm(SP.v, D.Rfiller) * run(S)).toFixed(2)} 转/分`, true], ['灌装压力', `${g.fillP.toFixed(3)} bar`, true], ['驱动功率', `${Math.max(0, g.motor).toFixed(1)} kW`]],
      chart: { name: '灌装压力 bar', get: g => g.fillP, lo: 0.15, hi: 0.36, color: '#2c6fe6' } },
    { id: 'inspect', name: '灯检 · 剔除', short: '灯检剔除', kind: '设备', nav: 'inspect', mm: '检测', desc: '背光 + 相机逐瓶检查瓶盖和液位。判定 NG 的瓶子由推杆推到剔除台，不进入包装。',
      cam: { p: [oX(2.5), 3.3, O.z0 + 3.3], l: [oX(1.65), 0.95, O.z0 + 0.25] }, box: [oX(0.6), 0, O.z0 - 0.7, oX(2.3), 1.9, O.z0 + 0.95], anchor: [oX(1.4), 2.1, O.z0], status: st,
      rows: (S, g) => { const c = sim.countersAt(S.tau); return [['检测速度', `${Math.round(D.bph * run(S)).toLocaleString()} 瓶/时`, true], ['当班剔除', `${c.rejects} 瓶`, true], ['剔除率', `${(c.rejects / Math.max(1, c.bottlesStarted) * 100).toFixed(3)}%`], ['判定项', '瓶盖 · 液位']]; } },
    { id: 'label', name: '喷码 · 套标 · 热缩', short: '套标热缩', kind: '设备', nav: 'label', mm: '套标', desc: '喷码机印日期批号；套标机套上收缩标签，经热缩隧道收紧贴合。',
      cam: ST.label.cam, box: [oX(2.3), 0, O.z0 - 1.1, oX(8.0), 2.2, O.z0 + 0.6], anchor: [oX(5.2), 2.4, O.z0], status: st,
      rows: (S, g) => [['隧道温度', `${g.tunnel.toFixed(1)} ℃`, true], ['线速度', `${(SP.v * run(S)).toFixed(2)} m/s`, true], ['标签', '收缩套标']], chart: { name: '热缩隧道温度 ℃', get: g => g.tunnel, lo: 170, hi: 186, color: '#e08a00' } },
    { id: 'packer', name: '膜包机', short: '膜包', kind: '设备', nav: 'robot', mm: '膜包', desc: '6 瓶一组（2 × 3）裹热收缩膜成包。前端缓存台吸收剔除造成的空位。',
      cam: ST.packer.cam, box: [sim.END.x - 0.2, 0, sim.END.z - 0.75, sim.packStart.x + 0.2, 2.5, sim.END.z + 0.75], anchor: [(sim.END.x + sim.packStart.x) / 2, 2.8, sim.END.z], status: st,
      rows: (S, g) => { const c = sim.countersAt(S.tau); return [['出包', `${(SP.pack.n * SP.dt / Math.max(0.01, run(S))).toFixed(2)} 秒/包`, true], ['当班成包', `${c.packs.toLocaleString()} 包`, true], ['每包', '6 瓶']]; } },
    { id: 'robot', name: '码垛机器人 · 缠膜', short: '码垛', kind: '设备', nav: 'robot', mm: '码垛', desc: '每次抓 1 排 3 包放上托盘，每层 5 排、共 4 层；满托转到缠膜机裹紧，经辊道出车间。',
      cam: ST.robot.cam, box: [sim.ROBOT.x - 1.6, 0, sim.packStart.z - 0.7, sim.WRAP.x + 1.3, 3.2, sim.STACK.z + 1.4], anchor: [sim.ROBOT.x, 3.4, sim.ROBOT.z], status: st,
      rows: (S, g) => { const c = sim.countersAt(S.tau), rb = sim.robotAt(S.tau); return [['当前动作', { grip: '抓取', move: '搬运', release: '放置', return: '返回', wait: '等待', idle: '待机' }[rb.phase], true], ['每托', `${D.packsPerPallet} 包 / ${D.packsPerPallet * 6} 瓶`], ['当班出托', `${c.pallets} 托`, true]]; } },
  ];
}
