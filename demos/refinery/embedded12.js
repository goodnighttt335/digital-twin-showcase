import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
const $=s=>document.querySelector(s),V=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=2*pi,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,t)=>a+(b-a)*t
export function lab(scene,cam,groups,trucks,fans,log,frame){
let seed=312;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const metal=(c,m=.72,a=.27)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:a,side:T.DoubleSide})
const steel=metal(0x7e97ac),dark=metal(0x283e51),bright=metal(0xe0f2ff,.89,.18),copper=metal(0xc67c39,.65),paint=metal(0xffaa15,.32),white=metal(0xe4edf1,.21),red=metal(0xbc3924,.3)
const glow=(c,o=1)=>new T.MeshBasicMaterial({color:c,transparent:o<1,opacity:o,depthWrite:o===1,side:T.DoubleSide,toneMapped:false})
const cyan=glow(0x8cffff),amber=glow(0xffbc42),glass=metal(0x75d6ff,.36,.1)
Object.assign(glass,{transparent:true,opacity:.12,depthWrite:false})
const all=[],clock={value:0}
let G,F,B,H,D,update,parts,mark
function group(p,n){let o=new T.Group();o.name=n;p.add(o);return o}
function obj(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
function box(p,m,x,y,z,w,h,d){return obj(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(p,m,x,y,z,rad,h,n=64,top=rad){return obj(p,new T.CylinderGeometry(top,rad,h,n),m,x,y,z)}
function ring(p,m,y,rad,w,start=0,len=tau){let o=obj(p,new T.TorusGeometry(rad,w,8,80,len),m,0,y,0);o.rotation.x=-pi/2;o.rotateZ(start);return o}
function tube(p,m,pts,w,n=48){let curve=new T.CatmullRomCurve3(pts.map(v=>V(...v)));return obj(p,new T.TubeGeometry(curve,pts.length>40?1100:n,w,20),m)}
function bolt(p,y,rad,n=28){for(let i=0;i<n;i++)cyl(p,bright,rad*Math.cos(i*tau/n),y,rad*Math.sin(i*tau/n),.046,.096,6)}
function pipe(p,pts,c,w=.1){
const m=new T.ShaderMaterial({uniforms:{time:clock,ink:{value:new T.Color(c)},fade:{value:1}},vertexShader:`varying vec2 v;varying vec3 N;void main(){v=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;varying vec3 N;uniform vec3 ink;uniform float time,fade;void main(){float u=fract(v.x*6.-time*2.47);float k=pow(.5-.5*cos(u*6.283),6.);vec3 col=ink*(.22+.69*abs(N.z))+.33*k+.54*pow(max(dot(normalize(N),vec3(.32,.75,.58)),0.),19.);gl_FragColor=vec4(mix(vec3(.12,.2,.25),col,fade),1.);}`})
m.userData.tint=c;let o=tube(p,m,pts,w,104);return m}
function shell(rad,h,base,m,levels){
for(let s of [-1,1]){
 let p=s>0?F:B,ang=s>0?-pi/2:pi/2
 obj(p,new T.CylinderGeometry(rad,rad,h,80,1,true,ang,pi),m,0,base+h/2)
 for(let y of levels){ring(p,steel,y,rad+.014,.046,s>0?pi:0,pi);ring(p,bright,y+.054,rad,.016,s>0?pi:0,pi)}
 for(let k of [-1,1])box(p,bright,k*rad,base+h/2,.04*s,.094,h,.08)
 for(let i=1;i<14;i++){let a=i*pi/14;box(p,dark,rad*Math.cos(a),base+h/2,s*rad*Math.sin(a),.022,h,.022)}
}
for(let a of [-1,1])box(B,cyan,a*(rad-.05),base+h/2,.01,.024,h,.025)
obj(D,new T.CylinderGeometry(rad+.01,rad+.01,h,72,1,true,-pi/2,pi),glass,0,base+h/2)
}
function pack(p){
let mats=new Map()
for(let o of [...p.children]){
 if(!o.isMesh||o.material.isShaderMaterial||o.userData.move)continue
 let a=mats.get(o.material)||[];mats.set(o.material,a);o.updateMatrix()
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);a.push(g);p.remove(o)
}
for(let [m,gs] of mats){let g=mergeGeometries(gs);obj(p,g,m);gs.forEach(g=>g.dispose())}
}
function start(id,name){
G=group(scene,name);G.visible=false;F=group(G,'Front shell');B=group(G,'Rear shell');H=group(G,'Lid');D=group(G,'Inspection glass')
parts=[];update=[];mark=[];all[id]={G,F,B,H,D,parts,update,mark,id}
}
function part(name,dy,dx=0){let p=group(G,name);parts.push([p,dy,dx]);return p}
function end(){for(let p of [G,F,B,H,D,...parts.map(v=>v[0])])pack(p)}
function dotCloud(p,count,m,fn){
 let o=new T.InstancedMesh(new T.SphereGeometry(1,7,5),m,count),v=new T.Object3D()
 o.userData.move=true;o.frustumCulled=false;p.add(o)
 let vals=Array.from({length:count},()=>[rand(),rand(),rand(),rand()])
 update.push((t,mode,rot)=>{
 if([88,38,52].includes(count)){o.visible=filter===0||(filter===1)===(count===88)}
 for(let i=0;i<count;i++){fn(v,vals[i],t,i,rot);v.updateMatrix();o.setMatrixAt(i,v.matrix)}o.instanceMatrix.needsUpdate=true})
}
function tag(label,x,y,z,yn,side=0,col='#a1faff',p=G){mark.push({label,pos:V(x,y,z),yn,side,col,p})}
function foot(rad,base){cyl(G,dark,0,base,0,rad+.12,.24,88);cyl(G,steel,0,base+.14,0,rad+.14,.08,88);bolt(G,base+.21,rad+.054,40)}
function guard(p,y,rad){
 for(let j of [0,.24,.49])ring(p,paint,y+j,rad,.024)
 for(let i=0;i<36;i++)cyl(p,paint,rad*Math.sin(i*pi/18),y+.25,rad*Math.cos(i*pi/18),.019,.52,6)
}
function flange(p,x,y,z,w=.22){
 for(let a of [-.055,.055])cyl(p,steel,x+a,y,z,w,.083,32).rotation.z=pi/2
 for(let j=0;j<8;j++)cyl(p,dark,x,y+w*.79*Math.sin(j*pi/4),z+w*.79*Math.cos(j*pi/4),.022,.24,6).rotation.z=pi/2
}
// Equilibrium stages, alternate downcomers and three independent offtakes.
start(3,'Atmospheric column')
{
let R=1.63;foot(R,-4.5);shell(R,8.25,-4.32,steel,[-4.2,-3.51,-2.3,-1.1,.1,1.3,2.5,3.7,3.91])
cyl(H,bright,0,4.13,0,R,.4,72,1.26);cyl(H,steel,0,4.38,0,1.26,.11,72,.61);ring(H,dark,3.96,R,.06);bolt(H,4,1.61)
cyl(G,metal(0x8c3609,.36,.22),0,-3.88,0,1.59,.78)
let colors=[0xff7319,0xff9129,0xffad31,0xffc451,0xffd972,0x33edff,0x77faff]
let shape=new T.Shape();shape.absarc(0,0,1.53,0,tau,false)
let holes=[]
for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){if(x*x+z*z>17)continue
 let h=new T.Path();h.absarc(x*.286,z*.286,.078,0,tau,true);shape.holes.push(h);holes.push([x*.286,z*.286])}
let geo=new T.ExtrudeGeometry(shape,{depth:.056,curveSegments:6,bevelEnabled:false})
for(let j=0;j<7;j++){
 let y=-2.98+j*1.035,s=j%2?1:-1,level=part('Sieve tray '+(j+1),(j-3)*.21)
 let tray=obj(level,geo,dark,0,y,0);tray.rotation.x=-pi/2
 ring(level,bright,y,1.545,.054)
 for(let [x,z] of holes){let ringlet=obj(level,new T.TorusGeometry(.079,.012,5,14),bright,x,y+.056,z);ringlet.rotation.x=pi/2}
 for(let i=0;i<16;i++){let a=pi*i/8;cyl(level,steel,1.44*Math.cos(a),y+.08,1.44*Math.sin(a),.036,.052,6)}
 let surface=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:clock,ink:{value:new T.Color(colors[j])},dir:{value:s}},vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float t,dir;uniform vec3 ink;void main(){vec2 p=v*vec2(8.,14.);float u=t*4.-dir*p.x;float f=sin(u+sin(1.35*p.y+t)+.6*sin(p.x+p.y+t*1.7))+.5*cos(.87*p.y+p.x+t*2.);float r=pow(max(.0,.5+.32*f),10.);gl_FragColor=vec4(ink*.9+r*.75,.28+.47*r);}`})
 obj(level,new T.CircleGeometry(1.51,80),surface,0,y+.23,0).rotation.x=-pi/2
 let liquid=metal(colors[j],.17,.14);Object.assign(liquid,{transparent:true,opacity:.33,depthWrite:false,emissive:new T.Color(colors[j]),emissiveIntensity:.17})
 cyl(level,liquid,0,y+.145,0,1.52,.168,72)
 ring(level,glow(colors[j],.88),y+.21,1.515,.023)
 box(level,glass,s*1.28,y-.32,0,.055,1.08,1.38);box(level,bright,s*1.28,y+.218,0,.08,.05,1.4)
 for(let dz of [-.53,.53])cyl(level,dark,s*1.34,y-.32,dz,.022,1.08,8)
 for(let lane of [-1,0,1]){
 let jet=obj(level,new T.ConeGeometry(.045,.157,9),glow(0x4eefff),lane*.573,y+.65,.573)
 let stream=obj(level,new T.ConeGeometry(.046,.165,9),glow(0xffba41),s*1.465,y-.36,lane*.27);stream.rotation.z=pi
 let arrow=obj(level,new T.ConeGeometry(.05,.198,9),glow(0xffde75),0,y+.295,lane*.52);arrow.rotation.z=-s*pi/2
 for(let o of [jet,stream,arrow])o.userData.move=true
 update.push(t=>{jet.position.y=y+.28+.68*((t*.88+lane*.33+1)%1);stream.position.y=y+.08-((t*.86+1+lane*.33)%1)*.85;arrow.position.x=s*2.41*(((t*.47+1+lane*.21)%1)-.5);jet.visible=filter!==2;stream.visible=arrow.visible=filter!==1})
 }
 dotCloud(level,88,glow(0x36f6ff,.93),(v,[a,b,c,d],t,i)=>{
 let f=(a+t*(.8+.32*d))%1,[x,z]=holes[i%holes.length];v.position.set(x+.044*Math.sin(t*5+d*21),y+.035+f*.975,z+.028*Math.cos(t*5+c*35));let q=(.012+c*.024)*(1-.48*f);v.scale.set(q,q*(1+f*2.9),q)})
 dotCloud(level,38,glow(colors[j]),(v,[a,b,c,d],t)=>{v.position.set(s*(1.37+c*.118),y+.22-((a+t*.86)%1)*1.02,(b-.5)*1.02);v.scale.set(.026,.12*d+.028,.029)})
 dotCloud(level,52,glow(0xfff6da,.72),(v,[a,b,c,d],t)=>{let k=(a+t*.47)%1;v.position.set((k-.5)*2.47*s,y+.232+.04*Math.sin(t*5+b*16),(b-.5)*1.63);v.scale.setScalar(.014+.018*d)})
}
let exits=[]
for(let [j,y,c] of [[0,4.45,0x5eeaff],[1,1.32,0xffc324],[2,-.75,0xff6c21]]){
 let pts=j===0?[[0,4.26,0],[0,4.8,0],[.25,5,0],[2.34,5,0],[2.54,4.8,0],[2.54,4,0],[2.8,3.76,0],[3.96,3.76,0]]:[[1.12,y,.51],[2.35,y,.51],[2.63,y-.25,.51],[2.63,y-.66,.51],[2.83,y-.87,.51],[4,y-.87,.51]]
 let m=pipe(G,pts,c,.129);exits.push(m);flange(G,3.46,j===0?3.76:y-.87,j===0?0:.51)
 if(j===0){cyl(G,steel,1.46,5,0,.318,1.12).rotation.z=pi/2;for(let i=0;i<9;i++)cyl(G,dark,.98+i*.12,5,0,.356,.039).rotation.z=pi/2}
}
update.push((t,m)=>exits.forEach((x,j)=>x.uniforms.fade.value=m<0||m===j?1:.06))
pipe(G,[[-3.73,-2.77,0],[-2.49,-2.77,0],[-2.2,-3.12,0],[-1.85,-3.27,0],[-.88,-3.27,0]],0xff9133,.154);flange(G,-2.93,-2.77,0,.265)
pipe(G,[[0,-4,0],[0,-4.69,0],[.22,-4.92,0],[3.24,-4.92,0]],0xa34116,.14)
tag('塔顶冷凝',1.41,5,0,.235);tag('蒸气 ↑ 穿孔',-.43,.72,1.03,.405);tag('液体 ↓ 降液管',-1.43,-1.41,.36,.61,0,'#ffcc6b');tag('气液进料',-2.76,-2.77,0,.695,0,'#ffb459')
tag('石脑油',3.93,3.76,0,.29,1);tag('煤油馏分',3.99,.45,.51,.48,1,'#ffd14c');tag('柴油馏分',3.99,-1.62,.51,.615,1,'#ff914b');tag('常压渣油',3.23,-4.92,0,.76,1,'#ffab69')
}
end()
start(2,'Fired heater')
{
foot(2.78,-3.93);shell(2.78,6.42,-3.73,copper,[-3.64,-3.3,-.45,2.35,2.64])
cyl(H,steel,0,3.13,0,2.79,.89,84,1.08);cyl(H,dark,0,3.91,0,1.08,.72);ring(H,bright,4.23,1.08,.086)
ring(H,steel,2.75,2.8,.08);guard(H,2.76,2.81)
for(let i=0;i<17;i++){let a=i*pi/16;box(B,copper,2.66*Math.cos(a),-.54,-2.66*Math.sin(a),.085,6.1,.085)}
const coil=part('Radiant coil',.22,-.31)
let pts=[[-4.7,2.19,.22],[-2.51,2.19,.22]]
for(let j=0;j<14;j++){
 let a=pi*j/13,x=-2.32*Math.cos(a),z=-2.32*Math.sin(a),s=j%2?-1:1
 pts.push([x,1.98*s,z],[x,.6*s,z],[x,-1.17*s,z],[x,-2.62*s,z])
 if(j<13)pts.push([-2.32*Math.cos(a+pi/26),-2.88*s,-2.32*Math.sin(a+pi/26)])
}
pts.push([2.67,2.81,.23],[4.72,2.81,.23])
let hot=pipe(coil,pts,0xffa131,.124)
hot.vertexShader=hot.vertexShader.replace('v=uv;','v=uv;v.x*=6.;')
for(let [x,y] of [[-3.25,2.19],[3.25,2.81]])flange(coil,x,y,.22,.28)
for(let i=0;i<14;i++)for(let y of [-1.27,1.35]){
 let a=pi*i/13;cyl(coil,dark,-2.32*Math.cos(a),y,-2.32*Math.sin(a),.187,.158,18)}
let burners=part('Fuel burners',-.58)
for(let i=-2;i<=2;i++){
 let x=.82*i,z=-.18+.65*Math.cos(i)
 cyl(burners,steel,x,-3.51,z,.32,.44);cyl(burners,dark,x,-3.22,z,.29,.21,36,.352);cyl(burners,amber,x,-3.104,z,.287,.025)
 for(let j=0;j<2;j++){
 let flame=new T.ShaderMaterial({uniforms:{t:clock,shift:{value:i+13*j}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;uniform float t,shift;
 float h(vec2 u){return fract(sin(dot(u,vec2(41.3,63.21)))*4187.9);}
 float n(vec2 u){vec2 f=fract(u);u=floor(u);f=f*f*(3.-2.*f);return mix(mix(h(u),h(u+vec2(1,0)),f.x),mix(h(u+vec2(0,1)),h(u+1.),f.x),f.y);}
 void main(){float y=p.y;vec2 u=vec2(p.x*6.+shift,y*7.-t*5.);float j=n(u)*.59+n(u*2.)*.27+n(u*4.)*.14;
 float edge=abs((p.x-.5)*2.+(j-.5)*(.4+y));float w=clamp((1.-edge*1.76-y*1.25+(j-.47)*1.44)*1.65,0.,1.);
 vec3 col=mix(vec3(1.,.12,.005),vec3(1.,.91,.46),w*w);col=mix(vec3(.12,.47,1.),col,smoothstep(.0,.105,y));gl_FragColor=vec4(col,w*smoothstep(0.,.05,y));}`})
 let o=obj(burners,new T.PlaneGeometry(1.39,5.22),flame,x,-.51,z);o.rotation.y=j?1.2:0
 }}
