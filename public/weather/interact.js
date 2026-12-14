function chart(){
 const root=$('hours'),sc=$('scroll')
 const buttons=[...$('tabs').children]
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',metric===i))
 if(!hours.length){
  root.innerHTML='<p style="padding:20px">No hourly forecast available.</p>';col=0;navigation();return
 }
 let width=sc.clientWidth-2*parseFloat(getComputedStyle(sc).paddingLeft)
 visible=width>=960?12:width>=760?10:width>=610?8:width>=470?6:width>=330?5:4
 let oldCol=col;col=width/visible
 let vals=hours.map(p=>[num(p.temperature),num(p.probabilityOfPrecipitation?.value),num(p.relativeHumidity?.value),mph(p.windSpeed)][metric])
 let range=vals.filter(v=>v!=null),low=Math.min(...range),high=Math.max(...range),span=Math.max(high-low,metric===0?6:metric===3?5:25)
 let color=['#8bbfff','#59d3ff','#5be3d6','#bdacff'][metric]
 let ys=vals.map(v=>v==null?146:152+(high/2+low/2-v)/span*56)
 let start=0,paths=''
 let points=ys.map((y,i)=>[(i+.5)*col,y])
 const maxW=col*vals.length
 const graph=(start,end)=>{
  let path='M'+points[start].join(' ')
  for(let i=start+1;i<=end;i++){
   let [x,y]=points[i],last=ys[i-1]
   const tangent=j=>{
    if(j<=start||j>=end)return 0
    let a=ys[j]-ys[j-1],b=ys[j+1]-ys[j]
    return a*b<=0?0:2*a*b/(a+b)
   }
   path+=' C'+[x-2*col/3,last+tangent(i-1)/3,x-col/3,y-tangent(i)/3,x,y].join(' ')
  }
  let a=points[start][0],b=points[end][0]
  paths+='<path d="'+path+' L'+b+' 196 H'+a+'Z" fill="url(#mist)"/><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round" pathLength="1" class="line"/>'
 }
 vals.forEach((v,i)=>{
  if(v!=null&&vals[i+1]==null)graph(start,i)
  if(v==null)start=i+1
 })
 let markers=points.map(([x,y],i)=>vals[i]==null?'':'<circle cx="'+x+'" cy="'+y+'" r="4.2" stroke="'+color+'" stroke-width="2.7" fill="'+(i?'#152340':'white')+'"/>').join('')
 const svg='<svg class="chart" width="'+maxW+'" height="220" aria-hidden="true"><defs><linearGradient id="mist" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="100" y2="196"><stop stop-color="'+color+'" stop-opacity=".32"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></linearGradient></defs>'+paths+markers+'</svg>'
 root.innerHTML=svg+hours.map((p,i)=>{
  let v=vals[i],label=v==null?'–':[temp(v),pct(v),pct(v),speed(v)+'<small> '+speedUnit()+'</small>'][metric]
  let t=stamp(p.startTime)
  let title=time(t,{weekday:'long',hour:'numeric'})+', '+p.shortForecast+', '+temp(p.temperature)+', '+pct(p.probabilityOfPrecipitation?.value)+' precipitation, '+pct(p.relativeHumidity?.value)+' humidity, '+speed(mph(p.windSpeed))+' '+speedUnit()+' '+p.windDirection
  let hr=time(t,{hour:'numeric'})
  if(hr==='12 AM')hr=time(t,{weekday:'short'})+' 12a'
  return '<button class="hour" aria-label="'+esc(title)+'" title="'+esc(title)+'" style="width:'+col+'px"><span>'+hr+'</span>'+wx(p.shortForecast,p.isDaytime)+'<span class="value" style="top:'+(ys[i]-34)+'px">'+label+'</span><span class="rain">'+(metric===1?temp(p.temperature):icon('drop',14)+pct(p.probabilityOfPrecipitation?.value))+'</span></button>'
 }).join('')
 root.querySelectorAll('.hour').forEach((b,i)=>b.onclick=()=>{
  if(selected===hours[i].startTime){back();return}
  selected=hours[i].startTime;renderHero();highlight()
  if(innerWidth<=760||window.scrollY>90)window.scrollTo({top:0,behavior:paused?'instant':'smooth'})
 })
 if(oldCol)sc.scrollLeft=Math.round(sc.scrollLeft/oldCol)*col
 highlight();navigation()
}
function navigation(){
 let sc=$('scroll')
 $('prev').disabled=!col||sc.scrollLeft<3
 $('next').disabled=!col||sc.scrollWidth-sc.clientWidth-sc.scrollLeft<3
}
$('scroll').onscroll=navigation
for(let dir of [-1,1])$(dir===1?'next':'prev').onclick=()=>$('scroll').scrollBy({left:dir*col*visible,behavior:paused?'instant':'smooth'})
;[...$('tabs').children].forEach((b,i)=>b.onclick=()=>{metric=i;chart()})
;[...$('units').children].forEach(b=>b.onclick=()=>{unit=b.textContent.slice(1);save('unit',unit);if(data)render()})
function motion(){
 document.body.classList.toggle('paused',paused)
 $('motion').textContent=paused?'Play animations':'Pause animations'
 cancelAnimationFrame(frame);draw(performance.now(),true)
}
$('motion').onclick=()=>{paused=!paused;save('paused',paused);motion()}
$('refresh').onclick=()=>load(undefined,true)
function modal(title,content){
 $('title').textContent=title
 $('content').innerHTML=content
 $('modal').showModal()
 $('modal').scrollTop=0
}
$('close').onclick=()=>$('modal').close()
$('modal').onclick=e=>{if(e.target===$('modal')){
 const r=e.target.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
}}
$('bell').onclick=$('advisory').onclick=openAlerts
$('place').onclick=()=>{
 const saved=get('home')
 modal('Forecast location',(saved?'<button id="myHome">'+icon('pin')+'Saved home</button><button id="forgetHome">Forget saved home</button>':'')+'<button id="locate">'+icon('gps')+'Use my location</button><button id="setHome">'+icon('pin')+'Set home here</button><button id="home">'+icon('pin')+'Grand Rapids, MI</button><form id="zip"><input aria-label="US ZIP code" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required placeholder="US ZIP code"><button>Go</button></form><small id="hint" role="status">Set home here uses your current GPS position. Home is saved in this browser only. Coordinates go to the NWS for forecasts and alerts. ZIP code lookups use Zippopotam.us. Your last forecast is saved on this device.</small><button id="manual" style="margin:18px 0 0">'+icon('refresh',18)+'Refresh forecast</button>')
 const hint=$('hint')
 if(saved){
  $('myHome').onclick=()=>use(saved)
  $('forgetHome').onclick=()=>{
   save('home',null)
   if(same(data?.geo,saved)){
    save('data',null)
    use(home)
   }else $('place').click()
  }
 }
 function use(geo){
  if(!hint.isConnected||!$('modal').open)return
  $('modal').close()
  load(geo.map(v=>+Number(v).toFixed(4)))
 }
 $('home').onclick=()=>use(home)
 $('manual').onclick=()=>{$('modal').close();load(undefined,true)}
 $('locate').onclick=()=>locate(false)
 $('setHome').onclick=()=>locate(true)
 function locate(remember){
  hint.textContent='Finding your location…'
  const failed=()=>hint.textContent='Location unavailable. Allow location access in your browser or enter a US ZIP code.'
  if(!navigator.geolocation)return failed()
  navigator.geolocation.getCurrentPosition(p=>{
   if(!hint.isConnected||!$('modal').open)return
   const geo=[p.coords.latitude,p.coords.longitude].map(v=>+v.toFixed(4))
   if(remember){
    if(p.coords.accuracy>1000){hint.textContent='The location is too broad to save as home. Enable precise location and try again.';return}
    save('home',geo)
    if(!same(get('home'),geo)){hint.textContent='Home could not be saved. Check browser storage access.';return}
   }
   use(geo)
  },failed,{timeout:15000,maximumAge:remember?0:120000,enableHighAccuracy:remember})
 }
 $('zip').onsubmit=async e=>{
  e.preventDefault()
  hint.textContent='Looking up ZIP code…'
  try{
   let r=await json('https://api.zippopotam.us/us/'+e.target.querySelector('input').value)
   let p=r.places[0];use([p.latitude,p.longitude])
  }catch{hint.textContent='Could not find this ZIP code. Check the number or try location access.'}
 }
}
let timer
window.addEventListener('resize',()=>{
 clearTimeout(timer);timer=setTimeout(()=>{fit();if(data)chart()},140)
})
function check(){
 if(fetching)return
 if(Date.now()-lastAttempt>(stale?120000:600000))load()
 else if(data){
  if(hours.length&&stamp(hours[0].endTime)<=Date.now()){render();return}
  if(!selected)dateLabel()
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
setInterval(check,60000)
function start(){
 motion()
 const stored=get('data')
 if(stored?.map || stored?.hours?.length){
  if(Date.now()-stored.saved<86400000){
   data=stored
   stale=true
   render()
  }
 }
 load(stored?.geo || home)
}
start()
