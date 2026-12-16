import * as T from 'three'
export function shift(scene,clouds,trucks,meshes){
 let seed=517,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const c=document.createElement('canvas');c.width=c.height=192
 const ctx=c.getContext('2d')
 for(let i=0;i<650;i++){
  let a=rand()*6.28,d=Math.sqrt(rand())*60,x=96+d*Math.cos(a),y=96+d*Math.sin(a),r=6+rand()*29
  let g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'rgba(255,255,255,'+(.025+.14*rand())*(1-d/72)+')');g.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 const tex=new T.CanvasTexture(c)
 scene.updateMatrixWorld(true)
 const columns=[-21,20,31,43].map(x=>{
  const hit=new T.Raycaster(new T.Vector3(x,40,-34),new T.Vector3(0,-1,0)).intersectObjects(meshes,false)[0]
  return [x,hit?.point.y||0,-34]
 })
 console.log('Stack tops',JSON.stringify(columns))
 const sources=columns.filter(v=>v[1]>16)
 clouds.filter(v=>v.y>=6).forEach((v,j)=>{if(sources.length)[v.x,v.y,v.z]=sources[Math.floor(j/23)%sources.length]})
 clouds.forEach(({o})=>o.material.map=tex)
 const fleet=[]
 for(let i=0;i<10;i++){
  let o=trucks[1+i%6].clone();scene.add(o);trucks.push(o);fleet.push(o)
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const cx=canvas.getContext('2d'),g=cx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.4,'#fff6');g.addColorStop(1,'#fff0');cx.fillStyle=g;cx.fillRect(0,0,128,128)
 let map=new T.CanvasTexture(canvas)
 const lights=[]
 for(let [x,z] of [[-53,13],[16,13],[-25,38],[10,38],[40,38],[56,-11],[-68,-11],[-4,-44],[32,-44]]){
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffb267})
  const pool=new T.Mesh(new T.PlaneGeometry(12,5),mat)
  pool.position.set(x,.16,z);pool.rotation.x=-Math.PI/2;scene.add(pool);lights.push(mat)
 }
 return(t,b,near)=>{
  lights.forEach(m=>m.opacity=b*.19)
  fleet.forEach((o,i)=>{
   let dir=i%2?-1:1,z=[13,38,-11,-44,38][Math.floor(i/2)]
   o.position.set(dir*((t*6.3+70+[13,68,104,26,143,15,81,123,118,54][i])%160-80),0,z+dir*.84)
   o.rotation.y=dir<0?Math.PI:0
  })
  clouds.forEach(({o,x,y,z,k,a},i)=>{
   let cool=y<6, f=(k+t*(cool?.205:.166)*(1+.16*a))%1
   let r=(cool?2.65:1.45)+f*(cool?8:11),phase=a*22+t*.8
   o.position.set(x-(cool?12:16)*f*f+Math.sin(phase+f*4)*(.45+f*1.7),y+(cool?12:13)*f+Math.cos(phase)*f,z-4*f+(a-.5)*(1+f*5))
   o.scale.set(r*1.18,r,1)
   o.material.rotation=a*6.28+t*(a-.5)*.53
   o.material.opacity=Math.sin(Math.PI*f)**.82*(cool?.14:.19)*(near?.18:1)*(.75+.32*b)
   o.material.color.setRGB(1-.52*b-f*.12,1-.42*b-f*.11,1-.31*b-f*.08)
  })
 }
}
