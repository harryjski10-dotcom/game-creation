export const uiPreferenceKey='ashwrought.v1.ui'
export type Camera='Normal'|'Close'|'Tactical'
export type UiPreferences={damageNumbers:boolean;enemyBars:boolean;abilityPanel:boolean;largeText:boolean;reducedMotion:boolean;camera:Camera}
export const defaultUiPreferences:UiPreferences={damageNumbers:true,enemyBars:true,abilityPanel:true,largeText:false,reducedMotion:false,camera:'Normal'}
export function parseUiPreferences(raw:string|null):UiPreferences{
 const values={...defaultUiPreferences}
 try{
  const input=JSON.parse(raw??'{}') as Partial<UiPreferences>
  for(const k of ['damageNumbers','enemyBars','abilityPanel','largeText','reducedMotion'] as const)if(typeof input?.[k]==='boolean')values[k]=input[k]!
  if(input&&['Normal','Close','Tactical'].includes(input.camera??''))values.camera=input.camera!
 }catch{}
 return values
}
export function uiPreferences(storage:()=>Pick<Storage,'getItem'|'setItem'>){
 let values={...defaultUiPreferences},failed=false
 try{values=parseUiPreferences(storage().getItem(uiPreferenceKey))}catch{failed=true}
 return {get values(){return values},get failed(){return failed},set<K extends keyof UiPreferences>(key:K,value:UiPreferences[K]){
  values=parseUiPreferences(JSON.stringify({...values,[key]:value}))
  try{storage().setItem(uiPreferenceKey,JSON.stringify(values));failed=false}catch{failed=true}
 }}
}
export type Preferences=ReturnType<typeof uiPreferences>
export function applyUiPreferences(values:UiPreferences,systemReduced:boolean,root:HTMLElement){
 root.classList.toggle('ui-no-numbers',!values.damageNumbers)
 root.classList.toggle('ui-no-enemy-bars',!values.enemyBars)
 root.classList.toggle('ui-no-build',!values.abilityPanel)
 root.classList.toggle('ui-large-text',values.largeText)
 root.classList.toggle('ui-reduced-motion',values.reducedMotion||systemReduced)
}
