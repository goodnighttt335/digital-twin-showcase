import * as T from 'three';
import {createBatteryModule} from './battery-module.js';
import {createFactoryShell} from './factory-shell.js';
import {sampleProduction} from './production-simulation.js';
export const productionState=sampleProduction;
export function buildWorkshop(scene){
 const root=new T.Group();scene.add(root);const objects=[],arms=[],rollers=[],lightPositions=[],staticRoot=new T.Group();root.add(staticRoot);
 const mat=(c,m=.1,r=.55)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});const M={floor:mat('#d6d7d4',.05,.8),wall:mat('#e6e5e1'),dark:mat('#383b3e',.35,.45),steel:mat('#a4a8ab',.7,.35),orange:mat('#df742d',.25,.4),white:mat('#efede7',.2,.35),rubber:mat('#262a2c'),copper:mat('#ae7144',.72,.32),cell:mat('#a5abae',.8,.3),glass:mat('#43494d',.55,.25),yellow:mat('#e6b450'),green:mat('#71a07a'),lamp:new T.MeshStandardMaterial({color:'#fff4df',emissive:'#fff0cc',emissiveIntensity:1.8}),screen:new T.MeshBasicMaterial({color:'#d3e7bf'})};
 const geo=new T.BoxGeometry(1,1,1),cylgeo=new T.CylinderGeometry(1,1,1,16);
 function box(w,h,d,x,y,z,m=M.white,parent=staticRoot){const o=new T.Mesh(geo,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=h>.15;o.receiveShadow=true;parent.add(o);return o;}
 function cyl(r,h,x,y,z,m=M.steel,parent=staticRoot,axis=false){const o=new T.Mesh(cylgeo,m);o.scale.set(r,h,r);o.position.set(x,y,z);if(axis)o.rotation.x=Math.PI/2;o.castShadow=r>.1;o.receiveShadow=true;parent.add(o);return o;}
 function text(value,x,y,z,width=6,height=.8,floor=false,color='#53575a',parent=staticRoot){const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.font='600 60px Microsoft YaHei, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,512,64);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));o.position.set(x,y,z);if(floor)o.rotation.x=-Math.PI/2;parent.add(o);return o;}
 function device(g,type,id){g.userData={type,id};objects.push(g);return g;}
 // Open-front cutaway factory: raised floor and back/side walls, leaving the process visible.
 box(54,.5,26,-9,.22,69,M.floor);box(54,1.1,.35,-9,1,56.2,M.wall);box(.35,3.7,26,-36,2.3,69,M.wall);box(54,.25,.45,-9,.52,81.8,M.orange);
 for(const x of [-35,-23,-11,1,13,17]){box(.35,8,.35,x,4.3,57,M.steel);box(.35,8,.35,x,4.3,81,M.steel);}
 box(53,.35,.35,-9,8.45,57,M.white);box(53,.35,.35,-9,8.45,81,M.white);for(const x of [-35,-23,-11,1,13,17]){box(.25,.35,24,x,8.45,69,M.white);for(const z of [62,74]){box(5,.1,.5,x,8.1,z,M.dark);box(4.8,.07,.45,x,8,z,M.lamp);lightPositions.push(new T.Vector3(x,7.8,z));}}
 text('VOLT 07  /  动力电池模组制造',-11,6.4,56.45,23,1.3);text('电芯上料',-28,.51,76.6,7,1,true);text('机械臂装配',-13,.51,76.6,9,1,true);text('电气检测',5,.51,76.6,7,1,true);text('封装出库',14,.51,76.6,6,1,true);
 // Clearly separated workshop lane markings. No coplanar paint faces.
 for(const z of [59.2,74.2,79.8])box(49,.018,.08,-9,.495,z,M.white);for(let x=-32;x<=15;x+=2)box(.8,.02,.15,x,.505,78,M.yellow);
 const line=device(new T.Group(),'production','LINE-M01');root.add(line);
 for(const z of [65,71]){box(47,.35,2.5,-8,1.45,z,M.dark,line);for(const side of [-1,1]){box(47,.18,.11,-8,1.84,z+side*1.26,M.steel,line);box(47,.065,.1,-8,1.34,z+side*1.3,M.orange,line);}for(let x=-31.3;x<15.5;x+=.38){const r=cyl(.105,2.38,x,1.7,z,M.steel,staticRoot,true);rollers.push(r);}for(let x=-30;x<16;x+=3){for(const s of [-1,1]){box(.14,.95,.14,x,.97,z+s*.94,M.steel);box(.44,.1,.45,x,.53,z+s*.94,M.dark);}box(.15,.12,2.25,x,.9,z,M.steel);}for(const x of [-27,-14,0,12]){box(.8,.65,.55,x,1.2,z-1.6,M.dark);cyl(.18,.6,x,1.23,z-1.7,M.orange,staticRoot,true);}}
 function battery(parent,closed=false){const model=createBatteryModule({closed});parent.add(model.g);return model;}
 const mainBattery=battery(root);device(mainBattery.g,'battery','MODULE-M01');const otherPacks=[];for(let i=0;i<5;i++){const p=battery(root,true);otherPacks.push(p);}
 function arm(x,z,id,angle=0){const base=device(new T.Group(),'robot',id);root.add(base);base.position.set(x,.48,z);box(1.7,.22,1.6,0,.16,0,M.dark,base);for(const dx of [-.65,.65])for(const dz of [-.6,.6])cyl(.09,.06,dx,.3,dz,M.steel,base);cyl(.51,.46,0,.48,0,M.white,base);const j1=new T.Group();base.add(j1);j1.position.y=.75;cyl(.45,.26,0,0,0,M.orange,j1);const j2=new T.Group();j1.add(j2);j2.position.y=.3;cyl(.36,.85,0,0,0,M.dark,j2,true);const a=2.25,b=2.05;box(a,.4,.52,a/2,0,0,M.orange,j2);box(a-.3,.07,.55,a/2,.24,0,M.white,j2);const j3=new T.Group();j3.position.x=a;j2.add(j3);cyl(.3,.7,0,0,0,M.dark,j3,true);box(b,.32,.4,b/2,0,0,M.orange,j3);box(b-.3,.06,.43,b/2,.19,0,M.white,j3);const wrist=new T.Group();wrist.position.x=b;j3.add(wrist);cyl(.22,.45,0,0,0,M.steel,wrist,true);box(.33,.33,.33,0,-.2,0,M.dark,wrist);const tool=new T.Group();tool.position.y=-.44;wrist.add(tool);box(1.42,.15,.6,0,0,0,M.steel,tool);for(const s of [-1,1]){box(.09,.5,.65,s*.68,-.25,0,M.dark,tool);box(.22,.07,.65,s*.62,-.5,0,M.steel,tool);}const cableCurve=new T.CatmullRomCurve3([new T.Vector3(.1,.25,.35),new T.Vector3(.8,.43,.35),new T.Vector3(1.7,.43,.35),new T.Vector3(2.15,.1,.35)]);const cable=new T.Mesh(new T.TubeGeometry(cableCurve,12,.065,6,false),M.rubber);j2.add(cable);const aobj={base,j1,j2,j3,wrist,tool,a,b,id};arms.push(aobj);return aobj;}
 arm(-20,61.9,'ROBOT-01');arm(-7,61.9,'ROBOT-02');arm(9,74,'ROBOT-03');
 // Robot work-cell fencing with real clearance above the factory floor.
 for(const x of [-24.5,-15.3,-11.5,-2.5]){for(const z of [59.7,63.4])box(.07,2.2,.07,x,1.6,z,M.yellow);box(.07,.06,3.7,x,2.7,61.55,M.yellow);for(let z=59.8;z<63.4;z+=.3)box(.014,1.9,.014,x,1.6,z,M.steel);}
 for(const x of [-25,-12,1]){box(1.15,2.6,.9,x,1.8,57.8,M.white);box(.8,.6,.045,x,2.25,58.27,M.glass);box(.65,.4,.035,x,2.25,58.32,M.screen);cyl(.08,.035,x+.34,1.69,58.3,M.orange,staticRoot,true);text('AUTOMATION',x,3.55,57.82,2.4,.3);}
 // Inspection tunnel and instrument stand: probe bridge, gauge, status lamps.
 const test=device(new T.Group(),'inspection','EOL-TEST-01');root.add(test);test.position.set(6,0,65);for(const s of [-1,1])box(.5,3.2,.5,0,2.05,s*1.6,M.white,test);box(3.7,.6,3.7,0,3.95,0,M.white,test);box(3.5,.1,2.5,0,3.59,0,M.dark,test);box(.75,1.2,.6,2.7,1.2,1.8,M.steel,test);box(1.8,1.2,.18,2.7,2.45,1.8,M.dark,test);box(1.58,.91,.03,2.7,2.45,1.91,M.screen,test);for(let i=0;i<3;i++)cyl(.1,.17,-1.2,4.48+i*.2,1.4,i===0?M.green:i===1?M.yellow:M.orange,test);
 const scan=new T.Mesh(new T.PlaneGeometry(2.3,1.5),new T.MeshBasicMaterial({color:'#df883e',transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}));scan.rotation.x=-Math.PI/2;scan.position.set(0,2.8,0);test.add(scan);

 const probes=new T.Group();test.add(probes);for(const x of [-.5,.5]){box(.065,.38,.065,x,0,0,M.copper,probes);box(.18,.12,.16,x,.23,0,M.dark,probes);}box(1.5,.14,.3,0,.35,0,M.steel,probes);
 const jaws=[-1,1].map(s=>box(1.48,.24,.12,0,1.98,s*.7,M.orange,test));
 const statusMaterial=new T.MeshStandardMaterial({color:'#dbab4d',emissive:'#dbab4d',emissiveIntensity:1});const beacon=cyl(.16,.32,1.2,4.55,1.4,statusMaterial,test);
 const screenCanvas=document.createElement('canvas');screenCanvas.width=640;screenCanvas.height=360;const screenCtx=screenCanvas.getContext('2d'),screenMap=new T.CanvasTexture(screenCanvas);screenMap.colorSpace=T.SRGBColorSpace;
 const monitor=new T.Mesh(new T.PlaneGeometry(1.58,.91),new T.MeshBasicMaterial({map:screenMap}));monitor.position.set(2.7,2.45,1.958);test.add(monitor);let screenKey='';
 for(const x of [-22.5,-9.2]){box(2,.18,1.1,x,1.75,62.6,M.steel);for(const s of [-.7,.7])box(.14,1.2,.7,x+s,1.06,62.6,M.dark);}
 box(2.6,.2,2.6,6,1.65,68.15,M.dark);text('NG / 隔离区',6,.52,69.3,3,.4,true,'#b7533d');
 const rejectBattery=battery(root,true);rejectBattery.g.position.set(6,1.81,68.15);rejectBattery.g.visible=false;
 const joinDot=new T.Mesh(new T.SphereGeometry(.045,10,8),new T.MeshBasicMaterial({color:'#ffae48'}));root.add(joinDot);
 const assemblyJaws=[-1,1].map(s=>box(1.48,.21,.1,-20,2.01,65+s*.7,M.orange,root));
 const stops=[-20,-7,6].map(x=>box(.08,.35,1,x+.8,1.73,65,M.orange,root));
 // Staged inbound cell bins and outbound insulated export cases.
 for(const x of [-32,-28])for(const z of [58.2,60]){box(2.6,.22,1.4,x,.65,z,M.dark);for(let k=0;k<8;k++)box(.22,.6,1.05,x-.98+k*.28,1.04,z,M.steel);}
 const crates=[];for(const x of [12,15])for(const z of [59,61.5]){const crate=box(2.5,1.5,1.8,x,1.3,z,M.white);box(2.55,.12,1.84,x,2.13,z,M.dark);text('BATTERY / M01',x,1.4,z+.915,2.05,.28,false,'#535557');crates.push(crate);}
 // Loading connection from workshop to the existing outbound logistics area.
 box(18,.1,7,27,.02,64,M.floor);for(const x of [21,27,33]){box(5,.6,2.3,x,.8,64,M.dark);box(2.6,1.5,1.7,x,1.84,64,M.white);text('EV MODULE',x,1.85,64.88,2.3,.3);}
 const shopLights=[];for(const x of [-24,-6,11]){const l=new T.PointLight('#fff1da',50,22,2);l.position.set(x,7.2,67);scene.add(l);shopLights.push(l);}
 // Batch rigid components. Animated arm joints, products and scanners remain separate.
 const batches=new Map();for(const mesh of [...staticRoot.children]){if(!mesh.isMesh||![geo,cylgeo].includes(mesh.geometry))continue;const key=mesh.material.uuid+mesh.geometry.uuid;if(!batches.has(key))batches.set(key,[]);mesh.updateMatrix();batches.get(key).push(mesh);}for(const meshes of batches.values()){if(meshes.length<2)continue;const inst=new T.InstancedMesh(meshes[0].geometry,meshes[0].material,meshes.length);meshes.forEach((m,i)=>{inst.setMatrixAt(i,m.matrix);staticRoot.remove(m);});inst.castShadow=meshes.some(m=>m.castShadow);inst.receiveShadow=true;inst.computeBoundingSphere();staticRoot.add(inst);}
 function aim(arm,target){const dx=target.x-arm.base.position.x,dz=target.z-arm.base.position.z,dy=target.y-(arm.base.position.y+1.05);const r=Math.hypot(dx,dz),b=-Math.acos(T.MathUtils.clamp((r*r+dy*dy-arm.a**2-arm.b**2)/(2*arm.a*arm.b),-.999,.999)),a=Math.atan2(dy,r)-Math.atan2(arm.b*Math.sin(b),arm.a+arm.b*Math.cos(b));arm.j1.rotation.y=-Math.atan2(dz,dx);arm.j2.rotation.z=a;arm.j3.rotation.z=b;arm.wrist.rotation.z=-a-b;arm.tool.rotation.y=-arm.j1.rotation.y;}

 const ease=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
 function transfer(p,start,finish,feed,target){const k=(p-start)/(finish-start);if(k<.25)return new T.Vector3(feed[0],1.81+.7*ease(k*4),feed[1]);if(k<.75)return new T.Vector3(T.MathUtils.lerp(feed[0],target,ease((k-.25)*2)),2.51,T.MathUtils.lerp(feed[1],65,ease((k-.25)*2)));return new T.Vector3(target,2.51-.7*ease((k-.75)*4),65);}
 function animate(time,production){const state=productionState(time),p=state.phase,isolating=production?.isolating,held=production?.held;mainBattery.g.position.set(isolating?6:state.x,1.81,isolating?65+3.15*ease((p-80)/7):65);mainBattery.setStage(p<8?0:p<30?1:p<46?2:3);
  const cell=mainBattery.layers['16 只方形电芯'],bars=mainBattery.layers['汇流排与采样线'];cell.position.set(0,0,0);bars.position.set(0,0,0);mainBattery.lid.position.set(0,0,0);
  let first=new T.Vector3(-20,3.75,65),second=new T.Vector3(-7,3.75,65);
  if(p>=8&&p<18){const pos=transfer(p,8,18,[-22.5,62.6],-20);cell.position.copy(pos).sub(mainBattery.g.position);first=pos.clone().add(new T.Vector3(0,1.11,0));}else if(p>=18&&p<22)first.y=2.92+.83*ease((p-18)/4);
  if(p>=30&&p<36){const pos=transfer(p,30,36,[-9.2,62.6],-7);bars.position.copy(pos).sub(mainBattery.g.position);second=pos.clone().add(new T.Vector3(0,1.11,0));}
  joinDot.visible=p>=36&&p<46;if(joinDot.visible){const index=Math.min(15,Math.floor((p-36)/10*16));joinDot.position.set(-7-.5+(index%8)*.143,2.11,65+(index<8?-.095:.095));second=joinDot.position.clone().add(new T.Vector3(0,.85,0));}
  if(p>=46&&p<51){const pos=transfer(p,46,51,[-9.2,62.6],-7);mainBattery.lid.position.copy(pos).sub(mainBattery.g.position);second=pos.clone().add(new T.Vector3(0,1.11,0));}else if(p>=51&&p<54){const k=Math.min(3,Math.floor((p-51)/.75));second.set(-7+(k%2?.52:-.52),3.02,65+(k<2?-.17:.17));}
  aim(arms[0],first);aim(arms[1],second);aim(arms[2],new T.Vector3(9,3.9,71));
  // Contact and release are sequenced before transport; optical scan is an indicator only.
  const engaged=p>=62&&p<80;const close=engaged?(p<64?ease((p-62)/2):p>78?1-ease((p-78)/2):1):0;jaws.forEach((jaw,i)=>jaw.position.z=(i?1:-1)*(.7-.4*close));
  probes.position.y=3.3-.949*(p>=64&&p<79?(p<66?ease((p-64)/2):p>78?1-ease(p-78):1):0);
  scan.visible=p>=66&&p<76;scan.position.y=2.2;scan.position.x=Math.sin(time*2)*.6;
  assemblyJaws.forEach((jaw,i)=>jaw.position.z=65+(i?1:-1)*(.7-.39*(p>=18&&p<22?Math.min(ease((p-18)/1.2),1-ease((p-20.5)/1.5)):0)));
  stops.forEach((stop,i)=>stop.position.y=([1,3,6].includes(state.stage)&&i===([1,3,6].indexOf(state.stage)))?1.94:1.6);
  const color=held?'#e34839':production?.result==='PASS'?'#70a77c':'#dfac54';statusMaterial.color.set(color);statusMaterial.emissive.set(color);statusMaterial.emissiveIntensity=held?1.5+Math.sin((production?.visualTime??performance.now()/1000)*9):.6;
  rejectBattery.g.visible=(production?.rejected||0)>0&&!isolating;
  const r=production?.readings||{voltage:51.2,delta:10,insulation:120},key=[Math.floor(p),production?.serial,production?.result,held].join('/');if(key!==screenKey){screenKey=key;screenCtx.fillStyle='#25292c';screenCtx.fillRect(0,0,640,360);screenCtx.fillStyle=color;screenCtx.font='bold 42px sans-serif';screenCtx.fillText(held?'NG / HOLD':p<62?'READY':production?.result||'TESTING',26,60);screenCtx.fillStyle='#e8e4da';screenCtx.font='30px sans-serif';screenCtx.fillText(production?.serial||'M01',26,115);screenCtx.fillText('VOLT  '+(p>=69?r.voltage.toFixed(2)+' V':'--'),26,180);screenCtx.fillText('DELTA '+(p>=72?r.delta+' mV':'--'),26,235);screenCtx.fillText('INSUL '+(p>=75?r.insulation+' MΩ':'--'),26,290);screenCtx.font='20px sans-serif';screenCtx.fillText('DEMO SIGNALS / NOT A TEST STANDARD',26,336);screenMap.needsUpdate=true;}
  for(let i=0;i<otherPacks.length;i++)otherPacks[i].g.position.set(-30+((time*.45+i*8)%45),1.81,71);return state;
 }
 function setNight(flag){shopLights.forEach(l=>l.intensity=flag?320:45);M.lamp.emissiveIntensity=flag?5:1.8;}
 const building=createFactoryShell(scene);const display=createBatteryModule({closed:true});root.add(display.g);display.g.position.set(-28,2.15,74.1);device(display.g,'battery','M01 · 部件剖解');box(2.6,.12,1.6,-28,2.07,74.1,M.dark);for(const x of [-29,-27])box(.15,1.5,1,x,1.27,74.1,M.steel);text('M01 / 16 方形电芯 · 1255 × 465 × 350 mm',-28,.52,75.65,7,.42,true);return{root,objects,arms,animate,setNight,lightPositions,mainBattery,building,display};
}
