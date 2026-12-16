const $=s=>document.querySelector(s),pi=Math.PI,c='#92fbff',white='#eaffff',amber='#ffc077'
function line(d,color=c,width=1,opacity=.66){return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>'}
function txt(x,y,s,size=16,fill=c){return '<text x="'+x+'" y="'+y+'" fill="'+fill+'" text-anchor="middle" font-size="'+size+'" letter-spacing="1.9">'+s+'</text>'}
function arc(r,a,b,color,width,opacity){let point=t=>[r*Math.sin(t*pi/180),-r*Math.cos(t*pi/180)].join(' ');return line('M'+point(a)+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+point(b),color,width,opacity)}
function ticks(r,start,end,step,n,major,minor){
 let fine='',bold=''
 for(let i=start,j=0;i<=end;i+=step,j++){
 let p=t=>[t*Math.sin(i*pi/180),-t*Math.cos(i*pi/180)].join(' '),d='M'+p(r)+'L'+p(r-(j%n?minor:major))
 if(j%n)fine+=d;else bold+=d}
 return line(fine,c,1,.54)+line(bold,white,1.5,.9)
}
let prev='',W,H
export function visor(t,a,h,d,i,begin){
 const sc=Math.min(innerWidth/1440,innerHeight/1080),w=innerWidth/sc,y=innerHeight/sc,mark=$('#glass')
 if(W!==w||H!==y){
 W=w;H=y
 let s='<defs><linearGradient id="tagFill"><stop stop-color="#001520" stop-opacity=".65"/><stop offset="1" stop-color="#001c23" stop-opacity=".32"/></linearGradient><clipPath id="tape"><rect x="-295" y="-10" width="590" height="83"/></clipPath></defs>'
 let brand=arc(31,10,165,c,2,.9)+arc(31,190,346,c,2,.9)+arc(36,20,123,white,1,.6)+arc(36,210,315,white,1,.6)+ticks(26,0,350,10,3,6,2)+line('M-13 8L0 -14L13 8H-13M-5 2L0 11L5 2Z',white,2,1)
 s+='<g class="hot" transform="translate('+(w*.05+30)+' 75)">'+brand+'</g>'
 s+='<g transform="translate('+w/2+' 40)"><g clip-path="url(#tape)" id="bearing"></g>'+line('M-8 56L0 47L8 56',amber,2.3,1)+'<g id="north"></g></g>'
 for(let side of [-1,1]){
 let x=side<0?0:w
 s+='<g transform="translate('+x+' '+y/2+') scale('+(-side)+' 1)">'
 s+=line('M105 -379Q-16 0 105 379',c,1.2,.32)+line('M58 -252Q1 0 58 252',c,1,.43)+line('M69 -221L61 -177M61 177L69 221',white,3,.9)
 s+='<g transform="translate(1228 0)">'+ticks(1182,-98,-82,1,4,18,6)+'</g>'
 s+=line('M36 -9L52 0L36 9Z',amber,2,.9)+line('M28 -56V56',c,2,.72)
 s+=line('M69 -407L95 -433H243M69 399L95 425H154',c,1,.5)+'</g>'
 }
 s+='<g id="reticle"></g><g id="tilt"></g><g id="lens"></g>'
 s+='<g transform="translate('+w/2+' '+(y-65)+')">'+line('M-'+w*.417+' -110 Q0 5 '+w*.417+' -110',c,1,.23)+line('M-'+w*.33+' -117 Q0 -41 '+w*.33+' -117',white,.9,.36)+'</g>'
 mark.innerHTML=s
 document.querySelectorAll('nav button').forEach((o,j)=>o.style.transform='translateY('+(-5.8*(j-2.5)**2)+'px)')
 }
 let deg=(a*180/pi+3600)%360,center=Math.floor(deg/10)*10
 let strip=''
 for(let j=-40;j<=40;j++){
  let x=(j+center-deg)*9.6,yy=5+x*x*.00014
  strip+=line('M'+x+' '+yy+'v'+(j%10?j%5?5:10:16),j%5?c:white,j%5?1:2,j%5?.47:.9)
  if(!(j%10))strip+=txt(x,yy+36,String((j+center+360)%360).padStart(3,'0'),15,white)
 }
 $('#bearing').innerHTML=strip;$('#north').innerHTML=txt(0,80,String(Math.round(deg)%360).padStart(3,'0')+'°',21,amber)
 let cx=w*.086,cy=y-250,q=h*180/pi
 let tilt=ticks(66,-80,80,4,5,11,4)+arc(73,-78,78,c,1,.65)+arc(59,-75,-75+Math.min(q*1.85,150),c,4,.9)+txt(0,-15,Math.round(q)+'°',25,white)+txt(0,7,'PITCH',13)
 $('#tilt').setAttribute('transform','translate('+cx+' '+cy+')');$('#tilt').innerHTML=tilt
 $('#lens').setAttribute('transform','translate('+(w-cx)+' '+(cy+(i===3?40:0))+')')
 $('#lens').innerHTML=ticks(66,-80,80,4,5,11,4)+arc(73,-78,78,c,1,.65)+arc(59,-75,-75+Math.min(150,14+Math.log(147/d)*48),amber,3,.99)+txt(0,-15,(147/d).toFixed(1)+'×',25,white)+txt(0,7,'ZOOM',13)
 const lock=$('#reticle'),rx=i?.355:.5,delta=t-begin,active=delta>=0&&delta<1.31
 lock.setAttribute('transform','translate('+w*rx+' '+y*.495+')')
 let radius=i?320:351,rings=''
 for(let b of [90,270]){
 rings+=arc(radius+27,b-33,b+33,c,1,.32)+arc(radius+23,b-22,b-14,white,2,.84)+arc(radius+23,b+14,b+22,white,2,.84)+arc(radius,b-42,b+42,c,1.1,.49)+arc(radius+6,b-19,b+19,white,1.4,.78)+ticks(radius+4,b-36,b+36,1.5,6,13,4)
 rings+=arc(radius-8,b-36,b-26,c,3.7,.88)+arc(radius-8,b+26,b+36,c,2.8,.88)
 rings+=arc(radius+12,b-3,b+3,amber,2.4,.94)
 }
 if(!i)rings+=line('M-17 0H-5M5 0H17M0 -17V-5M0 5V17',white,1.5,.82)
 if(active){
 let f=delta/1.31
 rings+='<g opacity="'+Math.sin(f*pi)+'" transform="rotate('+f*75+')">'+[0,90,180,270].map(b=>arc(radius*(1.14-f*.33),b,b+48,white,1.8,.91)+arc(radius*(1.14-f*.33)+6,b,b+19,c,3,.92)).join('')+'</g>'
 }
 lock.innerHTML=rings
 $('nav').style.setProperty('--spin',(t*26)+'deg')
}

