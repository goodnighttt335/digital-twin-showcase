import {teach} from './lesson10.js'
import {lab} from './embedded12.js';
import {setup,show} from './console8.js';
import {finish} from './cinema12.js';
import {N,illuminate} from './night12.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {N8AOPass} from './vendor/n8ao/dist/N8AO.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
const $=s=>document.querySelector(s),V=(...a)=>new T.Vector3(...a),cl=x=>Math.min(1,Math.max(0,x)),ease=t=>cl(t)**2*(3-2*cl(t)),mix=(a,b,t)=>a+(b-a)*t;
const params=new URLSearchParams(location.search),film=params.has('capture'),scene=new T.Scene(),cam=new T.PerspectiveCamera(40,4/3,.14,650),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:film,powerPreference:'high-performance'});
document.body.prepend(r.domElement);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
const sky=new T.Color(0xe1edf4);scene.background=sky;scene.fog=new T.FogExp2(0xbac8d1,.00305);
const pm=new T.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),.025).texture;scene.environmentIntensity=.51;
const sun=new T.DirectionalLight(0xffdda3,4.15);sun.position.set(-62,49,-53);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-76,right:76,bottom:-60,top:60,near:.4,far:195});sun.shadow.normalBias=.037;sun.shadow.bias=-.000085;sun.shadow.radius=4.2;scene.add(sun,new T.HemisphereLight(0xc8dfff,0xc3aca0,.29));
let rim=new T.DirectionalLight(0xc4e8ff,.25);rim.position.set(9,11,8);scene.add(rim);
const floor=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({color:0xb2c3cf}));floor.rotation.x=-Math.PI/2;floor.position.y=-3;floor.receiveShadow=true;scene.add(floor);
let comp=new EffectComposer(r),ao=new N8AOPass(scene,cam,innerWidth,innerHeight);Object.assign(ao.configuration,{aoRadius:.84,intensity:3.2,distanceFalloff:1.2,halfRes:true,gammaCorrection:false,aoSamples:16,denoiseSamples:6});comp.addPass(ao);
let scale=1;
function resize(){scale=Math.min(innerWidth/1440,innerHeight/1080);let d=film?devicePixelRatio:Math.min(devicePixelRatio,1.55,1800/innerWidth);r.setPixelRatio(d);r.setSize(innerWidth,innerHeight);comp.setSize(Math.round(innerWidth*d),Math.round(innerHeight*d));cam.aspect=innerWidth/innerHeight;$('#hud').style.transform='scale('+scale+')';$('#hud').style.width=innerWidth/scale+'px';$('#hud').style.height=innerHeight/scale+'px'}
resize();onresize=resize;
const __gl=new GLTFLoader(),__dl=new DRACOLoader();__dl.setDecoderPath('./vendor/three/examples/jsm/libs/draco/gltf/');__gl.setDRACOLoader(__dl);let root=(await __gl.loadAsync('campus.glb')).scene;scene.add(root);const __ld=document.getElementById('__refinery_loader');if(__ld){__ld.style.opacity='0';setTimeout(()=>__ld.remove(),500);}
const groups={},meshes=[];
root.traverse(o=>{if(!o.isMesh)return;let [id,k]=o.name.split('_');o.userData.id=id;(groups[id]??=[]).push(o);meshes.push(o);o.castShadow=o.receiveShadow=true;o.material=o.material.clone();o.material.side=T.DoubleSide;o.material.shadowSide=T.FrontSide;});
console.log(Object.keys(groups),r.getContext().getParameter(r.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL));
const add=(geo,mat,x,y,z,parent=scene)=>{let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o};
let seed=51;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
let waterTime={value:0};
const sea=add(new T.PlaneGeometry(1000,1000),new T.ShaderMaterial({uniforms:{night:N,tt:waterTime},vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`varying vec3 wp;uniform float tt;uniform float night;
float hash(vec2 p){return fract(sin(dot(p,vec2(42.31,78.6)))*7451.4);}
float n(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
void main(){vec3 v=normalize(cameraPosition-wp);vec2 p=wp.xz;float w=n(p*vec2(.65,4.)+tt*.69)*.6+.3*n(p*vec2(1.3,11.)-tt*.92)+.1*n(p*.12);float l=pow(max(0.,dot(normalize(v.xz),normalize(vec2(1.,.87)))),19.);
vec3 c=mix(vec3(.015,.19,.22),vec3(.63,.81,.94),pow(1.-v.y,3.))*(.45+w)+vec3(1.,.77,.41)*l*(.25+10.*pow(w,9.));vec3 seaNight=vec3(.005,.034,.087)*(.4+w)+vec3(.94,.39,.09)*pow(.5+.5*cos(p.x*.61+w*4.+sin(p.x*.78)+3.*n(p*.16)+2.*n(p*.061)),18.)*w*w*w*.29+vec3(.024,.075,.129)*l;
gl_FragColor=vec4(mix(mix(c,vec3(.9,.98,1.05),smoothstep(90.,370.,length(cameraPosition-wp))),seaNight,night),1.);}`}),0,-1.12,0);sea.rotation.x=-Math.PI/2;
const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:.72});
for(let j=0;j<4;j++){
 let geo=new T.PlaneGeometry(900,1,440,20),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),y=p.getY(i)+.5,h=(12+9*Math.sin(x*.031+j*3)+6*Math.sin(x*.086+j)+3*Math.cos(x*.177)+rnd()*3)*(1+j*.21);
 p.setXYZ(i,x,y*h-2,-135-j*51-y*41+5*Math.sin(x*.09)+rnd()*4);
 }
 geo.computeVertexNormals();add(geo,mat([0x465951,0x516370,0x667984,0x81909c][j]),0,0,0);
}
let foliage=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat(0xffffff),24000),dummy=new T.Object3D(),nleaf=0;
for(let j=0;j<1100;j++){
 let x=rnd()*159-79,z=[40.9,43,46,-41.5,35.12][j%5]+rnd()*1.12;
 if(j%5===4&&Math.abs(x)<24)continue;
 if(j%4===1){x=(rnd()>.5?1:-1)*(74+rnd()*7);z=rnd()*78-40}
 let h=1.4+rnd()*2.4;
 for(let i=0;i<21;i++){dummy.position.set(x+1.74*rnd()-.87,h*(.34+.035*i),z+rnd()*1.68-.84);dummy.scale.setScalar(.26+rnd()*.47);dummy.rotation.set(rnd(),rnd(),rnd());dummy.updateMatrix();foliage.setMatrixAt(nleaf,dummy.matrix);foliage.setColorAt(nleaf++,new T.Color().setHSL(.19+rnd()*.08,.28+rnd()*.25,.07+rnd()*.14))}
}
let leaf=document.createElement('canvas');leaf.width=leaf.height=128;let lc=leaf.getContext('2d');
for(let j=0;j<520;j++){let a=rnd()*6.28,d=55*Math.sqrt(rnd());lc.fillStyle='hsl(0,0%,'+(60+rnd()*40)+'%)';lc.beginPath();lc.ellipse(64+d*Math.cos(a),64+d*Math.sin(a),3,6,a,0,6.3);lc.fill()}
foliage.geometry=new T.PlaneGeometry(2.6,2.8);foliage.material.side=T.DoubleSide;foliage.material.map=new T.CanvasTexture(leaf);foliage.material.alphaTest=.45;
foliage.count=nleaf;foliage.castShadow=foliage.receiveShadow=true;scene.add(foliage);
const grade=finish(r,scene,cam,ao,comp,pm,meshes,floor,film);comp.addPass(new SMAAPass());
let num=0;
for(let x of [-70,-59,-44,-33,58,70])for(let z of [-36,-22,-4,6,20,31]){
 if(x>0&&z>10)continue;
 if(x===-33&&z===-4){num++;continue}let c=document.createElement('canvas');c.width=512;c.height=128;let cx=c.getContext('2d');cx.fillStyle='#213445';cx.textAlign='center';cx.font='bold 99px Arial';cx.fillText('TK–'+(101+num++),256,101);
 let rad=z<0?4.22:3.58;
 add(new T.CylinderGeometry(rad,rad,.86,32,1,true,-.35,.86),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),x,z<0?3.5:2.5,z)
}
const trucks=[],fans=[],clouds=[],flows=[];
const physical=c=>new T.MeshStandardMaterial({color:c,roughness:.32,metalness:.46});
for(let j=0;j<14;j++){
 let truck=new T.Group();scene.add(truck);trucks.push(truck);let shell=physical(0xe2e5e4),tyre=mat(0x151a20),red=physical(j%2?0xc73416:0xf2d799);
 function block(x,y,z,w,h,d,m){let o=add(new T.BoxGeometry(w,h,d),m,x,y,z,truck);o.castShadow=true}
 block(0,.37,0,4.2,.24,.94,tyre);block(1.65,.82,0,1,1.13,1,red);block(1.83,1.07,0,.69,.37,1.023,physical(0x152d3a));
 if(j===0){
  const chrome=physical(0x8e9ca1),rubber=mat(0x13242a)
  block(2.17,.365,0,.11,.145,1.07,chrome)
  block(2.16,.615,0,.07,.32,.57,rubber)
  for(let k=0;k<5;k++)block(2.2,.49+.055*k,0,.02,.015,.52,chrome)
  block(2.18,1.06,0,.03,.36,.022,rubber)
  block(1.81,1.32,0,.88,.07,1.035,red)
  for(const a of [-1,1]){
   block(2.16,.59,a*.39,.06,.13,.18,physical(0xfff5d1))
   block(2.15,1.22,a*.56,.035,.035,.19,rubber)
   block(2.15,1.11,a*.656,.063,.22,.075,rubber)
   block(-.55,.58,a*.52,3.1,.048,.05,chrome)
   block(.3,1.55,a*.27,1.2,.042,.04,chrome)
  }
  block(.15,1.54,0,.38,.08,.34,chrome)
 }
 let drum=add(new T.CylinderGeometry(.52,.52,3.03,24),shell,-.54,.99,0,truck);drum.rotation.z=Math.PI/2;drum.castShadow=true;
 for(let x of [-1.9,-1.2,.18,.8])add(new T.CylinderGeometry(.533,.533,.085,20),red,x,.99,0,truck).rotation.z=Math.PI/2;
 for(let x of [-1.75,-1.19,.76,1.71]){add(new T.CylinderGeometry(.255,.255,1.13,16),tyre,x,.26,0,truck).rotation.x=Math.PI/2;add(new T.CylinderGeometry(.125,.125,1.15,12),shell,x,.26,0,truck).rotation.x=Math.PI/2}
 for(let d of [-1,1])block(2.17,.61,.33*d,.044,.101,.21,new T.MeshBasicMaterial({color:0xffe7bc}));
}
for(let x of [31,39,46])for(let z of [22,30]){
 let rotor=new T.Group();scene.add(rotor);rotor.position.set(x,4.81,z);fans.push(rotor);
 if(x!==39||z!==30)for(let i=1;i<10;i++){let grid=add(new T.TorusGeometry(.25*i,.016,5,48),physical(0x606568),x,5.04,z);grid.rotation.x=Math.PI/2}
 if(x!==39||z!==30)for(let i=0;i<4;i++){let beam=add(new T.BoxGeometry(5.22,.06,.052),physical(0x4a5662),x,5.05,z);beam.rotation.y=i*Math.PI/4}
 for(let j=0;j<4;j++){let blade=add(new T.BoxGeometry(4.71,.08,.45),new T.MeshStandardMaterial({color:0xc8ebff,emissive:0x597a83,emissiveIntensity:.84}),0,0,0,rotor);blade.rotation.order='YXZ';blade.rotation.y=j*Math.PI/4;blade.rotation.x=.27}
 add(new T.CylinderGeometry(.43,.46,.43,22),mat(0xffbe34),0,0,0,rotor)
}
let cv=document.createElement('canvas');cv.width=cv.height=128;let ctx=cv.getContext('2d');
for(let j=0;j<96;j++){let a=rnd()*6.28,d=rnd()*39,x=64+d*Math.cos(a),y=64+d*Math.sin(a),g=ctx.createRadialGradient(x,y,0,x,y,22);g.addColorStop(0,'#ffffff45');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)}
const fluff=new T.CanvasTexture(cv);
for(let [x,y,z] of [...fans.map(o=>[o.position.x,5.14,o.position.z]),[-10,12,4.3],[-17,14,4.3],[34,15,-24],[-12,16,-24]]){
 for(let j=0;j<23;j++){let o=new T.Sprite(new T.SpriteMaterial({map:fluff,transparent:true,depthWrite:false,color:0xfffcf4}));scene.add(o);clouds.push({o,x,y,z,k:rnd(),a:rnd()})}
}
function route(id,points,col){
 let c=new T.CurvePath();points.slice(1).forEach((p,i)=>c.add(new T.LineCurve3(V(...points[i]),V(...p))));
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:waterTime,col:{value:new T.Color(col)}},vertexShader:`varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float u;uniform float t;uniform vec3 col;void main(){float w=pow(.5+.5*cos(51.*u-t*8.),6.);gl_FragColor=vec4(col*(1.3+w*3.)+w*.65,.84);}`});
 let o=add(new T.TubeGeometry(c,230,.207,10),m,0,0,0);if(id===3){o.material.depthTest=false;o.material.depthWrite=false;o.renderOrder=90}flows.push({o,id})
}
route(1,[[-34,1.12,-76],[-34,1.12,-39],[-34,4.38,-39],[-47,4.38,-39],[-47,3.33,-39],[-47,3.33,-4],[-44,3.33,-4]],0xff9208);
route(2,[[-42,4.29,8],[-10,4.29,8],[-10,4.29,4.3],[-10,5.5,2],[-3,5.5,2],[0,5.5,2]],0xff7700);
for(let j=0;j<3;j++){
 let y=12.55+2.18*[3.76,.45,-1.62][j],z=[-22,-4,6][j],h=5+j*.6
 route(3,[[4.4,y,j?1.56:1],[6,y,1],[6,h,1],[6,h,9],[51,h,9],[51,h,z],[58,h,z],[58,4.2,z]],[0x37dbe6,0xffc026,0xff6f21][j])
}
route(4,[[31,3.2,22],[31,3.2,17],[21,3.2,17],[21,3.2,-23]],0x12d7ff);