for(let x of [-1,1]){let l=new T.PointLight(0xff5108,5,7);l.position.set(x,-1.5,.6);G.add(l);update.push(t=>l.intensity=5+2*Math.sin(t*15+x))}
dotCloud(burners,156,glow(0xffbe5a,.75),(v,[a,b,c,d],t)=>{let f=(a+t*.42)%1;v.position.set((b-.5)*3.9+.17*Math.cos(f*13),f*5.4-3,c-.27);v.scale.set(.012,.035+d*.06,.012)})
tag('预热原油',-3.47,2.19,.22,.28);tag('管内 · 原油',-2.3,-.42,.03,.48,0,'#ffd686');tag('燃烧器',-1.59,-3.23,.18,.706)
tag('部分汽化',3.76,2.81,.23,.302,1,'#ffc463');tag('管外 · 炉火',.24,-1.69,.7,.617,1,'#ffae65')
}
end()
start(1,'Crude oil buffer tank')
{
foot(3.67,-2.55);shell(3.67,4.66,-2.37,white,[-2.23,-1.23,-.23,.77,1.77,2.21])
cyl(H,steel,0,2.4,0,3.71,.23,90,3.19);guard(H,2.45,3.45)
for(let i=0;i<32;i++){let a=tau*i/32;box(H,bright,1.56*Math.sin(a),2.536,1.56*Math.cos(a),.024,.033,3.11).rotation.y=a}
cyl(H,dark,0,2.67,0,.46,.27)
let pool=part('Crude inventory',0),oil=metal(0x562108,.24,.173);oil.emissive.setHex(0x361102)
let v=cyl(pool,oil,0,0,0,3.57,1,108)
v.userData.move=true;let float=part('Floating disc',.81);cyl(float,steel,0,0,0,3.45,.126,92);ring(float,paint,0,3.49,.086)
for(let x=-3;x<=3;x++)box(float,dark,x,.083,0,.04,.05,2*Math.sqrt(11.45-x*x))
for(let s of [-1,1]){pipe(G,[[s*(s<0?5.22:3.44),-1.79,0],[s*4.32,-1.79,0],[s*(s<0?3.44:5.22),-1.79,0]],0xf28d21,.176);flange(G,s*4.29,-1.79,0,.29)}
update.push(t=>{let h=2.45+.58*Math.sin(.91*t);v.scale.y=h;v.position.y=h/2-2.34;float.position.y+=h-2.32})
float.traverse(o=>{if(o.isMesh)o.receiveShadow=true});tag('内浮盘',-.5,.05,1,.314,0,'#a4faff',float);tag('原油液位',-2,-.31,2,.54,0,'#ffd492',float);tag('底部出口',4.41,-1.79,0,.69,1)
}
end()
start(4,'Induced draft cooling tower')
{
let fill=part('Packing',-.23),spray=part('Spray headers',.42),fan=part('Axial fan',1.11)
for(let s of [-1,1]){
 box(s>0?F:B,steel,0,-.11,s*2.5,6.55,5.32,.11)
 for(let i=0;i<14;i++)box(s>0?F:B,dark,0,i*.35-2.55,s*2.58,6.53,.041,.04)
 for(let z of [-2.46,2.46])box(G,steel,s*3.23,-.24,z,.17,6.65,.19)
 for(let i=0;i<18;i++)box(G,steel,s*3.24,i*.25-2.79,0,.14,.16,4.96).rotation.z=s*.32
}
box(D,glass,0,-.06,2.51,6.44,5.24,.13)
box(G,steel,0,-3.43,0,6.86,.38,5.47);box(G,metal(0x028aca,.28,.11),0,-3.2,0,6.47,.14,5.25)
for(let j=0;j<43;j++){let x=-3.07+j*.146;for(let y of [-.75,-.08])box(fill,j%2?steel:dark,x,y,0,.041,.75,4.74).rotation.z=y<-.2?-.29:.29}
for(let z of [-2,-1,0,1,2]){
 cyl(spray,bright,0,1.64,z,.11,6.46).rotation.z=pi/2
 for(let x=-3;x<3.1;x+=.75)cyl(spray,copper,x,1.48,z,.117,.19,12,.055)
}
for(let s of [-1,1])box(H,dark,s*2.96,2.64,0,.84,.21,5.28)
obj(H,new T.CylinderGeometry(2.24,2.44,.86,88,1,true),steel,0,3.13,0)
ring(H,bright,3.57,2.24,.069)
let rotor=group(fan,'Fan rotor');rotor.position.y=3.35;cyl(rotor,paint,0,0,0,.41,.38)
for(let i=0;i<8;i++){let a=i*pi/4;let o=box(rotor,white,1.18*Math.sin(a),0,1.18*Math.cos(a),.48,.092,1.81);o.rotation.order='YXZ';o.rotation.y=a;o.rotation.z=.29}
update.push((t,m,rot)=>rotor.rotation.y=rot*3.24)
dotCloud(spray,1300,glow(0x79dcff,.76),(v,[a,b,c,d],t,i)=>{let f=(a+t*.69)%1;v.position.set((i%9-4)*.75+(b-.5)*Math.min(1,f*5),1.4-4.59*f,(c-.5)*4.61);v.scale.set(.016,.032+d*.091,.016)})
dotCloud(G,150,glow(0xeaffff,.68),(v,[a,b,c,d],t,i,rot)=>{let f=(a+rot*.38)%1;v.position.set((b-.5)*(1.4+2*f),f*2.28+3.3,(c-.5)*2.35);v.scale.set(.013,.036+d*.114,.013)})
tag('风机抽风',0,3.54,0,.224,0,'#aafaff',fan);tag('喷淋布水',-1.58,1.4,2,.382,0,'#affaff',spray);tag('填料水膜',-1.9,-.57,2,.577,0,'#a1faff',fill);tag('集水池',1,-3.17,2,.75,1);tag('空气 ↑',1.12,4.34,0,.297,1)
}
end()
start(5,'Road tanker')
{
for(let p of [F,B]){let o=obj(p,new T.CylinderGeometry(1.76,1.76,8.64,84,1,true,p===F?-pi/2:pi/2,pi),bright);o.rotation.z=pi/2}
obj(D,new T.CylinderGeometry(1.76,1.76,8.64,80,1,true,-pi/2,pi),glass).rotation.z=pi/2
for(let s of [-1,1]){cyl(G,steel,4.37*s,0,0,1.77,.18).rotation.z=pi/2;flange(G,s*4.65,-1.13,0,.23)}
for(let i=-1;i<=1;i++){let x=i*2.81,p=part('Compartment '+i,0,i*.52)
 cyl(p,steel,x+1.385,0,0,1.7,.098).rotation.z=pi/2
 obj(p,new T.CylinderGeometry(1.66,1.66,2.67,64,1,false,pi,pi),metal(0xc5852c,.22,.18),x,0,0).rotation.z=pi/2
 box(p,metal(0xe19d39,.17,.14),x,.011,0,2.67,.034,3.29)
 cyl(H,dark,x,1.78,0,.46,.24);cyl(H,red,x,1.936,0,.51,.085)
 pipe(p,[[x,-1.48,0],[x,-2.05,0],[x,-2.22,.26],[x,-2.22,1.83]],0xffb640,.104)
}

for(let x of [])for(let s of [-1,1]){cyl(G,dark,x,-2.76,s*1.46,.66,.46).rotation.x=pi/2;cyl(G,steel,x,-2.76,s*1.73,.36,.14).rotation.x=pi/2}
tag('独立人孔',-2.8,1.91,0,.31,0,'#baffff',H);tag('分仓隔板',1.38,.43,.44,.42,1);tag('底部接口',0,-2.22,1.79,.694,1,'#ffd475')
}
end()
// Locations use the same metre-scale axes and origin as the exported campus.
const anchors=[null,[-33,3.18,-4,1.11,1.15,1.11],[-10,4.08,4.3,.707,.939,.707],[0,12.55,1,1.105,2.18,1.105],[39,2.49,30,.93,.661,1.14],[-5,.99,34.76,.338,.293,.293]]
for(let a of all.slice(1)){
 let [x,y,z,w,h,d]=anchors[a.id];a.G.position.set(x,y,z);a.G.scale.set(w,h,d)
 a.G.name='Process_'+a.id;a.F.visible=a.B.visible=a.D.visible=false
 a.H.visible=a.id===5
 if(a.id===5)a.G.rotation.y=-pi/2
 const size=[0,4.46,3.33,2.06,4.02,4.88][a.id]
 const scanMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock,level:{value:0},amount:{value:0}},vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 st;uniform float clock,level,amount;
 void main(){float y=abs(st.y-level);float ticks=step(.57,fract(st.x*124.));float grid=step(.969,fract(st.y*48.))*.13+step(.984,fract(st.x*48.))*.055;
 float ring=exp(-y*190.)*1.55+exp(-y*24.)*.32+exp(-abs(y-.023)*320.)*ticks;
 float k=.5+.5*sin(24.*st.x+clock*1.5);float edge=pow(k,14.)*.41*(step(st.y,.028)+step(.972,st.y));
 gl_FragColor=vec4(vec3(.13,.89,1.)*(grid+ring+edge),amount);}`})
 const height=[0,5.4,8.41,9.54,7.47,4.1][a.id]
 a.scan=obj(a.G,new T.CylinderGeometry(size,size,height,104,1,true),scanMat)
 a.scan.renderOrder=8
 let g=group(a.G,'Hologram base')
 a.halo=g;g.position.y=-height*.46
 for(let [mul,wide,start,len] of [[1.08,.013,0,tau],[1.16,.019,.16,1.64],[1.16,.019,3.3,1.64],[1.25,.011,2.1,.78],[1.25,.011,5.2,.78]])ring(g,glow(0x7effff,.79),0,size*mul,wide,start,len)
 let tickMat=glow(0x96ffff,.74);for(let j=0;j<72;j++){
 let z=j*tau/72,mul=size*1.117
 box(g,tickMat,mul*Math.cos(z),0,mul*Math.sin(z),j%6?.046:.146,.013,.017).rotation.y=-z}
 pack(g)
 a.shell=[]
 for(let [name,arr] of Object.entries(groups))if(name.startsWith('Live'+a.id))for(let o of arr){
  let side=name.endsWith('Left')?-1:name.endsWith('Right')?1:0
  a.shell.push([o,side])
 }
 if(a.id===5)for(let o of trucks[10].children.slice(3,8))a.shell.push([o,0])
 a.G.traverse(o=>{if(o.isLight){o.intensity=0;return}if(o.material?.isMeshStandardMaterial&&!o.material.userData.tint8){
  let m=o.material;m.userData.tint8=true;m.emissive.add(m.color.clone().multiplyScalar(.14));m.roughness=Math.max(.24,m.roughness)
 }})
 a.cut=0;a.split=0;a.changed=0;a.from=[0,0];a.goal=[0,0];a.delay=0
}
function aim(a,k,t,delay=0){
 a.from=[a.cut,a.split];a.goal=views[k];a.changed=t;a.delay=delay
}
let filter=0,unit=0,opened=-10,now=0,view=1,at=-10,prev=[1,0,0],state=[1,0,0],drag=null,yaw=0,pitch=0,zoom=1,w=0,h=0
const views=[[0,0,0],[1,0,0],[1,1,0],[1,0,1]]
function choose(k,initial=false){
 view=k;at=now;aim(all[unit],k,now,initial?.61:0)
 if(!initial)frame(k)
 document.querySelectorAll('#lensbar button').forEach((o,j)=>o.classList.toggle('on',k===j))
}
function open(i,t){
 if(unit&&i!==unit)aim(all[unit],0,t)
 unit=i;now=t;filter=0;opened=t
 $('#phase').hidden=i!==3;document.querySelectorAll('#phase button').forEach((o,j)=>o.classList.toggle('on',j===0))
 $('#lensbar').hidden=!i;$('#notes').innerHTML='';document.body.classList.toggle('inspecting',!!i)
 if(i)choose(1,true)
}
document.querySelectorAll('#lensbar button').forEach((o,j)=>o.onclick=()=>{choose(j);log.push([now,'section',j])})
document.querySelectorAll('#phase button').forEach((o,j)=>o.onclick=()=>{
 filter=j;log.push([now,'phase',j])
 document.querySelectorAll('#phase button').forEach((a,k)=>a.classList.toggle('on',k===j))
 $('article p').textContent=['塔顶凉，塔底热。气液反复接触，轻组分更易升到塔顶。','蒸气穿过筛孔，在液层中鼓泡。轻组分更易进入气相。','液体越过溢流堰，沿降液管流到下层。重组分更易留在液相。'][j]
})
function draw(t,m,rot){
 now=t;clock.value=t
 for(let a of all.slice(1)){
  let u=ease((t-a.changed-a.delay)/.69)
  a.cut=mix(a.from[0],a.goal[0],u);a.split=mix(a.from[1],a.goal[1],u)
  let {id,G,H,cut,split}=a
  G.visible=cut>.01
  for(let [o,dir] of a.shell){
   let translucent=cut>.001
   if(o.material.transparent!==translucent){o.material.transparent=translucent;o.material.needsUpdate=true}
   o.material.depthWrite=!translucent;o.castShadow=!translucent
   let hand=/gold|brass|coral/.test(o.name)
   o.material.opacity=1-cut+cut*(dir===0?(id===5?.105:id===2?.12:.64):(hand?.155:.046)+split*(id===4?.065:id===2?.18:hand?.48:.38))
   o.renderOrder=dir?4:1
   if(id!==5)o.position.set(split*dir*[0,1.8,2.19,2.46,1.48][id],split*(dir?.47:0),dir?split*.24:0)
   else o.position.y=.99+split*.83
  }
  if(id===4)fans[3].visible=cut<.14
  if(!G.visible)continue
  let sweep=cl((t-a.changed-a.delay)/1.09)
  a.scan.material.uniforms.level.value=sweep*1.28-.14
  a.scan.material.uniforms.amount.value=cut*(.36+.89*Math.sin(pi*sweep))
  a.halo.rotation.y=.31*t; a.halo.visible=cut>.5
  for(let [p,dy,dx] of a.parts)p.position.set(dx*split,dy*split*(id===3?.56:1),0)
  for(let fn of a.update)fn(t,id===unit?m:-1,rot)
  if(id===5)H.position.y=split*3.4
  G.updateMatrixWorld(true)
 }
 if(!unit)return
 let {G,mark,id,cut,split}=all[unit],macro=view===3?1:0,u=ease((t-opened-.92)/.36),w=innerWidth,h=innerHeight
 let sc=Math.min(w/1440,h/1080),W=w/sc,Y=h/sc
 let notes=mark
 if(macro>.38&&id===3)notes=[['蒸气穿孔',-.43,.66,.74,.324,0,'#adffff'],['降液通道',-1.39,-1.27,.39,.675,0,'#ffcc66'],['液体横流',.43,.35,.95,.417,1,'#ffcc66'],['筛孔塔盘',.92,.14,.78,.582,1,'#bcfaff']].map(([label,x,y,z,yn,side,col])=>({label,pos:V(x,y,z),yn,side,col,p:G}))
 let svg=''
 if(cut>.58)for(let [j,b] of notes.entries()){
  let p=b.p.localToWorld(b.pos.clone()).project(cam),x=(p.x*.5+.5)*W,y=(.5-p.y*.5)*Y
  if(id===3&&!macro&&[1,2].includes(j)&&!split)continue; if(x<32||x>W-457||y<146||y>Y-150)continue
  let yy=b.yn*Y,L=b.label.length*22+25,xx=b.side?W-505-L:.043*W,edge=b.side?xx:xx+L,c=b.col
  if(id===3&&macro>.4&&((filter===1&&(j===1||j===2))||(filter===2&&j===0)))continue; if(id===3&&macro<.4&&j>=4&&j<7&&m>=0&&m!==j-4)c='#8096a9'
  svg+='<g><path d="M'+x+' '+y+'L'+(edge+(b.side?-28:28))+' '+yy+'H'+edge+'" fill="none" stroke="'+c+'" stroke-width="1.65"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="'+c+'" stroke="#0b334c" stroke-width="2"/><rect x="'+xx+'" y="'+(yy-21)+'" width="'+L+'" height="42" fill="#031b30ed"/><path d="M'+xx+' '+(yy+21)+'h'+L+'" stroke="'+c+'" stroke-width="2"/><text x="'+(xx+L/2)+'" y="'+(yy+8)+'" fill="'+c+'" font-weight="bold" text-anchor="middle" font-size="22">'+b.label+'</text></g>'
 }
 $('#notes').innerHTML=svg;$('#notes').style.opacity=u
}
window.audit8=()=>all.slice(1).map(a=>[a.G.name,a.G.position.toArray(),a.cut,a.split,a.shell.length,a.G.visible,a.G.parent===scene])
return {open,draw}
}
