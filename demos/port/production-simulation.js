export const CYCLE=90;
export const STAGES=[
 {name:'空壳上料',start:0,end:8,camera:'ground',detail:'空壳随定位托盘到达装配位；阻挡器升起，输送停止。'},
 {name:'电芯装入与夹紧',start:8,end:22,camera:'robot',detail:'夹爪从侧方料台取出16电芯组件，抬升、横移、下降到壳体，夹具随后定位。'},
 {name:'转运至连接工位',start:22,end:30,camera:'ground',detail:'夹爪与定位夹具退出安全区后，托盘运至第二工位。'},
 {name:'汇流排与连接点',start:30,end:46,camera:'robot2',detail:'连接片落位后，末端沿16个接点依次运行；橙色点表示连接轨迹示意，不模拟真实焊接热过程。'},
 {name:'上盖封装',start:46,end:54,camera:'robot2',detail:'上盖从料位抬起、移到模组并下降，末端按四角顺序演示紧固。'},
 {name:'转运至检测位',start:54,end:62,camera:'inspection',detail:'装配完成的模组进入检测台，在夹具锁紧前探针保持抬起。'},
 {name:'电气检测与判定',start:62,end:78,camera:'inspection',detail:'夹紧 → 探针接触 → 总电压 → 电芯压差 → 绝缘检测 → PASS/NG；示例数据与阈值仅用于演示。'},
 {name:'放行或隔离',start:78,end:90,camera:'inspection',detail:'合格件解除夹紧后流向包装；不合格件先停线报警，人工隔离复位后进入侧方隔离托盘。'}
];
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function sampleProduction(time){const phase=((time%CYCLE)+CYCLE)%CYCLE,stage=STAGES.findIndex(s=>phase>=s.start&&phase<s.end);let x;if(phase<8)x=-30+10*smooth(phase/8);else if(phase<22)x=-20;else if(phase<30)x=-20+13*smooth((phase-22)/8);else if(phase<54)x=-7;else if(phase<62)x=-7+13*smooth((phase-54)/8);else if(phase<78)x=6;else x=6+10*smooth((phase-80)/10);return{phase,x,stage,completed:Math.floor(time/CYCLE),sealed:phase>=49,lift:0};}
export class ProductionSimulation{
 constructor(){this.reset();}
 reset(){this.time=0;this.good=0;this.rejected=0;this.held=false;this.injected=false;this.result=null;this.resultUnit=-1;this.previewStage=null;this.savedTime=0;this.isolating=false;this.records=[];this.lastCounted=-1;}
 get state(){return sampleProduction(this.time);}
 get serial(){return'M01-'+String(Math.floor(this.time/CYCLE)+1).padStart(4,'0');}
 get readings(){const unit=Math.floor(this.time/CYCLE);return{voltage:51.18+(unit%5)*.025,delta:8+unit%6,insulation:this.injected?12:120+unit%13};}
 preview(index){if(this.held)return false;if(this.previewStage===null)this.savedTime=this.time;this.previewStage=index;this.time=Math.floor(this.savedTime/CYCLE)*CYCLE+STAGES[index].start;return true;}
 resume(){if(this.previewStage!==null){this.time=this.savedTime;this.previewStage=null;}}
 exerciseFault(){this.resume();this.time=Math.floor(this.time/CYCLE)*CYCLE+62;this.injected=true;this.result=null;this.resultUnit=-1;this.held=false;this.isolating=false;}
 isolate(){if(!this.held)return false;this.held=false;this.isolating=true;this.time=Math.floor(this.time/CYCLE)*CYCLE+78;return true;}
 step(dt,enabled=true){if(!enabled||this.held)return;if(this.previewStage!==null){const s=STAGES[this.previewStage],base=Math.floor(this.savedTime/CYCLE)*CYCLE;this.time=base+s.start+((this.time-base-s.start+dt)%(s.end-s.start));return;}
  const before=this.time,unit=Math.floor(before/CYCLE),end=before+dt,trigger=unit*CYCLE+76;
  if(before<trigger&&end>=trigger&&this.resultUnit!==unit){const r=this.readings;this.result=r.insulation>=100&&r.voltage>=49.6&&r.voltage<=52.8&&r.delta<=30?'PASS':'NG';this.resultUnit=unit;this.records.unshift({serial:this.serial,...this.readings,result:this.result});this.records=this.records.slice(0,20);if(this.result==='NG'){this.time=trigger;this.held=true;return;}}
  this.time=end;if(Math.floor(this.time/CYCLE)>unit&&this.lastCounted!==unit){if(this.result==='NG'){this.rejected++;}else if(this.result==='PASS')this.good++;this.lastCounted=unit;this.injected=false;this.result=null;this.isolating=false;}
 }
}
