import {N} from './night12.js';
import * as T from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
// Panoramic reflection probe, lit from a low afternoon sky. Only original plant geometry is captured.
export function finish(r,scene,cam,ao,comp,pm,meshes,floor,film){
 let s=135;const data=new Uint8Array(512*512);
 for(let i=0;i<data.length;i++){s=(s*16807)%2147483647;data[i]=s%256}
 const noise=new T.DataTexture(data,512,512,T.RedFormat);noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
 const dome=new T.Mesh(new T.SphereGeometry(540,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:N,tex:{value:noise}},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 v;uniform sampler2D tex;uniform float night;
 void main(){vec3 d=normalize(v);float h=max(0.,d.y);vec2 a=d.xz/(h+.135);
 float cloud=texture2D(tex,a*.006).x*.55+texture2D(tex,a*.015).x*.25+texture2D(tex,a*.054).x*.15+texture2D(tex,a*.15).x*.05;
 vec3 sky=mix(vec3(.97,1.04,1.21),vec3(.21,.44,.74),pow(h,.45));sky+=vec3(1.,.96,.86)*smoothstep(.39,.76,cloud)*.61;
 float sun=max(0.,dot(d,normalize(vec3(-24.,17.,-18.))));sky+=vec3(1.,.68,.34)*(1.34*pow(sun,9.)+7.*pow(sun,112.)+280.*pow(sun,2100.));
 vec3 twilight=mix(vec3(.29,.113,.062),vec3(.014,.089,.25),smoothstep(.0,.092,h));
 twilight=mix(twilight,vec3(.002,.009,.053),smoothstep(.09,.36,h));twilight*=.83+cloud*.36;
 gl_FragColor=vec4(mix(sky,twilight,night),1.);}`}));
 scene.add(dome);
 for(let o of [...meshes,floor]){
 let k=o.material.name,metal=['tin','inox','zinc','brass'].includes(k),concrete=o===floor||['asphalt','sand','con'].includes(k);
 let m=o.material;
 if(metal){m.roughness=k==='inox'?.25:.33;m.metalness=.86;m.color.multiplyScalar(.82)}
 if(k==='gold'){m.color.set(0xffac0b);m.metalness=.45}
 if(k==='ice'||k==='cream'){m.color.multiplyScalar(.88);m.roughness=.56}
 if(k==='wood')m.color.set(0x914524);
 if(k==='asphalt')m.color.set(0x414950);
 if(k==='con')m.color.set(0x999792);
 if(o===floor){m.color.set(0x8b979f);m.metalness=.19;m.roughness=.63}
 const cat=(metal?'steel':concrete?'paving':'paint')+(o===floor?'far':'');
 m.customProgramCacheKey=()=>cat+o.userData.id+k;
 m.onBeforeCompile=sh=>{
  sh.uniforms.night=N;sh.uniforms.grit={value:noise};
  sh.vertexShader='varying vec3 loc;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 loc;uniform sampler2D grit;uniform float night;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uvG=vec2(loc.x+.47*loc.z,loc.y+.64*loc.z);
   vec2 uvL=vec2(loc.x-.83*loc.z,loc.y-.07*loc.x);
   float patina=texture2D(grit,uvG*.008).r*.37+texture2D(grit,uvG*.029).r*.25+texture2D(grit,uvG*.095).r*.2+texture2D(grit,uvG*.39).r*.18;
   float brush=texture2D(grit,uvL*vec2(.038,1.78)).r-.5;
   float streak=texture2D(grit,uvL*vec2(.28,.0045)).r-.5;
   float micro=texture2D(grit,uvG*1.4).r-.5;
   diffuseColor.rgb*=clamp(.93+(patina-.5)*${concrete?'1.24':'.66'}+streak*${metal?'.21':'.12'}+brush*.12+micro*.14,.45,1.22);
   diffuseColor.rgb*=mix(.61,1.,smoothstep(.09,.96,loc.y));
   ${o===floor?'diffuseColor.rgb*=1.65;':''}
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+(patina-.48)*.36+brush*.13+micro*.08,.14,.87);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+vec3(streak,brush,micro)*${metal?'.035':'.019'});`)
  if(o!==floor)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
  float band=pow(.5+.5*cos(2.094395*loc.y),6.);
  float spots=pow(.5+.5*sin(loc.x*2.1+loc.z*1.11),3.);
  float lit=.061+band*.84+spots*.38;
  vec3 work=mix(vec3(.44,.76,1.),vec3(1.,.69,.36),.56+.42*sin(loc.z*.68+loc.x*.25));
  ${o.userData.id==='Road'?'lit=.013+.25*pow(.5+.5*cos(loc.x*.898+3.55),4.)*pow(.5+.5*cos(loc.z*.255+2.81),12.);':''}
  ${o.userData.id==='Bridge'?'lit=.029+.25*pow(.5+.5*cos(loc.x*.72),2.);work=vec3(1.,.43,.11);':''}
  ${k==='glass'?'lit=2.4;':''}
  outgoingLight+=night*(diffuseColor.rgb+.08)*work*lit;
  #include <opaque_fragment>`);
  if(o===floor)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,vec3(1.08,1.11,1.15),smoothstep(41.,132.,length(loc)));\n#include <opaque_fragment>');
 };
 }
 let cube=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType}),probe=new T.CubeCamera(.15,180,cube);
 scene.environmentIntensity=.45;
 for(let h of [2.6,9]){
  probe.position.set(-1.3,h,2.28);probe.update(r,scene);
  let reflection=pm.fromCubemap(cube.texture).texture;
  for(let m of meshes){
   let high=['Column','Shell','Trays','Strippers','Heater'].includes(m.userData.id);
   if(high===(h>5)&&m.material.metalness>.3){m.material.envMap=reflection;m.material.envMapIntensity=.61;m.material.needsUpdate=true}
  }
 }
 cube.dispose();
 const safe=new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 uv8;void main(){uv8=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 uv8;uniform sampler2D tDiffuse;void main(){vec3 c=texture2D(tDiffuse,uv8).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(.08,.11,.15);gl_FragColor=vec4(clamp(c,0.,24.),1.);}'})
 comp.addPass(safe)
 let bloom=new UnrealBloomPass(new T.Vector2(1024,768),.048,.28,1.28);comp.addPass(bloom);
 const lens=new ShaderPass({uniforms:{tDiffuse:{value:null},depth:{value:ao.beautyRenderTarget.depthTexture},focus:{value:34},blur:{value:1},phase:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 vUv;uniform sampler2D tDiffuse,depth;uniform float blur,focus,phase;
 float dist(vec2 p){return 91./(650.-texture2D(depth,p).x*649.86);}
 vec3 filmic(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
 vec2 p=vUv;float z=dist(p);float coc=smoothstep(.125,.63,abs(z-focus)/max(z,focus))*blur;
 vec3 c=texture2D(tDiffuse,p).rgb;
 if(coc>.02){
  vec3 total=c;float w=1.;
  for(int i=1;i<=16;i++){
   float a=float(i)*2.39996;
   vec2 q=p+vec2(.75*cos(a),sin(a))*sqrt(float(i)/16.)*coc* .0027;
   float wt=smoothstep(.0,.16,abs(dist(q)-focus)/focus);
   total+=texture2D(tDiffuse,q).rgb*wt;w+=wt;
  }
  c=total/w;
 }
 float vignette=1.-.39*dot(p-.5,p-.5);
 c*=vignette;
 c+=vec3(.031,.017,.003)*pow(max(0.,1.-length(p-vec2(.1,1.02))),3.);
 c=filmic(c*.68);
 c=pow(c,vec3(.45455));
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,1.04);c=(c-.47)*1.095+.46;
 c+=vec3(-.024,.006,.023)*(1.-l)+vec3(.025,.013,-.02)*l;
 c+=.016*(fract(sin(dot(gl_FragCoord.xy+phase,vec2(12.9898,78.233)))*43758.5453)-.5);
 gl_FragColor=vec4(c,1.);}`});
 comp.addPass(lens);
 return (pose,t,tube,travel,state)=>{
  bloom.strength=state==='cut'?.032+.092*N.value:.048+.225*N.value;bloom.threshold=1.28-.57*N.value;dome.position.copy(cam.position);let u=lens.uniforms;u.depth.value=ao.beautyRenderTarget.depthTexture;u.phase.value=Math.floor(t*30)%64;u.focus.value=cam.position.distanceTo(pose[1])*(state==='home'||state==='split'?.985:1);
  u.blur.value=tube>0?0:travel?.7:state==='cut'?.47:.39
 };
}


