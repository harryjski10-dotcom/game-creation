import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTube } from '@babylonjs/core/Meshes/Builders/tubeBuilder';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { craftedSurface, atlasUV, type Surface } from './surfaces';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Movement } from '../gameplay/movement';
import type { Combat } from '../gameplay/combat';
import { BLADE_HIT,BLADE_END } from '../gameplay/combat-data';

export function createIronclad(scene:Scene) {
  function joint(name:string,parent?:TransformNode,x=0,y=0,z=0){
    const node=new TransformNode(name,scene);
    node.parent=parent??null;node.position.set(x,y,z);return node;
  }
  // Colour-tinted original PBR maps shared with the woodland and horde.
  const materialTiles=new Map<PBRMaterial,Surface>();
  function paint(name:string,hex:string,tile:Surface){
    const m=craftedSurface(scene,name,true,true);
    m.albedoColor=Color3.FromHexString(hex).toLinearSpace();
    m.directIntensity=1.7;m.environmentIntensity=1.27
    materialTiles.set(m,tile);return m;
  }
  const iron=paint('tempered steel','#9EACC5','steel'),edge=paint('silver','#CDD7E3','steel'),black=paint('mail','#283044','cloth');
  const trim=paint('gunmetal','#566783','steel'),red=paint('carmine','#D62B3A','cloth'),wine=paint('crimson shadow','#8F172B','cloth');
  for(const m of [iron,edge,trim]){m.emissiveColor=new Color3(.026,.030,.040);m.specularIntensity=.85}
  function chart(mesh:Mesh,mat:PBRMaterial){
    const uv=mesh.getVerticesData('uv');if(!uv)return
    const tile=materialTiles.get(mat)!
    for(let i=0;i<uv.length;i+=2){const v=atlasUV(tile,uv[i]!,uv[i+1]!);uv[i]=v[0];uv[i+1]=v[1]}
    mesh.setVerticesData('uv',uv);mesh.material=mat
  }
  // A series of elliptical cross sections from bottom to top defines each forged shell.
  type Ring=[number,number,number,number?];
  function shell(parent:TransformNode,name:string,mat:PBRMaterial,x:number,y:number,z:number,rings:Ring[],segments=20){
    const mesh=new Mesh(name,scene),v=new VertexData();
    const positions:number[]=[],indices:number[]=[],uvs:number[]=[],normals:number[]=[];
    rings.forEach(([h,rx,rz,offset=0],j)=>{
      for(let i=0;i<=segments;i++){
        const a=i*Math.PI*2/segments;
        positions.push(rx*Math.sin(a),h,offset+rz*Math.cos(a));
        uvs.push(i/segments,j/(rings.length-1));
        const k=j*(segments+1)+i;
        if(j && i)indices.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1);
      }
    });
    VertexData.ComputeNormals(positions,indices,normals);
    v.positions=positions;v.indices=indices;v.normals=normals;v.uvs=uvs;v.applyToMesh(mesh);
    mesh.parent=parent;chart(mesh,mat);mesh.position.set(x,y,z);return mesh;
  }
  function oval(parent:TransformNode,name:string,m:PBRMaterial,x:number,y:number,z:number,w:number,h:number,d:number){
    const mesh=CreateSphere(name,{segments:8,diameterX:w,diameterY:h,diameterZ:d},scene);
    mesh.parent=parent;chart(mesh,m);mesh.position.set(x,y,z);return mesh;
  }
  const root=joint('ironclad'),hips=joint('hips',root,0,.91),body=joint('cuirass',hips);
  oval(body,'hauberk',black,0,.25,0,.45,.69,.32);
  shell(body,'breastplate',iron,0,0,0,[[.04,.16,.14],[.11,.21,.17],[.32,.285,.223,.025],[.44,.29,.21,.018],[.53,.235,.153],[.57,.13,.11]]);
  for(const y of [.09,.14])shell(body,'fauld',trim,0,y,0,[[0,.225,.194],[.017,.23,.196],[.054,.213,.18]]);
  shell(body,'belt',black,0,0,0,[[-.012,.232,.188],[.069,.227,.18]]);
  oval(body,'clasp',edge,0,.03,.189,.112,.076,.034);
  shell(body,'gorget',trim,0,.52,0,[[0,.213,.176],[.037,.186,.17],[.09,.144,.14]]);
  shell(body,'collar',edge,0,.52,0,[[0,.217,.18],[.016,.212,.179]]);
  const head=joint('helm',body,0,.593);
  shell(head,'sallet',iron,0,0,0,[[0,.10,.12],[.044,.153,.163],[.21,.179,.199],[.283,.168,.18],[.342,.127,.143],[.383,.068,.08],[.393,0,0]]);
  shell(head,'visor well',black,0,0,.07,[[.022,.108,.126],[.06,.147,.151],[.203,.169,.164],[.229,.148,.15]]);
  for(let i=-3;i<=3;i++){
    const a=i*.345;
    const bar=oval(head,'visor flute',i===0?edge:iron,.165*Math.sin(a),.127,.071+.158*Math.cos(a),i===0?.037:.024,.194,.025);
    bar.rotation.y=a;bar.rotation.x=.12;
  }
  shell(head,'chin',edge,0,0,.047,[[.008,.10,.135],[.035,.143,.17],[.055,.149,.173]]);
  shell(head,'brow',edge,0,0,.023,[[.213,.183,.218],[.235,.188,.221],[.26,.173,.19],[.30,.153,.165]]);
  oval(head,'comb',edge,0,.304,.02,.044,.20,.364);
  for(const s of [-1,1])oval(head,'pivot',trim,s*.17,.198,.023,.048,.104,.10);
  const plume=joint('plume',head,0,.386,-.04);
  oval(plume,'ferrule',trim,0,.013,0,.108,.112,.106);
  for(const s of [-1,0,1]){
    const path=Array.from({length:25},(_,i)=>{
      const t=i/24;
      return new Vector3(.46*t+s*.039*Math.sin(t*3),.046+.17*Math.sin(t*5.97)-.108*t+.062*Math.sin(t*9)+s*.023*t,-.85*t);
    });
    const lock=CreateTube('swept plume',{path,tessellation:10,radiusFunction:i=>.003+(.041+.046*Math.sin(i/24*Math.PI))*Math.pow(1-i/24,.47)},scene);
    lock.parent=plume;chart(lock,s<0?wine:red);
  }
  const limbs=[-1,1].map(s=>{
    const leg=joint('thigh',hips,s*.129,0);
    leg.rotation.z=s*.067;
    oval(leg,'mail',black,0,-.22,0,.18,.56,.196);
    shell(leg,'cuisses',iron,0,0,0,[[-.39,.085,.094],[-.31,.099,.107],[-.1,.111,.131],[0,.102,.115]]);
    shell(leg,'tasset',edge,0,0,.035,[[-.184,.123,.145],[-.148,.127,.149],[.012,.103,.137]]);
    const knee=joint('knee',leg,0,-.424);
    oval(knee,'joint',black,0,0,0,.188,.19,.19);
    oval(knee,'poleyn',edge,0,0,.081,.205,.184,.142);
    shell(knee,'greave',iron,0,0,0,[[-.412,.07,.081],[-.345,.066,.078],[-.184,.094,.112,-.014],[-.105,.099,.111],[-.065,.085,.096]]);
    oval(knee,'ankle',trim,0,-.377,0,.166,.098,.194);
    oval(knee,'sabatons',trim,0,-.415,.055,.20,.149,.351);
    oval(knee,'toe',iron,0,-.421,.158,.196,.128,.219);
    const arm=joint('shoulder',body,s*.318,.466);
    oval(arm,'sleeve',black,0,-.137,0,.184,.41,.197);
    shell(arm,'rerebrace',iron,0,0,0,[[-.29,.087,.091],[-.11,.105,.112],[0,.088,.101]]);
    shell(arm,'pauldron',iron,0,0,0,[[-.091,.153,.181],[-.025,.165,.19],[.062,.146,.164],[.122,.093,.119],[.148,0,0]]);
    for(const y of [-.105,-.049])shell(arm,'rim',edge,0,y,0,[[0,.168,.199],[.021,.17,.201],[.035,.157,.185]]);
    const elbow=joint('elbow',arm,0,-.306);
    oval(elbow,'couter',trim,0,0,0,.196,.158,.196);
    shell(elbow,'vambrace',edge,0,0,0,[[-.263,.071,.08],[-.186,.082,.089],[-.077,.107,.116],[-.03,.089,.10]]);
    oval(elbow,'gauntlet',trim,0,-.302,0,.158,.183,.181);
    if(s===1){
      const blade=joint('Bastion Blade',elbow,0,-.302,0);
      blade.rotation.set(.35,1.16,-.35);
      oval(blade,'grip',black,0,0,0,.058,.058,.46);
      oval(blade,'pommel',edge,0,0,-.20,.089,.089,.104);
      oval(blade,'guard',trim,0,0,.16,.075,.366,.083);
      const steel=shell(blade,'blade',edge,0,0,.17,[[0,.038,.072],[.08,.037,.078],[.78,.026,.049],[.96,.0001,.0001]],4);
      steel.rotation.x=Math.PI/2;
      steel.convertToFlatShadedMesh();
    } else {
      const shield=joint('heater shield',elbow,-.105,-.20,.118);
      shield.rotation.y=-.29;
      for(const [m,k] of [[edge,1],[trim,.902]] as const){
        const panel=shell(shield,'escutcheon',m,0,0,(1-k)*.365,[[-.38,0,0],[-.25,.155,.04],[-.12,.223,.05],[.229,.237,.052],[.27,.187,.045],[.30,0,0]]);
        panel.scaling.setAll(k);
      }
      oval(shield,'boss',edge,0,0,.082,.135,.135,.072);
      oval(shield,'spire',edge,0,0,.085,.033,.459,.03);
    }
    return {leg,knee,arm,elbow,s};
  });
  let board:TransformNode|undefined,lean=0,tuck=0,hover=0;
  function deck(){
    const b=joint('Rune board',root,0,.19)
    const glow=paint('Rune light','#6af4de','steel');glow.emissiveColor=new Color3(.1,.72,.63)
    for(const side of [-1,1]){
      const fin=oval(b,'Floating rail',trim,.22*side,0,0,.21,.14,2.04);fin.rotation.y=.075*side
      oval(b,'Runic edge',glow,.28*side,.02,0,.06,.07,1.77)
      oval(b,'Repulsor',glow,.19*side,-.06,-.65,.16,.13,.4)
    }
    oval(b,'Deck',iron,0,.035,0,.55,.15,1.9)
    return b
  }
  let time=0,phase=0,run=0,dodge=0,air=0,land=0,ground=true;
  return {root,
    update(m:Movement,dt:number,reset=false,combat?:Combat){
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
      const tr=m.traversal,flags=tr?.kit.features;
      const riding=!!flags?.board;
      if(riding&&!board)board=deck();
      board?.setEnabled(riding);
      const stride=run*(1-air)*(1-dodge)*(riding?0:1);
      const breath=Math.sin(time*2.7);
      hips.position.y=.91+.044*stride*Math.abs(Math.sin(phase))-.102*land-.12*dodge;
      body.rotation.x=.045+.22*run+.52*dodge+.22*land+.022*breath;
      body.rotation.y=.105*stride*Math.sin(phase);
      head.rotation.x=-body.rotation.x*.62;
      plume.rotation.x=-.13*run+.04*Math.sin(time*6);
      plume.rotation.y=.09*Math.sin(time*4)+.18*air;
      for(const {leg,knee,arm,elbow,s} of limbs){
        const swing=s*Math.sin(phase)*stride;
        leg.rotation.x=.84*swing-air*(.48+s*.38)-.39*land+s*.67*dodge;
        knee.rotation.x=.12+Math.max(0,s*Math.cos(phase))*stride*.91+.68*air+.73*land+.63*dodge;
        arm.rotation.x=-.61*swing-.13+.25*dodge+s*.29*air;
        arm.rotation.z=s*(.12+.17*air+.085*run);
        elbow.rotation.x=-.36-.39*run-.28*air;
      }
      if(tr&&flags){
        if(reset)lean=tuck=hover=0
        lean+=((riding||flags.ice?tr.bank:0)-lean)*blend
        tuck+=(Number(tr.slide||tr.drifting)-tuck)*blend
        hover+=(Number(riding)-hover)*blend
        const roll=flags.roll&&m.dashRemaining>0?1-m.dashRemaining/m.profile.dashDuration:0
        hips.rotation.x=roll*2*Math.PI
        hips.rotation.z=-lean*.28
        hips.position.y+=hover*(.32+.035*Math.sin(time*5))-.22*tuck-.14*tr.landing
        body.rotation.x+=.43*tuck+.23*tr.landing
        body.rotation.y+=hover*.65
        if(board){board.rotation.z=-lean*.3;board.position.y=.19+.035*Math.sin(time*5)}
        for(const {arm,knee,leg,s} of limbs){
          arm.rotation.z+=s*(hover*.45+(tr.floating||tr.glide?.88:0))
          leg.rotation.x-=tuck*.74+roll*.32+hover*(.32+.44*s)
          knee.rotation.x+=tuck*1.14+hover*.5+tr.landing*.45
        }
      }
      if(combat){
        const sword=limbs[1]!,shield=limbs[0]!,t=combat.swingTime,side=combat.swingDirection;
        if(combat.swinging){
          // Twist at the waist and sweep across the body, with a wind-up and a
          // smooth return to locomotion. The arm never detaches from the pauldron.
          const smooth=(v:number)=>{const q=Math.max(0,Math.min(1,v));return q*q*(3-2*q)};
          const a=t<BLADE_HIT?smooth(t/BLADE_HIT):1;
          const sweep=smooth((t-BLADE_HIT)/.16),recover=1-smooth((t-.39)/(BLADE_END-.39));
          body.rotation.y+=side*(.45*a-.9*sweep)*recover;
          sword.arm.rotation.x+=( -1.42*a+.38*sweep)*recover;
          sword.arm.rotation.z+=(.6*a-.96*sweep*side)*recover;
          sword.arm.rotation.y=side*(.76*a-1.54*sweep)*recover;
          sword.elbow.rotation.x+=(-.35*a+.28*sweep)*recover;
          shield.arm.rotation.x-=.3*recover;
        }else sword.arm.rotation.y=0;
        if(combat.shieldPose>0){
          const brace=Math.sin(Math.PI*Math.min(1,combat.shieldPose/.4));
          shield.arm.rotation.x-=1.35*brace;shield.elbow.rotation.x-=.72*brace;
          body.rotation.x+=.25*brace;hips.position.y-=.10*brace;
        }
        if(combat.defeated){body.rotation.x=.45;hips.position.y=.72;head.rotation.x=.35}
      }
    }
  };
}
