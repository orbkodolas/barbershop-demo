import Lenis from 'lenis'
import gsap from 'gsap'
import 'lenis/dist/lenis.css'

// Lenis needs elapsed time, not the adjusted delta GSAP normally uses after stalls.
gsap.ticker.lagSmoothing(0)
export function smoothScroll(wrapper?:HTMLElement){
  const scroll=new Lenis({
    ...(wrapper?{wrapper,content:wrapper.firstElementChild!,overscroll:false}:{}),
    // A native touch gesture keeps its scroll axis through the fling. Never
    // attach a second Lenis instance to a CSS scroll-snap strip.
    autoRaf:false,lerp:.12,smoothWheel:true,syncTouch:false,
    allowNestedScroll:false,respectReducedMotion:true,
    virtualScroll:({event})=>!('touches' in event&&event.touches.length>1)
  })
  // The installed Lenis anchor listener starts a tween without cancelling
  // the browser's own jump. Route local links through one scroll operation.
  function navigate(event:MouseEvent){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href^="#"]'):null
    if(!link||link.target||link.hasAttribute('download'))return
    const target=document.getElementById(link.hash.slice(1))
    if(!target)return
    event.preventDefault()
    if(location.hash!==link.hash){
      try{history.pushState(history.state,'',link.hash)}catch{ /* Local WebViews can restrict history updates. */ }
    }
    const distance=Math.abs(target.getBoundingClientRect().top)
    scroll.scrollTo(target,{
      duration:Math.min(1.15,.42+distance/4200),
      easing:t=>(1-Math.cos(Math.PI*t))/2
    })
  }
  if(!wrapper)window.addEventListener('click',navigate)
  const frame=(seconds:number)=>scroll.raf(seconds*1000)
  // Advance scroll before GSAP evaluates the frame.
  gsap.ticker.add(frame,false,true)
  return {scroll,destroy(){
    if(!wrapper)window.removeEventListener('click',navigate)
    gsap.ticker.remove(frame)
    scroll.destroy()
  }}
}
