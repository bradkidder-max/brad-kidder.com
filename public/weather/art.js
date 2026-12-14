const paths={
pin:'M20 10c0 5.3-8 12-8 12S4 15.3 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',close:'M6 6l12 12M6 18 18 6',
bell:'M18.5 9a6.5 6.5 0 0 0-13 0c0 4-1 6-2.5 8h18c-1.5-2-2.5-4-2.5-8M10 20a2.3 2.3 0 0 0 4 0',
refresh:'M20 4v6h-6M4 20v-6h6M20 10a8.2 8.2 0 0 0-15-3M4 14a8.2 8.2 0 0 0 15 3',
clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M12 6.5V12l4 2.5',
calendar:'M3 8.5h18M7 2v4M17 2v4M5 4h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M7 13h.2m4.7 0h.2m4.7 0h.2M7 17h.2m4.7 0h.2',
rain:'M5.4 15a4.5 4.5 0 0 1 .8-8.9 6.2 6.2 0 0 1 11.9 1.5 3.9 3.9 0 0 1 .5 7.7M9 14l-1.7 5M13.4 16l-1.7 5M17 14l-1.7 5',
drop:'M12 2C9 6.5 5 10.7 5 15a7 7 0 1 0 14 0c0-4.3-4-8.5-7-13Z',
wind:'M3 8h9a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-2.9-4M5 16h9a3 3 0 1 1-3 3',
eye:'M2 12Q12-3 22 12 12 27 2 12ZM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0',
warn:'M10.4 4a1.85 1.85 0 0 1 3.2 0l8.2 14a1.8 1.8 0 0 1-1.6 2.7H3.8A1.8 1.8 0 0 1 2.2 18ZM12 9v4.6M12 17h.01',
cloud:'M6.5 18a5 5 0 1 1 .2-10 6 6 0 0 1 11.6 2 4 4 0 0 1-.2 8Z',
gps:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4'
}
function icon(k,n=20){return '<i><svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg></i>'}
document.querySelectorAll('i[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
const NS='http://www.w3.org/2000/svg'
const defs=document.createElementNS(NS,'svg')
defs.style.cssText='position:absolute;width:0;height:0;overflow:hidden'
defs.setAttribute('aria-hidden','true')
defs.innerHTML='<defs>'+Object.entries({puff:['#fff','#e4edff','#9fb9e4'],shade:['#e4edff','#a9c6ed','#6c8dc6'],sunlight:['#fff4a9','#ffda63','#ff9e35'],moonlight:['#fffae6','#ffe8a3','#ffc96a'],aqua:['#80f6ff','#4edfe1','#1498c6']}).map(([id,c])=>'<linearGradient id="'+id+'" x1=".35" y1="0" x2=".55" y2="1"><stop stop-color="'+c[0]+'"/><stop offset=".51" stop-color="'+c[1]+'"/><stop offset="1" stop-color="'+c[2]+'"/></linearGradient>').join('')+
'<path id="cloudShape" d="M21 65a15.8 15.8 0 0 1-1-31.5 21.7 21.7 0 0 1 41.6 3A14.4 14.4 0 1 1 63 65Z"/><path id="star" d="M0-5Q.7-.8 4 0Q.7.8 0 5Q-.7.8-4 0Q-.7-.8 0-5"/><clipPath id="bowl"><circle cx="38" cy="34" r="26"/></clipPath></defs>'
document.body.prepend(defs)
function type(s){
 return {snow:/snow|flurr|sleet|ice pellet/i.test(s),wet:/rain|drizzle|shower|thunder/i.test(s),thunder:/thunder/i.test(s),fog:/fog|haze|mist|smoke/i.test(s),clear:/^(clear|sunny|fair)$/i.test(s),overcast:/^(cloudy|overcast)$/i.test(s)}
}
function wx(s,day){
 const {snow,wet,clear,thunder,fog,overcast}=type(s||'')
 const precip=snow||wet
 const orb=day?'<g><circle r="19" fill="url(#sunlight)"/><path d="M0-24v-5M0 24v5M24 0h5M-24 0h-5M17 17l4 4M-17-17l-4-4M-17 17l-4 4M17-17l4-4" stroke="#ffce60" stroke-linecap="round" stroke-width="4"/></g>':'<path fill="url(#moonlight)" d="M8-23A24 24 0 1 0 22 12 25 25 0 0 1 8-23"/><g class="glint" fill="#ffedae"><use href="#star" x="22" y="-16"/><use href="#star" x="-25" y="-17"/><use href="#star" x="14" y="-5"/></g>'
 let a='<svg viewBox="0 0 88 80" class="wx" aria-hidden="true">'
 if(!overcast&&!precip&&!fog)a+='<g transform="'+(clear?'translate(44 40) scale(1.18)':'translate(54 29) scale(.95)')+'">'+orb+'</g>'
 if(!clear){
  if(precip||overcast||fog)a+='<use href="#cloudShape" transform="translate(22 -4) scale(.8)" fill="url(#shade)"/>'
  a+='<g class="float"><use href="#cloudShape" fill="url(#puff)" transform="'+(precip||fog?'translate(2 -11)':'translate(1 9) scale(.96)')+'"/></g>'
  if(fog)a+='<path stroke="#c1d8ee" d="M13 60h61M19 69h43" stroke-width="4" stroke-linecap="round"/>'
  if(precip){
    for(let i=0;i<3;i++){
      const mark=thunder&&i==1?'<path d="M-1-12h10L2-3h6L-7 14l4-12h-5Z" fill="#ffdf60"/>':snow&&(!/rain/i.test(s)||i!=1)?'<path d="M0-6V6M-5-3 5 3M-5 3 5-3" stroke="#c4ebff" stroke-width="2.8"/>':'<path d="M1-5-3 5" stroke="#61c1ff" stroke-width="5"/>'
      a+='<g transform="translate('+(25+i*17)+' '+(i==1?68:62)+')" stroke-linecap="round"><g class="fall" style="animation-delay:-'+i*.63+'s">'+mark+'</g></g>'
    }
  }
 }
 return a+'</svg>'
}
function mini(k,v,values){
 let s='<svg viewBox="0 0 76 68" aria-hidden="true">'
 if(k=='rain'){
   s+=values.map((n,i)=>'<rect x="'+(i*6.4+1)+'" y="13" width="3.9" height="42" rx="2" fill="#7abbff28"/>'+(n===null?'':'<rect class="rise" style="animation-delay:'+i*40+'ms" x="'+(i*6.4+1)+'" y="'+(55-Math.max(2,n*.42))+'" width="3.9" height="'+Math.max(2,n*.42)+'" rx="2" fill="#78c9ff"/>')).join('')
 }else if(k=='drop'){
  s+='<circle cx="38" cy="34" r="29" fill="#0b2748" stroke="#69e1ec" stroke-width="1.8"/>'
  if(v!=null)s+='<g clip-path="url(#bowl)"><g transform="translate(0 '+(60-v*.52)+')"><path class="wave" fill="#34becf" opacity=".7" d="M0 1q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0v62H0Z"/><path fill="url(#aqua)" opacity=".87" class="wave" style="animation-direction:reverse;animation-duration:3.2s" d="M0 1q8 6 16 0t16 0t16 0t16 0t16 0t16 0t16 0v62H0Z"/></g></g>'
 }else if(k=='wind'){
  for(let i=0;i<36;i++)if(i%9)s+='<path d="M38 5v4" stroke="#c0b5ff" opacity=".68" stroke-width="1.5" transform="rotate('+i*10+' 38 34)"/>'
  s+='<g font-size="10" fill="#e5ddff" text-anchor="middle" font-weight="650"><text x="38" y="9">N</text><text x="38" y="66">S</text><text x="68" y="38">E</text><text x="8" y="38">W</text></g>'
  if(v!=null)s+='<g transform="rotate('+v+' 38 34)"><g class="needle"><path d="M38 12 45 34 38 31 31 34Z" fill="#d7cbff"/><path d="M38 56 45 34 38 37 31 34Z" fill="#9781fa"/></g></g>'
 }else if(k=='eye'){
  s+='<path fill="none" stroke="#ffcd91" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 5" d="M11 39a27 27 0 0 1 54 0"/><path fill="url(#sunlight)" d="M21 39a17 17 0 0 1 34 0Z"/><g stroke="#ffbc86" stroke-width="2.5" stroke-linecap="round"><path d="M6 40h64M25 54h26"/><path class="float" d="M13 47h48"/></g>'
 }else s+='<g class="float"><use href="#cloudShape" fill="url(#shade)" transform="translate(15 0) scale(.77)"/><use href="#cloudShape" fill="url(#puff)" transform="translate(0 12) scale(.75)"/></g>'
 return s+'</svg>'
}
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
let sky={},frame,frameStamp=0,w,h
function fit(){
 const d=Math.min(devicePixelRatio||1,2)
 w=canvas.clientWidth;h=canvas.clientHeight
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0)
}
const motes=Array.from({length:240},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28])
function scene(desc,day,speed,prob){
 sky={...type(desc),day,speed:speed||0,prob:prob??80}
 document.body.classList.toggle('day',day)
 document.body.classList.toggle('storm',sky.thunder||sky.wet||sky.snow||sky.fog)
 fit();cancelAnimationFrame(frame);draw(performance.now(),true)
}
function draw(t,force=false){
 if(document.body.classList.contains('paused')){ctx.clearRect(0,0,w,h);return}
 frame=requestAnimationFrame(t=>draw(t))
 if(!force&&t-frameStamp<32)return
 frameStamp=t;t/=1000;ctx.clearRect(0,0,w,h)
 const {wet,snow,speed,day,prob}=sky
 if(wet||snow){
  const n=Math.min(motes.length,Math.floor(w*(.05+.0013*prob)))
  ctx.strokeStyle='#d8eeff';ctx.fillStyle='#f2fbff'
  for(let i=0;i<n;i++){
   let [u,v,r,a]=motes[i],flake=snow&&(!wet||i%3!==0)
   let x=((u*w+t*(speed+3)*(flake?1.5:4)+Math.sin(t+a)*(flake?9:1))%(w+20)),y=((v*h+t*(r+.55)*(flake?39:365))%(h+30))-15
   ctx.globalAlpha=.16+.5*r
   ctx.beginPath()
   if(flake){ctx.arc(x,y,r*1.85+.45,0,Math.PI*2);ctx.fill()}
   else{ctx.moveTo(x,y);ctx.lineTo(x+speed*.1+1,y+6+8*r);ctx.stroke()}
  }
 }else{
  for(let i=0;i<135;i++){
   const [u,v,r,a]=motes[i]
   if(i<75&&!day&&u<.85){
    ctx.globalAlpha=(.5+.43*Math.sin(t*1.2+a))*(sky.clear?1:.63);ctx.fillStyle='#e1f6ff'
    ctx.beginPath();ctx.arc(w*u,h*v*.41,.25+r*.95,0,7);ctx.fill()
   }else if(i>=75){
    ctx.globalAlpha=.32+.29*Math.sin(t*1.6+a);ctx.fillStyle=r>.6?'#ffdf96':'#addcff'
    ctx.fillRect(w*(.45+u*.55)+3*Math.sin(t+a),h*(.786+v*.12),2+r*6,.7+r*.8)
   }
  }
 }
 ctx.globalAlpha=1
}
