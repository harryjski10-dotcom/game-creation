import type {Combat} from '../gameplay/combat'
import {weapons} from '../gameplay/expansion'
export function arsenal(c:Combat,resume:()=>void){
 const d=document.createElement('dialog')
 d.id='forge-wheel'
 d.style.cssText='position:fixed;inset:0;margin:auto;width:min(92vw,760px);height:min(90vh,570px);color:#fff1d1;border:none;background:radial-gradient(ellipse,#101621fa 25%,#0b1119ee 62%,transparent 73%);text-align:center'
 d.innerHTML='<div style="position:absolute;top:43%;left:25%;width:50%"><small>RUN LEVEL '+c.run.level+'</small><h2>Runic Arsenal</h2><button>Cancel · Esc / B</button></div>'
 d.querySelector('button')!.onclick=()=>d.close()
 weapons.forEach((w,i)=>{
  const b=document.createElement('button'),angle=i*Math.PI/4
  b.disabled=w.level>c.run.level;b.dataset.slot=String(i)
  b.style.cssText='position:absolute;transform:translate(-50%,-50%);left:'+(50+36*Math.sin(angle))+'%;top:'+(50-37*Math.cos(angle))+'%;width:26%;padding:9px 0;background:transparent;border:0;color:'+(b.disabled?'#929599':i===c.weaponIndex?'#ffca75':'#fff4de')+';font:clamp(11px,1.6vw,18px) Georgia'
  b.innerHTML=w.name+'<br><small>'+(b.disabled?'Unlock · Lv '+w.level:Math.round(w.power*100)+'% damage · '+Math.round(w.speed*100)+'% speed')+'</small>'
  b.onmouseenter=()=>b.focus()
  b.onclick=()=>{c.forge(i);d.close()}
  d.append(b)
 })
 d.onclose=()=>{d.remove();resume()}
 document.body.append(d);d.showModal();d.querySelector<HTMLButtonElement>('[data-slot="'+c.weaponIndex+'"]')?.focus()
}
