import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function coast(scene,lamp,rand){
 const earth=new T.MeshStandardMaterial({color:0x303f4a})
 for(let sign of [-1,1]){
  for(let j=0;j<2;j++){
   let x=sign*145,z=j?94-.37*x:77+.21*x,h=j?8:4.5
   let end=new T.Mesh(new T.BoxGeometry(35,h+3,13),earth)
   end.position.set(x+sign*14,h*.5-1.5,z+sign*14*(j?-.37:.21))
   end.rotation.y=j?.354:-.207;scene.add(end)
  }
  for(let i=0;i<52;i++){
   let z=i*5-80,x=sign*(176+rand()*8),h=10+6*Math.cos(i*.46)+rand()*5
   let ridge=new T.Mesh(new T.DodecahedronGeometry(1,1),earth)
   ridge.scale.set(27,h,18);ridge.position.set(x,0,z);scene.add(ridge)
   for(let k=0;k<10;k++)lamp(x-sign*(23+rand()*5),1+rand()*4,z+rand()*5,k%4?0xffac51:0xbcdfff,.4+rand()*.72)
  }
 }
}
const bodyGeo=new RoundedBoxGeometry(2.16,.46,.94,2,.14),roofGeo=new RoundedBoxGeometry(1.32,.36,.855,2,.155)
for(let i=0,p=roofGeo.attributes.position;i<p.count;i++){
 let t=(p.getY(i)+.18)/.36;p.setX(i,p.getX(i)*(1-.33*t)-.076*t)
}
const tyre=new T.CylinderGeometry(.19,.19,.115,12).rotateX(Math.PI/2),rubber=new T.MeshStandardMaterial({color:0x121619})
export function touring(o,body,cab){
 body.geometry=bodyGeo;cab.geometry=roofGeo;cab.position.set(-.08,.68,0)
 body.material.emissive.copy(body.material.color).multiplyScalar(.037)
 cab.material.metalness=.4;cab.material.roughness=.17
 for(let x of [-.69,.69])for(let z of [-.433,.433]){
  let wheel=new T.Mesh(tyre,rubber);wheel.position.set(x,.19,z);o.add(wheel)
 }
}
