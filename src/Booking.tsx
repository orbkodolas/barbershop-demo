import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,CalendarDays,Check,ChevronLeft,ChevronRight,Clock3,MapPin,Pencil,Scissors,X} from 'lucide-react'
import {route,address,crew,media,services,workFile} from './catalog'
import {smoothScroll} from './smoothScroll'
import {useBookingMotion} from './bookingMotion'
import {dayMs,offer,shopNow,slots,time} from './demoSlots'
import {submitBooking} from './bookingApi'

type Selection={service?:number,barber?:string}
const Open=createContext<(choice:Selection)=>void>(()=>{})
export function Book({label='Időpontfoglalás',before,link,service,barber}:Selection&{label?:string,before?:()=>void,link?:boolean}){
  const show=useContext(Open)
  return <button className={link?'textlink bookLink':'book'} aria-haspopup="dialog" onClick={()=>{before?.();show({service,barber})}}>
    {link?label:<span>{label}</span>}<ArrowUpRight size={link?16:20}/>
  </button>
}
export function BookingProvider({children,logo,music}:{children:ReactNode,logo:ReactNode,music:ReactNode}){
  const [choice,show]=useState<Selection|null>(null)
  return <Open.Provider value={show}>{children}
    {choice&&<Booking initial={choice} music={music} logo={logo} dismiss={()=>show(null)}/>}
  </Open.Provider>
}
const titles=['Szolgáltatás','Borbély','Időpont','Adataid','Az időpontod']
const days=['V','H','K','Sze','Cs','P','Szo']
const date=(day:number,opts:Intl.DateTimeFormatOptions)=>new Date(day).toLocaleDateString('hu-HU',{...opts,timeZone:'UTC'})
const longDate=(day:number)=>date(day,{month:'long',day:'numeric',weekday:'long'})
function Booking({initial,logo,music,dismiss}:{music:ReactNode,initial:Selection,logo:ReactNode,dismiss:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const pane=useRef<HTMLDivElement>(null)
  const [step,go]=useState(initial.service===undefined?0:1)
  const [svc,setSvc]=useState(initial.service??-1)
  const [id,setId]=useState(initial.barber??'')
  const [now,setNow]=useState(shopNow)
  const [day,setDay]=useState(now.day)
  const [minute,setMinute]=useState(-1)
  const [contact,edit]=useState({name:'',phone:'',email:''})
  const [error,warn]=useState('')
  const [sending,setSending]=useState(false)
  const person=crew.find(b=>b.id===id)
  const item=person?offer(svc,id):null
  const avail=slots(day,id,svc,now)
  const offset=Math.max(0,Math.floor((day-now.day)/(dayMs*7))*7)
  const week=Array.from({length:7},(_,i)=>now.day+(offset+i)*dayMs)
  useBookingMotion(ref,step,day,week[0])
  const firstMonth=date(week[0],{month:'short'})
  const lastMonth=date(week[6],{month:'short'})
  const fee=item&&item.minutes+' perc · '+item.price
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    const timer=setInterval(()=>setNow(shopNow()),30000)
    return ()=>{clearInterval(timer);dialog.close()}
  },[])
  useEffect(()=>{
    const body=pane.current!
    body.scrollTop=0
    body.querySelector('h2')?.focus({preventScroll:true})
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    return smoothScroll(body).destroy
  },[step])
  function chooseDay(d:number){setDay(d);setMinute(-1);warn('')}
  function select(s:number,b:string){
    setId(b);setSvc(s)
    const start=shopNow()
    setNow(start)
    let d=start.day
    while(d<start.day+27*dayMs&&!slots(d,b,s,start).length)d+=dayMs
    chooseDay(d);go(2)
  }
  function changeWeek(dir:number){
    const first=now.day+(offset+7*dir)*dayMs
    const dates=Array.from({length:7},(_,i)=>first+i*dayMs)
    chooseDay(dates.find(d=>slots(d,id,svc,now).length)??first)
  }
  function back(){
    if(step===1&&svc>=0)setId('')
    go(step-1);warn('')
  }
  const done=step===4
  return <dialog className="reserve" data-lenis-prevent ref={ref} aria-labelledby="reserveTitle"
    onCancel={e=>{if(e.target===e.currentTarget){e.preventDefault();dismiss()}}} onClick={e=>{if(e.target===ref.current)dismiss()}}>
    <div className="resLayout">
      <aside className="resSide">
        <img src={media('studio.jpg')} alt=""/>
        <div className="resLogo">{logo}<span>Barber Shop</span></div>
        <div className="resPlace"><MapPin size={16}/>Orosháza</div>
        <div className="resCaption"><strong>Időpont&shy;foglalás</strong>{address}</div>
      </aside>
      <div className="resPanel">
        <div className="resTop">
          {step>0&&!done&&<button aria-label="Vissza" onClick={back}><ArrowLeft size={20}/></button>}
          <span>{done?'ICON':('0'+(step+1)+' / 04')}</span>
          {music}
          <button className="resClose" aria-label="Foglalás bezárása" onClick={dismiss}><X size={21}/></button>
        </div>
        <div className="resProgress" aria-hidden="true"><div/></div>
        <div ref={pane} className="resBody">
          <div className="resStep" key={step}>
            <h2 tabIndex={-1} id="reserveTitle">{titles[step]}</h2>
            {step===0&&<>
              {person?<div className="resHint">Borbélyod · {person.name} <button onClick={()=>setId('')}>Módosítás</button></div>:<p>Milyen szolgáltatást szeretnél?</p>}
              {services.map(([title,duration,price],i)=>{
                const quote=person?offer(i,id):null
                if(person&&!quote)return null
                return <button key={title} className="resService" onClick={()=>person?select(i,id):(setSvc(i),go(1))}>
                  <span>{title}<small><Clock3 size={13}/>{quote?.minutes??duration} perc</small></span>
                  <b>{quote?.price??price+' Ft'}</b><ChevronRight size={18}/>
                </button>
              })}
            </>}
            {step===1&&<>
              <p>{services[svc][0]}{svc===4?' · 16 éves korig':''}</p>
              <div className="resCrew">{crew.map(b=>{
                const q=offer(svc,b.id)
                return q&&<button key={b.id} onClick={()=>select(svc,b.id)}>
                  <div className={'resPortrait '+b.id}><img src={media(b.id+'0.png')} alt=""/><ArrowUpRight size={30}/></div>
                  <strong>{b.name}</strong><small>{b.role}</small>
                  <b>{q.minutes} perc · {q.price}</b>
                </button>
              })}</div>
            </>}
            {step===2&&person&&<>
              <button className="resPerson" onClick={()=>go(1)}>
                <img src={media(id+'0.png')} alt=""/><span>{person.name} · {services[svc][0]}<small>{fee}</small></span><Pencil size={16}/>
              </button>
              <References person={person}/>
              <div className="resWeek"><button disabled={!offset} aria-label="Előző hét" onClick={()=>changeWeek(-1)}><ChevronLeft/></button>
                {firstMonth===lastMonth?date(day,{year:'numeric',month:'long'}):date(week[0],{year:'numeric',month:'short'})+' – '+date(week[6],{year:'numeric',month:'short'})}
                <button disabled={offset>=21} aria-label="Következő hét" onClick={()=>changeWeek(1)}><ChevronRight/></button></div>
              <div className="resDays">{week.map(d=>{
                const dt=new Date(d),full=!slots(d,id,svc,now).length
                return <button key={d} aria-label={longDate(d)+(full?', betelt':'')} aria-pressed={day===d} onClick={()=>chooseDay(d)}>
                  <small>{days[dt.getUTCDay()]}</small><b>{dt.getUTCDate()}</b><i className={full?'full':''}/>
                </button>
              })}</div>
              <div className="resDate">{longDate(day)}</div>
              {!!error&&<p role="alert">{error}</p>}
              {avail.length===0?<p className="resEmpty">Erre a napra nincs több időpont. Válassz másik napot.</p>:
                <div className="resTimes">{avail.map(m=><button key={m} aria-pressed={minute===m} onClick={()=>{setMinute(m);warn('');go(3)}}>{time(m)}</button>)}</div>}
            </>}
            {done&&person&&item&&<>
              <div className="appointment">
                <div className="appointmentTime">
                  <div><CalendarDays size={17}/>{date(day,{year:'numeric',month:'long',day:'numeric'})}</div>
                  <strong>{time(minute)}<span>–</span>{time(minute+item.minutes)}</strong>
                  <div>{date(day,{weekday:'long'})}<span>·</span>{item.minutes} perc</div>
                </div>
                <div className="appointmentBarber">
                  <div className={'resPortrait '+id}><img src={media(id+'0.png')} alt=""/></div>
                  <div><small>Borbélyod</small><strong>{person.name}</strong></div>
                </div>
                <div className="appointmentPrice"><Scissors size={18}/>{services[svc][0]}<b>{item.price}</b></div>
                <a className="appointmentPlace" href={route} target="_blank" rel="noopener noreferrer" aria-label={'Útvonaltervezés · '+address}>
                  <MapPin size={19}/><span>ICON Barber Shop<small>{address}</small></span><ArrowUpRight size={20}/>
                </a>
              </div>
              <button className="resSubmit" onClick={dismiss}><span>Bezárás</span><Check size={19}/></button>
            </>}
            {step===3&&person&&item&&<>
              <div className="resTicket">
                <div><Scissors size={18}/><span>{services[svc][0]}<small>{person.name} · {fee}</small></span>
                  <button aria-label="Szolgáltatás módosítása" onClick={()=>go(0)}><Pencil size={16}/></button>
                </div>
                <div><CalendarDays size={18}/><span>{longDate(day)}<small>{time(minute)} – {time(minute+item.minutes)}</small></span>
                  <button aria-label="Időpont módosítása" onClick={()=>go(2)}><Pencil size={16}/></button>
                </div>
              </div>
                <form method="dialog" onSubmit={async e=>{
                  e.preventDefault()
                  const fresh=shopNow()
                  if(!slots(day,id,svc,fresh).includes(minute)){
                    setNow(fresh);chooseDay(Math.max(day,fresh.day));warn('Az időpont már nem elérhető. Válassz másikat.');go(2);return
                  }
                  setSending(true);warn('')
                  try{
                    await submitBooking({service:svc,barber:id,
                      date:new Date(day).toISOString().slice(0,10),minute,
                      name:contact.name,phone:contact.phone,email:contact.email})
                    edit({name:'',phone:'',email:''});go(4)
                  }catch(err){
                    warn(err instanceof Error?err.message:'Hiba történt a foglaláskor. Próbáld újra.')
                  }finally{setSending(false)}
                }}>
                  <label>Teljes név<input required autoComplete="name" placeholder="Kiss Ádám" maxLength={100} pattern=".*\S.*" value={contact.name} onChange={e=>edit({...contact,name:e.target.value})}/></label>
                  <label>Telefonszám<input required type="tel" autoComplete="tel" placeholder="+36 30 123 4567" pattern="[+]?([ ]*[0-9]){8,15}" value={contact.phone} onChange={e=>edit({...contact,phone:e.target.value})}/></label>
                  <label>E-mail-cím<input required type="email" autoComplete="email" placeholder="adam@pelda.hu" value={contact.email} onChange={e=>edit({...contact,email:e.target.value})}/></label>
                  {!!error&&<p role="alert">{error}</p>}
                  <button className="resSubmit" disabled={sending}><span>{sending?'Foglalás...':'Lefoglalom'}</span><ArrowRight size={20}/></button>
                </form>
            </>}
          </div>
        </div>
      </div>
    </div>
  </dialog>
}

