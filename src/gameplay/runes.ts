import type {Relic} from './relics'

/** Stable run-only recipe IDs. Sources remain equipped when a rune is forged. */
export type RuneId='briar-frost'|'banana-split'|'meteor-shower'|'solar-collapse'|'glacial-orbit'|'blazing-velocity'|'thermal-cycle'|'solar-ward'
export const recipes:Record<RuneId,{name:string,requires:readonly Relic[],description:string}>={
 'banana-split':{name:'Banana Split',requires:['universal.U241','universal.blade'],description:'The returning banana bursts, tripping nearby enemies.'},
 'briar-frost':{name:'Briar Frost',requires:['universal.U033','universal.bolt'],description:'Briar Halo freezes enemies as it takes root.'},
 'meteor-shower':{name:'Meteor Shower',requires:['universal.U201','universal.fireball'],description:'Starfall explodes in a three metre radius.'},
 'thermal-cycle':{
  name:'Thermal Cycle',requires:['universal.fireball','universal.bolt'],
  description:'Alternate a close fire pulse with a chilling pulse every three seconds.'
 },
 'solar-ward':{
  name:'Solar Ward',requires:['universal.orb','universal.oath'],
  description:'Solar Orb hits shorten the wait for your next ward by one second, at most once every three seconds.'
 },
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
