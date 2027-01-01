import type {Combat} from '../gameplay/combat'
import {weapons} from '../gameplay/expansion'

// In clockwise order, matching the existing right-stick sectors and saved indices.
const roles=['Balanced blows','Quick cuts','Wide cleave','Long thrust','Fastest chain','Sweeping blade','Heavy impact','Crowned impact']
const glyphs=[
 'M11 28V12H4V4H20V12H13V28Z',
 'M11 29V22H6V20H10L9 7L12 1L15 7L14 20H18V22H13V29Z',
 'M9 29V10L4 12L7 6H11L21 2Q16 11 21 17L12 11V29Z',
 'M11 31V13L6 9L10 10L9 7L12 0L15 7L14 10L18 9L13 13V31Z',
 'M5 27V14H1V7H5L6 4L7 7H11V14H7V27ZM17 23V10H13V3H17L18 0L19 3H23V10H19V23Z',
 'M11 31V25L4 26L7 22H9L7 7L12 0L17 7L15 22H17L20 26L13 25V31Z',
 'M10 30V18L4 14H1V3H23V14H20L14 18V30ZM5 14L10 16V14ZM14 14V16L19 14Z',
 'M11 30V18L1 5L6 8L7 1L9 12L12 15L15 12L17 1L18 8L23 5L13 18V30ZM10 8L12 3L14 8L12 13Z'
]
export function arsenal(c:Combat,resume:()=>void){
 const d=document.createElement('dialog')
 d.id='forge-wheel'
 d.innerHTML=`<style>
 #forge-wheel{position:fixed;inset:0;margin:auto;padding:0;width:min(94vw,850px);height:min(92vh,640px);background:radial-gradient(ellipse,#152531 0,#0c151bf7 70%,#080f15ed);color:#f4e9ce;border:1px solid #94724b;border-radius:16px;text-align:center}
 #forge-wheel::backdrop{background:#020610aa}
 #forge-wheel button{font:inherit;color:inherit;border:0;background:transparent;cursor:pointer}
 #forge-wheel section{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:39%;font:clamp(12px,1.8vw,17px) Georgia}
 #forge-wheel h2{font:inherit;font-size:1.35em;margin:.28em 0}
 #forge-wheel section button{margin-top:.5em;color:#c6d2d6}
 #forge-wheel [data-slot]{position:absolute;transform:translate(-50%,-50%);width:25%;padding:6px 0;font:clamp(12px,1.75vw,18px) Georgia}
 #forge-wheel svg{display:block;height:clamp(22px,5vh,34px);margin:0 auto 3px;color:#dfb777;transform:rotate(32deg)}
 #forge-wheel small{display:block;font: .76em/1.5 system-ui;color:#c3d4d7}
 #forge-wheel [aria-pressed=true],#forge-wheel output{color:#ffcf80}
 #forge-wheel button:disabled{opacity:.6;cursor:default}
 #forge-wheel button:focus-visible{outline:1px solid #deb267;border-radius:10px}
 @media(max-width:610px),(max-height:475px){
 #forge-wheel{display:grid;grid-template-columns:1fr 1fr;height:auto;max-height:90vh}
 #forge-wheel:not([open]){display:none}
 #forge-wheel section,#forge-wheel [data-slot]{position:static;transform:none;width:auto;font-size:14px;padding:8px}
 #forge-wheel section{grid-column:1/-1}#forge-wheel svg{float:left}
 }
 </style><section><small>RUNIC ARSENAL · RUN LEVEL ${c.run.level}</small><h2></h2><output></output><small class="stats"></small><button>Cancel · Esc / B</button></section>`
 d.querySelector('button')!.onclick=()=>d.close()
 let restore=()=>{}
 weapons.forEach((w,i)=>{
  const b=document.createElement('button'),angle=i*Math.PI/4,selected=i===c.weaponIndex
  b.disabled=w.level>c.run.level;b.dataset.slot=String(i)
  b.setAttribute('aria-pressed',String(selected))
  b.style.left=(50+36*Math.sin(angle))+'%';b.style.top=(50-37*Math.cos(angle))+'%'
  const stats=Math.round(w.power*100)+'% power · '+Math.round(w.speed*100)+'% speed · '+w.reach+' m'
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 32"><path fill="currentColor" d="'+glyphs[i]+'"/></svg>'+w.name+'<small>'+(selected?'Equipped · ':b.disabled?'Unlock · ':'')+'Lv '+w.level+'</small>'
  const show=()=>{
   d.querySelector('h2')!.textContent=w.name
   d.querySelector('output')!.textContent=roles[i]!
   d.querySelector('.stats')!.textContent=stats
  }
  if(selected)restore=show
  b.onfocus=()=>{restore=show;show()}
  b.onmouseenter=show;b.onmouseleave=()=>restore()
  b.setAttribute('aria-label',w.name+', level '+w.level+', '+roles[i]+', '+stats)
  b.onclick=()=>{if(selected||c.forge(i))d.close()}
  d.append(b)
 })
 d.onclose=()=>{d.remove();resume()}
 document.body.append(d);d.showModal();d.querySelector<HTMLButtonElement>('[data-slot="'+c.weaponIndex+'"]')?.focus()
}