function References({person}:{person:typeof crew[number]}){
  const row=useRef<HTMLDivElement>(null)
  const viewer=useRef<HTMLDialogElement>(null)
  const swipe=useRef<number|null>(null)
  const [index,setIndex]=useState(0)
  const {name,id,works}=person
  const move=(dir:number)=>setIndex(i=>(i+dir+works.length)%works.length)
  function scroll(dir:number){
    const r=row.current!
    const end=r.scrollWidth-r.clientWidth
    const reset=dir>0?r.scrollLeft>=end-1:r.scrollLeft<=1
    r.scrollTo({left:reset?(dir>0?0:end):r.scrollLeft+dir*r.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  return <section className="resWorks" aria-label={name+' munkái'}>
    <div className="resWorkTitle"><strong>{name} munkái</strong><span>{works.length}</span>
      <button aria-label="Korábbi munkák" onClick={()=>scroll(-1)}><ChevronLeft size={17}/></button>
      <button aria-label="További munkák" onClick={()=>scroll(1)}><ChevronRight size={17}/></button>
    </div>
    <div className="resStrip" data-lenis-prevent-horizontal ref={row}>
      {works.map((n,i)=><button key={n} aria-label={name+' munkája, '+(i+1)+'. kép nagyítása'} onClick={()=>{setIndex(i);viewer.current?.showModal()}}>
        <img src={media(workFile(id,n))} alt=""/>
      </button>)}
    </div>
    <dialog ref={viewer} aria-label={name+' munkái nagyítva'} data-lenis-prevent
      onClick={e=>{if(e.target===e.currentTarget)viewer.current?.close()}}
      onKeyDown={e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}>
      <div className="viewer" onTouchStart={e=>{swipe.current=e.touches.length===1?e.touches[0].clientX:null}} onTouchEnd={e=>{
        if(swipe.current===null)return
        const dx=e.changedTouches[0].clientX-swipe.current
        if(Math.abs(dx)>50)move(dx>0?-1:1)
        swipe.current=null
      }}>
        <span className="frameCount">{index+1} / {works.length}</span>
        <button className="close" aria-label="Kép bezárása" onClick={()=>viewer.current?.close()}><X/></button>
        <img src={media(workFile(id,works[index]))} alt={name+' munkája, '+(index+1)+'. kép'}/>
        <div><button aria-label="Előző kép" onClick={()=>move(-1)}><ChevronLeft/></button>
          <strong>{name} munkái</strong>
          <button aria-label="Következő kép" onClick={()=>move(1)}><ChevronRight/></button></div>
      </div>
    </dialog>
  </section>
}