import {arrange} from './studio12.js'
import {shift as createShift} from './shift12.js'
const updateShift=createShift(scene,clouds,trucks,meshes)
const paint=await illuminate(scene,r,sun,rim,meshes,trucks,clouds);
let cruise=-1;let speed=1,rot=0,last=0;let dusk=1,src=1,dst=1,shift=-10,mode=-1,network=false;
function change(light){
 src=dusk;dst=light;shift=now;log.push([now,light?'night':'day']);$('#moon').classList.toggle('on',!!light);$('#day').classList.toggle('on',!light)
}
$('#moon').onclick=()=>{change(1)};$('#day').onclick=()=>{change(0)};
$('#grid').onclick=()=>{if(use)select(0);network=!network;$('#grid').classList.toggle('on',network);log.push([now,'grid',network]);};
function controls(i){
 mode=-1;$('#chain').replaceChildren();let choices=[[],['去加热炉','看分馏塔'],['回储罐区','去分馏塔'],['石脑油','煤油馏分','柴油馏分'],['慢速观察','正常运转','看装车区'],['跨海桥巡游','看储罐区']][i];
 choices.forEach((title,j)=>{let btn=document.createElement('button');btn.id='c'+j;btn.textContent=title;$('#chain').append(btn);
 if(i===4&&j===(speed===1?1:0))btn.classList.add('on');
 btn.onclick=()=>{if(i===5){if(j===1)return select(1);select(0);cruise=now;log.push([now,'cruise']);return}if(i===4){if(j===2)return select(5);speed=j===0?.21:1;log.push([now,'fan',speed]);controls(4);$('p').textContent=j===0?'已放慢风机动画。空气穿过淋水区，少量水蒸发，带走热量。':stages[4][1];return}
 if(i!==3)return select([[],[2,3],[1,3],[],[2,5],[1,0]][i][j]);
 if(!$('#both').classList.contains('on'))$('#both').click();if(network){network=false;$('#grid').classList.remove('on')}mode=j;fly([V(31,6,0),-.04,1.04,118],.92,0,.29);log.push([now,'fraction',j]);document.querySelectorAll('#chain button').forEach((b,k)=>b.classList.toggle('on',k===j));$('p').textContent=['塔顶蒸气冷凝后可分出石脑油。部分回流，其余送去后续加工。','黄色路线通往中间罐。这里储存的仍是待加工的煤油馏分。','橙色路线通往另一座中间罐。柴油馏分和煤油馏分分开储存。'][j];
 }})
}

