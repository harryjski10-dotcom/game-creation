/** Navigation for isolated, existing simulation workshops. No campaign save is opened here. */
export function devLab(app:HTMLElement){
 const routes=[
 ['Graphics comparison','Inspect the same Eldergrove locations in both lighting and material modes. Switch cameras, inspect single enemies and hordes, preview combat and movement animations, and capture screenshots.','visual'],
 ['Live HUD sandbox','Test the redesigned HUD on any wave or instantly start either boss, with optional invincibility.','hud'],
 ['Boss workshop','Spawn Sentinel or Beast, choose phases, inspect attacks, adjust health and AI.','bosses'],
 ['Ability workshop','Equip implemented abilities and test automatic effects.','abilities'],
 ['Exploration workshop','Visit shrines, fountains, merchants and rune forges.','exploration'],
 ['Movement workshop','Test movement presets and camera modes.','movement'],
 ['Chest rewards','Start beside a chest and test ability rewards.','chests'],
 ['Combat practice','Fight the ordinary enemy roster without campaign progression.','combat'],
 ['Progression practice','Test XP and upgrades in a practice run.','progression']
 ]
 app.className='dev-hub'
 app.innerHTML='<div class="dev-shell"><header><a href="./">← Normal game</a><small>ASHWROUGHT</small><h1>Development Lab</h1><p>Isolated practice tools. No campaign progression or rewards.</p></header><section>'+routes.map(([name,desc,route])=>'<a href="?test='+route+'"><strong>'+name+'</strong><span>'+desc+'</span><b>Open workshop →</b></a>').join('')+'</section></div>'
}
