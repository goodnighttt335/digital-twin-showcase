const $=s=>document.querySelector(s)
const products=[
 ['汽油','汽车',0,'石脑油 → 重整等加工','重整可提高部分组分的辛烷值。多种组分按指标调和、检验后成为车用汽油。','M3 23L7 15H30L36 23V30H3ZM8 23H31M10 15L14 10H25L29 15M8 30V33H12V30M27 30V33H31V30'],
 ['航空煤油','飞机',1,'煤油馏分 → 加氢精制','精制降低硫含量，调和后还要检验冰点等指标，合格才能用于飞机。','M20 3L23 15L37 24V27L23 23L22 31L27 35H13L18 31L17 23L3 27V24L17 15Z'],
 ['柴油','卡车',2,'柴油馏分 → 加氢精制','精制后按要求调和，检验合格才能装车。中间罐里的馏分还不能直接加进油箱。','M3 28V10H24V28H15M24 16H32L37 23V28H34M3 28H7M11 24a4 4 0 1 0 .1 0M30 24a4 4 0 1 0 .1 0'],
 ['石化原料','塑料、化纤',0,'石脑油 → 蒸汽裂解','一条路线是把石脑油裂解成乙烯，再聚合成聚乙烯，用于塑料制品。','M15 5H25V12L30 19V35H10V19L15 12ZM15 10H25M11 22H29M11 29H29'],
 ['道路沥青','公路',-1,'常压渣油 → 减压蒸馏','适宜原油的减压渣油可进一步加工成道路沥青，用作路面材料的黏结剂。','M4 35L15 5H25L36 35M20 6V11M20 16V22M20 27V35']
]
export function productsUI(select,choose,drive){
 const steps=document.createElement('div'),box=document.createElement('div')
 steps.id='steps';box.id='uses';box.hidden=true
 $('#hud').append(steps,box)
 steps.innerHTML=['储运','加热','分馏','产品用途','外运'].map((v,i)=>'<button id="step'+i+'"><small>0'+(i+1)+'</small>'+v+'</button>').join('<i>›</i>')
 box.innerHTML='<button id="backTower" aria-label="回到分馏塔">×</button><small>04　/　PRODUCTS</small><h2>一桶原油的去向</h2>'+products.map(([name,use,,, ,icon],j)=>'<button class="prod" id="prod'+j+'"><svg viewBox="0 0 40 40"><path d="'+icon+'"/></svg><b>'+name+'</b><i>→</i>'+use+'</button>').join('')+'<h3></h3><div id="story"></div><button id="drive">跟随槽车出厂　↗</button>'
 function pick(j){
  const p=products[j];choose(p[2],j);box.hidden=false
  box.querySelectorAll('.prod').forEach((el,k)=>el.classList.toggle('chosen',j===k))
  $('#uses h3').textContent=p[3];$('#story').textContent=p[4]
 }
 box.querySelectorAll('.prod').forEach((el,k)=>el.onclick=()=>pick(k))
 $('#drive').onclick=drive;$('#backTower').onclick=()=>select(3)
 steps.querySelectorAll('button').forEach((el,k)=>el.onclick=()=>k===3?pick(1):k===4?drive():select(k+1))
 return (i,j,road)=>{
  const active=road||i===5?4:j>=0?3:i===4?-1:i-1
  if(steps.dataset.phase!==String(active)){
   steps.dataset.phase=active
   steps.querySelectorAll('button').forEach((el,k)=>{el.classList.toggle('now',k===active);el.classList.toggle('past',k<active)})
  }
  box.hidden=j<0
  $('#hud').classList.toggle('inUse',j>=0||road)
  if(j>=0){
   $('#takeaway').hidden=false;$('#takeaway').textContent=['汽油由多种组分调和而成','煤油馏分经精制，可作航煤组分','柴油馏分和成品柴油有区别','同一股石脑油，也能用来生产塑料','重油也有用，部分可加工成道路沥青'][j]
   if(j===4)$('#dest').hidden=true
  }
  if(road){document.querySelector('#s0').classList.remove('on');document.querySelector('#s5').classList.add('on');$('#takeaway').hidden=false;$('#takeaway').textContent='成品油检验合格，装车外运'}
 }
}

