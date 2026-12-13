// Saved profile estimates and sample availability only. No bookings are persisted.
const offers=[[45,5600],[60,7100],[30,4100],[60,6600],[45,5100],[90,9700]]
export function offer(service:number,barber:string){
  if(!offers[service]||(barber==='barber2'&&service===3)||(barber==='barber4'&&service===4))return null
  const [minutes,price]=offers[service]
  return {minutes,price:price.toLocaleString('hu-HU',{minimumIntegerDigits:1,useGrouping:true})+' Ft'}
}
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Budapest',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export function shopNow(){
  const parts=Object.fromEntries(clock.formatToParts(new Date()).map(p=>[p.type,+p.value]))
  return {day:Date.UTC(parts.year,parts.month-1,parts.day),minute:parts.hour*60+parts.minute}
}
export const dayMs=86400000
export function time(min:number){
  return [Math.floor(min/60),min%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function slots(day:number,barber:string,service:number,now:ReturnType<typeof shopNow>){
  const item=offer(service,barber)
  if(!item||day<now.day||day>=now.day+28*dayMs)return []
  const dow=new Date(day).getUTCDay()
  const [start,end]=dow===0?[480,1260]:barber==='barber1'?[570,1080]:dow>=5?[570,1230]:[540,1200]
  const seed=day/dayMs+barber.charCodeAt(2)+barber.length
  if(seed%11===0)return []
  const times:number[]=[]
  for(let m=start,i=0;m+item.minutes<=end;m+=item.minutes,i++){
    if((i+seed)%4!==0&&(day!==now.day||m>=now.minute+30))times.push(m)
  }
  return times
}
