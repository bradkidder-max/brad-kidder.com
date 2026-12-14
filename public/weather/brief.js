function isHome(){return data&&same(data.geo,get('home'))}
function locationLabel(){
 return (isHome()?'Home · ':'')+[data.city,data.state].filter(Boolean).join(', ')
}
function sentence(s){return String(s||'').replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+(?=[A-Z*])/)[0]}
function summaryRows(rows){
 return '<ul class="brief">'+rows.map(([k,t])=>'<li>'+icon(k,19)+'<span>'+esc(t)+'</span></li>').join('')+'</ul>'
}
function impactCard(parts){
 return '<div class="impact"><h3>'+icon('pin',18)+'Impacts '+(isHome()?'near home':'in '+esc(data.city))+'</h3>'+
 parts.filter(Boolean).map(s=>'<p>'+esc(s)+'</p>').join('')+
 '<small>'+(isHome()?'Your saved forecast point · Local conditions can vary by street.':
 same(data.geo,home)?'Grand Rapids city center · Set home in Locations for a closer forecast.':'Selected forecast point · Local conditions can vary by street.')+'</small></div>'
}
function periodHours(from,to){
 return data.hours.filter(h=>stamp(h.startTime)<to&&stamp(h.endTime)>Math.max(from,Date.now()))
}
function peakWindow(list,metric){
 const usable=list.filter(h=>metric(h)!=null)
 if(!usable.length)return null
 const value=Math.max(...usable.map(metric))
 const index=usable.findIndex(h=>metric(h)===value)
 let last=index
 while(last+1<usable.length&&metric(usable[last+1])===value&&stamp(usable[last].endTime)===stamp(usable[last+1].startTime))last++
 return {value,label:windowName(stamp(usable[index].startTime),stamp(usable[last].endTime))}
}
const probability=h=>num(h.probabilityOfPrecipitation?.value)
function pointImpact(from,to,subject,alert=false){
 const list=periodHours(from,to)
 const snow=/snow|winter|blizzard|ice|freezing|sleet|flurr/i.test(subject)
 const precip=snow||/rain|storm|flood|shower|drizzle/i.test(subject)
 const wind=/windy|strong winds|wind advisory|high wind|gale/i.test(subject)
 const result=[]
 if(!data.cachedHours&&list.length){
  const chance=peakWindow(list,probability)
  const gust=peakWindow(list,h=>mph(h.windSpeed))
  const temps=list.map(h=>num(h.temperature)).filter(t=>t!=null)
  if(precip&&chance&&chance.value>0){
   result.push('Highest hourly precipitation chance here is '+pct(chance.value)+' ('+chance.label+').')
  }
  if(snow&&temps.length){
   const freeze=list.find(h=>num(h.temperature)!=null&&h.temperature<=32&&/snow|freezing|sleet|flurr|ice/i.test(h.shortForecast))
   if(freeze)result.push('Wintry precipitation is possible at '+temp(freeze.temperature)+' around '+shortTime(stamp(freeze.startTime))+'. Untreated steps and roads could get slick.')
  }
  if(!precip&&!alert&&temps.length&&Math.min(...temps)<=32){
   const cold=peakWindow(list,h=>num(h.temperature)==null?null:-h.temperature)
   result.push('Coldest stretch is '+cold.label+' near '+temp(-cold.value)+'.')
  }
  if((wind||(!alert&&!result.length&&gust?.value>=15))&&gust&&gust.value>0){
   result.push('Strongest sustained wind is forecast for '+gust.label+' at '+speed(gust.value)+' '+speedUnit()+'.')
  }
  if(!result.length&&temps.length&&!alert){
   if(chance&&chance.value<10)result.push('Precipitation stays below a 10% chance across the available hours.')
   else result.push('Hourly temperatures range from '+temp(Math.min(...temps))+' to '+temp(Math.max(...temps))+'.')
  }
 }
 if(precip&&Number.isFinite(from)&&Number.isFinite(to)){
  const a=amounts(from,to)
  const main=snow?1:0
  if(a.values[main]>0){
   const label=snow?'snow':a.rain?'rain':'liquid equivalent'
   result.push('NWS point estimate for this period is '+amt(a.values[main])+' of '+label+'.')
  }
 }
 return result
}
function forecastBrief(p,periods,oneHour=null){
 const i=periods.findIndex(x=>x.t===p.t)
 const from=oneHour?stamp(oneHour.startTime):stamp(p.t),to=oneHour?stamp(oneHour.endTime):stamp(periods[i+1]?.t||p.end)||(from+12*HOUR)
 const list=periodHours(from,to)
 const chance=oneHour?probability(oneHour):p.pop
 const title=oneHour?oneHour.shortForecast:p.short
 const degrees=oneHour?oneHour.temperature:p.temp
 const wind=peakWindow(list,h=>mph(h.windSpeed))
 const windText=(p.desc||'').split(/(?<=[.?!])\s+/).find(s=>/\bwind(s|y)?\b/i.test(s))
 const humidity=peakWindow(list,h=>num(h.relativeHumidity?.value))
 const last=wind&&!data.cachedHours?(wind.value?'Wind '+(oneHour?oneHour.windDirection+' ':'up to ')+speed(wind.value)+' '+speedUnit():'Calm wind')+(oneHour&&humidity?' · Humidity '+pct(humidity.value):''):windText||'Wind details unavailable'
 const rows=[['cloud',title||sentence(p.desc)],['clock',(oneHour?shortTime(from):p.day?'High':'Low')+' '+temp(degrees)+(chance==null?'':' · '+pct(chance)+' chance of precipitation')],['wind',last]]
 const parts=pointImpact(from,to,title+' '+(oneHour?'':p.desc))
 if(!parts.length)parts.push('No more detailed hourly impacts are available for this period.')
 const accum=(p.desc||'').split(/(?<=[.?!])\s+/).find(s=>/accumulation|rainfall amounts/i.test(s))
 if(accum&&!oneHour&&!parts.some(s=>s.includes('point estimate')))parts.push(accum)
 return summaryRows(rows)+impactCard(parts)+'<h3 class="original">Full NWS forecast · '+esc(p.name)+'</h3><p class="originalText">'+esc(p.desc||p.short)+'</p>'
}
function openForecast(index){
 const periods=forecast()
 if(!periods.length){modal('Forecast details','<p>The full NWS forecast is unavailable. Please refresh and try again.</p>');return}
 const h=selected&&index==null?hours.find(h=>h.startTime===selected):null
 const i=index??(h?Math.max(0,periods.findLastIndex(p=>stamp(p.t)<=stamp(h.startTime))):0)
 const p=periods[i]
 if(!p)return
 modal(h?shortTime(stamp(h.startTime))+' forecast':p.name,
  '<div class="reader">'+(stale?'<small>Saved '+when(data.saved)+'</small>':'')+
  forecastBrief(p,periods,h)+
  '<div class="turn">'+(i?'<button data-read="'+(i-1)+'">'+icon('left',17)+esc(periods[i-1].name)+'</button>':'')+(h?'<button data-read="'+i+'">'+esc(p.name)+'</button>':'')+(i+1<periods.length?'<button data-read="'+(i+1)+'">'+esc(periods[i+1].name)+icon('right',17)+'</button>':'')+'</div></div>')
}
function field(text,key){
 const re=new RegExp('(?:^|\\n)\\s*\\*?\\s*(?:'+key+')\\s*\\.{3}\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\s*[A-Z]|\\n\\s*\\n|\\n&&|$)','i')
 return (text.match(re)?.[1]||'').replace(/\s+/g,' ').trim()
}
async function readProduct(link,name){
 const u=new URL(link.replaceAll('&amp;','&'),'https://forecast.weather.gov')
 if(u.origin!=='https://forecast.weather.gov'||u.pathname!=='/showsigwx.php')return null
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),9000)
 try{
  const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,redirect:'error'})
  if(!r.ok)return null
  const html=await r.text()
  const clean=s=>s.replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').trim()
  const sections=[...html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>\s*<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)]
  return sections.filter(m=>clean(m[1]).toLowerCase()===name.toLowerCase()).map(m=>clean(m[2])).join('\n\n')||null
 }finally{clearTimeout(timer)}
}
const formatTime=t=>time(t,{weekday:'short',hour:'numeric',minute:'2-digit',timeZoneName:'short'})
function alertBrief(item,product,pending){
 const {event,a}=item
 const prior=a?.expires&&stamp(a.expires)<=Date.now()
 const content=product||[a?.description,a?.instruction].filter(Boolean).join('\n\n')
 const what=field(content,'WHAT')||field(content,'HAZARD')||sentence(a?.description)||event
 const impact=field(content,'IMPACTS?')||field(a?.description||'','IMPACTS?')
 const start=stamp(a?.onset||a?.effective),end=stamp(a?.ends)
 const timing=field(content,'WHEN')||(Number.isFinite(start)&&Number.isFinite(end)?formatTime(start)+' to '+formatTime(end):Number.isFinite(end)?'Until '+formatTime(end):'Timing not specified')
 const advice=sentence(impact)||sentence(a?.instruction)||field(content,'WHERE')||a?.areaDesc||'See affected areas below.'
 let rows=summaryRows([['cloud',what],['clock',timing],['warn',advice]])
 let parts=[]
 if(impact&&impact!==advice)parts.push(impact.slice(advice.length).trim())
 if(Number.isFinite(start)&&Number.isFinite(end)&&end>start&&end>Date.now())parts.push(...pointImpact(start,end,event,true))
 if(!parts.filter(Boolean).length)parts.push(impact||'The NWS includes this point in the affected area. Street-level impacts are not specified.')
 const stampText=a?.sent?'Issued '+when(a.sent)+' · '+esc(a.senderName||'NWS'):'NWS point forecast'
 const warning=prior?'<p class="caution">The point forecast still lists this alert. The last bulletin expired '+when(a.expires)+'. Its details may have changed.</p>':''
 const intro='<div class="alertTitle">'+icon('warn',19)+esc(event)+'</div>'
 if(!content)return intro+'<p>'+(pending?'Loading the NWS bulletin…':'NWS lists this alert but the full text is unavailable. Try refreshing.')+'</p>'
 return intro+warning+rows+impactCard(parts)+'<h3 class="original">Full NWS bulletin</h3><small>'+stampText+'</small>'+
 '<p class="originalText">'+esc(!product&&a?.headline?a.headline+'\n\n':'')+esc(content)+'</p>'
}
let alertRequest=0
function openAlerts(){
 if(!data)return
 const id=++alertRequest,snapshot=data
 const names=hazardNames(),active=alertList(),posted=data.map?.data||{}
 const entries=names.flatMap(event=>{
  const list=active.filter(a=>a.event===event)
  const link=posted.hazardUrl?.[posted.hazard?.indexOf(event)]
  if(list.length)return list.map(a=>({event,a,link:list.length===1?link:null}))
  const a=(data.alerts||[]).filter(a=>a.event===event&&(!a.ends||stamp(a.ends)>Date.now())&&a.messageType!=='Cancel').sort((x,y)=>stamp(y.sent)-stamp(x.sent))[0]
  return [{event,a,link}]
 })
 const empty=data.alerts&&!stale?'No active NWS alerts for this location.':'Live alerts unavailable. Try refreshing.'
 modal('Weather alerts',(stale?'<p class="caution">Saved '+when(data.saved)+'. Live alerts may have changed.</p>':'')+
   (entries.map((item,i)=>'<article class="reader" id="bulletin'+i+'">'+alertBrief(item,null,!!item.link&&!stale)+'</article>').join('')||'<p>'+empty+'</p>')+
   '<button id="retryAlerts">'+icon('refresh',16)+'Refresh alerts</button>')
 $('retryAlerts').onclick=async()=>{
  const b=$('retryAlerts');b.disabled=true;b.textContent='Refreshing…'
  await load(data.geo)
  if(b.isConnected&&$('modal').open)openAlerts()
 }
 entries.forEach(async(item,i)=>{
  if(!item.link||stale)return
  const block=$('bulletin'+i)
  const raw=await optional(readProduct(item.link,item.event))
  if(id!==alertRequest||snapshot!==data||!block.isConnected)return
  block.innerHTML=alertBrief(item,raw,false)
 })
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-read]')
 if(btn)openForecast(btn.dataset.read===''?undefined:Number(btn.dataset.read))
})
