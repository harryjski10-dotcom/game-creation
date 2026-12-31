// Small standalone counter until the Stage 11 save migration.
const key='ashwrought.v1.ironclad.mastery'
export function masteryCounter(storage:()=>Pick<Storage,'getItem'|'setItem'>){
 let value=0,failed=false
 function read(){
  const raw=storage().getItem(key)??'0'
  if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw Error('Invalid mastery')
  return Number(raw)
 }
 try{value=read()}catch{failed=true}
 return {
  get value(){return value},get failed(){return failed},
  add(delta:number){
   if(delta<=0||!Number.isSafeInteger(delta))return
   if(!failed)try{
    value=Math.max(value,read())
    storage().setItem(key,String(value+delta))
   }catch{failed=true}
   value+=delta
  }
 }
}
