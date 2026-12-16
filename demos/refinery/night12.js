import {coast,touring} from './coast9.js'
import * as T from 'three';
export const N={value:1};
export async function illuminate(scene,r,sun,rim,meshes,trucks,clouds){
 const orbit=await (await fetch('orbit8.json')).json(),lit=[],rgb=[],S=[],v=new T.Vector3(),white=0xffe3b0,blue=0xb1e6ff;
 let seed=57;const rand=()=>((seed=16807*seed%2147483647)/2147483647);
 function lamp(x,y,z,c=white,s=.5){lit.push(x,y,z);rgb.push(...new T.Color(c).toArray());S.push(s)}
 for(const [x,z,rad,h] of orbit){
  for(let y=h;y>2;y-=3){
   for(let i=0;i<12;i++){let a=i*6.283/12;lamp(x+(rad+.41)*Math.sin(a),y+.38,z+(rad+.41)*Math.cos(a),i%4===0?blue:white,.35+rand()*.39)}
  }
  lamp(x,h+rad*.51,z,0xff2212,.87);
 }
 for(let x of [-21,-13,-5,4,12,20,31,40])for(let z of [-34,-17,-7]){
  if(z===-7&&[-5,-13].includes(x))continue;
  for(let y=2;y<=6;y+=2)for(let j=-3;j<=3;j+=1.5)for(let b of [-1,1])lamp(x+j,y+.39,z+1.52*b,rand()<.3?blue:white,.48)
 }
 for(let x of [-70,-59,-44,-33,58,70])for(let z of [-36,-22,-4,6,20,31]){
  if(x>0&&z>10)continue;
  for(let j=0;j<8;j++){let a=j*Math.PI/4;lamp(x+Math.cos(a)*(z<0?4.16:3.54),z<0?6.34:5.19,z+Math.sin(a)*(z<0?4.16:3.54),0xffebae,.54)}
 }
 for(let z of [9,-14,17,-39])for(let x=-50;x<=50;x+=1.94)for(let s of [-1,1])lamp(x,4.46,z+1.33*s,s<0?blue:0xffc879,.44);
 for(let z of [-44,-11,13,38])for(let x=-74;x<76;x+=7)lamp(x,3.71,z+1.3,0xffac4a,.92);
 for(let x of [31,39,46])for(let z of [22,30])for(let i=0;i<8;i++)lamp(x+Math.sin(i*.785)*2.61,5.1,z+Math.cos(i*.785)*2.61,blue,.45)
 for(let z of [-76,51,-45])for(let x=-81;x<81;x+=2.7)if(z!==-76||x>-56&&x<-11)lamp(x,.31,z,white,.57)
 for(let z=-74;z<-45;z+=2)lamp(-32,1.24,z,0xffac4a,.5)
 for(let i=0;i<1600;i++)lamp(rand()*540-270,rand()**4*4-1,-131-rand()*4,rand()<.3?blue:0xffb668,.34+rand()*.87)
 const bridge=(i,t,lane)=>{
 let x=290*t-145,a=-1.364-3.703*t;
 if(i===2)return [-42+(19.98+lane)*Math.cos(a),4.8+3.5*t,87.93+(19.98+lane)*Math.sin(a),-a+Math.PI/2];
 return [x,i?8.3:4.8,(i?94-.37*x:77+.21*x)+lane,i?.354:-.207]
 };
 for(let i=0;i<3;i++){let count=i===2?69:100;for(let j=0;j<count;j++)for(let side of [-1,1]){
  let [x,y,z]=bridge(i,(j+.5)/count,(i===2?1.29:2.65)*side);
  lamp(x,y+.24,z,0xff902d,.39);
  if(j%3===0&&side===1)lamp(x,y+2.51,z,0xffd492,.75)
 }}
 coast(scene,lamp,rand);const moving=lit.length/3,cars=[];
 for(let i=0;i<70;i++){
 let o=new T.Group();scene.add(o);let id=i<32?0:i<64?1:2;
 let body=new T.Mesh(new T.BoxGeometry(2.14,.49,.91),new T.MeshStandardMaterial({color:[0x9faabe,0xe8e7e1,0x32465a,0xa53017][i%4]}));body.position.y=.39;o.add(body);
 let cab=new T.Mesh(new T.BoxGeometry(1.12,.32,.82),new T.MeshStandardMaterial({color:0x233443}));cab.position.y=.74;o.add(cab);touring(o,body,cab);cars.push(o)
 }
 const glowMat=new T.MeshBasicMaterial({color:new T.Color(1.35,.31,.036),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
 const lineMat=new T.MeshBasicMaterial({color:new T.Color(1.4,.06,.012),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
 const beamCanvas=document.createElement('canvas');beamCanvas.width=128;beamCanvas.height=64;let bc=beamCanvas.getContext('2d');for(let k=0;k<128;k++){let u=k/128;bc.fillStyle='rgba(255,255,255,'+(1-u)**1.4+')';bc.fillRect(k,31*u*-1+26,1,12+54*u)}glowMat.map=new T.CanvasTexture(beamCanvas);glowMat.color.setRGB(1,.75,.46);
 for(let car of [...cars,...trucks]){
 let big=trucks.includes(car),m=big?2.18:1.09;
 for(let side of [-1,1]){
 let tail=new T.Mesh(new T.BoxGeometry(big?1.45:.87,.034,.043),lineMat);tail.position.set(-m-(big?.72:.41),.44,side*.36);car.add(tail);
 let pool=new T.Mesh(new T.PlaneGeometry(4.36,1.29),glowMat);pool.rotation.x=-Math.PI/2;pool.position.set(m+2.16,.07,0);if(side===1)car.add(pool)
 }}
 const fleet=[...cars,...trucks];for(let o of fleet)for(let d of [-1,1])for(let l of [-1,1])lamp(0,0,0,d===1?0xf4ffff:0xff1805,d===1?.71:.58);
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(lit,3);geo.setAttribute('position',pos);geo.setAttribute('tint',new T.Float32BufferAttribute(rgb,3));geo.setAttribute('size',new T.Float32BufferAttribute(S,1));
 let res={value:1};
 const shader=new T.ShaderMaterial({uniforms:{night:N,res},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec3 tint;attribute float size;uniform float res;varying vec3 col;varying float fade;void main(){vec4 p=modelViewMatrix*vec4(position,1.);col=tint;float s=size*res/max(.5,-p.z);gl_PointSize=clamp(s*3.5,4.,106.);fade=min(1.,s*.63)*mix(.19,1.,smoothstep(22.,112.,-p.z));gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform float night;varying vec3 col;varying float fade;void main(){
 vec2 p=gl_PointCoord-.5;float d=length(p);float a=exp(-d*d*510.)*7.+exp(-d*15.)*.76+exp(-abs(p.y)*150.-abs(p.x)*13.)*.45;
 gl_FragColor=vec4(col*a*fade*night,1.);}`});
 let lights=new T.Points(geo,shader);lights.frustumCulled=false;lights.renderOrder=15;scene.add(lights);
 const hemi=scene.children.find(x=>x.isHemisphereLight),day=new T.Color(0xbac8d1),night=new T.Color(0x06112a);
 return (t,b)=>{
 glowMat.opacity=b*.23;lineMat.opacity=b*.74;N.value=b;res.value=r.domElement.height;sun.intensity=4.15*(1-b)+.024*b;rim.intensity=.25*(1-b)+.081*b;hemi.intensity=.29*(1-b)+.046*b;
 scene.fog.color.copy(day).lerp(night,b);scene.environmentIntensity=.45*(1-b)+.017*b;
 for(let o of meshes)if(o.material.envMap)o.material.envMapIntensity=.61*(1-b)+.024*b;
 
 cars.forEach((o,i)=>{
 let dir=i%2?1:-1,id=i<32?0:i<64?1:2;
 let f=id===2?(i/6+t*.108)%1:(Math.floor(i/2)/16+dir*t*.033+id*.015+1)%1;
 let [x,y,z,a]=bridge(id,f,dir*(id===2?.61:1.25));
 o.position.set(x,y+.09,z);o.rotation.y=a+(dir===1?0:Math.PI)
 });
 let idx=moving;for(let [i,o] of fleet.entries()){
 o.updateMatrixWorld();for(let d of [-1,1])for(let l of [-1,1]){
  v.set(d*(i<70?1.09:2.17),.48,l*.34).applyMatrix4(o.matrixWorld);pos.setXYZ(idx++,v.x,v.y,v.z)
 }}
 pos.needsUpdate=true
 }
}

