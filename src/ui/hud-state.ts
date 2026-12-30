import type {Round} from '../gameplay/round'
const roles=['Hollowling · melee goblin','Duskfang · fast strikes','Barkbound · heavy slam','Thornstalker · ranged arrows','Blightwisp · enemy buffs','Ruinboar · charging attack','Sporekeeper · hazardous cloud']
/** Presentation only: the authoritative round still owns all counts and transitions. */
export function waveHud(r:Round|undefined,complete=false){
 if(!r)return {title:complete?'Eldergrove cleared':'Eldergrove',detail:complete?'Seal fragment recovered':'',extra:''}
 const done=r.completed?'Wave '+r.completed+' completed':''
 if(r.fighting)return {
  title:r.breakTicks?'Wave '+r.completed+' completed':'Wave '+r.wave+' / 40',
  detail:r.breakTicks?'Next wave in '+Math.ceil(r.breakTicks/60)+'s':r.remaining+' remaining · '+r.defeated+' / '+r.total+' defeated',
  extra:r.breakTicks?'':[roles[r.wave-1],done].filter(Boolean).join(' · ')
 }
 const titles={sentinel:'Rootbound Sentinel',rest:'Sanctuary',gate:'North Gate',beast:'Ancient Forest Beast',exit:'Return through the gate'}
 const details={sentinel:done,rest:'Next wave in '+Math.max(0,Math.ceil((18720-r.ticks)/60))+'s',gate:done+' · Travel north',beast:'Final encounter',exit:'Travel through the turquoise gate'}
 const phase=r.phase as keyof typeof titles
 return {title:titles[phase],detail:details[phase],extra:phase==='rest'?'+25 coins · '+done:''}
}
export function showEnemyMarker(m:{hp:number,max:number,player:boolean,boss:boolean}){
 return !m.player&&!m.boss&&m.hp>0&&m.hp<m.max
}