const stages=[
 ['全厂漫游','',null,[0,4,14],-.245,.267,147],
 ['原油储运','盐分容易引起腐蚀。炼油前用水洗出盐分，再把含盐水分离。',[-33,5,-4],[-33,3.21,-4],.314,.41,20.4],
 ['加热炉','原油先从高温油品回收热量，再进入炉管。这样能减少燃料消耗。',[-10,7,4.3],[-10,4.22,4.3],-.829,.564,15.6],
 ['常压分馏','原油中的组分沸点不同。气液反复接触，易挥发组分逐渐向上富集。',[0,21,1],[0,12.41,1],.136,.242,46.2],
 ['循环冷却','风机带动空气穿过淋水区。少量水蒸发带走热量，冷却后的水送回装置。',[39,5,30],[39,2.8,30],.082,.545,17.7],
 ['装车外运','油品经加工、调和、检验后装车。罐内隔板把空间分成独立仓室。',[-5,2,34.76],[-5,1.18,34.76],-1.46,.23,6.94]
];
let use=0,now=0,begin=-5,drag=null,old,pose,hit=-2,base;
const set=i=>[V(...stages[i][3]),...stages[i].slice(4)];
pose=old=base=set(0);
const log=[];let prior=0,arc=0,offset=0,originalOffset=0,shifted=0,duration=1
function fly(next,dur,raise=0,left=.294){
 old=pose;base=next;begin=now;arc=raise;duration=dur;originalOffset=offset;shifted=left
}
function frame(k){
 let v=set(use),p=pose
 v[1]=p[1];v[2]=p[2]
 if(k===3){v[3]=[0,10,8,9.4,9,4.2][use];v[2]=[0,.51,.28,.34,.31,.18][use];if(use===3)v[0].y=12.98}
 if(k===2){v[3]*=use===3?1.04:1.12;if(use===2){v[1]=-.476;v[2]=.72}}
 fly(v,.76)
}
const detail=lab(scene,cam,groups,trucks,fans,log,frame);
import {productsUI} from './products11.js'
let product=-1,departure=-1
const paintProducts=productsUI(select,(branch,j)=>{
 if(use!==3)select(3)
 if(branch>=0)$('#c'+branch).click()
 else {mode=-1;fly([V(0,9,1),.29,.45,47],.85)}
 product=j;log.push([now,'product',j])
},()=>{select(0);departure=now;log.push([now,'dispatch'])})
function select(i){
 product=-1;departure=-1
 if(i&&network){network=false;$('#grid').classList.remove('on')}
 cruise=-1;detail.open(i,now);controls(i);log.push([now,i]);prior=use;use=i;fly(set(i),i?1.36:1.68,i&&prior&&i!==prior?(i===4||prior===4?16:8):0,i?.29:0);
 $('article').hidden=!i;$('label').textContent='PROCESS  /  0'+i;$('h2').textContent=stages[i][0];$('p').textContent=stages[i][1];
 document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('on',i===j))
}
stages.forEach(([title],i)=>{
 let b=document.createElement('button');b.id='s'+i;b.innerHTML='<b>'+(i?'0'+i:'◉')+'</b>'+title;b.onclick=()=>select(i);$('nav').append(b);
 if(i){let pin=document.createElement('button');pin.id='p'+i;pin.textContent=title;pin.onclick=()=>select(i);$('#pins').append(pin)}
});
$('article button').onclick=()=>$('article').hidden=true;
const cv3=r.domElement;
cv3.onpointerdown=e=>{if(departure>=0)select(0);cv3.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,pose,false]};
cv3.onpointermove=e=>{if(!drag)return;let x=(e.clientX-drag[0])/scale,y=(e.clientY-drag[1])/scale;
 if(Math.abs(x)+Math.abs(y)<3)return;
 let [q,a,h,d]=drag[2];cruise=-1;drag[3]=true;begin=-5;base=[q,a-x*.0021,Math.max(.085,Math.min(1.38,h+y*.0017)),d];};
