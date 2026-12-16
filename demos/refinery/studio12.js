const $=s=>document.querySelector(s)
const sheet=$('article'),head=document.createElement('div')
head.id='lead';$('h2').after(head)
const title=['','原油储罐','管式加热炉','常压分馏塔','循环冷却塔','成品装车']
const explanation=['','盐分会腐蚀设备。炼油前用水洗盐，再让含盐水滴聚大、沉降并排出。','高温油品先把一部分热量传给原油。原油进炉后，只需补足剩下的热量。','气液在塔盘上反复接触。易挥发组分向上富集，难挥发组分更多地留在下部。','水在填料上铺成薄膜，与空气接触。少量水蒸发，带走热量，剩下的水冷却后循环使用。','不同组分按质量要求调和，检验合格后分仓装车，运往各地。']
const label=['','储运','加热','分馏','冷却','装车']
let last,initialized=false
export function arrange(i,m,j,road,t){
 if(!initialized){
  initialized=true
  for(let [k,x] of [1,2,3,0,5].entries()){
   let b=$('#step'+k),icon=$('#s'+x+' svg').cloneNode(true)
   if(k===3)icon.innerHTML='<path d="M24 4L42 14V34L24 44L6 34V14ZM6 14L24 24L42 14M24 24V44M15 9L33 19" stroke="currentColor" fill="none" stroke-width="2"/>'
   b.prepend(icon)
  }
  for(let n of [0,4,5])$('#s'+n+' span').innerHTML=['全厂','','','','冷却','装车'][n]
  $('#hud').insertAdjacentHTML('beforeend','<div id="intro"><small>CRUDE OIL　 /　 01—05</small><strong>一桶原油，能变成什么？</strong></div>')
 }
 $('#intro').hidden=!!i||t>=2.28||road
 $('#hud').classList.toggle('rolling',road)
 const phase=['gas','fluid','both'].find(a=>$('#'+a).classList.contains('on'))
 let key=[i,m,j,road,phase,$('#takeaway').textContent].join('|')
 if(key===last)return
 last=key
 if(i&&j<0){
  $('article label').textContent=['','01    /    FEED','02    /    HEATING','03    /    DISTILLATION','AUX    /    COOLING','05    /    LOADING'][i]
  $('article h2').textContent=title[i]
  let lines=['','原油是多种烃的混合物','火在管外，油在管内','一座塔，分出多种油','蒸发带走热量','调和检验后再装车']
  let lead=lines[i],p=explanation[i]
  if(i===2&&$('#split').classList.contains('on')){lead='出炉时，气液并存';p='易挥发的组分先汽化，难挥发的部分仍是液体。两相一起送进分馏塔。'}
  if(i===3&&phase==='gas'){lead='蒸气穿孔，向上鼓泡';p='蒸气穿过筛孔进入液层。气液接触时，易挥发组分更倾向于进入气相。'}
  if(i===3&&phase==='fluid'){lead='液体横流，逐层下降';p='液体越过溢流堰，再沿降液管流到下一层。难挥发组分更多地留在液相。'}
  if(i===3&&$('#split').classList.contains('on')){lead='同一座塔，上凉下热';p='煤油馏分从较高处引出。柴油馏分的沸程更高，从更热的下层引出。'}
  if(i===3&&m>=0){lead=['石脑油','煤油馏分','柴油馏分'][m]+'去哪里？';p=$('article p').textContent}
  head.innerHTML=lead.replace(/多种烃|油在管内|多种油|气液并存|上凉下热|向上鼓泡|逐层下降|热量|再装车|去哪里？/,'<em>$&</em>')
  if(i!==4)$('article p').textContent=p
 }
}

