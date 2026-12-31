import type {Relic} from './relics'

/** Stable run-only recipe IDs. Sources remain equipped when a rune is forged. */
export type RuneId='solar-collapse'|'glacial-orbit'|'blazing-velocity'
export const recipes:Record<RuneId,{name:string,requires:readonly Relic[],description:string}>={
 'solar-collapse':{
  name:'Solar Collapse',requires:['universal.fireball','universal.well'],
  description:'Gravity Wells gather foes, then release a spreading fireburst. Each foe is struck once per burst.'
 },
 'glacial-orbit':{
  name:'Glacial Orbit',requires:['universal.storm','universal.blade'],
  description:'A second frost blade orbits you. Both blades slow enemies they strike.'
 },
 'blazing-velocity':{
  name:'Blazing Velocity',requires:['universal.swift','universal.trail'],
  description:'Movement above 5 m/s makes the Ember Trail wider and more powerful.'
 }
}
