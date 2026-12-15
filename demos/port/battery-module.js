import * as T from 'three';
// Concept dimensions in metres; 16 prismatic cells, not a production-ready electrical design.
export const MODULE={length:1.255,width:.465,height:.35,cellCount:16,cell:[.136,.19,.172],pitch:.143};
export function createBatteryModule({closed=false}={}){
 const root=new T.Group(),layers={};const mat=(color,m=.1,r=.45)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r});const M={al:mat('#b1b6ba',.8,.32),dark:mat('#34393c',.45,.45),cell:mat('#adb4b8',.65,.35),ins:mat('#ddd6b9',0,.8),copper:mat('#b97640',.8,.3),orange:mat('#db772e'),black:mat('#242a2d'),board:mat('#4c6656'),white:mat('#e7e7e2'),bolt:mat('#696f74',.85,.28)};
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,16);
 function layer(name){const g=new T.Group();g.userData.component=name;layers[name]=g;root.add(g);return g;}
 const cooling=layer('液冷底板'),housing=layer('铝合金壳体'),cells=layer('16 只方形电芯'),bars=layer('汇流排与采样线'),cover=layer('绝缘上盖');
 function box(w,h,d,x,y,z,m,g){const o=new T.Mesh(boxGeo,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=h>.008;o.receiveShadow=true;g.add(o);return o;}
 function cylinder(r,h,x,y,z,m,g){const o=new T.Mesh(cylGeo,m);o.scale.set(r,h,r);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;}
 box(1.24,.025,.46,0,.0125,0,M.al,cooling);for(let i=0;i<8;i++)box(1.12,.012,.012,0,.031,-.185+i*.053,M.dark,cooling);for(const z of [-.14,.14]){const fitting=cylinder(.022,.075,.66,.025,z,M.al,cooling);fitting.rotation.z=Math.PI/2;}
 box(1.23,.014,.445,0,.044,0,M.ins,housing);for(const z of [-.22,.22]){box(1.24,.255,.015,0,.174,z,M.al,housing);box(1.255,.014,.025,0,.307,z,M.al,housing);}for(const x of [-.612,.612]){box(.018,.252,.45,x,.174,0,M.al,housing);for(const z of [-.18,.18]){const bolt=cylinder(.012,.026,x,.2,z,M.bolt,housing);bolt.rotation.z=Math.PI/2;}}
 for(let row=0;row<2;row++)for(let i=0;i<8;i++){const x=(i-3.5)*.143,z=(row-.5)*.195;box(.136,.19,.172,x,.154,z,M.cell,cells);box(.138,.006,.174,x,.252,z,M.white,cells);box(.005,.19,.174,x+.0705,.154,z,M.ins,cells);for(const sign of [-1,1]){cylinder(.016,.014,x+sign*.042,.264,z,M.copper,cells);box(.028,.004,.035,x+sign*.042,.274,z,M.copper,bars);}box(.038,.002,.045,x,.257,z,M.dark,cells);}
 // Busbar links, insulated sampling harness and a cell monitoring board.
 for(let row=0;row<2;row++)for(let i=0;i<7;i++){const x=(i-3.5)*.143,z=(row-.5)*.195;box(.074,.006,.029,x+.072,.279,z,M.copper,bars);for(const bx of [x+.042,x+.101])cylinder(.006,.004,bx,.285,z,M.bolt,bars);}
 box(.035,.006,.20,.542,.279,0,M.copper,bars);box(1.07,.014,.031,0,.288,0,M.orange,bars);box(.19,.013,.085,-.465,.29,.04,M.board,bars);for(let i=0;i<5;i++)box(.017,.009,.025,-.535+i*.029,.301,.04,M.black,bars);for(const z of [-.0975,.0975]){cylinder(.024,.032,-.594,.279,z,z<0?M.orange:M.black,bars);cylinder(.012,.012,-.594,.303,z,M.copper,bars);}
 box(1.255,.014,.465,0,.328,0,M.white,cover);box(.245,.004,.13,.29,.338,0,M.dark,cover);box(.12,.004,.07,-.39,.338,0,M.orange,cover);for(const x of [-.58,-.3,0,.3,.58])for(const z of [-.207,.207]){cylinder(.009,.006,x,.341,z,M.bolt,cover);box(.01,.001,.002,x,.3446,z,M.dark,cover);}
 // Dedicated concept EOL contact pads on the sealed lid.
 for(const x of [-.5,.5]){box(.095,.009,.08,x,.339,0,M.black,cover);cylinder(.024,.008,x,.347,0,M.copper,cover);}
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d');c.fillStyle='#30373b';c.fillRect(0,0,512,256);c.fillStyle='#e4e6e4';c.font='bold 60px Arial';c.fillText('VOLT / M01',28,86);c.font='28px Arial';c.fillText('16-CELL MODULE',28,138);c.font='23px Arial';c.fillText('CONCEPT  •  TRACE 0001',28,188);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const plate=new T.Mesh(new T.PlaneGeometry(.23,.115),new T.MeshBasicMaterial({map}));plate.rotation.x=-Math.PI/2;plate.position.set(.29,.341,0);cover.add(plate);
 // Subassembly instancing retains each layer's transform for a precise exploded view.
 for(const group of Object.values(layers)){const batches=new Map();for(const o of [...group.children]){if(!o.isMesh||o===plate)continue;const key=o.geometry.uuid+o.material.uuid;if(!batches.has(key))batches.set(key,[]);o.updateMatrix();batches.get(key).push(o);}for(const list of batches.values()){if(list.length<2)continue;const inst=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrix);group.remove(o);});inst.castShadow=true;inst.receiveShadow=true;inst.computeBoundingSphere();group.add(inst);}}
 cover.visible=closed;
 return{g:root,lid:cover,layers,setStage(stage){cover.visible=stage>=3;bars.visible=stage>=2;cells.visible=stage>=1;},explode(amount){cooling.position.y=-.13*amount;housing.position.y=0;cells.position.y=.23*amount;bars.position.y=.47*amount;cover.position.y=.69*amount;cover.visible=amount>.01||closed;}};
}