cv3.onpointerup=e=>{if(!drag)return;
 if(!drag[3]){let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight),cam);
 let o=ray.intersectObjects(meshes,false)[0]?.object;
 if(o&&o.userData.id.startsWith('Live'))select(Number(o.userData.id[4]));else if(o)select(({Ship:1,Tank:1,Jetty:1,Heat:2,Column:3,Banks:3,Pipes:3,Cool:4,Depot:5})[o.userData.id]||0)}
 else log.push([now,'drag',base.slice(1)]);drag=null};
cv3.onwheel=e=>{if(departure>=0)select(0);e.preventDefault();cruise=-1;begin=-5;base=[...pose];base[3]=Math.max(use?3.8:13,Math.min(154,base[3]*Math.exp(e.deltaY*.001)));log.push([now,'zoom',base[3]])};
onkeydown=e=>{if(e.key==='Escape')select(0)};
onpointermove=e=>{if(!film||params.has('clean'))return;let c=$('#cursor');Object.assign(c.style,{display:'block',left:e.clientX-4+'px',top:e.clientY-4+'px',width:45*scale+'px'})};
onpointerdown=e=>{hit=now;Object.assign($('#hit').style,{left:e.clientX+'px',top:e.clientY+'px'})};
import {flight} from './drone9.js'
let launch=-1
function stopFlight(){
 launch=-1
 for(let s of ['#hud','#cursor','#hit'])$(s).style.removeProperty('visibility')
 $('#hud').style.opacity=$('#cursor').style.opacity=''
 document.body.style.cursor=''
}
function startFlight(){
 if(launch>=0){stopFlight();return}
 if(!dst)change(1)
 launch=now;log.push([now,'flight'])
}
addEventListener('keydown',e=>{
 if(!e.repeat&&e.code==='KeyF')startFlight()
 if(e.key==='Escape')stopFlight()
})
cv3.addEventListener('pointerdown',e=>{if(launch>=0){stopFlight();select(0);e.stopImmediatePropagation()}},true)
if(!film){
 const key=document.createElement('button');key.id='flight';key.textContent='▷  夜航   /   F'
 key.style.cssText='position:absolute;left:5%;top:162px;font:17px Microsoft YaHei;letter-spacing:3px;color:#befaff;text-shadow:0 1px 4px #001926'
 key.title='无界面夜航 · 按 Esc 退出';key.onclick=startFlight;$('#hud').append(key)
}
function tick(t){
 let n=launch<0?-1:651+(t-launch)*30+1e-6
 if(n>=1365){stopFlight();n=-1;select(0)}
 if(n>=651){
  let opacity=1-ease((n-653)/21)
  $('#hud').style.opacity=$('#cursor').style.opacity=opacity
  if(!opacity){
   for(let s of ['#hud','#cursor','#hit'])$(s).style.visibility='hidden'
   document.body.style.cursor='none'
  }
  if(n>=678&&(use||network||departure>=0)){select(0);network=false;$('#grid').classList.remove('on')}
 }
 cam.fov=40

 now=t;waterTime.value=t;
 let u=ease((t-begin)/duration);offset=mix(originalOffset,shifted,u);
 pose=base.map((v,j)=>j?mix(old[j],v,u):old[0].clone().lerp(v,u));
 if(cruise>=0){
 let phase=Math.min(1,(t-cruise)/16),x=-67+phase*127,z=94-.37*x;
 let target=V(x*.27,7,2),v=V(x,14+6*Math.sin(phase*Math.PI),z+5).sub(target);
 let next=[target,Math.atan2(v.x,v.z),Math.asin(v.y/v.length()),v.length()];
 base=next;pose=next.map((v,j)=>j?mix(old[j],v,u):old[0].clone().lerp(v,u));
 if(phase===1)cruise=-1
 }
 let [q,a,h,d]=pose;
 cam.position.copy(q).addScaledVector(V(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)),d);
 cam.position.y+=Math.sin(u*Math.PI)*arc;cam.position.z+=Math.sin(u*Math.PI)*arc*.47
 if(departure>=0){
  const x=-((t*6.3+70)%160-80)
  q=V(x-.7,1,12.16);cam.position.set(x-6.3,2.53,13.19);offset=0
  if(t-departure>5.4){select(0)}
 }
 cam.lookAt(q);cam.updateMatrixWorld();cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=offset;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();if(n>=678)q=flight(cam,n,V)
 for(let j=1;j<6;j++){
 let p=V(...stages[j][2]).project(cam),el=$('#p'+j);
 el.style.display=cruise>=0||use||p.z>1||Math.abs(p.x)>.84||p.y>.61||p.y<-.64?'none':'block';el.style.left=50+50*p.x+'%';el.style.top='calc('+(50-50*p.y)+'% - 31px)'
 }
 trucks.forEach((o,i)=>{
 if(i<10){let dir=i%2?1:-1;o.rotation.y=dir>0?0:Math.PI;o.position.set(dir*((i*27+t*6.3+70)%160-80),0,[13,38,-11,-44,38][i%5]+dir*.84)}
 else if(i<14){o.rotation.y=-Math.PI/2;o.position.set([-5,0,5,24.9][i-10],0,i===13?(t*2.92+14)%84-44:i===10?35.3:26+Math.sin(i)*2)}
 });
 rot+=Math.max(0,t-last)*speed;last=t;fans.forEach((o,i)=>o.rotation.y=rot*(3.24+.17*i));
 clouds.forEach(({o,x,y,z,k,a})=>{let f=(k+t*(y<6?.144:.11))%1;o.position.set(x+(y<6?6:11)*f+Math.sin(a*23+f)*1.6,y+f*8,z+(a-.5)*3-f*2);o.scale.setScalar((y<6?3:.96)+f*7);o.material.opacity=Math.sin(f*Math.PI)**.67*(y<6?.044:.065)});
 flows.forEach(({o,id},j)=>o.visible=network||(id===3&&use===3&&mode>=0&&j===2+mode)||(id===1&&use===1));
 dusk=mix(src,dst,ease((now-shift)/(launch>=0?.89:1.34)));updateShift(t,dusk,!!use&&product<0);if(n>=1025&&n<1135)for(const {o} of clouds)o.material.opacity*=.045+.955*ease((cam.position.distanceTo(o.position)-11)/18);paint(now,dusk);
 $('#legend').textContent=cruise>=0?'跨海桥巡游　/　拖动接管视角':network?'进料  →  加热  →  分馏　　　蓝色支路 · 循环水':use===3&&mode>=0?['上部　/　石脑油','中部　/　煤油馏分','下部　/　柴油馏分'][mode]:'';
 
 let f=cl((now-hit)/.38);Object.assign($('#hit').style,{display:film&&f<1&&!params.has('clean')?'block':'none',width:100*scale*f+'px',height:100*scale*f+'px',opacity:1-f});
 show(t,a,h,d,use,mode,rot,speed,begin);detail.draw(t,mode,rot);teach(use,mode,t,cam,V);paintProducts(use,product,departure>=0);
 if(product===4){
  let p=V(3.58,1.83,1).project(cam),pin=$('#dest')
  pin.hidden=p.z>1||Math.abs(p.x)>.82||p.y<-.6||p.y>.66
  pin.style.left=(1+p.x)*50+'%';pin.style.top=(1-p.y)*50+'%'
  pin.textContent='常压渣油 · 送减压蒸馏'
 }arrange(use,mode,product,departure>=0,t);grade([cam.position,q],t,0,false,use?'cut':'home');comp.render(.033);return [use,log]
}
setup(stages);select(0);tick(0);window.tick=tick;window.routeCheck=()=>flows.map(x=>x.o.visible);window.sceneAudit=()=>[scene.children.filter(x=>x.name.startsWith('Process_')).length,r.domElement===document.querySelector('canvas'),cam.position.toArray(),trucks[0].position.toArray(),fans[0].rotation.y];window.ready=true;
if(params.has('clean'))$('#hud').style.display='none';
if(!film){let start=performance.now();r.setAnimationLoop(ms=>tick(Math.max(0,(ms-start)/1000)))}



