import {ProductionSimulation,STAGES,CYCLE} from './production-simulation.js';
import {installOperations} from './operations-panel.js';
import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {buildPort} from './port-model.js';
import {buildWorkshop,productionState} from './workshop.js';
import {installComponentPanel} from './component-panel.js';
import {PortSimulation,nodes,route,blockedEdge} from './port-simulation.js';
const $=id=>document.getElementById(id),sim=new PortSimulation(),production=new ProductionSimulation(),host=$('world');
window.addEventListener('error',()=>{$('loading').hidden=true;$('error').hidden=false;});
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.outputColorSpace=T.SRGBColorSpace;host.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','可旋转缩放的自动化港口，点击车辆或岸桥查看详情');
const scene=new T.Scene();scene.background=new T.Color('#e4e3df');scene.fog=new T.FogExp2('#e4e3df',.0028);
const camera=new T.PerspectiveCamera(37,innerWidth/innerHeight,1,700);camera.position.set(113,88,119);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,3,-1);controls.enableDamping=true;controls.dampingFactor=.065;controls.minDistance=.8;controls.maxDistance=290;controls.maxPolarAngle=Math.PI*.482;controls.minPolarAngle=.035;
const hemi=new T.HemisphereLight('#f8f7f3','#858689',2.65);scene.add(hemi);const sun=new T.DirectionalLight('#fff7ed',3.7);sun.position.set(-65,115,40);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-90,right:90,top:110,bottom:-110,near:1,far:260});sun.shadow.normalBias=.12;sun.shadow.bias=-.00045;sun.shadow.radius=3;scene.add(sun);const fill=new T.DirectionalLight('#e4e8ec',.7);fill.position.set(50,30,-70);scene.add(fill);
// Shader-driven water: three wave bands, moving ripples and grazing-angle reflection.
const waterUniforms={uTime:{value:0},uNight:{value:0},uCamera:{value:camera.position},uColor:{value:new T.Color('#97ab91')}};
const water=new T.Mesh(new T.PlaneGeometry(1800,1800,160,160),new T.ShaderMaterial({uniforms:waterUniforms,vertexShader:`uniform float uTime; varying vec3 vPos; varying vec3 vNormalW; void main(){vec3 p=position;float a=p.x*.16+uTime*.65;float b=p.y*.11-uTime*.48;p.z=sin(a)*.12+sin(b)*.13+sin((p.x+p.y)*.31+uTime)*.045;vNormalW=normalize(vec3(-cos(a)*.019,1.,cos(b)*.014));vec4 w=modelMatrix*vec4(p,1.);vPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float uTime;uniform float uNight;uniform vec3 uCamera;varying vec3 vPos;varying vec3 vNormalW;void main(){vec3 view=normalize(uCamera-vPos);float fres=pow(1.-max(dot(view,vNormalW),0.),3.);float rip=sin(vPos.x*1.1+sin(vPos.z*.5+uTime)*1.5+uTime)*sin(vPos.z*.9-uTime*.7);float fine=smoothstep(.87,1.,rip)*.028;vec3 day=mix(vec3(.36,.40,.43),vec3(.69,.72,.73),fres);day+=fine;float glint=pow(max(dot(reflect(normalize(vec3(.4,-1.,-.3)),vNormalW),view),0.),72.);day+=glint*.38;vec3 night=vec3(.064,.073,.088)+fine*.2+glint*.12;gl_FragColor=vec4(mix(day,night,uNight),1.);}`}));water.rotation.x=-Math.PI/2;water.position.y=-1.2;scene.add(water);
const portRoot=new T.Group();scene.add(portRoot);const port=buildPort(portRoot);const workshop=buildWorkshop(scene);const componentPanel=installComponentPanel(workshop);port.objects.push(...workshop.objects);port.labels.push({text:'动力电池模组车间',position:new T.Vector3(-9,9,68),code:'FACTORY'});$('containerCount').textContent=port.containerCount+' 个集装箱';
// Visible pool lighting is cheap at terminal scale; emissive fixtures remain at every pole.
const nightLights=[];for(const i of [0,4,8,12,17,21,25]){const pos=port.lights[i];if(!pos)continue;const light=new T.PointLight('#ffc877',0,27,2);light.position.copy(pos);scene.add(light);nightLights.push(light);}
const lightPools=new T.Group();scene.add(lightPools);const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=128;const glowCtx=glowCanvas.getContext('2d'),gradient=glowCtx.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(255,246,218,1)');gradient.addColorStop(.18,'rgba(255,228,180,.7)');gradient.addColorStop(.5,'rgba(255,207,140,.13)');gradient.addColorStop(1,'rgba(255,200,120,0)');glowCtx.fillStyle=gradient;glowCtx.fillRect(0,0,128,128);const glowTexture=new T.CanvasTexture(glowCanvas);const poolMat=new T.MeshBasicMaterial({map:glowTexture,color:'#ffcf8f',transparent:true,opacity:.23,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});for(const p of port.lights){const disc=new T.Mesh(new T.CircleGeometry(5.2,24),poolMat);disc.rotation.x=-Math.PI/2;disc.position.set(p.x,.14,p.z);lightPools.add(disc);}lightPools.visible=false;const lampGlows=new T.Group();scene.add(lampGlows);const glowMat=new T.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:'#ffdbab',opacity:.65});for(const p of [...port.lights,...workshop.lightPositions]){const sprite=new T.Sprite(glowMat);sprite.position.copy(p);sprite.scale.set(1.6,1.6,1);lampGlows.add(sprite);}lampGlows.visible=false;
// Traffic overlay follows the same graph used by the vehicle planner.
const routeLayer=new T.Group();scene.add(routeLayer);const lineMat=new T.LineDashedMaterial({color:'#d8d49f',dashSize:1.3,gapSize:1,transparent:true,opacity:.5});let closedLine;
for(const n of nodes)for(const id of n.links){const b=nodes[id],g=new T.BufferGeometry().setFromPoints([new T.Vector3(n.x,.14,n.z),new T.Vector3(b.x,.14,b.z)]),l=new T.Line(g,lineMat);l.computeLineDistances();routeLayer.add(l);if(blockedEdge(n.id,id))closedLine=l;}
const plannedMat=new T.LineBasicMaterial({color:'#e1bb77',transparent:true,opacity:.9}),planned=new T.Line(new T.BufferGeometry(),plannedMat);planned.visible=false;scene.add(planned);
const labelElements=port.labels.map(l=>{const el=document.createElement('div');el.className='world-label';el.innerHTML=l.text+'<em>'+l.code+'</em>';$('worldLabels').appendChild(el);return{...l,el};});
let night=false,showLabels=true,selected=null,follow=false,tour=false,tourTime=0,fly=null,toastUntil=0;
const presets={robot2:{pos:[-2.8,4.6,68.8],target:[-7,2.25,65]},traffic:{pos:[61,62,71],target:[0,0,8]},overview:{pos:[125,109,171],target:[0,3,18]},factory:{pos:[24,26,105],target:[-10,2,67]},robot:{pos:[-15.7,4.4,68.7],target:[-20,2.5,63.8]},battery:{pos:[-25.6,4.1,77.4],target:[-28,2.68,74.1]},inspection:{pos:[3.1,3.3,68.5],target:[6,2.2,65]},quay:{pos:[56,40,-73],target:[-2,14,-22]},yard:{pos:[55,42,63],target:[0,5,12]},ground:{pos:[-31,3.4,78],target:[-7,3,64]}};
const smooth=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
function flyTo(pos,target){controls.enableDamping=false;controls.update();follow=false;tour=false;$('tour').classList.remove('active');fly={from:camera.position.clone(),to:new T.Vector3(...pos),start:controls.target.clone(),target:new T.Vector3(...target),elapsed:0};}
function setCamera(name){const v=sim.vehicles[0],p=name==='traffic'?{pos:[v.x+12,18,v.z+15],target:[v.x,1,v.z]}:presets[name];if(!p)return;document.body.dataset.view=name;const interior=['robot','robot2','battery','inspection','ground'].includes(name);portRoot.visible=!interior;water.visible=!interior;camera.near=name==='battery'?.03:.3;camera.far=name==='battery'?180:700;camera.updateProjectionMatrix();let pos=p.pos;if(name==='overview'&&innerWidth/innerHeight<1.1)pos=pos.map(v=>v*1.4);flyTo(pos,p.target);document.querySelectorAll('[data-camera]').forEach(b=>b.classList.toggle('active',b.dataset.camera===name));}
function toast(message){$('toast').textContent=message;$('toast').hidden=false;toastUntil=performance.now()+5500;}
document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>setCamera(b.dataset.camera));$('home').onclick=()=>setCamera('overview');controls.addEventListener('start',()=>{fly=null;follow=false;tour=false;$('tour').classList.remove('active');$('follow').textContent='跟随此设备';});
function toggle(id,on){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));}
let cutaway=false,exploded=false;$('roof').onclick=()=>{cutaway=!cutaway;workshop.building.setCutaway(cutaway);toggle('roof',cutaway);toast(cutaway?'屋顶已剖切，厂房墙体保留。再次点击恢复封闭厂房。':'已恢复完整屋顶。可通过“进入车间”观察内部。');};$('explode').onclick=()=>{exploded=!exploded;workshop.display.explode(exploded?1:0);componentPanel.setAmount(exploded?1:0);toggle('explode',exploded);setCamera('battery');toast(exploded?'部件展开：液冷底板、壳体、电芯、汇流排与绝缘上盖。':'模组已恢复装配状态。');};
$('routes').onclick=()=>{routeLayer.visible=!routeLayer.visible;toggle('routes',routeLayer.visible);planned.visible=routeLayer.visible&&selected?.userData.type==='vehicle';};
$('labels').onclick=()=>{showLabels=!showLabels;toggle('labels',showLabels);};
$('night').onclick=()=>{night=!night;document.body.classList.toggle('night',night);toggle('night',night);scene.background.set(night?'#1c1f25':'#e4e3df');scene.fog.color.copy(scene.background);hemi.intensity=night?.78:2.65;sun.intensity=night?.7:3.2;sun.color.set(night?'#e4e6ed':'#fff7ed');renderer.toneMappingExposure=night?1.35:1.12;port.M.lamp.emissiveIntensity=night?4:0;waterUniforms.uNight.value=night?1:0;nightLights.forEach(l=>l.intensity=night?220:0);lightPools.visible=night;lampGlows.visible=night;workshop.setNight(night);};
$('fault').onclick=()=>{sim.closeRoad(!sim.blocked);port.barrier.visible=sim.blocked;closedLine.visible=!sim.blocked;toggle('fault',sim.blocked);$('fault').classList.toggle('alert',sim.blocked);toast(sim.blocked?'中央横向道路已封闭：车辆完成当前路段后，按 A* 重新规划绕行。':'中央道路已恢复，车辆将重新使用最短可用路线。');};
$('play').onclick=()=>{if(sim.emergency)return;sim.running=!sim.running;syncControls();};
function syncControls(){$('play').disabled=sim.emergency;$('play').textContent=sim.running?'Ⅱ':'▶';$('play').setAttribute('aria-label',sim.running?'暂停仿真':'继续仿真');$('playText').textContent=sim.emergency?'急停锁定':sim.running?'正在推演':'推演已暂停';$('runStatus').textContent=sim.running?'仿真运行中':'仿真已暂停';$('runDot').style.background=sim.running?'#738765':'#b99760';document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('active',Number(b.dataset.speed)===sim.speed));}
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{sim.speed=Number(b.dataset.speed);syncControls();});
$('reset').onclick=()=>{sim.reset();operations.reset();port.barrier.visible=false;closedLine.visible=true;toggle('fault',false);$('fault').classList.remove('alert');syncControls();toast('生产、检测、报警和车队已重置。');};
$('tour').onclick=()=>{tour=!tour;follow=false;fly=null;tourTime=0;$('tour').classList.toggle('active',tour);if(tour)toast('自动巡游已开启，拖动场景可随时接管镜头。');};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('当前预览不支持全屏，可在独立浏览器中打开本地地址。');}};
$('collapseStats').onclick=()=>{$('statsBody').hidden=!$('statsBody').hidden;$('collapseStats').textContent=$('statsBody').hidden?'+':'−';$('collapseStats').setAttribute('aria-label',$('statsBody').hidden?'展开运行概览':'收起运行概览');};
// Raycast selection preserves owner identity for nested meshes.
const raycaster=new T.Raycaster(),pointer=new T.Vector2(),selectionBox=new T.BoxHelper(new T.Object3D(),0xf0ba72);selectionBox.visible=false;scene.add(selectionBox);let down=[0,0];
function select(object){selected=object;follow=false;$('follow').textContent='跟随此设备';$('inspector').hidden=false;selectionBox.setFromObject(object);selectionBox.visible=true;updateInspector();}
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);renderer.domElement.addEventListener('pointerup',e=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(portRoot.visible?port.objects:workshop.objects,true)[0];if(hit){let o=hit.object;while(o&&!o.userData.type)o=o.parent;if(o)select(o);}});
$('closeInspector').onclick=()=>{selected=null;follow=false;selectionBox.visible=false;planned.visible=false;$('inspector').hidden=true;};
$('follow').onclick=()=>{if(!selected)return;follow=!follow;fly=null;tour=false;$('tour').classList.remove('active');$('follow').textContent=follow?'退出设备跟随':'跟随此设备';};
const typeNames={robot:'六轴装配机械臂',battery:'动力电池模组',production:'模组装配流水线',inspection:'电气检测工位',vehicle:'自主运输车',crane:'岸边集装箱起重机',yard:'轨道式堆场起重机',ship:'靠泊船舶',tower:'港区控制中心',train:'集装箱铁路专列'};
function updateInspector(){if(!selected)return;const {type,id}=selected.userData;$('selectedType').textContent=typeNames[type];$('selectedId').textContent=id;let details=[],state='作业中';if(['robot','battery','production','inspection'].includes(type)){const p=production.state;state=production.held?'NG · 检测互锁':STAGES[p.stage].name;details=[['产品',production.serial+' · 16 方形电芯'],['壳体示意','1255 × 465 × 350 mm'],['演示节拍','90 s / 模组'],['合格 / 隔离',production.good+' / '+production.rejected],['循环位置',p.phase.toFixed(1)+' s'],['状态','工序与检测信号联动']];}else if(type==='vehicle'){const i=port.vehicles.findIndex(v=>v.g===selected),v=sim.vehicles[i];state=v.parked?'车位待命':v.failed?'故障锁定':!sim.running?'已暂停':v.wait>0?'装卸等待':v.waiting?v.waitReason:'自主行驶';details=[['当前载荷',v.loaded?'集装箱':'空载'],['运行速度',sim.running&&!v.waiting?(v.velocity*3.6).toFixed(1)+' km/h':'0 km/h'],['累计任务',v.completed+' 单'],['运输距离',v.distance.toFixed(0)+' m'],['目标节点','N-'+String(v.goal+1).padStart(2,'0')]];const p=sim.position(v);const points=[new T.Vector3(p.x,.2,p.z),new T.Vector3(nodes[v.to].x,.2,nodes[v.to].z),...v.path.map(i=>new T.Vector3(nodes[i].x,.2,nodes[i].z))];planned.geometry.dispose();planned.geometry=new T.BufferGeometry().setFromPoints(points);planned.visible=routeLayer.visible;}else if(type==='crane'){const c=port.cranes.find(c=>c.g===selected),p=c.phase;state=p<.2?'下降抓箱':p<.4?'起升':p<.65?'小车横移':p<.8?'下降放箱':'回程';details=[['起升高度',c.hook.position.y.toFixed(1)+' m'],['小车位置',c.trolley.position.z.toFixed(1)+' m'],['循环进度',Math.round(p*100)+'%'],['作业方式','示意运动学']];}else if(type==='ship'){state='靠泊装卸';details=[['船名','AURORA'],['所在泊位','01'],['船长（模型）','89 m'],['作业岸桥','3 台']];}else if(type==='yard'){details=[['轨道跨度','18.2 m'],['运行方式','自动往复'],['作业区域','集装箱堆场']];}else if(type==='train'){state='海铁联运';details=[['运行方式','缓速往复'],['车组用途','集装箱换装']];}else{state='在线';details=[['调度车队','36 台 AGV'],['路径算法','A*'],['路网节点',nodes.length+' 个']];}if(!sim.running&&type!=='tower')state='已暂停';$('selectedState').textContent=state;$('deviceDetails').innerHTML=details.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');if(type!=='vehicle')planned.visible=false;}
const mini=$('minimap'),ctx=mini.getContext('2d'),mx=x=>(x+56)/112*440,mz=z=>(z+53)/145*210;
function minimap(){ctx.clearRect(0,0,440,210);ctx.fillStyle=night?'#253e32':'#c8d4bb';ctx.fillRect(0,0,440,210);ctx.fillStyle=night?'#58614a':'#e2e4cf';ctx.fillRect(mx(-52),mz(-30),mx(52)-mx(-52),mz(47)-mz(-30));ctx.strokeStyle=night?'#a6b387':'#a6b18f';ctx.lineWidth=3;for(const n of nodes)for(const b of n.links){if(b<n.id)continue;ctx.beginPath();ctx.moveTo(mx(n.x),mz(n.z));ctx.lineTo(mx(nodes[b].x),mz(nodes[b].z));ctx.stroke();}ctx.fillStyle=night?'#7f8e69':'#a2b18d';for(const x of [-33,-11,11,33])for(const z of [5.5,23])ctx.fillRect(mx(x-8),mz(z-5),63,20);ctx.fillStyle=night?'#878889':'#a7aaab';ctx.fillRect(mx(-36),mz(56),212,38);ctx.fillStyle='#b58054';for(const x of [-25,0,25])ctx.fillRect(mx(x-1),mz(-29),6,35);ctx.fillStyle=night?'#819778':'#74866a';ctx.fillRect(mx(-42),mz(-48),320,23);for(const v of sim.vehicles){const p=sim.position(v);ctx.fillStyle=v.waiting?'#bc895b':night?'#d1e1a9':'#4b673f';ctx.beginPath();ctx.arc(mx(p.x),mz(p.z),2.6,0,Math.PI*2);ctx.fill();}if(sim.blocked){ctx.strokeStyle='#c26e48';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(mx(1),mz(14));ctx.lineTo(mx(21),mz(14));ctx.stroke();}ctx.strokeStyle=night?'#e9d7a0':'#b18053';ctx.lineWidth=2;ctx.beginPath();ctx.arc(mx(controls.target.x),mz(controls.target.z),8,0,Math.PI*2);ctx.stroke();}
mini.onclick=e=>{const r=mini.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*112-56,z=(e.clientY-r.top)/r.height*145-53;flyTo([x+30,35,z+36],[x,1,z]);};
function stats(){const active=sim.vehicles.filter(v=>!v.parked&&!v.waiting&&!v.failed).length;$('throughput').textContent=sim.completed;$('activeVehicles').innerHTML=(sim.running?active:0)+' <small>/ 36</small>';$('waiting').innerHTML=(12-active)+' <small>台 · 24 待命</small>';$('rate').textContent=sim.events.length+' 单/分';const t=Math.floor(sim.time);$('clock').textContent=[Math.floor(t/3600),Math.floor(t%3600/60),t%60].map(v=>String(v).padStart(2,'0')).join(':');const bins=Array(12).fill(0);sim.events.forEach(t=>{const i=11-Math.floor((sim.time-t)/5);if(i>=0)bins[i]++;});const max=Math.max(5,...bins),points=bins.map((v,i)=>[i*240/11,51-v/max*45]),path=points.map(([x,y],i)=>(i?'L':'M')+x+','+y).join(' ');$('sparkLine').setAttribute('d',path);$('sparkArea').setAttribute('d',path+'L240,55L0,55Z');renderer.domElement.dataset.drawCalls=renderer.info.render.calls;renderer.domElement.dataset.triangles=renderer.info.render.triangles;renderer.domElement.dataset.cameraPosition=camera.position.toArray().join(',');$('position').textContent='X '+controls.target.x.toFixed(1)+' / Z '+controls.target.z.toFixed(1);updateInspector();minimap();operations.update();syncControls();}
// Kinematic quay cycle: hoist, travel, lower, release, and empty return.
function animateMachines(){const t=sim.time;const state=workshop.animate(production.time,production);$('productionStage').textContent=production.held?'NG · 检测停线':STAGES[state.stage].name;$('productionCount').textContent=production.good;$('productionProgress').style.width=state.phase/CYCLE*100+'%';for(let i=0;i<port.cranes.length;i++){const c=port.cranes[i],p=((t+i*12)%48)/48;c.phase=p;let z,y,hasLoad;if(p<.2){z=-40;y=17-8*smooth(p/.2);hasLoad=p>.17;}else if(p<.4){z=-40;y=9+8*smooth((p-.2)/.2);hasLoad=true;}else if(p<.65){z=-40+27*smooth((p-.4)/.25);y=17;hasLoad=true;}else if(p<.8){z=-13;y=17-13*smooth((p-.65)/.15);hasLoad=true;}else if(p<.9){z=-13;y=4+13*smooth((p-.8)/.1);hasLoad=false;}else{z=-13-27*smooth((p-.9)/.1);y=17;hasLoad=false;}c.trolley.position.z=z;c.hook.position.set(0,y,z);c.carried.visible=hasLoad;c.cables.forEach((cable,j)=>{cable.position.y=(22+y)/2;cable.position.z=z+(j%2?.85:-.85);cable.scale.y=22-y;});}
 for(let i=0;i<port.yardCranes.length;i++){const s=port.yardCranes[i];s.position.set(Math.sin(t*.13+i)*5,7.6+Math.sin(t*.23+i)*1.5,0);}
 port.ship.position.y=-.65+Math.sin(t*.3)*.08;port.ship.rotation.x=Math.sin(t*.22)*.0015;port.train.position.x=Math.sin(t*.025)*6;waterUniforms.uTime.value=t;
 for(let i=0;i<36;i++){const v=sim.vehicles[i],p=sim.position(v),mesh=port.vehicles[i];mesh.g.position.set(p.x,0,p.z);mesh.g.scale.setScalar(.7);mesh.g.rotation.y=p.angle;trafficSignals[i].position.set(p.x,2.5,p.z);trafficSignals[i].visible=v.failed||sim.emergency;trafficSignals[i].material.opacity=.55+.35*Math.sin(nowSignal()*7);mesh.load.visible=v.loaded;}
}
const operations=installOperations({sim,production,setCamera});
const nowSignal=()=>sim.emergency?performance.now()/1000:sim.time;
const trafficSignals=sim.vehicles.map(v=>{const material=new T.SpriteMaterial({map:glowTexture,color:'#ff4234',transparent:true,depthWrite:false});const sprite=new T.Sprite(material);sprite.scale.set(3,3,1);scene.add(sprite);return sprite;});
for(const v of sim.vehicles.filter(v=>v.parked)){const mark=new T.LineLoop(new T.BufferGeometry().setFromPoints([[-2.2,-1.15],[2.2,-1.15],[2.2,1.15],[-2.2,1.15]].map(([x,z])=>new T.Vector3(x,.15,z))),new T.LineBasicMaterial({color:'#d9c9b4'}));mark.position.set(v.x,0,v.z);mark.rotation.y=v.angle;scene.add(mark);}
for(const n of nodes)for(const id of n.links){const b=nodes[id],direction=new T.Vector3(b.x-n.x,0,b.z-n.z).normalize();const arrow=new T.ArrowHelper(direction,new T.Vector3((n.x+b.x)/2,.17,(n.z+b.z)/2),2.1,0xd5b27e,.8,.55);routeLayer.add(arrow);}

let last=performance.now(),ui=0,frames=0,fpsTime=0,acc=0;const projected=new T.Vector3(),followPos=new T.Vector3();
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.12);last=now;acc+=dt;while(acc>=1/60){production.step(sim.speed/60,sim.running&&!sim.emergency);sim.step(1/60);acc-=1/60;}animateMachines();if(fly){fly.elapsed+=dt;const k=smooth(fly.elapsed/1.7);camera.position.lerpVectors(fly.from,fly.to,k);controls.target.lerpVectors(fly.start,fly.target,k);if(k>=1){fly=null;controls.enableDamping=true;}}else if(follow&&selected){selected.getWorldPosition(followPos);const type=selected.userData.type;followPos.y=type==='vehicle'?2:type==='crane'?15:3;controls.target.lerp(followPos,.07);const offset=['robot','battery','inspection','production'].includes(type)?new T.Vector3(8,5,10):type==='vehicle'?new T.Vector3(11,8,13):new T.Vector3(27,23,30);camera.position.lerp(followPos.clone().add(offset),.04);}else if(tour){tourTime+=dt;const a=tourTime*.045+.72;camera.position.set(Math.cos(a)*170,90+Math.sin(tourTime*.08)*12,Math.sin(a)*170+18);controls.target.set(0,4,18);}controls.update();const inBuilding=camera.position.x>-36&&camera.position.x<18&&camera.position.z>56&&camera.position.z<82&&camera.position.y<8.6;portRoot.visible=!inBuilding;water.visible=!inBuilding;if(selectionBox.visible)selectionBox.update();labelElements.forEach(l=>{projected.copy(l.position).project(camera);const visible=showLabels&&portRoot.visible&&projected.z<1&&projected.z>-1&&Math.abs(projected.x)<.93&&Math.abs(projected.y)<.75;l.el.hidden=!visible;if(visible){l.el.style.left=(projected.x*.5+.5)*innerWidth+'px';l.el.style.top=(-projected.y*.5+.5)*innerHeight-20+'px';}});renderer.render(scene,camera);ui+=dt;frames++;fpsTime+=dt;if(ui>.3){stats();ui=0;}if(fpsTime>1){$('fps').textContent=Math.round(frames/fpsTime)+' FPS';frames=0;fpsTime=0;}if(!$('toast').hidden&&now>toastUntil)$('toast').hidden=true;}
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
syncControls();stats();animateMachines();renderer.compile(scene,camera);if(!new URLSearchParams(location.search).has('capture')&&!new URLSearchParams(location.search).has('interact'))requestAnimationFrame(animate);$('loading').style.opacity='0';setTimeout(()=>$('loading').hidden=true,700);setCamera('ground');
window.portDemo={state:()=>({time:sim.time,running:sim.running,speed:sim.speed,completed:sim.completed,blocked:sim.blocked,vehicles:36,containers:port.containerCount,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,production:{...production.state,good:production.good,rejected:production.rejected,held:production.held,result:production.result},minimumSeparation:sim.minSeparation(),emergency:sim.emergency}),setCamera,selectVehicle:i=>select(port.vehicles[i].g)};

