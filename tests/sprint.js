import assert from 'node:assert/strict'
export default async function sprint(load){
 const {Movement}=await load('movement'),{characterKit,characterRoster}=await load('characters')
 const {KeyboardInput,defaultControls}=await load('input')
 const handlers={}
 const window={addEventListener(name,fn){handlers[name]=fn}}
 const input=new KeyboardInput(window)
 const key=(code,down=true)=>handlers[down?'keydown':'keyup']({code,preventDefault(){}})
 key('KeyW')
 for(const id of characterRoster){
  const m=new Movement(undefined,[],300);m.setKit(characterKit(id))
  const advance=()=>{for(let n=0;n<120;n++)m.update(1/60,input.sample());return Math.hypot(m.velocity.x,m.velocity.z)}
  const walk=advance()
  key('ShiftLeft')
  const run=advance()
  assert(m.sprinting&&run>walk*1.6,id+' '+walk+' to '+run)
  key('ShiftLeft',false)
  assert(Math.abs(advance()-walk)<.001&&!m.sprinting,id+' release')
  key('ShiftRight');assert(input.sample().sprint);key('ShiftRight',false)
  console.log(id,walk.toFixed(1),run.toFixed(1))
 }
 key('KeyW',false)
 const pad=pressed=>input.poll({connected:true,mapping:'standard',buttons:Array.from({length:16},(_,i)=>({pressed:pressed&&i===10,value:0})),axes:[0,-1,0,0]})
 pad(false);pad(true);pad(false);assert(input.sample().sprint)
 pad(true);pad(false);assert(!input.sample().sprint)
 const saved=new KeyboardInput(window,()=>({...defaultControls,keys:{sprint:'KeyZ'}}))
 key('ShiftLeft');assert(saved.sample().sprint)
 key('ShiftLeft',false);key('KeyZ');assert(saved.sample().sprint)
 return 'All sprint tests passed'
}