if(params.has('clean'))window.preview=(g,j)=>{
 document.querySelectorAll('#hud,#cursor,#hit').forEach(o=>o.style.display='none');
 let bounds=new T.Box3();scene.children.forEach(o=>o.visible=o===root||o.isLight);scene.background=new T.Color(.81,.86,.88);
 for(let o of meshes){
 o.visible=g.split(' ').includes(o.userData.id);
 if(o.visible){bounds.expandByObject(o);o.material.opacity=1;o.material.transparent=false;o.material.depthWrite=true}
 }
 if(g==="Truck")bounds.setFromObject(trucks[0]);
 let p=bounds.getCenter(V()),size=bounds.getSize(V()),angle=[0,Math.PI/2,Math.PI/4][j],h=j===2?.42:.02;
 let dir=V(Math.sin(angle)*Math.cos(h),Math.sin(h),Math.cos(angle)*Math.cos(h));
 let f=j===2?27:8, dist=Math.max(.8,size.y*Math.cos(h)+(size.x*Math.sin(angle)+size.z*Math.cos(angle))*Math.sin(h),(size.x*Math.cos(angle)+size.z*Math.sin(angle))/cam.aspect)*.594/Math.tan(f*Math.PI/360)+size.length()*.31;
 cam.position.copy(p).addScaledVector(dir,dist);cam.lookAt(p);cam.fov=f;cam.near=.045;cam.far=6000;cam.updateProjectionMatrix();
 scene.fog=null;
 const plate=new T.Scene();plate.background=new T.Color(0xe7eced);plate.environment=scene.environment;plate.environmentIntensity=.62;
 for(let o of meshes)if(o.visible)plate.add(o.clone());
 if(g==="Truck")plate.add(trucks[0].clone());
 if(g==="Cool")for(let rotor of fans)plate.add(rotor.clone());
 let key=new T.DirectionalLight(0xffeacf,2.51);key.position.set(4,10,7);plate.add(key,new T.HemisphereLight(0xe0edff,0xc2b6aa,1.25));
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.06;r.render(plate,cam);
};


if(!film)import('./music9.js')


for(const bar of ['#phase','#lensbar'])$(bar).addEventListener('click',e=>{
 if(mode<0||use!==3||!e.target.closest('button'))return
 controls(3);fly(set(3),.8)
 $('article p').textContent=stages[3][1]
},true)







