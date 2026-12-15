export const XS=[-44,-22,0,22,44],ZS=[-13,-3,14,32];
export const SAFETY_DISTANCE=4.3,TURN_RADIUS=4.8;
export const nodes=ZS.flatMap((z,j)=>XS.map((x,i)=>({id:j*5+i,x,z,links:[]})));
for(const n of nodes){const row=Math.floor(n.id/5),col=n.id%5,h=row%2?-1:1,v=col===0||col===2?-1:1;if(col+h>=0&&col+h<5)n.links.push(n.id+h);if(row+v>=0&&row+v<4)n.links.push(n.id+5*v);}
export const blockedEdge=(a,b)=>a===12&&b===13;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),key=(a,b)=>a+'>'+b;
export function route(start,end,blocked=false,closed=new Set()){
 const open=new Set([start]),g=new Map([[start,0]]),prev=new Map();
 while(open.size){const a=[...open].sort((a,b)=>(g.get(a)+distance(nodes[a],nodes[end]))-(g.get(b)+distance(nodes[b],nodes[end])))[0];if(a===end){const path=[a];let p=a;while(prev.has(p)){p=prev.get(p);path.unshift(p);}return path;}open.delete(a);for(const b of nodes[a].links){if((blocked&&blockedEdge(a,b))||closed.has(key(a,b)))continue;const cost=g.get(a)+distance(nodes[a],nodes[b]);if(cost<(g.get(b)??Infinity)){g.set(b,cost);prev.set(b,a);open.add(b);}}}return[];
}
function toward(a,b,d){const length=distance(a,b);return{x:a.x+(b.x-a.x)*d/length,z:a.z+(b.z-a.z)*d/length};}
function curve(a,b,c,t){const u=1-t;return{x:u*u*a.x+2*u*t*b.x+t*t*c.x,z:u*u*a.z+2*u*t*b.z+t*t*c.z};}
export class PortSimulation{
 constructor(){this.reset();}
 reset(){this.time=0;this.running=true;this.speed=1;this.emergency=false;this.blocked=false;this.completed=0;this.events=[];this.vehicles=[];this.locks=new Map();this.tick=0;this.safetyStops=0;this.closed=new Set();
  const candidates=[];for(const a of nodes)for(const b of a.links){const length=distance(a,nodes[b]);for(let p=4.9;p<length-3;p+=7.2)candidates.push({a:a.id,b,p,length});}
  // Place only geometrically valid starts; empty capacity is preferable to overlapping spawns.
  candidates.sort((a,b)=>((a.a*17+a.b*31)%97)-((b.a*17+b.b*31)%97));for(const c of candidates){const pos=toward(nodes[c.a],nodes[c.b],c.p);if(this.vehicles.some(v=>distance(pos,v)<SAFETY_DISTANCE+.1))continue;const id=this.vehicles.length;this.vehicles.push({id,from:c.a,to:c.b,progress:c.p,x:pos.x,z:pos.z,angle:Math.atan2(nodes[c.a].z-nodes[c.b].z,nodes[c.b].x-nodes[c.a].x),goal:(c.b+7+id%3)%20,path:[],wait:0,speed:2.6,velocity:0,waiting:false,waitReason:'',completed:0,loaded:id%3!==0,distance:0,mode:'line',failed:false,serviced:false,stalled:0});if(this.vehicles.length===12)break;}
  if(this.vehicles.length!==12)throw Error('Insufficient safe starting positions');const parking=[...[-49,49].flatMap(x=>[-20,-14,-8,-2,4,10,16,22,28].map(z=>({x,z,angle:-Math.PI/2}))),...[-42,-35,-17,-10,10,17].map(x=>({x,z:-19,angle:0}))];for(const p of parking){const id=this.vehicles.length;this.vehicles.push({id,from:0,to:1,progress:0,...p,goal:1,path:[],wait:0,speed:2.6,velocity:0,waiting:true,waitReason:'待命车位',completed:0,loaded:false,distance:0,mode:'parked',failed:false,stalled:0,parked:true});}this.vehicles.forEach(v=>this.plan(v));
 }
 plan(v){if(v.to===v.goal)v.goal=(v.goal+7+v.id%3)%20;v.path=route(v.to,v.goal,this.blocked,this.closed).slice(1);}
 closeRoad(flag){this.blocked=flag;this.vehicles.forEach(v=>this.plan(v));}
 failVehicle(id,flag=true){const v=this.vehicles[id];v.failed=flag;v.velocity=0;this.closed=new Set(this.vehicles.filter(v=>v.failed).map(v=>key(v.from,v.to)));this.vehicles.forEach(v=>this.plan(v));}
 setEmergency(flag){this.emergency=flag;this.running=false;this.vehicles.forEach(v=>v.velocity=0);}
 position(v){return{x:v.x,z:v.z,angle:v.angle,length:distance(nodes[v.from],nodes[v.to])};}
 safeSegment(v,end){const dx=end.x-v.x,dz=end.z-v.z,length2=dx*dx+dz*dz;for(const w of this.vehicles){if(w===v)continue;const u=length2?Math.max(0,Math.min(1,((w.x-v.x)*dx+(w.z-v.z)*dz)/length2)):0;if(Math.hypot(v.x+dx*u-w.x,v.z+dz*u-w.z)<SAFETY_DISTANCE-1e-7)return false;}return true;}
 step(dt){if(!this.running||this.emergency)return;const scaled=dt*this.speed;const count=Math.max(1,Math.ceil(scaled/(1/30)));for(let i=0;i<count;i++)this.advance(scaled/count);}
 advance(dt){this.time+=dt;this.tick++;const order=[...this.vehicles].sort((a,b)=>(b.mode==='turn')-(a.mode==='turn')||b.stalled-a.stalled||a.id-b.id);
  for(const v of order){if(v.parked){v.waiting=true;v.waitReason='待命车位';continue;}v.waiting=false;v.waitReason='';let moving=false;
   if(v.failed){v.waiting=true;v.waitReason='故障锁定';v.velocity=0;continue;}
   if(v.wait>0){v.wait=Math.max(0,v.wait-dt);v.velocity=0;v.waiting=true;v.waitReason='装卸停留';continue;}
   if(v.mode==='line'){
    const a=nodes[v.from],b=nodes[v.to],length=distance(a,b),stop=length-TURN_RADIUS;
    if(v.progress>=stop-1e-6){
     if(v.to===v.goal&&!v.serviced){this.completed++;v.completed++;v.loaded=!v.loaded;this.events.push(this.time);v.serviced=true;v.wait=1.2;v.goal=(v.goal+7+v.id%3)%20;v.velocity=0;continue;}
     const path=route(v.to,v.goal,this.blocked,this.closed),next=path[1];v.path=path.slice(1);
     if(next===undefined){v.waitReason='等待可用路线';}
     else if(this.locks.has(v.to)&&this.locks.get(v.to)!==v.id){v.waitReason='路口预约等待';}
     else {const end=toward(b,nodes[next],TURN_RADIUS);const exitFree=this.vehicles.every(w=>w===v||distance(end,w)>=SAFETY_DISTANCE+.15);if(exitFree){this.locks.set(v.to,v.id);v.mode='turn';v.curve={a:{x:v.x,z:v.z},b:{x:b.x,z:b.z},c:end,next,t:0};v.turnLength=0;let prev=v.curve.a;for(let j=1;j<=20;j++){const p=curve(v.curve.a,b,end,j/20);v.turnLength+=distance(prev,p);prev=p;}}else v.waitReason='出口占用等待';}
    }
    if(v.mode==='line'&&v.progress<stop-1e-6){const remaining=stop-v.progress;const desired=Math.min(v.speed,Math.sqrt(2*1.2*remaining));v.velocity=Math.min(desired,v.velocity+dt*.9);const d=Math.min(remaining,v.velocity*dt),p=toward(a,b,v.progress+d);if(this.safeSegment(v,p)){v.progress+=d;v.distance+=d;v.x=p.x;v.z=p.z;moving=d>1e-7;}else{v.waitReason='安全间距制动';v.velocity=0;}}
   }
   if(v.mode==='turn'){
    const c=v.curve;v.velocity=Math.min(1.15,v.velocity+dt*.65);const nextT=Math.min(1,c.t+v.velocity*dt/v.turnLength),p=curve(c.a,c.b,c.c,nextT);if(this.safeSegment(v,p)){const dx=p.x-v.x,dz=p.z-v.z;v.distance+=Math.hypot(dx,dz);v.x=p.x;v.z=p.z;if(Math.hypot(dx,dz)>1e-7)v.angle=Math.atan2(-dz,dx);c.t=nextT;moving=true;if(nextT>=1){this.locks.delete(v.to);v.from=v.to;v.to=c.next;v.progress=TURN_RADIUS;v.mode='line';v.serviced=false;v.path=route(v.to,v.goal,this.blocked,this.closed).slice(1);}}
    else{v.velocity=0;v.waitReason='转弯安全互锁';}
   }
   if(!moving){v.waiting=true;v.velocity=0;v.stalled+=dt;}else v.stalled=0;
  }this.events=this.events.filter(t=>this.time-t<60);
 }
 minSeparation(){let minimum=Infinity;for(let i=0;i<this.vehicles.length;i++)for(let j=i+1;j<this.vehicles.length;j++)minimum=Math.min(minimum,distance(this.vehicles[i],this.vehicles[j]));return minimum;}
}