// Opt-in, deterministic browser capture. The regular interactive page is unchanged.
if(new URLSearchParams(location.search).has('capture')){
 const style=document.createElement('style');style.textContent='body > :not(#world){display:none!important}';document.head.appendChild(style);
 renderer.setPixelRatio(1);controls.enableDamping=false;fly=null;scene.fog.density=.0016;
 let previous=-1,shot=-1;const lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 window.portCapture=(t)=>{
  if(t<previous){sim.reset();production.reset();shot=-1;}const target=t*2;while(sim.time+1/60<target)sim.step(1/60);previous=t;
  const cuts=[0,4,8,13,18,24,29,35,40,44],index=cuts.findIndex((a,i)=>t>=a&&t<(cuts[i+1]??45)),local=t-cuts[index],duration=cuts[index+1]-cuts[index],k=local/duration;
  if(index!==shot){production.reset();if(index===6){production.exerciseFault();}if(index===7)sim.failVehicle(0,true);else if(sim.vehicles[0].failed)sim.failVehicle(0,false);shot=index;}
  let pos,targetPos,phase=10;workshop.display.explode(0);workshop.building.setCutaway(false);routeLayer.visible=index===7;
  if(index===0||index===8){pos=lerp([137,116,185],[108,95,156],k);targetPos=[-4,5,18];phase=12;}
  if(index===1){pos=lerp([-15.8,4.6,69],[-16.7,4.15,68.5],k);targetPos=[-20,2.65,64.5];phase=8+local*2.5;}
  if(index===2){pos=lerp([26,30,108],[15,23,98],k);targetPos=[-9,3,69];phase=32;}
  if(index===3){pos=lerp([-31,4.1,77],[-27,3.8,75.8],k);targetPos=[-7,2.7,64];phase=22+local*1.5;}
  if(index===4){pos=lerp([-16.6,4.4,68.7],[-17.4,4.1,68.2],k);targetPos=[-20,2.5,64.65];phase=8+local*2.15;}
  if(index===5){pos=lerp([-25.7,3.65,76.4],[-26.2,3.6,76.8],k);targetPos=[-28,2.63,74.1];workshop.display.explode(smooth(local/2));phase=49;}
  if(index===6){pos=lerp([3.1,3.3,68.5],[3.5,3.2,68.3],k);targetPos=[6,2.2,65];const desired=62+local*3;while(production.time+1/60<desired&&!production.held)production.step(1/60);phase=production.time;}
  if(index===7){const v=sim.vehicles[0];pos=lerp([v.x+14,19,v.z+19],[v.x+10,16,v.z+15],k);targetPos=[v.x,0.8,v.z];phase=74;}
  if(index!==6)production.time=phase;production.visualTime=t;animateMachines();workshop.animate(production.time,production);
  trafficSignals.forEach((s,i)=>{s.visible=sim.vehicles[i].failed;s.material.opacity=.7+.25*Math.sin(t*8);});
  camera.position.fromArray(pos);camera.near=.08;camera.far=700;camera.updateProjectionMatrix();controls.target.fromArray(targetPos);camera.lookAt(...targetPos);
  const interior=[1,3,4,5,6].includes(index);portRoot.visible=!interior;water.visible=!interior;lightPools.visible=false;lampGlows.visible=false;renderer.render(scene,camera);
  return{shot:index,time:t,phase:production.time,quality:production.result,held:production.held,gap:sim.minSeparation()};
 };window.portCapture(0);
}

