const $=id=>document.getElementById(id),home=[42.9634,-85.6681]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const num=v=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null
const pct=v=>num(v)==null?'–':Math.round(v)+'%'
const mph=v=>num(String(v).split(' ')[0])
const direction=d=>num(d)==null?'':['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(d/22.5)%16]
const bearing=s=>{let n='N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ').indexOf(s);return n<0?null:n*22.5}
const toF=c=>num(c)==null?null:c*1.8+32
function get(k){try{return JSON.parse(localStorage.getItem('gov.notugly-'+k))}catch{return null}}
function save(k,v){try{localStorage.setItem('gov.notugly-'+k,JSON.stringify(v))}catch{}}
let data,hours=[],selected=null,metric=0,unit=get('unit')||'F',paused=get('paused')??matchMedia('(prefers-reduced-motion: reduce)').matches
let generation=0,col=0,visible=0,stale=false,lastAttempt=0,notice='',fetching=false
const temp=v=>num(v)==null?'–':Math.round(unit==='F'?v:(v-32)/1.8)+'°'
const speed=v=>num(v)==null?'–':Math.round(unit==='F'?v:v*1.60934)
const speedUnit=()=>unit==='F'?'mph':'km/h'
const time=(t,opts)=>new Date(t).toLocaleString('en-US',{timeZone:data.timeZone,...opts})
const when=t=>time(t,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const nowLabel=t=>time(t,{weekday:'long',month:'long',day:'numeric'})
const localClock=t=>time(t,{hour:'numeric',minute:'2-digit'})
const stamp=t=>new Date(t).getTime()
const url=([lat,lon])=>'https://forecast.weather.gov/MapClick.php?lat='+lat+'&lon='+lon
const api='https://api.weather.gov/'
const same=(a,b)=>String(a)===String(b)
function gridValue(key,t){
 const series=data.grid?.[key]?.values||[]
 for(let entry of series){
  let [s,d]=entry.validTime.split('/'),a=stamp(s)
  if(a>t)break
  let [,days,hours,mins,secs]=d.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/)||[]
  let duration=86400*(days||0)+3600*(hours||0)+60*(mins||0)+Number(secs||0)
  if(a<=t&&t<a+duration*1000)return num(entry.value)
 }
 return null
}
async function json(u,ms=12000){
 const ctrl=new AbortController(),id=setTimeout(()=>ctrl.abort(),ms)
 try{
  let r=await fetch(u,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error('Unavailable')
  return await r.json()
 }finally{clearTimeout(id)}
}
const optional=promise=>promise.catch(()=>null)
function status(msg){
 notice=msg
 $('note').textContent=msg
 $('note').hidden=!msg
}
function busy(value){
 fetching=value
 $('refresh').classList.toggle('busy',value)
 $('refresh').disabled=value
}
function cacheNote(){
 return 'Saved forecast from '+when(data.saved)+'. '+(fetching?'Checking for updates…':'Live refresh unavailable. This saved forecast may be out of date.')
}
async function load(geo=data?.geo||home,manual=false){
 let token=++generation;busy(true);lastAttempt=Date.now()
 let change=data&&!same(data.geo,geo)
 if(change)status('Finding the NWS forecast for this location…')
 else if(manual)status('Refreshing the National Weather Service forecast…')
 else if(stale)status(cacheNote())
 const endpoint=geo.join(',')
 try{
  let requestMap=optional(json(url(geo)+'&FcstType=json'))
  let alerts=optional(json(api+'alerts/active?point='+endpoint))
  let point=await optional(json(api+'points/'+endpoint,6500))
  let p=point?.properties
  let gridUrl=p?.forecastGridData||(same(geo,home)?api+'gridpoints/GRR/41,47':null)
  let hourly=p?.forecastHourly||(gridUrl&&gridUrl+'/forecast/hourly')
  let [map,h,g,a]=await Promise.all([requestMap,hourly?optional(json(hourly)):null,gridUrl?optional(json(gridUrl)):null,alerts])
  if(token!==generation)return
  if(!map?.time?.startValidTime?.length||!map.data?.text?.length)map=null
  if(!h?.properties?.periods?.length)h=null
  if(!map&&!h)throw Error('No forecast available')
  let fallback=null
  if(!map&&gridUrl)fallback=await optional(json(gridUrl+'/forecast'))
  if(token!==generation)return
  let near=p?.relativeLocation?.properties
  let tz=p?.timeZone||(same(geo,home)?'America/Detroit':null)
  if(!tz)throw Error('Unknown time zone')
  let {apparentTemperature,skyCover,windGust,quantitativePrecipitation,snowfallAmount,iceAccumulation,weather}=g?.properties||{}
  let useOld=!change&&data?.hours?.some(x=>stamp(x.endTime)>Date.now())&&!h
  data={geo,city:same(geo,home)?'Grand Rapids':near?.city||map?.location?.areaDescription||'My location',state:same(geo,home)?'MI':near?.state,timeZone:tz,astronomicalData:p?.astronomicalData,map,fallback:fallback?.properties?.periods,
    hours:h?.properties.periods||(useOld?data.hours:[]),issued:h?.properties.updateTime||(useOld?data.issued:null),cachedHours:!!useOld,grid:{apparentTemperature,skyCover,windGust,quantitativePrecipitation,snowfallAmount,iceAccumulation,weather},alerts:a?.features?.map(f=>f.properties)??null,saved:Date.now()}
  if(change){selected=null;$('scroll').scrollLeft=0}
  stale=false;save('data',data);busy(false)
  render()
  let warnings=[]
  if(!map)warnings.push('The point forecast page is unavailable. Showing the NWS grid forecast.')
  if(!h||!hours.length)warnings.push(useOld?'Showing saved hourly data from '+when(data.issued)+'.':'Hourly forecast unavailable.')
  if(!a)warnings.push('Live alerts unavailable. Try refreshing.')
  if(map&&Date.now()-stamp(map.creationDate)>86400000)warnings.push('This NWS point forecast is over a day old.')
  status(warnings.join(' '))
  if(manual&&!warnings.length){
   status('Forecast refreshed at '+localClock(Date.now())+'.')
   setTimeout(()=>{if(token===generation)status('')},2700)
  }
 }catch(e){
  if(token!==generation)return
  busy(false)
  if(change){status('Could not load that location. Still showing '+data.city+'. Choose a US location or try again.');return}
  if(!data){
   $('date').textContent='Forecast unavailable'
   $('current').innerHTML='<button onclick="load()">Try again</button>'
   status('Could not reach the National Weather Service.');return
  }
  stale=true;render();status(cacheNote())
 }
}
function forecast(){
 let m=data.map
 if(!m)return (data.fallback||[]).map(p=>({name:p.name,t:p.startTime,end:p.endTime,day:p.isDaytime,temp:p.temperature,short:p.shortForecast,desc:p.detailedForecast,pop:num(p.probabilityOfPrecipitation?.value)}))
 return m.time.startValidTime.map((t,i)=>({name:m.time.startPeriodName[i],t,day:/high/i.test(m.time.tempLabel[i]),temp:num(m.data.temperature[i]),short:m.data.weather[i],desc:m.data.text[i],end:m.time.startValidTime[i+1],pop:num(m.data.pop?.[i])}))
}
function alertList(){
 return (data.alerts||[]).filter(a=>a.messageType!=='Cancel'&&(!a.expires||stamp(a.expires)>Date.now())&&(!a.ends||stamp(a.ends)>Date.now()))
}
function hazardNames(){
 let labels=alertList().map(a=>a.event)
 if(Date.now()-data.saved<86400000&&!(Date.now()-stamp(data.map?.creationDate)>86400000)){
  const hazards=data.map?.data?.hazard
  if(Array.isArray(hazards))labels.push(...hazards)
 }
 return [...new Set(labels.filter(Boolean))]
}
function render(){
 if(!data)return
 $('city').textContent=locationLabel()
 initializeAmounts()
 document.title=$('city').textContent+' • Gov.notugly'
 hours=data.hours.filter(p=>stamp(p.endTime)>Date.now()).slice(0,72)
 if(!hours.some(p=>p.startTime===selected))selected=null
 let labels=hazardNames()
 $('bell').classList.toggle('on',!!labels.length)
 $('bell').setAttribute('aria-label',labels.length?'Weather alerts, '+labels.join(', '):'Weather alerts')
 $('advisory').hidden=!labels.length
 $('advisory').innerHTML=icon('warn',18)+esc(labels[0])+(labels.length>1?' +'+(labels.length-1):'')+icon('right',16)
 Array.from($('units').children).forEach(b=>b.setAttribute('aria-pressed',b.textContent==='°'+unit))
 let message=data.issued?'Hourly forecast issued '+when(data.issued):''
 $('updated').textContent=message
 renderHero();renderDays();chart();buildAmounts()
}
function dateLabel(){
 let t=selected?stamp(selected):stale?data.saved:Date.now()
 $('date').innerHTML=(selected?'<button id="back">Now</button>':'')+nowLabel(t)+'<b></b>'+localClock(t)
 if(selected)$('back').onclick=back
}
function renderHero(){
 dateLabel()
 let h=hours.find(p=>p.startTime===selected)||hours[0]
 let obs=data.map?.currentobservation,actual=!selected&&num(obs?.Temp)!=null
 let t=h?stamp(h.startTime):data.saved
 let periods=forecast(),first=periods[0]

 let value=actual?num(obs.Temp):h?.temperature??first?.temp
 let desc=actual&&obs.Weather&&obs.Weather!=='NA'?obs.Weather:h?.shortForecast||first?.short||'Unavailable'
 let day=actual&&obs.Weatherimage?/^(?!n)/i.test(obs.Weatherimage):h?.isDaytime??first?.day
 let feels=actual?(num(obs.WindChill)??num(obs.HeatIndex)):toF(gridValue('apparentTemperature',t))
 let wind=actual?num(obs.Winds):mph(h?.windSpeed)
 let angle=actual?num(obs.Windd):bearing(h?.windDirection)
 let humidity=actual?num(obs.Relh):num(h?.relativeHumidity?.value)
 let precip=num(h?.probabilityOfPrecipitation?.value)
 let vis=actual?num(obs.Visibility):null
 let clouds=gridValue('skyCover',t)
 let sub=[]
 if(feels!=null)sub.push('Feels like '+temp(feels))
 if(selected||!actual)sub.push(h?'Hourly forecast':'Point forecast')
 if(!selected&&first){
  if(first.day)sub.push('High '+temp(first.temp))
  let low=first.day?periods[1]:first
  if(low&&!low.day)sub.push('Low '+temp(low.temp))
 }
 $('current').innerHTML='<div class="enter"><div class="big"><h1>'+temp(value).replace('°','<span>°</span>')+'</h1>'+wx(desc,day)+'</div><div class="condition '+(desc.length>24?'long':'')+'">'+esc(desc)+'</div><div class="sub">'+sub.join('<em></em>')+'</div><button class="readMore" data-read="">Forecast details'+icon('right',15)+'</button></div>'
 let start=Math.max(0,hours.indexOf(h)),values=Array.from({length:12},(_,i)=>num(hours[start+2*i]?.probabilityOfPrecipitation?.value))
 const tile=(key,title,reading,color,gauge,caption)=>'<div class="metric" style="--t:'+color+'" title="'+esc(caption||title)+'"><div><div class="stathead">'+icon(key)+title+'</div><div class="reading enter">'+reading+'</div></div><div class="graphic">'+mini(key,gauge,values)+'</div></div>'
 $('stats').innerHTML=tile('rain','Precipitation',pct(precip),'#82c9ff',precip,'Chance this hour. Bars show every two hours over the next 24 hours.')+
 tile('drop','Humidity',pct(humidity),'#67e5e5',humidity)+
 tile('wind','Wind',speed(wind)+'<small>'+(wind!=null?speedUnit()+' '+(wind?direction(angle):''):'')+'</small>','#c2afff',angle,'Wind from '+direction(angle))+
 (vis!=null?tile('eye','Visibility',Number((vis*(unit==='F'?1:1.60934)).toFixed(2))+'<small>'+(unit==='F'?'mi':'km')+'</small>','#ffc085'):tile('cloud','Cloud cover',pct(clouds),'#b9dafa'))
 scene(desc,day,wind,precip)
 let detail=$('detail');detail.hidden=!selected
 if(selected){
  let gust=gridValue('windGust',t)
  let mps=data.grid?.windGust?.uom?.endsWith(':m_s-1')
  detail.innerHTML='<strong>'+time(t,{weekday:'short',hour:'numeric'})+' · '+esc(desc)+'</strong><span>Dew point '+temp(toF(h.dewpoint?.value))+'</span>'+
    (gust!=null?'<span>Gusts '+speed(gust*(mps?2.23694:.621371))+' '+speedUnit()+'</span>':'')+'<button id="reset">Back to now</button>'
  $('reset').onclick=back
 }
}
function back(){selected=null;renderHero();highlight();$('scroll').scrollTo({left:0,behavior:paused?'instant':'smooth'})}
function highlight(){
 document.querySelectorAll('.hour').forEach((b,i)=>{
  let chosen=selected===hours[i].startTime
  b.classList.toggle('chosen',chosen);b.setAttribute('aria-pressed',chosen)
 })
}
function renderDays(){
 let periods=forecast(),groups=[]
 for(let p of periods){
  if(p.day||!groups.length||groups.at(-1).night)groups.push({})
  groups.at(-1)[p.day?'day':'night']=p
 }
 let temps=periods.map(p=>p.temp).filter(t=>t!=null),lo=Math.min(...temps),hi=Math.max(...temps)
 const pos=t=>(t-lo)/Math.max(1,hi-lo)*98
 const prose=p=>p?'<section class="periodBrief"><h3>'+esc(p.name)+'</h3>'+forecastBrief(p,periods)+'</section>':''
 let opened=[...$('days').children].map(d=>d.open)
 $('days').innerHTML=groups.map(({day,night},i)=>{
  let p=day||night,l=night?.temp??day?.temp,h=day?.temp??night?.temp
  let name=p.name.length>12?time(p.t,{weekday:'long'}):p.name
  return '<details '+(opened[i]?'open':'')+'><summary><span>'+esc(name)+'</span>'+wx(p.short,p.day)+'<span class="pop">'+(p.pop!=null?icon('drop',16)+pct(p.pop):'')+'</span><span class="range"><span>'+(night?temp(l):'')+'</span><div><b style="left:'+pos(Math.min(l,h))+'%;width:'+Math.abs(pos(h)-pos(l))+'%"></b></div><span>'+(day?temp(h):'')+'</span></span>'+icon('down',16)+'</summary>'+prose(day)+prose(night)+'</details>'
 }).join('')||'<p class="nightday">Daily forecast unavailable.</p>'
 let p=periods[0]
 $('summary').innerHTML='<div class="row"><h2>'+icon('cloud')+esc(p?.name||'Forecast')+'</h2></div>'+(p?'<div class="digest">'+forecastBrief(p,periods)+'</div>':'<p>Daily forecast unavailable.</p>')+'<small>'+(data.map?'Forecast.weather.gov':'NWS grid forecast')+(data.map?.creationDate?' · '+when(data.map.creationDate):'')+'</small>'
 let o=data.map?.currentobservation
 let lines=[]
 const add=(label,v)=>lines.push('<div class="split"><span>'+label+'</span><strong>'+esc(v)+'</strong></div>')
 if(o){
  if(num(o.Dewp)!=null)add('Dew point',temp(o.Dewp))
  if(num(o.Altimeter)!=null)add('Pressure',unit==='F'?(num(o.SLP)??o.Altimeter/33.86389).toFixed(2)+' inHg':o.Altimeter+' hPa')
  if(num(o.Gust)!=null)add('Wind gusts',speed(o.Gust)+' '+speedUnit())
 }
 let sun=data.astronomicalData
 if(sun?.sunrise&&sun?.sunset&&nowLabel(sun.sunrise)===nowLabel(data.saved)){
  add('Sunrise',localClock(sun.sunrise));add('Sunset',localClock(sun.sunset))
 }
 $('extra').innerHTML='<div class="row"><h2>'+icon('sun')+'Local details</h2></div>'+lines.join('')+'<small>'+(o?esc(o.name)+'<br>'+esc(o.id)+' · '+esc(o.Date?.replace(/(\d\d:\d\d) [ap]m/i,'$1')):'NWS hourly forecast')+'</small>'
}
