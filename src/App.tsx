import {useEffect, useRef, useState, useImperativeHandle, type Ref} from 'react'
import {Scissors, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, MapPin, Phone, Play, Pause, Star, X, Plus, Facebook, ChevronLeft, ChevronRight} from 'lucide-react'
import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {smoothScroll} from './smoothScroll'

gsap.registerPlugin(ScrollTrigger)
import {route,address,crew,local,media,workFile,services} from './catalog'
import {BookingProvider,Book} from './Booking'
const mapUrl='https://www.google.com/maps?'+new URLSearchParams({q:'ICON Barber Shop, '+address.slice(0,-1)+', Magyarország',hl:'hu',z:'17',output:'embed'})
const call='tel:+36303883128'
const social='https://www.facebook.com/553361004537723'
const nav=[['arak','Árlista'],['csapat','Borbélyok'],['munkak','Munkáink'],['kapcsolat','Kapcsolat']]
const photos=crew.flatMap(b=>b.works.map((n,order)=>({b,order,file:workFile(b.id,n)}))).sort((a,b)=>a.order-b.order)
const num=(n:number)=>String(n).padStart(2,'0')
function Logo(){
  return <svg viewBox="0 0 443 87" aria-hidden="true" fill="currentColor">
    <path d="M0 1h16v85H0zM305 1h16l106 66V1h16v85h-16L321 20v66h-16z"/>
    <path fill="none" stroke="currentColor" strokeWidth="15.8" d="M146 21C117 0 37 3 37 43.5S117 87 146 66"/>
    <ellipse cx="224" cy="43.5" rx="60" ry="35.5" fill="none" stroke="currentColor" strokeWidth="15.8"/>
  </svg>
}
function Header(){
  const [open,setOpen]=useState(false)
  const [scrolled,setScrolled]=useState(false)
  const menu=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const update=()=>setScrolled(scrollY>50)
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){setOpen(false);menu.current?.focus()}}
    update(); window.addEventListener('scroll',update,{passive:true});window.addEventListener('keydown',key)
    return ()=>{window.removeEventListener('scroll',update);window.removeEventListener('keydown',key)}
  },[])
  return <header className={[(scrolled?'solid':''),(open?'expanded':'')].join(' ')}>
    <div className="navrow wrap">
      <a className="brand" href="#kezdolap" aria-label="ICON kezdőlap" onClick={()=>setOpen(false)}><Logo/><span>Barber Shop</span></a>
      <nav id="links" data-lenis-prevent={open||undefined}>{nav.map(([id,text])=><a key={id} href={'#'+id} onClick={()=>setOpen(false)}>{text}</a>)}
      <a className="menuPhone" href={call}><Phone size={17}/> +36 30 388 3128</a></nav>
      <a href={call} className="phone"><Phone size={16}/> <span>+36 30 388 3128</span></a>
      <Book label="Foglalás" before={()=>setOpen(false)}/>
      <button ref={menu} className="hamb" aria-label={open?'Menü bezárása':'Menü megnyitása'} aria-expanded={open} aria-controls="links" onClick={()=>setOpen(!open)}><i/><i/></button>
    </div>
    <button className="veil" tabIndex={-1} aria-label="Menü becsukása" onClick={()=>setOpen(false)}/>
  </header>
}
const tracks=[
  {artist:'JMHBM · Johnathon M. Horner',title:'Night City',start:0,url:'https://freemusicarchive.org/music/beat-mekanik/single/night-city/'},
  {artist:'Ketsa · Ketsa.uk',title:'Bap Boom',start:64,url:'https://freemusicarchive.org/music/Ketsa/the-unveiling/bap-boom/'},
  {artist:'Yona Marie',title:'Freestyle Old School',start:128,url:'https://freemusicarchive.org/music/yona-marie/yonas-beats/freestyle-old-school/'}
]
type Player={toggle:()=>void,select:(index:number)=>void}
function Hero({radio,onTrack}:{radio:Ref<Player>,onTrack:(index:number)=>void}){
  const ref=useRef<HTMLVideoElement>(null)
  const bar=useRef<HTMLDivElement>(null)
  const clock=useRef<HTMLSpanElement>(null)
  const [sound,setSound]=useState(false)
  const [playing,setPlaying]=useState(false)
  const [intro,setIntro]=useState(true)
  const [failed,setFailed]=useState(false)
  const audio=useRef<{ctx:AudioContext,an:AnalyserNode}|null>(null)
  const eq=useRef<HTMLButtonElement>(null)
  const slot=useRef<HTMLDivElement>(null)
  const music=useRef<HTMLAudioElement>(null)
  useEffect(()=>{
    const button=eq.current!, anchor=slot.current!
    let startX=0,startY=0,last=-1
    const dock=()=>{
      const progress=Math.min(1,Math.max(0,window.scrollY/190))
      if(progress===last)return
      last=progress
      const remaining=1-progress*progress*(3-2*progress)
      button.style.transform='translate3d('+startX*remaining+'px,'+startY*remaining+'px,0)'
      button.toggleAttribute('data-docked',progress>.12)
    }
    const measure=()=>{
      const rect=anchor.getBoundingClientRect()
      const edge=window.innerWidth>850?30:16
      button.style.right=edge+'px'
      button.style.bottom='max('+edge+'px, env(safe-area-inset-bottom))'
      startX=rect.right-window.innerWidth+edge
      startY=rect.bottom+window.scrollY-window.innerHeight+edge
      last=-1
      dock()
    }
    measure()
    window.addEventListener('scroll',dock,{passive:true})
    window.addEventListener('resize',measure)
    const observer=new ResizeObserver(measure)
    observer.observe(anchor.parentElement!)
    observer.observe(anchor.closest('.hero')!)
    return ()=>{observer.disconnect();window.removeEventListener('scroll',dock);window.removeEventListener('resize',measure)}
  },[])
  useEffect(()=>{
    const v=ref.current!
    v.muted=true
    const musicEl=music.current!
    let resumeMusic=false,resumeVideo=!matchMedia('(prefers-reduced-motion: reduce)').matches
    let visible=false
    const syncVideo=()=>{
      const show=visible&&!document.hidden
      if(show&&resumeVideo){
        resumeVideo=false
        v.play().catch(()=>{})
      }else if(!show&&!v.paused){
        resumeVideo=true
        v.pause()
      }
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      syncVideo()
    },{rootMargin:'64px 0px'})
    observer.observe(v.closest('.hero')!)
    const handle=()=>{
      syncVideo()
      if(document.hidden){resumeMusic=!musicEl.paused;musicEl.pause()}
      else if(resumeMusic)musicEl.play().catch(()=>setSound(false))
    }
    document.addEventListener('visibilitychange',handle)
    return ()=>{observer.disconnect();document.removeEventListener('visibilitychange',handle)}
  },[])
  useEffect(()=>{
    if(!sound||!audio.current)return
    const an=audio.current.an, data=new Uint8Array(an.frequencyBinCount)
    const bars=Array.from(eq.current!.querySelectorAll('i'))
    const bins=[5,2,1,4,8]
    const draw=()=>{
      an.getByteFrequencyData(data)
      bars.forEach((bar,i)=>{bar.style.transform='scaleY('+((3+data[bins[i]]/255*19)/22)+')'})
    }
    gsap.ticker.add(draw)
    return ()=>{gsap.ticker.remove(draw);bars.forEach(bar=>bar.removeAttribute('style'))}
  },[sound])
  function nowPlaying(){
    const m=music.current!
    onTrack(m.paused?-1:tracks.filter(t=>t.start<=m.currentTime).length-1)
  }
  useImperativeHandle(radio,()=>({toggle:()=>toggle(),select(index:number){
    const m=music.current!
    if(!m.paused && tracks.filter(t=>t.start<=m.currentTime).length-1===index){m.pause();return}
    m.currentTime=tracks[index].start
    toggle(true)
    nowPlaying()
  }}))
  function toggle(force=false){
    const v=music.current!
    if(force||v.paused){
      try{
        if(!audio.current && window.AudioContext && (location.protocol!=='file:'||!!local)){
          const ctx=new AudioContext(),an=ctx.createAnalyser()
          an.fftSize=256;an.smoothingTimeConstant=.55
          ctx.createMediaElementSource(v).connect(an);an.connect(ctx.destination)
          audio.current={ctx,an}
        }
        audio.current?.ctx.resume()
      }catch{}
      v.play().catch(()=>setSound(false))
    }else v.pause()
  }
  function update(){
    const v=ref.current!
    setIntro(v.currentTime<4.8)
    if(bar.current)bar.current.style.transform='scaleX('+(v.currentTime/(v.duration||24.2))+')'
    if(clock.current)clock.current.textContent='00:'+num(Math.floor(v.currentTime))
  }
  return <><section className="hero" id="kezdolap" aria-label="ICON Barber Shop">
    <div className="scene">
      <video ref={ref} muted playsInline loop preload="auto" poster={media('gergo6.jpeg')} src={media('film.webm')} onTimeUpdate={update} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>setFailed(true)}/>
      <img fetchPriority="high" className={'cover '+(intro||failed?'on':'')} src={media('gergo6.jpeg')} alt="Gergő munkája, göndör haj finom átmenettel"/>
    </div>
    <div className="heroBody wrap">
      <div className="heroText">
        <a className="location micro" href="#kapcsolat"><MapPin size={15}/>Orosháza</a>
        <h1 aria-label="ICON Barber Shop"><Logo/><span>Barber Shop</span></h1>
        <Book/>
      </div>
    </div>
    <div className="controls wrap">
      <div className="rating"><strong>5,0</strong><span>{Array.from({length:5},(_,i)=><Star fill="currentColor" key={i} size={14}/>)}</span><small>581 értékelés</small></div>
      <a className="down" href="#arak" aria-label="Tovább az árlistához"><ArrowDown size={25}/></a>
      <div className="player">
        {!failed&&<>
        <button aria-label={playing?'Szünet':'Lejátszás'} onClick={()=>{const v=ref.current!;if(v.paused)v.play().catch(()=>{});else v.pause()}}>{playing?<Pause fill="currentColor" size={14}/>:<Play fill="currentColor" size={14}/>}</button>
        <span ref={clock}>00:00</span><div className="track"><div ref={bar}/></div><span>00:24</span>
        </>}
        <div className="eqSlot" ref={slot} aria-hidden="true"/>
      </div>
    </div>
  </section>
  <audio ref={music} loop preload="none" src={media('icon-boom-bap.mp3')} onTimeUpdate={nowPlaying} onPlaying={()=>{setSound(true);nowPlaying()}} onPause={()=>{setSound(false);onTrack(-1)}} onError={()=>{setSound(false);onTrack(-1)}}/>
  <button ref={eq} aria-pressed={sound} aria-label={sound?'Hang kikapcsolása':'Hang bekapcsolása'} onClick={()=>toggle()} className={'eq '+(sound?'loud':'')}>{[1,2,3,4,5].map(i=><i key={i}/>)}</button>
  </>
}
function Prices(){
  const [selected,set]=useState(-1)
  useEffect(()=>{const id=requestAnimationFrame(()=>ScrollTrigger.refresh());return ()=>cancelAnimationFrame(id)},[selected])
  return <section id="arak" className="paper section">
    <div className="wrap pricegrid">
      <div className="rise"><div className="micro tick">Szolgáltatások</div><h2>Árlista</h2><p>Az ár és az időtartam a választott borbélytól függ. A pontos összeget a foglalásnál látod.</p><Book label="Szabad időpontok"/></div>
      <div className="list">{services.map(([title,time,price,desc],i)=><div key={title} className="service rise">
        <button aria-expanded={selected===i} aria-controls={'row'+i} onClick={()=>set(i===selected?-1:i)}><span>{title}<small>{time} perc</small></span><b>{price} Ft</b><Plus size={21}/></button>
        <div hidden={selected!==i} id={'row'+i}><p>{desc}</p><Book link service={i} label="Ezt választom"/></div>
      </div>)}</div>
    </div>
  </section>
}
function Stats(){
  return <section aria-label="Az ICON számokban" className="stats wrap">
    {[[5,'Átlagpontszám'],[581,'Vendégértékelés'],[4,'Borbély']].map(([n,t])=><div key={t}>
      <strong data-count={n}>{n===5?'5,0':n}</strong><span className="micro">{t}</span>
    </div>)}
  </section>
}
function StyleTape(){
  const track=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const row=track.current!
    const mediaQuery=gsap.matchMedia()
    mediaQuery.add('(prefers-reduced-motion: no-preference)',()=>{
      // One repeat is exactly one of the three identical spans, even after a resize.
      const loop=gsap.fromTo(row,{xPercent:0},{xPercent:-100/3,duration:22,ease:'none',repeat:-1,force3D:true,paused:true})
      const observer=new IntersectionObserver(([entry])=>{
        row.style.willChange=entry.isIntersecting?'transform':'auto'
        loop.paused(!entry.isIntersecting)
      },{rootMargin:'100px 0px'})
      observer.observe(row.parentElement!)
      return ()=>{observer.disconnect();row.style.removeProperty('will-change')}
    })
    return ()=>mediaQuery.revert()
  },[])
  return <div className="tape" aria-hidden="true"><div ref={track}>{Array.from({length:3},(_,i)=><span key={i}>Mid fade&nbsp; ✳ &nbsp;Buzz cut&nbsp; ✳ &nbsp;Modern mullet&nbsp; ✳ &nbsp;</span>)}</div></div>
}
function BarberCredit({name}:{name:string}){
  return <span className="barberCredit"><Scissors size={19} aria-hidden="true"/><strong><small>Borbély</small>{name}</strong></span>
}
function Showcase(){
  const [filter,setFilter]=useState(''), [active,setActive]=useState(0)
  const rail=useRef<HTMLDivElement>(null)
  const swipe=useRef<number|null>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const works=photos.filter(p=>!filter||p.b.id===filter)
  function select(id:string){
    setFilter(id);setActive(0)
    // A new filter starts with a fresh snap target, without moving the old rail.
    if(id===filter)rail.current?.scrollTo({left:0,behavior:'smooth'})
  }
  function page(direction:number){
    const row=rail.current!
    const distance=row.children[1].getBoundingClientRect().left-row.children[0].getBoundingClientRect().left
    const end=row.scrollWidth-row.clientWidth
    row.scrollTo({left:direction===1&&row.scrollLeft>=end-2?0:direction===-1&&row.scrollLeft<2?end:row.scrollLeft+direction*distance,behavior:'smooth'})
  }
  const go=(n:number)=>setActive(i=>(i+works.length+n)%works.length)
  const work=works[active]||works[0]
  return <>
    <section className="section wrap" id="csapat">
      <div className="micro tick rise">Az ICON csapata</div><h2 className="rise">Borbélyok</h2>
      <div className="crew">{crew.map(b=><article key={b.id} className="rise">
        <a href="#munkak" onClick={()=>select(b.id)} aria-label={b.name+' munkái'} className={'portrait '+b.id}>
          <img decoding="async" loading="lazy" src={media(b.id+'0.png')} alt={b.name}/><span><ArrowDown size={20}/></span>
        </a>
        <div className="role micro">{b.role}</div><h3>{b.name}</h3>
        <div className="score"><Star fill="currentColor" size={14}/>5,0 <span>({b.reviews} értékelés)</span></div>
        <Book link barber={b.id} label="Időpontfoglalás"/>
      </article>)}</div>
    </section>
    <StyleTape/>
    <section className="paper section" id="munkak">
      <div className="wrap">
        <div className="micro tick rise">Galéria</div><h2 className="rise">Munkáink</h2>
        <div className="filters" data-lenis-prevent-horizontal><div>{[{id:'',name:'Összes'},...crew].map(b=><button key={b.id} aria-pressed={filter===b.id} onClick={()=>select(b.id)}>{b.name}</button>)}</div>
        <div className="arrows"><button aria-label="Előző kép" onClick={()=>page(-1)}><ArrowLeft/></button><button aria-label="Következő kép" onClick={()=>page(1)}><ArrowRight/></button></div></div>
      </div>
      <div key={filter} className="rail" data-lenis-prevent-horizontal ref={rail}>{works.map(({file,b},i)=><button key={file} onClick={()=>{setActive(i);dialog.current?.showModal()}}>
        <img decoding="async" loading="lazy" alt={b.name+' munkája, '+(i+1)+'. kép'} src={media(file)}/><span className="workCaption"><BarberCredit name={b.name}/><Plus size={20}/></span>
      </button>)}</div>
    </section>
    <dialog ref={dialog} aria-label="Munkafotó" data-lenis-prevent onClick={e=>{if(e.target===dialog.current)dialog.current.close()}} onKeyDown={e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)}}>
      <div className="viewer" onTouchStart={e=>{swipe.current=e.touches.length===1?e.touches[0].clientX:null}} onTouchEnd={e=>{
        if(swipe.current===null)return
        const dx=e.changedTouches[0].clientX-swipe.current
        if(Math.abs(dx)>50)go(dx>0?-1:1)
        swipe.current=null
      }}><span className="frameCount">{num(active+1)} / {num(works.length)}</span><button className="close" aria-label="Bezárás" onClick={()=>dialog.current?.close()}><X/></button>
      <img src={media(work.file)} alt={work.b.name+' munkája'} loading="lazy"/>
      <div><button aria-label="Előző fotó" onClick={()=>go(-1)}><ChevronLeft/></button>
        <div className="viewerCredit"><BarberCredit name={work.b.name}/>
          <Book link barber={work.b.id} before={()=>dialog.current?.close()} label="Foglalás"/>
        </div>
        <button aria-label="Következő fotó" onClick={()=>go(1)}><ChevronRight/></button></div></div>
    </dialog>
  </>
}
function StudioMap(){
  const [online,setOnline]=useState(navigator.onLine)
  useEffect(()=>{
    const update=()=>setOnline(navigator.onLine)
    window.addEventListener('online',update)
    window.addEventListener('offline',update)
    return ()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)}
  },[])
  return <section className="studioMap" aria-label="Megközelítés">
    {online?<iframe title={'ICON Barber Shop – '+address} src={mapUrl} loading="lazy"
      allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:
      <p>A térkép internetkapcsolattal érhető el.</p>}
    <div className="mapAddress"><span><MapPin size={18}/>{address}</span>
      <a className="textlink" href={route} target="_blank" rel="noreferrer">Útvonaltervezés <ArrowUpRight size={17}/></a>
    </div>
  </section>
}
function Contact({active,select}:{active:number,select:(index:number)=>void}){
  return <footer id="kapcsolat" className="wrap">
    <div className="contact section">
      <div className="studio"><img decoding="async" loading="lazy" src={media('studio.jpg')} alt="Az orosházi ICON szalon belülről"/></div>
      <div><div className="micro tick rise">Kapcsolat</div><h2 className="rise">Orosháza</h2>
        <div className="textlink address">{address}</div>
        <div className="hours">
          <h3>Nyitvatartás</h3>
          <div>Hétfő – csütörtök <span>09:00 – 20:00</span></div>
          <div>Péntek – szombat <span>09:30 – 20:30</span></div>
          <div>Vasárnap <span>08:00 – 21:00</span></div>
        </div>
        <div className="contactLinks"><a href={call}>+36 30 388 3128</a><a href="mailto:roland.szarka26@gmail.com">roland.szarka26@gmail.com</a></div>
        <Book/>
      </div>
    </div>
    <StudioMap/>
    <details className="credits">
      <summary>ICON Radio · {active<0?tracks.length+' szám':tracks[active].title}</summary>
      <ol>{tracks.map(({artist,title,start,url},i)=><li key={url}>
        <button aria-pressed={i===active} aria-label={title+(i===active?' szüneteltetése':' lejátszása')} onClick={()=>select(i)}>
          {i===active?<Pause size={15}/>:<Play size={15}/>}<span>{Math.floor(start/60)}:{num(Math.floor(start%60))}</span>
          <span>{title}<small>{artist}</small></span>
        </button>
        <a target="_blank" rel="noreferrer" href={url} aria-label={title+' – eredeti felvétel'}><ArrowUpRight size={17}/></a>
      </li>)}</ol>
      <p>Night City és Bap Boom · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a><br/>Freestyle Old School · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0 1.0</a><br/>Rövidített, egymásba kevert részletek, igazított hangerővel, tempóval és hangmagassággal.</p>
    </details>
    <div className="bottom"><span>© ICON Barber Shop</span><a href={social} target="_blank" rel="noreferrer"><Facebook size={15}/> Facebook</a><a href="#kezdolap" aria-label="Vissza az oldal tetejére"><ArrowUp size={23}/></a></div>
  </footer>
}
export default function App(){
  const radio=useRef<Player>(null)
  const [active,setActive]=useState(-1)
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const page=smoothScroll()
    // ScrollTrigger handles native scroll events itself. Synchronize Lenis frames
    // immediately, skipping updates that still round to the same pixel.
    let lastY=window.scrollY
    page.scroll.on('scroll',({isScrolling})=>{
      const y=window.scrollY
      if(isScrolling==='smooth'&&y!==lastY)ScrollTrigger.update()
      lastY=y
    })
    const context=gsap.context(()=>{
      gsap.to('.scene',{yPercent:16,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}})
      gsap.utils.toArray<HTMLElement>('.rise').forEach(el=>gsap.from(el,{y:32,opacity:0,duration:.72,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 96%',once:true}}))
      gsap.fromTo('.studio img',{yPercent:-7},{yPercent:0,ease:'none',scrollTrigger:{trigger:'.studio',scrub:true}})
      document.querySelectorAll<HTMLElement>('[data-count]').forEach(el=>{
        const target=Number(el.dataset.count),state={n:0}
        gsap.to(state,{n:target,duration:1.55,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 94%',once:true},
          onUpdate:()=>{
            const text=target===5?state.n.toFixed(1).replace('.',','):String(Math.round(state.n))
            if(el.textContent!==text)el.textContent=text
          }})
      })
    })
    return ()=>{context.revert();page.destroy()}
  },[])
  return <BookingProvider logo={<Logo/>} music={<button className={'eq inlineEq'+(active>=0?' loud':'')} aria-pressed={active>=0} aria-label={active>=0?'Hang kikapcsolása':'Hang bekapcsolása'} onClick={()=>radio.current?.toggle()}>{[1,2,3,4,5].map(i=><i key={i}/>)}</button>}><Header/><main><Hero radio={radio} onTrack={setActive}/><Prices/><Stats/><Showcase/></main><Contact active={active} select={index=>radio.current?.select(index)}/></BookingProvider>
}