// Opt-in interactive demo capture. Keeps chrome UI visible; does not replace portCapture.
if(new URLSearchParams(location.search).has('interact')){
  const hide=document.createElement('style');
  hide.textContent='#loading,#error{display:none!important}';
  document.head.appendChild(hide);
  renderer.setPixelRatio(1);
  controls.enableDamping=false;
  fly=null;tour=false;follow=false;
  scene.fog.density=.0016;
  let previous=-1,shot=-1,boot=false;
  const DURATION=40;
  const cuts=[0,5,8,12,16,21,25,29,33,37,40];
  const smoothstep=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
  const lerp=(a,b,k)=>a+(b-a)*k;
  const lerp3=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
  const sph=(radius,theta,phi,target)=>[
    target[0]+radius*Math.sin(phi)*Math.cos(theta),
    target[1]+radius*Math.cos(phi),
    target[2]+radius*Math.sin(phi)*Math.sin(theta)
  ];
  const clickCam=name=>{
    const btn=document.querySelector('[data-camera="'+name+'"]');
    if(btn)btn.click(); else setCamera(name);
  };
  const ensureActive=(id,want)=>{
    const el=$(id); if(!el)return;
    const on=el.classList.contains('active');
    if(on!==want)el.click();
  };
  const resetToggles=()=>{
    ensureActive('explode',false);
    ensureActive('roof',false);
    ensureActive('night',false);
    ensureActive('fault',false);
    ensureActive('routes',true);
    ensureActive('labels',true);
    if(sim.blocked){sim.closeRoad(false);port.barrier.visible=false;closedLine.visible=true;$('fault').classList.remove('alert');}
    workshop.display.explode(0);componentPanel.setAmount(0);exploded=false;
    workshop.building.setCutaway(false);cutaway=false;
  };
  const applyShot=(index)=>{
    fly=null;tour=false;follow=false;controls.enableDamping=false;
    if(index===0){resetToggles();clickCam('overview');}
    if(index===1){clickCam('overview');}
    if(index===2){clickCam('factory');}
    if(index===3){clickCam('robot');}
    if(index===4){ensureActive('explode',true);clickCam('battery');}
    if(index===5){ensureActive('explode',false);ensureActive('roof',true);clickCam('factory');}
    if(index===6){ensureActive('roof',false);clickCam('inspection');}
    if(index===7){clickCam('quay');ensureActive('night',true);}
    if(index===8){ensureActive('night',false);ensureActive('fault',true);clickCam('overview');}
    if(index===9){ensureActive('fault',false);clickCam('overview');}
    fly=null;
  };
  const cameraFor=(index,k,t)=>{
    if(index===0){const target=[0,4,18];const theta=0.55+k*1.15;const phi=1.05;const r=lerp(195,170,k);return{pos:sph(r,theta,phi,target),target};}
    if(index===1){const target=[-6,3,55];const theta=0.95+k*0.35;const phi=lerp(1.05,0.95,k);const r=lerp(170,88,smoothstep(k));return{pos:sph(r,theta,phi,target),target};}
    if(index===2){const a=presets.factory;const b={pos:[18,18,92],target:[-10,3,67]};return{pos:lerp3(a.pos,b.pos,smoothstep(k)),target:lerp3(a.target,b.target,smoothstep(k))};}
    if(index===3){const a=presets.robot;const b={pos:[-14.2,4.0,67.8],target:[-20,2.4,63.8]};return{pos:lerp3(a.pos,b.pos,smoothstep(k)),target:lerp3(a.target,b.target,smoothstep(k))};}
    if(index===4){const target=[-28,2.7,74.1];const theta=-0.35+k*0.9;const phi=lerp(1.15,0.85,k);const r=lerp(9.5,6.2,smoothstep(k));return{pos:sph(r,theta,phi,target),target};}
    if(index===5){const a={pos:[22,28,102],target:[-8,4,67]};const b={pos:[8,22,88],target:[-8,5,67]};return{pos:lerp3(a.pos,b.pos,smoothstep(k)),target:lerp3(a.target,b.target,smoothstep(k))};}
    if(index===6){const a=presets.inspection;const b={pos:[4.2,3.1,67.6],target:[6.2,2.15,64.8]};return{pos:lerp3(a.pos,b.pos,smoothstep(k)),target:lerp3(a.target,b.target,smoothstep(k))};}
    if(index===7){const target=[-2,12,-18];const theta=lerp(0.2,-0.55,k);const phi=lerp(1.05,0.92,k);const r=lerp(95,78,k);return{pos:sph(r,theta,phi,target),target};}
    if(index===8){const v=sim.vehicles[0]||{x:0,z:8};const target=[v.x,1.2,v.z];const theta=0.4+k*0.7;const phi=1.0;const r=lerp(42,28,k);return{pos:sph(r,theta,phi,target),target};}
    const target=[0,4,18];const theta=1.7+k*0.85;const phi=1.02;const r=lerp(150,190,smoothstep(k));return{pos:sph(r,theta,phi,target),target};
  };
  window.portInteract=(t)=>{
    if(!boot){sim.running=true;sim.speed=2;syncControls();boot=true;previous=-1;shot=-1;}
    if(t<previous){sim.reset();production.reset();operations.reset();resetToggles();shot=-1;boot=true;sim.running=true;sim.speed=2;syncControls();}
    const targetTime=t*2;while(sim.time+1/60<targetTime){production.step(sim.speed/60,true);sim.step(1/60);}previous=t;
    const index=Math.min(cuts.length-2,cuts.findIndex((a,i)=>t>=a&&t<(cuts[i+1]??DURATION+1)));
    const local=t-cuts[index];const duration=cuts[index+1]-cuts[index];const k=smoothstep(local/duration);
    if(index!==shot){applyShot(index);shot=index;}
    fly=null;controls.enableDamping=false;
    const cam=cameraFor(index,k,t);
    const interior=cam.pos[1]<8.5&&cam.pos[0]>-36&&cam.pos[0]<18&&cam.pos[2]>56&&cam.pos[2]<82;
    if(index===3||index===4||index===6){portRoot.visible=false;water.visible=false;}
    else if(index===2||index===5){portRoot.visible=true;water.visible=true;}
    else{portRoot.visible=!interior;water.visible=!interior;}
    camera.near=(index===4)?.03:.3;camera.far=(index===4)?180:700;camera.updateProjectionMatrix();
    camera.position.fromArray(cam.pos);controls.target.fromArray(cam.target);camera.lookAt(...cam.target);controls.update();
    production.visualTime=t;animateMachines();workshop.animate(production.time,production);
    trafficSignals.forEach((s,i)=>{s.visible=sim.vehicles[i]?.failed;if(s.visible)s.material.opacity=.7+.25*Math.sin(t*8);});
    if(selectionBox.visible)selectionBox.update();
    labelElements.forEach(l=>{projected.copy(l.position).project(camera);const visible=showLabels&&portRoot.visible&&projected.z<1&&projected.z>-1&&Math.abs(projected.x)<.93&&Math.abs(projected.y)<.75;l.el.hidden=!visible;if(visible){l.el.style.left=(projected.x*.5+.5)*innerWidth+'px';l.el.style.top=(-projected.y*.5+.5)*innerHeight-20+'px';}});
    stats();
    renderer.render(scene,camera);
    return{shot:index,time:t,view:document.body.dataset.view,explode:exploded,roof:cutaway,night,blocked:sim.blocked,phase:production.time};
  };
  window.portInteract(0);
}
