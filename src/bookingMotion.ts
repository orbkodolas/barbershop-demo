import {useLayoutEffect,useRef,type RefObject} from 'react'
import gsap from 'gsap'

const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useBookingMotion(dialog:RefObject<HTMLDialogElement|null>,step:number,day:number,week:number){
  const lastStep=useRef(step)
  const lastWeek=useRef(week)
  useLayoutEffect(()=>{
    const root=dialog.current!
    if(reduced())return
    const ctx=gsap.context(()=>{
      gsap.from('.resLayout',{y:14,opacity:0,duration:.25,ease:'power2.out',force3D:true,clearProps:'transform,opacity'})
    },root)
    return ()=>ctx.revert()
  },[dialog])

  useLayoutEffect(()=>{
    const root=dialog.current!
    const direction=Math.sign(step-lastStep.current)
    lastStep.current=step
    const progress=root.querySelector('.resProgress div')!
    const bar=gsap.to(progress,{scaleX:Math.min(step+1,4)/4,duration:reduced()?0:.28,ease:'power2.out',overwrite:true})
    const ctx=gsap.context(()=>{
      if(reduced())return
      const groups=[
        '.resService',
        '.resCrew button',
        '.resPerson, .resWorks, .resWeek',
        '.resTicket, form label, .resSubmit',
        '.appointment, .resSubmit'
      ]
      gsap.from('.resStep h2, .resStep > p:first-of-type, .resHint',{
        x:direction*12,opacity:0,duration:.22,force3D:true,ease:'power2.out',clearProps:'transform,opacity'
      })
      gsap.from(groups[step],{
        y:direction<0?-8:10,opacity:0,stagger:.024,duration:.24,
        force3D:true,ease:'power2.out',clearProps:'transform,opacity'
      })
    },root)
    return ()=>{ctx.revert();bar.kill()}
  },[dialog,step])

  useLayoutEffect(()=>{
    const dir=Math.sign(week-lastWeek.current)
    lastWeek.current=week
    if(step!==2||reduced())return
    const ctx=gsap.context(()=>{
      gsap.from('.resDays',{x:dir*22,opacity:0,duration:.24,ease:'power2.out',force3D:true,clearProps:'transform,opacity'})
    },dialog.current!)
    return ()=>ctx.revert()
  },[dialog,step,week])

  useLayoutEffect(()=>{
    if(step!==2||reduced())return
    const root=dialog.current!
    const ctx=gsap.context(()=>{
      gsap.from('.resDays [aria-pressed=true]',{scale:.91,duration:.22,ease:'back.out(1.6)',force3D:true,clearProps:'transform'})
      const buttons=root.querySelectorAll('.resTimes button')
      gsap.from(buttons.length?buttons:root.querySelectorAll('.resEmpty'),{
        y:7,opacity:0,duration:.19,stagger:{amount:.11},ease:'power2.out',force3D:true,clearProps:'transform,opacity'
      })
      gsap.from('.resDate',{opacity:0,duration:.18,clearProps:'opacity'})
    },root)
    return ()=>ctx.revert()
  },[dialog,step,day])
}
