// NWS amounts belong to their complete validTime intervals. Never multiply
// by the number of hours or assume a snow-to-liquid conversion.
const HOUR=3600000
const seriesKeys=['quantitativePrecipitation','snowfallAmount','iceAccumulation']
const scales={
 liquid:[.25,.5,1,2],
 snow:[1,3,6,12],
 ice:[.001,.05,.1,.25]
}
const levels=['Low','Notable','Elevated','High','Very high']
const names=['Liquid equivalent','Snow','Ice']
let durationHours=48,series=[],weatherWindows=[]
function interval(s){
 const [date,d]=s.split('/'),b=stamp(date)
 const m=d.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/)
 if(!m)return [b,b]
 return [b,b+HOUR*((m[1]||0)*24+Number(m[2]||0)+(m[3]||0)/60+(m[4]||0)/3600)]
}
function parseSeries(source){
 const unitCode=source?.uom?.split(':').pop()
 const factor={mm:1/25.4,cm:1/2.54,m:1/.0254,in:1}[unitCode]
 return (source?.values||[]).map(({value,validTime})=>{
  const [from,to]=interval(validTime)
  return {from,to,value:factor&&num(value)!=null&&value>=0?Number((value*factor).toFixed(6)):null}
 }).filter(r=>r.to>r.from).sort((a,b)=>a.from-b.from)
}
function total(rows,from,to){
 let edge=from,sum=0
 for(const r of rows){
  if(r.to<=from||r.from>=to)continue
  if(r.from!==edge||r.to>to||r.value==null)return null
  sum+=r.value;edge=r.to
 }
 return edge===to&&to>from?Number(sum.toFixed(6)):null
}
function initializeAmounts(){
 series=seriesKeys.map(k=>parseSeries(data.grid?.[k]))
 weatherWindows=(data.grid?.weather?.values||[]).map(w=>{
  const [from,to]=interval(w.validTime)
  return {from,to,kinds:(w.value||[]).map(v=>v.weather).filter(Boolean)}
 })
}
function amounts(from,to){
 const values=series.map(s=>total(s,from,to))
 const wet=series[0].filter(r=>r.value>0&&r.from>=from&&r.to<=to)
 const rain=values[0]!=null&&values[1]===0&&values[2]===0&&wet.length>0&&wet.every(r=>{
  const events=weatherWindows.filter(w=>w.from<r.to&&w.to>r.from).flatMap(w=>w.kinds)
  return events.length>0&&events.every(k=>/^(rain|rain_showers|drizzle|thunderstorms)$/.test(k))&&events.some(k=>/rain|drizzle/.test(k))
 })
 return {values,rain,from,to}
}
function magnitude(v,i){
 if(v==null)return -1
 if(i===2&&v>0&&v<scales.ice[0])return 1
 return Object.values(scales)[i].filter(cut=>v>=cut).length
}
function amt(v){
 if(v==null)return 'No data'
 const m=unit==='C'?25.4:1,number=v*m
 return (number>0&&number<.01?'<0.01':Number(number.toFixed(2)))+(unit==='F'?' in':' mm')
}
const shortTime=t=>time(t,{weekday:'short',hour:'numeric',...(new Date(t).getUTCMinutes()?{minute:'2-digit'}:{})})
function windowName(a,b){
 return shortTime(a)+' – '+(nowLabel(a)===nowLabel(b)?time(b,{hour:'numeric'}):shortTime(b))
}
// Locate the heaviest complete 24-hour window of each type even when
// the user is looking at a shorter interval or the event starts later.
function highlights(start){
 const events=series.map((rows,i)=>{
  let best
  for(const r of rows){
   if(r.from<start)continue
   const end=r.from+24*HOUR
   const v=total(rows,r.from,end)
   if(v==null||v<(i===0?.25:i===1?1:.000001)||v<=(best?.v??0))continue
   best={v,from:r.from,to:end,i}
  }
  return best
 }).filter(Boolean)
 if(!events.length)return ''
 return '<div class="peaks"><strong>Peak 24-hour totals</strong>'+events.map(({v,from,to,i})=>{
  const label=i===0&&amounts(from,to).rain?'Rain':names[i]
  return '<div class="level'+magnitude(v,i)+'"><b>'+label+' · '+esc(amt(v))+'</b><span>'+windowName(from,to)+'</span></div>'
 }).join('')+'</div>'
}
function buildAmounts(){
 const panel=$('amounts')
 const start=series[0].find(r=>r.to>Date.now())?.from??series.flat().filter(r=>r.to>Date.now()).sort((a,b)=>a.from-b.from)[0]?.from
 if(!start){panel.innerHTML='<div class="row"><h2>'+icon('rain')+'Precipitation totals</h2></div><p class="missing">NWS accumulation estimates are unavailable for this point.</p>';return}
 const end=start+durationHours*HOUR
 const blocks=series[0].length?series[0]:series.find(s=>s.length)
 const open=$('breakdown')?.open
 const rows=blocks.filter(r=>r.from>=start&&r.to<=end).map(r=>amounts(r.from,r.to))
 const aggregate=amounts(start,end)
 const tiles=aggregate.values.map((v,i)=>{
  const title=i===0&&aggregate.rain?'Rain':names[i],level=magnitude(v,i)
  const partial=series[i].filter(r=>r.from>=start&&r.to<=end&&r.value!=null)
  const last=partial.at(-1)?.to
  const usePartial=v==null&&last&&last<end?total(series[i],start,last):null
  const amount=v??usePartial,tier=magnitude(amount,i)
  const label=tier<0?'No complete estimate':amount===0?'No measurable total':levels[tier]
  return '<div class="acc level'+tier+'"><div class="stathead">'+icon(['rain','cloud','drop'][i],18)+title+'</div><b>'+esc(amt(amount))+'</b><div class="scale">'+[0,1,2,3,4].map(j=>'<i class="'+(j<=tier&&amount>0?'lit':'')+'"></i>').join('')+'</div><small>'+label+(level===-1&&amount!=null?' · through '+shortTime(last):'')+'</small></div>'
 }).join('')
 const details=rows.map(row=>'<tr><th scope="row">'+windowName(row.from,row.to)+'</th>'+row.values.map((v,i)=>'<td class="level'+magnitude(v,i)+'">'+(v===null?'–':esc(amt(v)))+'</td>').join('')+'</tr>').join('')
 const ranges=['Rain / liquid','Snow','Ice'].map((title,i)=>'<tr><th>'+title+'</th>'+Object.values(scales)[i].map((v,j)=>'<td class="level'+(j+1)+'">'+(i===2&&!j?'Trace':esc(amt(v)))+'</td>').join('')+'</tr>').join('')
 panel.innerHTML='<div class="row"><h2>'+icon('rain')+'Precipitation totals</h2><div class="switch" role="group" aria-label="Accumulation window">'+[24,48,72].map(n=>'<button data-window="'+n+'" aria-pressed="'+(durationHours===n)+'">'+n+'h</button>').join('')+'</div></div>'+
  '<div class="times">'+windowName(start,end)+' · Local time'+(start<Date.now()?' · Includes the current NWS period':'')+'</div><div class="totals">'+tiles+'</div>'+highlights(start)+
  '<p class="guide">'+(aggregate.rain?'Only rain is indicated in the wet periods.':'Liquid equivalent includes melted snow and ice. Keep it separate from snow depth.')+'</p>'+
  '<details id="breakdown" '+(open?'open':'')+'><summary>Amounts by time &amp; color guide'+icon('down',17)+'</summary>'+
  '<div class="tables"><table><thead><tr><th>Forecast period</th><th>Liquid</th><th>Snow</th><th>Ice</th></tr></thead><tbody>'+details+'</tbody></table></div>'+
  '<p class="guide">Totals cover complete NWS time blocks. The first may include time already elapsed. A dash means no exact estimate for that block.</p>'+
  '<div class="tables"><table><thead><tr><th>Scale starts</th><th>Notable</th><th>Elevated</th><th>High</th><th>Very high</th></tr></thead><tbody>'+ranges+'</tbody></table></div>'+
  '<p class="guide">Colors compare amounts by precipitation type. These are app thresholds. Official watches and warnings appear under the bell.</p></details>'
 panel.querySelectorAll('[data-window]').forEach(b=>b.onclick=()=>{durationHours=Number(b.dataset.window);buildAmounts();panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})})
}
