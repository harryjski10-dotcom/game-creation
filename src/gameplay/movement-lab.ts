import {BALANCED,HEAVY,LIGHT} from './movement.ts'
import {makeKit} from './traversal.ts'
import type {Box} from './course.ts'
export const presets={
 'Ironclad':makeKit(HEAVY),
 'Runner':makeKit(BALANCED,['slide','slope']),
 'Momentum':makeKit(BALANCED,['slide','slope'],{acceleration:19,braking:5,sprintSpeed:14}),
 'Tumbler':makeKit(BALANCED,['roll'],{dashDuration:.34,dashSpeed:11}),
 'Acrobat':makeKit(LIGHT,['double','roll'],{dashDuration:.28,dashSpeed:14}),
 'Wall runner':makeKit(LIGHT,['kick','cling','wallRun']),
 'Rune board':makeKit(BALANCED,['board','drift','slope'],{speed:11,sprintSpeed:16,braking:6,acceleration:24,turnRate:6}),
 'Juggernaut':makeKit(HEAVY,['impact','smash'],{speed:5,jumpSpeed:10,acceleration:22}),
 'Swiftstep':makeKit(LIGHT,['double'],{dashCooldown:.55}),
 'Springfoot':makeKit(LIGHT,['bounce','double']),
 'Sky dancer':makeKit(LIGHT,['float','double'],{airControl:.94}),
 'Levitation':makeKit(BALANCED,['lift','float'],{airControl:.86}),
 'Frost skate':makeKit(BALANCED,['ice','slope'],{speed:10,sprintSpeed:14})
}
export type Preset=keyof typeof presets
export function kitFor(name:Preset){const k=presets[name];return {features:{...k.features},profile:{...k.profile}}}
export const course:Box[]=[
 [-2,2,1,16,5],[2,2,1,16,5],[5,-4,2,2,.8],[5,0,2,2,1.6],[5,4,2,2,2.4],[5,8,2,2,3.2],
 [-6,7,1,1,1.8],[-10,4,1,1,1.8]
].map(([x,z,width,depth,height])=>({x:48+x!,z:-62+z!,width:width!,depth:depth!,height:height!,bottom:0,kind:'ruin'}))
export function bank(x:number,z:number){
 return Math.max(0,Math.min(2.4,(4-Math.abs(x-40))*.8,(6-Math.abs(z+63))*.5))
}
export const stations={'Wall lane':[48,-69],'Jump steps':[53,-69],'Downhill':[40,-61.5],'Drift gates':[40,-59]} as const
