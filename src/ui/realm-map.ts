import {inland,trail,sites,channel,bridges,districts} from '../gameplay/eldergrove'
import {arenaRadius} from '../gameplay/gates'
import {crystalSites} from '../gameplay/boss'
import type {createMovementScene} from '../rendering/movement-scene'
type MapState=ReturnType<ReturnType<typeof createMovementScene>['mapState']>
const colors:Record<string,string>={chest:'#d9ad55',shrine:'#96cae7',forge:'#e09269',fountain:'#8accb3',merchant:'#d9b2e9',chapel:'#e2dbc6',gate:'#e9b85e'}
export function drawRealmMap(canvas:HTMLCanvasElement,state:MapState){
 const context=canvas.getContext('2d');if(!context)return;const ctx=context
 const n=canvas.width=canvas.height=480,extent=state.arena?arenaRadius+3:150
 const point=(x:number,z:number)=>[n/2+x*n/(2*extent),n/2-z*n/(2*extent)] as const
 ctx.fillStyle='#101a20';ctx.fillRect(0,0,n,n)
 for(let j=0;j<n;j+=4)for(let i=0;i<n;i+=4){
  const x=(i+2-n/2)*2*extent/n,z=(n/2-j-2)*2*extent/n
  if(state.arena){if(Math.hypot(x,z)<=arenaRadius){ctx.fillStyle='#333c36';ctx.fillRect(i,j,4,4)};continue}
  if(!inland(x,z))continue
  const h=state.floor(x,z),shade=Math.round(42+Math.max(0,h)*2.5)
  ctx.fillStyle=Math.abs(z-channel(x))<4&&!bridges.some(b=>Math.abs(x-b)<3)?'#38525b':trail(x,z)<2.3?'#847250':`rgb(${Math.round(shade*.73)},${shade},${Math.round(shade*.83)})`
  ctx.fillRect(i,j,4,4)
 }
 function mark(x:number,z:number,col:string,label?:string,dim=false){
  const [a,b]=point(x,z);ctx.save();ctx.globalAlpha=dim?.35:1
  ctx.fillStyle=col;ctx.strokeStyle='#10151b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a,b-5);ctx.lineTo(a+5,b);ctx.lineTo(a,b+5);ctx.lineTo(a-5,b);ctx.closePath();ctx.fill();ctx.stroke()
  if(label){ctx.font='bold 10px system-ui';ctx.fillStyle='#fff2cf';ctx.strokeStyle='#10151b';ctx.lineWidth=3;ctx.strokeText(label,a+8,b+3);ctx.fillText(label,a+8,b+3)}
  ctx.restore()
 }
 if(state.arena){crystalSites.forEach((p,i)=>mark(p.x,p.z,'#88d6b7',undefined,state.crystals.has(i)));if(state.boss&&!state.boss.finished)mark(state.boss.p.x,state.boss.p.z,'#df7566','Beast')}
 else {
  // Landmark names, not invented objectives or new reward icons.
  for(const d of districts){
   const [a,b]=point(d.x,d.z);ctx.save();ctx.fillStyle='#b6c2ae';ctx.strokeStyle='#10151b';ctx.lineWidth=3
   ctx.font='italic 10px Georgia';ctx.textAlign=a>n*.74?'right':'center'
   ctx.strokeText(d.name,a,b-8);ctx.fillText(d.name,a,b-8);ctx.restore()
  }
  const counts:Record<string,number>={}
  for(const site of sites){const i=counts[site.type]??0;counts[site.type]=i+1;mark(site.x,site.z,colors[site.type]??'#e0d9c8',site.type==='gate'?'North Gate':site.type==='chapel'?'Chapel':undefined,site.type==='chest'?state.opened.has(i):state.used.has(site.type+':'+i))}
 }
 const [a,b]=point(state.position.x,state.position.z);ctx.strokeStyle='#fff4c8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a,b,7,0,Math.PI*2);ctx.stroke();mark(state.position.x,state.position.z,'#fff4c8','You')
 ctx.fillStyle='#e3c18a';ctx.font='bold 14px Georgia';ctx.fillText('N ↑',12,23)
}
export const mapLegend=Object.entries(colors).map(([name,color])=>'<span style="--marker:'+color+'">'+name+'</span>').join('')
