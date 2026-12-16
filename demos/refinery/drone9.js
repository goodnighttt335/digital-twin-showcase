// Frame numbers relative to the soundtrack. Flight initiated on the night cue.
export function flight(cam,n,V){
 let pos,to,bank=0,lens=42
 const t=(a,b)=>Math.min(1,Math.max(0,(n-a)/(b-a))),pi=Math.PI
 if(n<789){
  let u=t(678,789),x=-53+41*u,z=94-.37*x,k=u*u
  pos=[x,13+14*k,z+1+5*k];to=[x+28-8*k,7.2+2*u,z-16-56*k];bank=-.075*Math.sin(pi*u);lens=53-10*u
 }else if(n<914){
  let u=t(789,914),a=-.82+1.46*u
  pos=[38*Math.sin(a),19+10*u,38*Math.cos(a)];to=[0,13.8,1];bank=.052*Math.sin(pi*u);lens=46
 }else if(n<1025){
  let u=t(914,1025),x=-46+52*u,z=9-19*u,a=-.52+.65*u
  pos=[x,54+16*u,z];to=[x-1,0,z-5];bank=a;lens=49
 }else if(n<1135){
  let u=t(1025,1135)
  pos=[54-25*u,21.6+13*u,-30-20*u];to=[-3,12,0];bank=-.048*(1-u);lens=32+4*u
 }else{
  let u=t(1135,1364),k=1-(1-u)**2.25,a=.51-.68*k,r=65+83*k
  pos=[r*Math.sin(a),28+76*k,r*Math.cos(a)];to=[0,6,2+18*k];lens=39+6*k
 }
 cam.position.set(...pos);cam.fov=lens;let target=V(...to)
 cam.lookAt(target);cam.rotateZ(bank);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 return target
}


