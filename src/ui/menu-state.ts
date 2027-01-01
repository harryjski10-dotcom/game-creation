import {xpAt} from '../gameplay/expansion'
export {characterRoster} from '../gameplay/characters'
export const startingKits=[
 {id:'balanced',name:'Balanced',mastery:1,description:'Bastion Blade & Shieldquake'},
 {id:'blade',name:'Blade',mastery:3,description:'+10% attack damage'},
 {id:'ward',name:'Ward',mastery:5,description:'20% shorter cooldown'}
] as const
export type StartingKit=typeof startingKits[number]['id']
export function allowedKit(kit:string,mastery:number):StartingKit {
 const found=startingKits.find(k=>k.id===kit&&mastery>=k.mastery)
 return found?.id??'balanced'
}
export function masteryProgress(xp:number,level:number){
 const lower=xpAt(level),upper=xpAt(level+1)
 if(level>=50)return {value:1,max:1,remaining:0}
 return {value:Math.max(0,Math.min(upper-lower,xp-lower)),max:upper-lower,remaining:Math.max(0,upper-xp)}
}
export function checkpointWave(ticks:number,phase?:string,endless=false){return endless?Math.floor(ticks/900)+1:phase==='sentinel'||phase==='rest'?20:Math.min(40,Math.floor(ticks/900)+1)}
