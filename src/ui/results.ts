import {characters} from '../gameplay/characters'
import type {RunResult} from '../gameplay/run-result'
import {catalogue,colours} from '../gameplay/relics'
import {recipes} from '../gameplay/runes'
import {upgrades,type Upgrade} from '../gameplay/progression'
import {icon} from './icons'
export const formatTime=(seconds:number)=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
const stat=(label:string,value:string|number)=>'<div class="result-stat"><span>'+label+'</span><strong>'+value+'</strong></div>'
export function resultMetrics(r:RunResult){
 return [
 ['Waves cleared',r.waves+(r.endless?'':' / 40')],['Time',formatTime(r.elapsed)],['Enemies defeated',r.kills],['Damage dealt',r.damage],
 ['Run level',r.level],['Run XP',r.xp],['Coins collected',r.coinsEarned??'Not tracked'],['Coins remaining',r.coins],
 ['Chests opened',r.chests],['Discoveries',r.discoveries],['Character XP earned',r.masteryEarned??'Not tracked'],['Character level',r.masteryLevel]
 ] as const
}
export function resultsMarkup(r:RunResult,sandbox:boolean){
 const form=r.character??'Ironclad',spec=characters[form]
 const title=r.outcome==='clear'?'Eldergrove cleared':'Run ended'
 const build=r.owned.map(id=>'<span class="result-gift" style="--result-rarity:'+colours[catalogue[id][1]]+'">'+icon(id)+catalogue[id][0]+'</span>').concat(r.forged.map(id=>'<span class="result-gift">'+icon(recipes[id].requires[0]!)+recipes[id].name+'</span>')).join('')
 const rankList=(Object.entries(r.ranks) as [Upgrade,number][]).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([id,value])=>stat(upgrades[id][0],'Rank '+value)).join('')
 return '<header class="result-heading"><small>'+(sandbox?'Practice · Not saved':r.endless?'Endless Survival':'Realm I · Eldergrove')+'</small><h2 id="results-title">'+title+'</h2><p>'+(r.outcome==='clear'?(r.newFragment?'Seal fragment recovered':'Realm complete'):form+' was defeated')+'</p></header><div class="result-metrics">'+resultMetrics(r).map(([label,value])=>stat(label,value)).join('')+'</div><div class="result-detail"><section><h3>Final build</h3><div class="result-gifts"><span class="result-gift">'+icon('power') +spec.weapon+'</span><span class="result-gift">'+icon('shield') +spec.ability+'</span>'+build+'</div></section><section><h3>Upgrades</h3>'+(rankList||'<p>No upgrades selected</p>')+(r.path!=='none'?stat('Ascension',r.path==='fortress'?'Fortress':'Warlord'):'')+'</section></div><footer><button data-result="menu">'+(sandbox?'Development Lab':'Main menu')+'</button><button class="result-primary" data-result="again">'+(sandbox?'Restart sandbox':'New run')+'</button></footer>'
}
