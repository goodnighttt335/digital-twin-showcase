const $=s=>document.querySelector(s)
const lessons=[
 ['原油为什么能分出不同的油？'],
 ['原油是许多种烃的混合物','来料|油轮卸下的原油','储存|浮盘贴着油面，减少挥发','下一站|预热、脱盐脱水','盐分容易引起腐蚀。洗涤水带走盐分，水滴聚大后沉降排出。'],
 ['炉火在管外，原油在管内','入口|预热、脱盐后的原油','受热|部分组分汽化','出口|蒸气和液体一起进塔','热油先把部分热量传给冷原油，再由加热炉补足热量。炉火不直接接触原油。'],
 ['沸点较低的组分，更容易进入蒸气','塔顶|较冷 · 富集易挥发组分','侧线|分段取出不同沸程馏分','塔底|常压渣油可送减压蒸馏','降低压力能降低沸点，让部分重组分在较低温度下汽化。减压瓦斯油还可送去催化裂化，将大分子转成较小分子。'],
 ['这是循环水，和油品分开流动','来水|换热器送回温水','散热|少量水蒸发带走热量','回水|冷却水送回换热器','循环水通过换热器壁带走热量。这是辅助系统，油品不流入冷却塔。'],
 ['馏分还要加工，检验合格才装车','调和|按指标组合多种组分','检验|核对成品质量','外运|分仓装车，分别运输','汽油调和要兼顾辛烷值、蒸气压等指标。不同产品有不同的质量标准。'],
 ['石脑油还可以变成化工原料','取出|塔顶蒸气冷凝后分出','回流|部分冷凝液返回塔内','用途|其余可送重整或作原料','适合的石脑油经过预处理和催化重整，可得到高辛烷值汽油调和组分。'],
 ['煤油馏分经精制，可作航煤组分','取出|较高侧线 · 温度较低','加工|加氢精制，降低硫含量','去向|调和、检验 → 航空煤油','航煤还需满足冰点等多项质量要求。仅靠蒸馏分出的煤油馏分不能直接给飞机加油。'],
 ['柴油馏分沸程较高，从更低处取出','取出|较低侧线 · 温度较高','加工|加氢精制，降低硫含量','去向|调和、检验 → 成品柴油','同一塔中，柴油馏分的沸程通常高于煤油馏分。精制后还要按产品要求调和并检验。']
]
let key=-1
const table=document.createElement('div'),tip=document.createElement('div')
table.id='facts';tip.id='takeaway';$('article p').after(table);$('#hud').append(tip)
export function teach(i,m,t,cam,V){
 let k=i===3&&m>=0?6+m:i
 if(k!==key){
  key=k;const a=lessons[k];tip.textContent=a[0]
  table.innerHTML=k?a.slice(1,4).map(s=>'<div><b>'+s.replace('|','</b>')+'</div>').join('')+'<details><summary>原理详解</summary><section>'+a[4]+'</section></details>':''
 }
 const route=i===3&&m>=0
 $('#notes').style.display=route?'none':''
 if(i===3&&m<0)tip.textContent=$('#gas').classList.contains('on')?'每过一层，蒸气中易挥发组分更集中':$('#fluid').classList.contains('on')?'不易挥发的组分，更多留在液体里':lessons[3][0]
 if(i===2&&document.querySelector("#split").classList.contains('on'))tip.textContent='原油只部分汽化，气液一起进塔';if(i===3&&m<0&&document.querySelector("#split").classList.contains('on'))tip.textContent='塔底的重油，还能送去减压蒸馏';tip.hidden=!i&&t>2.3
 if(route){
  let p=V(58,6,[-22,-4,6][m]).project(cam),W=$('#hud').clientWidth,H=$('#hud').clientHeight
  let x=(1+p.x)*W*.5,y=(1-p.y)*H*.5
  pin.hidden=p.z>1||x<95||x>W-510||y<190||y>H-190
  pin.style.left=x+'px';pin.style.top=y+'px'
  pin.textContent=['石脑油','煤油馏分','柴油馏分'][m]+' · 中间罐'
 }else pin.hidden=true
}
const pin=document.createElement('span');pin.id='dest';$('#hud').append(pin)



