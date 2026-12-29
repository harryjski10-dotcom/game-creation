import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Movement } from '../gameplay/movement';

export function createIronclad(scene:Scene) {
  function joint(name:string,parent?:TransformNode,x=0,y=0,z=0){
    const node=new TransformNode(name,scene);
    node.parent=parent??null;node.position.set(x,y,z);return node;
  }
  // Hand-drawn pixel heraldry and deterministic two-pixel hammer marks.
  function paint(name:string,hex:string,crest=false){
    const m=new StandardMaterial(name,scene);
    const data=new Uint8Array(16*16*4);
    const emblem=['0000001000000','0000011100000','1000111110001','1100011100011','0110001000110','0011001001100','0001101011000','0000111110000','0000011100000','0000001000000','0000001000000'];
    for(let i=0;i<256;i++){
      const x=i%16,y=i>>4;
      const chip=(x*73+y*43+x*y*7)%29;
      const ink=crest && emblem[12-y]?.[x-2]==='1';
      const c=Color3.FromHexString(ink?'#FFCF68':hex);
      const shade=chip<3?.77:chip>26?1.15:1;
      data.set([c.r,c.g,c.b].map(v=>Math.min(255,Math.round(255*v*shade))).concat(255),i*4);
    }
    m.diffuseTexture=RawTexture.CreateRGBATexture(data,16,16,scene,false,false,Texture.NEAREST_SAMPLINGMODE);
    m.specularColor=new Color3(.06,.06,.06);
    return m;
  }
  const iron=paint('blued steel','#44546B'),edge=paint('silver','#A0B6C6'),black=paint('mail','#192032');
  const gilt=paint('brass','#DA933E'),red=paint('oxblood','#A52B34'),crest=paint('ember standard','#902032',true);
  const fire=paint('coal','#FFA436');fire.emissiveColor=new Color3(1,.31,.03);
  function plate(parent:TransformNode,name:string,m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,taper=0){
    const mesh=taper?CreateCylinder(name,{diameterTop:taper,diameterBottom:1,height:1,tessellation:8},scene)
      :CreateBox(name,{size:1},scene);
    mesh.parent=parent;mesh.position.set(x,y,z);mesh.scaling.set(w,h,d);mesh.material=m;
    return mesh;
  }
  const root=joint('ironclad'),hips=joint('hips',root,0,.68),body=joint('cuirass',hips);
  plate(body,'mail',black,0,.27,0,.59,.62,.44,1.22);
  plate(body,'breastplate',iron,0,.39,.035,.63,.38,.48,1.26);
  plate(body,'gorget',gilt,0,.58,0,.55,.09,.48,1.06);
  plate(body,'sash',red,0,.06,0,.71,.13,.51,1);
  plate(body,'buckle',gilt,0,.06,.26,.17,.12,.05);
  plate(body,'tabard',crest,0,-.12,.28,.29,.33,.04);
  const head=joint('helm',body,0,.62);
  plate(head,'great helm',iron,0,.18,0,.52,.39,.51,.86);
  plate(head,'crown',edge,0,.38,0,.46,.10,.45,.56);
  plate(head,'brow',gilt,0,.26,.01,.54,.055,.54,.99);
  plate(head,'slit',black,0,.185,.219,.42,.112,.08);
  plate(head,'mask',edge,0,.076,.21,.34,.14,.12,1.12);
  plate(head,'nasal',gilt,0,.15,.289,.048,.27,.045);
  for(const s of [-1,1]){
    plate(head,'ember eye',fire,s*.102,.19,.264,.106,.027,.02).rotation.z=s*.14;
    plate(head,'vent',black,s*.091,.075,.275,.023,.072,.016);
    plate(head,'hinge',gilt,s*.245,.17,0,.065,.115,.115);
  }
  const plume=joint('plume',head,0,.42);
  plate(plume,'crest socket',gilt,0,.012,0,.136,.10,.15);
  plate(plume,'plume base',red,0,.115,-.055,.124,.19,.21).rotation.x=-.45;
  plate(plume,'plume tail',red,0,.143,-.224,.106,.122,.30).rotation.x=-.32;
  plate(plume,'plume tip',red,0,.054,-.39,.08,.14,.11).rotation.x=.42;
  const cape=joint('mantle',body,0,.55,-.265);
  plate(cape,'banner',crest,0,-.42,0,.67,.84,.055);
  plate(cape,'hem',gilt,0,-.82,0,.68,.043,.059);
  const limbs=[-1,1].map(s=>{
    const leg=joint('thigh',hips,s*.177,0);
    plate(leg,'thigh plate',black,0,-.14,0,.245,.31,.28);
    const knee=joint('knee',leg,0,-.30);
    plate(knee,'greave',iron,0,-.15,0,.24,.30,.26,1.18);
    plate(knee,'knee cap',edge,0,-.028,.118,.235,.155,.126,.84);
    plate(knee,'sabatons',black,0,-.297,.048,.286,.166,.397);
    plate(knee,'toe',iron,0,-.275,.174,.29,.117,.166);
    const arm=joint('shoulder',body,s*.444,.48);
    plate(arm,'sleeve',black,0,-.13,0,.22,.34,.25);
    plate(arm,'bell',iron,0,.018,0,.42,.24,.48,.63);
    plate(arm,'rim',gilt,0,-.089,0,.43,.054,.49,.94);
    plate(arm,'ridge',edge,0,.14,0,.27,.05,.34,.68);
    const elbow=joint('elbow',arm,0,-.267);
    plate(elbow,'vambrace',edge,0,-.102,0,.223,.217,.236,1.15);
    plate(elbow,'cuff',gilt,0,-.20,0,.24,.06,.25,1);
    plate(elbow,'fist',black,0,-.284,0,.213,.18,.224);
    if(s===1){
      const blade=joint('Bastion Blade',elbow,0,-.287,0);
      blade.rotation.x=.35;blade.rotation.y=1.16;blade.rotation.z=-.35;
      plate(blade,'grip',black,0,0,0,.075,.077,.426);
      plate(blade,'pommel',gilt,0,0,-.207,.113,.108,.103);
      plate(blade,'guard',gilt,0,0,.187,.092,.386,.079);
      plate(blade,'blade',edge,0,0,.65,.057,.161,.88);
      plate(blade,'fuller',iron,0,0,.62,.064,.046,.783);
      plate(blade,'point',edge,0,0,1.174,.068,.23,.175,.01).rotation.x=Math.PI/2;
    } else {
      const shield=joint('heater shield',elbow,-.157,-.135,.082);
      shield.rotation.y=-.32;shield.position.z=.24;
      plate(shield,'shield rim',gilt,0,0,0,.558,.708,.086);
      plate(shield,'shield face',crest,0,0,.048,.488,.638,.046);
      plate(shield,'shield tip',gilt,0,-.426,0,.137,.175,.095,4);
    }
    return {leg,knee,arm,elbow,s};
  });
  let time=0,phase=0,run=0,dodge=0,air=0,land=0,ground=true;
  return {root,
    update(m:Movement,dt:number,reset=false){
      if(reset){time=phase=run=dodge=air=land=0;ground=true;}
      const speed=Math.hypot(m.velocity.x,m.velocity.z);
      time+=dt;
      const blend=1-Math.exp(-19*dt);
      if(!ground && m.grounded)land=1;
      ground=m.grounded;
      land=Math.max(0,land-dt*5);
      run+=(Math.min(1,speed/8)-run)*blend;
      air+=(Number(!ground)-air)*blend;
      dodge+=(Number(m.dashRemaining>0)-dodge)*blend;
      phase+=Math.min(speed,8)*dt*2.35*(1-air)*(1-dodge);
      const stride=run*(1-air)*(1-dodge);
      const breath=Math.sin(time*2.7);
      hips.position.y=.68+.044*stride*Math.abs(Math.sin(phase))-.102*land-.12*dodge;
      body.rotation.x=.045+.22*run+.52*dodge+.22*land+.022*breath;
      body.rotation.y=.105*stride*Math.sin(phase);
      head.rotation.x=-body.rotation.x*.62;
      plume.rotation.x=-.13*run+.04*Math.sin(time*6);
      cape.rotation.x=.22+.79*run+.2*air+.07*Math.sin(time*5);
      for(const {leg,knee,arm,elbow,s} of limbs){
        const swing=s*Math.sin(phase)*stride;
        leg.rotation.x=.84*swing-air*(.48+s*.38)-.39*land+s*.67*dodge;
        knee.rotation.x=.12+Math.max(0,s*Math.cos(phase))*stride*.91+.68*air+.73*land+.63*dodge;
        arm.rotation.x=-.61*swing-.13+.25*dodge+s*.29*air;
        arm.rotation.z=s*(.12+.17*air+.085*run);
        elbow.rotation.x=-.36-.39*run-.28*air;
      }
    }
  };
}
