// 工位：名称、说明、机位预设、实时数据。机位由仿真坐标推出，布局改了机位跟着变。
import { SPEC, derived } from './spec.js';

export function stations(sim) {
  const D = derived(SPEC), r = sim.rot, O = sim.seg.outfeed, oX = d => O.x0 + Math.cos(O.h) * d, Bz = r.blow.cz;
  const P = (x, y, z) => [x, y, z];
  return [
    { id: 'overview', name: '车间总览', cam: { p: P(13, 27, 22), l: P(15, 0, -1.5) }, desc: '封闭灌装车间：水处理 → 吹瓶 → 灌装旋盖 → 检测贴标 → 膜包 → 码垛缠膜 → 出货。',
      params: [['产能', `${D.bph.toLocaleString()} 瓶/时`], ['节拍', `${SPEC.dt} 秒/瓶`], ['瓶型', '1.5 L PET']] },
    { id: 'water', name: '水处理', cam: { p: P(3.2, 3.1, -5.4), l: P(-0.8, 2.0, -9.2) }, desc: '原水罐 → 砂滤 → 炭滤 → 精滤 → 杀菌（示意）→ 成品水罐，经管廊送到灌装机储液缸。', params: [['工序', '过滤 · 杀菌（示意）']] },
    { id: 'blow', name: '吹瓶机', cam: { p: P(r.blow.cx + 3.4, 2.5, Bz + 4.4), l: P(r.blow.cx, 1.3, Bz) }, desc: '瓶坯经加热炉升温，进入 16 个模腔的转盘：合模、拉伸、高压吹胀成瓶，开模后送出。',
      params: [['模腔', `${SPEC.blow.N} 个`], ['转速', `${(SPEC.blow.v / D.Rblow * 60 / (2 * Math.PI)).toFixed(0)} 转/分`]] },
    { id: 'air', name: '风送道', cam: { p: P(4.6, 1.75, 1.3), l: P(6.8, 1.3, -1.07) }, desc: '空瓶挂着瓶颈导轨，由风道送往灌装机。', params: [['长度', `${SPEC.air.len} m`]] },
    { id: 'filler', name: '灌装机', cam: { p: P(r.filler.cx - 0.3, 2.3, 3.9), l: P(r.filler.cx, 1.2, r.filler.cz + 0.2) }, desc: '冲洗、灌装、旋盖三合一。进瓶星轮把瓶子交给灌装转盘，60 个灌装阀边转边灌。',
      params: [['灌装阀', `${SPEC.filler.N} 个`], ['转速', `${(SPEC.v / D.Rfiller * 60 / (2 * Math.PI)).toFixed(1)} 转/分`]], live: t => ['正在灌装', `${sim.bottlesAt(t).filter(b => b.seg === 'filler').length} 瓶`] },
    { id: 'capper', name: '旋盖', cam: { p: P(r.capper.cx - 1.0, 1.95, r.capper.cz + 1.85), l: P(r.capper.cx, 1.2, r.capper.cz) }, desc: '理盖器把瓶盖排好送到旋盖头，18 个旋盖头一边随转盘转动一边拧紧瓶盖。',
      params: [['旋盖头', `${SPEC.capper.N} 个`]] },
    { id: 'inspect', name: '灯检 · 喷码', cam: { p: P(oX(0.1), 1.65, O.z0 + 1.25), l: P(oX(1.9), 1.1, O.z0) }, desc: '背光板 + 相机逐瓶检查液位和瓶盖；喷码机印上生产日期和批号（示意）。', params: [['线速度', `${SPEC.v} m/s`]] },
    { id: 'label', name: '套标 · 热缩', cam: { p: P(oX(6.4), 1.75, O.z0 + 1.9), l: P(oX(6.6), 1.1, O.z0) }, desc: '套标机把标签套筒套上瓶身，经蒸汽热缩隧道收紧贴合。', params: [['标签', '收缩套标']] },
    { id: 'packer', name: '膜包机', cam: { p: P(sim.END.x + 1.1, 2.6, sim.END.z - 3.3), l: P(sim.END.x + 1.1, 1.2, sim.END.z) }, desc: '每 6 瓶分成一组（2 × 3），裹上热收缩膜，加热成包。',
      params: [['每包', '6 瓶'], ['出包', `${(SPEC.pack.n * SPEC.dt).toFixed(1)} 秒/包`]] },
    { id: 'robot', name: '码垛机器人', cam: { p: P(sim.ROBOT.x + 0.6, 3.5, -2.8), l: P(sim.ROBOT.x + 1.1, 1.0, 2.3) }, desc: '每次抓取 1 排 3 包，转 90° 放到托盘上；每层 5 排，共 4 层。',
      params: [['每托', `${D.packsPerPallet} 包 / ${D.packsPerPallet * 6} 瓶`], ['节拍', `${D.pickPeriod.toFixed(1)} 秒/次`]] },
    { id: 'wrap', name: '缠膜机', cam: { p: P(sim.WRAP.x + 2.6, 2.8, sim.WRAP.z + 4.2), l: P(sim.WRAP.x, 1.0, sim.WRAP.z) }, desc: '满托转到缠膜工位，转台旋转、膜架上下移动，把整托裹紧。', params: [['缠膜', `${SPEC.wrap.wrapT} 秒/托`]] },
    { id: 'dock', name: '出货口', cam: { p: P(sim.EXIT.x - 7.5, 3.4, sim.EXIT.z + 5.5), l: P(sim.EXIT.x - 1.0, 1.0, sim.EXIT.z) }, desc: '缠好膜的整托经辊道送出车间，装车发往仓库。', params: [] },
  ];
}
