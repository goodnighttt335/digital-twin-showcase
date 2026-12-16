import {visor} from './optics.js'
const $=s=>document.querySelector(s)
const icons=[
'M6 19 30 6 54 19 30 32Z M6 29 30 42 54 29 M6 39 30 52 54 39 M19 19 30 13 41 19 30 25Z',
'M8 16 Q30 0 52 16 V46 Q30 56 8 46Z M8 16 Q30 26 52 16M8 24Q30 34 52 24M16 19V48 M23 21V50 M16 29H23 M16 36H23 M16 43H23 M29 10V5H47V12',
'M8 50H52V27L36 17V5H24V17L8 27ZM8 27H52 M15 27V50 M45 27V50 M30 30 Q16 47 30 47 Q43 46 35 36 L32 40Z M24 12H36',
'M17 53V13Q17 3 27 3Q37 3 37 13V53 M11 53H47 M12 15H42V11 M12 26H42V22 M12 37H42V33 M12 48H42V44 M37 19H49V40H54 M22 17V23 M32 28V34 M22 39V45',
'M4 23 30 8 56 23V46L30 57 4 46Z M4 23 30 35 56 23 M30 35V57 M11 29V48 M18 33V51 M25 36V54 M36 36V54 M43 33V51 M50 29V48 M16 22a14 7 0 1 0 28 0a14 7 0 1 0 -28 0M23 16 37 28M23 28 37 16',
'M4 41V21Q4 15 11 15H33Q38 15 38 21V41H4 M38 22H49L56 33V41H38M44 22V33H56 M13 41a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M42 41a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M14 15V10H25V15M11 18V38M31 18V38']
function svg(path,v=60){return '<svg viewBox="0 0 '+v+' '+v+'" fill="none" stroke="currentColor" stroke-width="'+(v===60?2.3:1.7)+'"><path d="'+path+'"/></svg>'}
export function setup(stages){
;['M2 3H9V10H2ZM15 14H22V21H15ZM6 10V18H15M9 6H18V14','M12 7a5 5 0 1 1 0 10a5 5 0 1 1 0 -10M12 1V5M12 19V23M1 12H5M19 12H23M4 4L7 7M17 17L20 20M4 20L7 17M17 7L20 4','M19 17A9 9 0 1 1 9 3A11 11 0 0 0 19 17Z'].forEach((d,i)=>$('#live').children[i].insertAdjacentHTML('afterbegin',svg(d,24)))
stages.forEach(([name],i)=>{$('#s'+i).innerHTML=svg(icons[i])+'<span><b>'+['OVERVIEW','STORAGE','HEATER','COLUMN','COOLING','LOADING'][i]+'</b>'+name+'</span>';if(i)$('#p'+i).innerHTML='<b>0'+i+'</b>'+name})
$('#dial').innerHTML=Array.from({length:72},(_,i)=>'<path transform="rotate('+i*5+')" d="M0 -55V-'+(i%6?51:45)+'" stroke="#74ddff" stroke-width="2"/>').join('')+'<path fill="#76ffff" d="M0 -45L-9 9L0 3L9 9Z"/><path fill="#387db3" d="M0 37L-9 10L0 5L9 10Z"/>'
}
let key=''
export function show(t,a,h,d,i,mode,rot,speed,begin){
let angle=Math.round((a*180/Math.PI%360+360)%360)%360
$('#dial').setAttribute('transform','translate(66 66) rotate('+(-angle)+')')
$('#az').textContent=String(angle).padStart(3,'0')+'°'
$('#mag').textContent=(147/d).toFixed(2)+' ×'
$('#track').style.setProperty('--crop',Math.min(88,Math.max(0,100-1300/d))+'%')
visor(t,a,h,d,i,begin);if(!i)return
$('article').style.opacity=Math.min(1,(t-begin)*3.6)
$('article').style.transform='translateX('+Math.max(0,1-(t-begin)*4)**2*64+'px)'
let k=i+'-'+mode+'-'+speed
if(k!==key){
key=k
$('label').textContent='UNIT  /  0'+i
let rows=[[],['码头来油','储罐缓冲','泵送出料'],['脱盐预热','炉管受热','气液混合'],['石脑油','煤油馏分','柴油馏分'],['温水进入','蒸发散热','冷水回用'],['成品检验','装入槽车','出厂配送']][i]
let tech=i===3?'<path d="M37 136V33A31 24 0 0 1 99 33V136M25 136H111M37 119H99M37 98H99M37 78H99M37 58H99M37 37H99M41 48H54M82 68H95M41 88H54M82 108H95" fill="#007abd55" stroke="#83dfff" stroke-width="2"/><path d="M62 125V23M78 23V125" stroke="#88ffff" stroke-width="3" stroke-dasharray="4 7"/>':i===4?'<circle cx="68" cy="72" r="56" fill="#004574" stroke="#78daff" stroke-width="2"/><g id="fanSpin">'+Array.from({length:8},(_,j)=>'<path fill="#72e7ff" transform="rotate('+45*j+' 68 72)" d="M68 72Q57 26 80 23L88 34Z"/>').join('')+'</g><circle cx="68" cy="72" r="8" fill="#02385b" stroke="#84edff"/>':'<g transform="translate(6 9) scale(2.1)" fill="#0067ad44" stroke="#78daff" stroke-width="1"><path d="'+icons[i]+'"/></g>'
$('#diagram').innerHTML=tech+rows.map((row,j)=>{
let y=28+j*41,co=i!==3?'#a5faff':mode<0||mode===j?['#65faff','#ffce54','#ff8955'][j]:'#638da8'
return '<g fill="'+co+'" '+(i===3?'class="branch" data-index="'+j+'"':'')+'><rect x="104" y="'+(y-19)+'" width="250" height="39" fill="transparent"/>'+(i===3?'<path fill="none" stroke="'+co+'" stroke-width="3" stroke-dasharray="8 5" d="M98 '+y+'h97"/><path d="M195 '+(y-5)+'l9 5 -9 5Z"/>':'<text x="155" y="'+(y+7)+'" font-size="21" font-family="Bahnschrift" fill="#5db3eb">0'+(j+1)+'</text>')+'<text x="216" y="'+(y+8)+'" font-size="23">'+row+'</text></g>'
}).join('')
document.querySelectorAll('.branch').forEach(el=>el.onclick=()=>$('#c'+el.dataset.index).click())}
if(i===4)$('#fanSpin').setAttribute('transform','rotate('+rot*3.24*180/Math.PI+' 68 72)')
$('#diagram').setAttribute('stroke-dashoffset',-(t*42)%143)
}
