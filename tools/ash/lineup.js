import {Engine} from '@babylonjs/core/Engines/engine'
import {Scene} from '@babylonjs/core/scene'
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import {Camera} from '@babylonjs/core/Cameras/camera'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight'
import {Color3,Color4} from '@babylonjs/core/Maths/math.color'
import {createIronclad} from '../../src/rendering/ironclad'
import {enemyRig,kinds} from '../../src/rendering/enemies'
import {Movement} from '../../src/gameplay/movement'
const canvas=document.createElement('canvas')
canvas.width=canvas.height=680
const engine=new Engine(canvas,true,{preserveDrawingBuffer:true,alpha:true})
const scene=new Scene(engine),camera=new FreeCamera('portrait',new Vector3(0,2,12),scene)
camera.mode=Camera.ORTHOGRAPHIC_CAMERA
scene.clearColor=new Color4(0,0,0,0)
const h=new HemisphericLight('sky',Vector3.Up(),scene)
h.intensity=.76;h.groundColor=new Color3(.44,.39,.45)
const sun=new DirectionalLight('key',new Vector3(-.58,-1,-.74),scene)
sun.intensity=.86;sun.diffuse=new Color3(1,.87,.72)
const rim=new DirectionalLight('edge',new Vector3(.75,-.2,1),scene)
rim.diffuse=new Color3(.43,.74,.97);rim.intensity=1
const hero=createIronclad(scene);hero.update(new Movement(),0,true)
const figs=[...kinds.map(k=>enemyRig(scene,k)),hero]
const sizes=[1.33,3.09,2.04,1.47,1.47,1.89,1.87,2.1]
const names=[...kinds,'Ironclad']
const actions=['Pack rush  /  Knife cut','Heavy stride  /  Ground slam','Backstep  /  Thorn arrow','Line charge  /  Tusk ram','Hover  /  Rally pulse','Waddle  /  Spore cloud','Flank  /  Twin lunge','Player  /  Scale reference']
figs.forEach((f,i)=>{f.root.rotation.y=[-.41,.34,-.27,-.87,.35,-.37,.33,-.36][i]})
function aim(y,r){
  camera.position.set(0,y+1.9,12);camera.setTarget(new Vector3(0,y,0))
  camera.orthoLeft=camera.orthoBottom=-r;camera.orthoTop=camera.orthoRight=r
}
aim(1,1.7);scene.render()
async function draw(){
 await scene.whenReadyAsync()
 const c=document.querySelector('canvas'),ctx=c.getContext('2d')
 c.width=2400;c.height=1770
 function text(s,x,y,font,color='#ece4cc',align='left'){
  ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y)
 }
 ctx.fillStyle='#10191d';ctx.fillRect(0,0,c.width,c.height)
 text('A S H W R O U G H T',72,86,'bold 44px Georgia','#e8ba70')
 text('ELDERGROVE     /     FIELD GUIDE                                      01   —   07',2320,83,'26px monospace','#a2b5af','right')
 function halo(x,y,r){
  let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#3b5051');g.addColorStop(1,'#182529')
  ctx.fillStyle=g
 }
 function shadow(x,y,w){
   ctx.fillStyle='#070e11aa';ctx.beginPath();ctx.ellipse(x,y,w,w*.18,0,0,Math.PI*2);ctx.fill()
 }
 function render(i,x,y,scale,ground){
   figs.forEach((f,j)=>f.root.setEnabled(i===j))
   aim(sizes[i]*.5,scale*.5);scene.render()
   shadow(x,ground,[.22,.29,.17,.34,.13,.26,.19,.16][i]*y)
   ctx.drawImage(canvas,x-y/2,ground-y/2-sizes[i]/scale*y*.49,y,y)
 }
 for(let i=0;i<8;i++){
   const x=66+i%4*572,y=134+Math.floor(i/4)*560
   halo(x+275,y+213,310);ctx.fillRect(x,y,550,536)
   text(i===7?'REF':'0'+(i+1),x+22,y+38,'bold 21px monospace','#d8b476')
   render(i,x+275+(i===2?40:0),406,[1.65,3.57,2.43,2.78,1.85,2.29,2.29,2.38][i],y+386)
   text(names[i],x+275,y+449,'bold 44px Georgia','#f4ead2','center')
   text(actions[i],x+275,y+493,'25px sans-serif','#b0c9c5','center')
 }
 text('RELATIVE SIZE     /     SAME CAMERA SCALE',72,1313,'24px monospace','#d8b476')
 ctx.fillStyle='#405255';ctx.fillRect(72,1688,2256,2)
 for(let i=0;i<8;i++){
   const x=[178,483,804,1108,1383,1634,1900,2190][i]
   render(i,x,380,3.43,1684)
   text(names[i],x,1738,'24px sans-serif','#bfcdca','center')
 }
 window.done=true
}
draw()

// Optional pose reel. Framing follows each actor, independent of world travel.
import {EnemyMotion,profiles} from '../../src/gameplay/enemy-behavior'
const actors=kinds.map((k,i)=>new EnemyMotion(k,0,-[4,3.5,4,10,5,4.4,5.9][i]))
window.motionFrame=frame=>{
 const c=document.querySelector('canvas'),ctx=c.getContext('2d')
 if(!frame){c.width=1440;c.height=800;engine.setSize(360,360)}
 ctx.fillStyle='#10191d';ctx.fillRect(0,0,1440,800)
 function label(s,x,y,font,color){ctx.textAlign='center';ctx.fillStyle=color;ctx.font=font;ctx.fillText(s,x,y)}
 for(let i=0;i<7;i++){
   const a=actors[i],f=figs[i],x=i%4*360,y=Math.floor(i/4)*400
   for(let j=0;j<4;j++)a.tick(1/60,0,0)
   figs.forEach((m,j)=>m.root.setEnabled(j===i))
   f.pose(frame/15,a.walk,a.wind,a.strike)
   f.root.rotation.y=-.72+.32*Math.sin(a.yaw)
   const reach=[2.1,4.65,2.72,3.24,2.28,2.65,2.77][i]
   aim(sizes[i]*.54,reach*.5);scene.render()
   ctx.fillStyle='#1b2b30';ctx.fillRect(x+5,y+5,350,390)
   const cx=x+180+Math.min(29,Math.max(-29,a.z*9))
   ctx.fillStyle='#0d171b';ctx.beginPath();ctx.ellipse(cx,y+167+sizes[i]*151/reach,66,12,0,0,7);ctx.fill()
   ctx.drawImage(canvas,cx-145,y+22,290,290)
   label(names[i],x+180,y+337,'bold 28px Georgia','#f4ead2')
   label((a.phase==='attack'?profiles[a.kind].action:a.phase).toUpperCase(),x+180,y+371,'bold 18px monospace',a.phase==='prepare'?'#ffb862':a.phase==='attack'?'#ff8075':'#95c7c1')
 }
 label('ASHWROUGHT',1260,553,'bold 33px Georgia','#e8ba70')
 label('ELDERGROVE  /  07',1260,602,'20px monospace','#b0c9c5')
 label('Movement & attack poses',1260,655,'21px sans-serif','#ece4cc')
 return c.toDataURL('image/jpeg',.91)
}
