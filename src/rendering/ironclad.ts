import {advanceGait,gaitStep,legPose,kneeSlide,slideHeight} from './ironclad-gait'
import {CreateRibbon} from '@babylonjs/core/Meshes/Builders/ribbonBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTube } from '@babylonjs/core/Meshes/Builders/tubeBuilder';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { craftedSurface, atlasUV, surfaceLightBias, type Surface } from './surfaces';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Movement } from '../gameplay/movement';
import type { Combat } from '../gameplay/combat';
import { BLADE_HIT,BLADE_END,IRONCLAD_COMBAT_PRESETS } from '../gameplay/combat-data';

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
    surfaceLightBias(scene,m,1.18,1.3,1.13)
    materialTiles.set(m,tile);return m;
  }
  const iron=paint('tempered steel','#B7C3D2','steel'),edge=paint('silver','#CDD7E3','steel'),black=paint('mail','#283044','cloth');
  const trim=paint('gunmetal','#39485D','steel'),red=paint('carmine','#D62B3A','cloth'),wine=paint('crimson shadow','#8F172B','cloth');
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
    const mesh=CreateSphere(name,{segments:12,diameterX:w,diameterY:h,diameterZ:d},scene);
    mesh.parent=parent;chart(mesh,m);mesh.position.set(x,y,z);return mesh;
  }
  const root=joint('ironclad'),hips=joint('hips',root,0,.91),body=joint('cuirass',hips);
  // Each row defines the width and crown of a curved plate. The raised
  // centre and sloping wings follow the cuirass and the shield grip.
  function plate(parent:TransformNode,name:string,mat:PBRMaterial,rows:Ring[],side=1){
    const mesh=new Mesh(name,scene),data=new VertexData()
    const positions:number[]=[],uvs:number[]=[],indices:number[]=[],normals:number[]=[]
    rows.forEach(([y,w,z,bow=0],i)=>{
      const columns=12;for(let j=0;j<=columns;j++){
        const x=j/(columns/2)-1
        positions.push(w*x,y,side*(z-bow*x*x))
        uvs.push(j/columns,i/(rows.length-1))
        const stride=columns+1,n=i*stride+j
        if(i&&j)indices.push(n-stride-1,n-stride,n,n-stride-1,n,n-1)
      }
    })
    if(side>0)indices.reverse()
    VertexData.ComputeNormals(positions,indices,normals)
    Object.assign(data,{positions,indices,uvs,normals})
    data.applyToMesh(mesh);mesh.parent=parent;chart(mesh,mat)
    return mesh
  }
  const brass=paint('antique brass','#D6A052','brass')
  body.scaling.y=1.09
  for(const face of [1,-1]){
    const d=face===1?.028:-.014
    plate(body,'cuirass chevron',trim,[[.16,.013,.209+d],[.28,.22,.228+d,.064],[.44,.268,.222+d,.109],[.51,.174,.175+d,.032]],face)
    plate(body,'gilded chevron',brass,[[.19,.005,.239+d],[.31,.197,.241+d,.046],[.34,.202,.24+d,.046]],face)
    plate(body,'heart of the seal',wine,[[.23,.003,.248+d],[.35,.18,.247+d,.046],[.45,.15,.222+d,.03]],face)
    plate(body,'seal diamond',brass,[[.267,.002,.257+d],[.368,.058,.26+d],[.46,.002,.233+d]],face)
  }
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
  for(const s of [-1,1])oval(head,'pivot',brass,s*.17,.198,.023,.048,.104,.10);
  const plume=joint('plume',head,0,.386,-.04);
  oval(plume,'ferrule',trim,0,.013,0,.108,.112,.106);
  for(const s of [-1,0,1]){
    const path=Array.from({length:25},(_,i)=>{
      const t=i/24;
      return new Vector3(.28*t+s*.061*Math.sin(t*3),.046+.17*Math.sin(t*5.97)-.108*t+.062*Math.sin(t*9)+s*.023*t,-1.02*t);
    });
    const lock=CreateTube('swept plume',{path,tessellation:10,radiusFunction:i=>.003+(.041+.046*Math.sin(i/24*Math.PI))*Math.pow(1-i/24,.47)},scene);
    lock.parent=plume;chart(lock,s<0?wine:red);
  }
  let weapon:TransformNode|undefined,tip:TransformNode|undefined
  let grip!:TransformNode
  const limbs=[-1,1].map(s=>{
    const leg=joint('thigh',hips,s*.129,0);
    leg.scaling.x=.84;leg.rotation.z=s*.067;
    oval(leg,'mail',black,0,-.22,0,.18,.56,.196);
    shell(leg,'cuisses',iron,0,0,0,[[-.39,.085,.094],[-.31,.099,.107],[-.1,.111,.131],[0,.102,.115]]);
    shell(leg,'tasset',edge,0,0,.035,[[-.184,.123,.145],[-.148,.127,.149],[.012,.103,.137]]);
    for(const dy of [-.06,-.115,-.17])oval(leg,'tasset rivet',brass,s*.065,dy,.155,.028,.028,.017);
    const knee=joint('knee',leg,0,-.424);
    oval(knee,'joint',black,0,0,0,.188,.19,.19);
    oval(knee,'poleyn',edge,0,0,.081,.205,.184,.142);
    shell(knee,'greave',iron,0,0,0,[[-.412,.07,.081],[-.345,.066,.078],[-.184,.094,.112,-.014],[-.105,.099,.111],[-.065,.085,.096]]);
    const ankle=joint('ankle hinge',knee,0,-.415)
    oval(ankle,'ankle',trim,0,.038,0,.166,.098,.194);
    oval(ankle,'sabatons',trim,0,0,.055,.20,.149,.351);
    oval(ankle,'toe',iron,0,-.006,.158,.196,.128,.219);
    const arm=joint('shoulder',body,s*.342,.466);
    oval(arm,'sleeve',black,0,-.137,0,.184,.41,.197);
    shell(arm,'rerebrace',iron,0,0,0,[[-.29,.087,.091],[-.11,.105,.112],[0,.088,.101]]);
    shell(arm,'pauldron',iron,0,0,0,[[-.091,.159,.181],[-.025,.182,.205],[.062,.174,.197],[.118,.144,.172],[.162,.082,.126],[.17,0,0]],12);
    shell(arm,'mantle',trim,0,0,0,[[-.17,.15,.165],[-.105,.173,.197],[-.072,.171,.2]],12)
    for(let j=0;j<3;j++)oval(arm,'pauldron stud',trim,s*(.115+.017*j),.022+j*.04,.123-.012*j,.025,.025,.025);
    shell(arm,'gilded lip',brass,0,0,0,[[.045,.182,.207],[.064,.18,.205],[.077,.169,.194]],12)
    oval(arm,'rivet',brass,s*.174,0,0,.04,.065,.067)
    for(const y of [-.105,-.049])shell(arm,'rim',edge,0,y,0,[[0,.168,.199],[.021,.17,.201],[.035,.157,.185]]);
    const elbow=joint('elbow',arm,0,-.306);
    oval(elbow,'couter',trim,0,0,0,.196,.158,.196);
    shell(elbow,'vambrace',edge,0,0,0,[[-.263,.071,.08],[-.186,.082,.089],[-.077,.107,.116],[-.03,.089,.10]]);
    oval(elbow,'gauntlet',trim,0,-.302,0,.158,.183,.181);
    if(s===1){
      const blade=weapon=joint('Bastion Blade',elbow,0,-.302,0);
      tip=joint('impact tip',blade,0,0,1.13);blade.rotation.set(.35,1.16,-.35);
      oval(blade,'grip',black,0,0,0,.058,.058,.46);
      oval(blade,'pommel',edge,0,0,-.20,.089,.089,.104);
      oval(blade,'guard',brass,0,0,.16,.075,.366,.083);
      const steel=shell(blade,'blade',edge,0,0,.17,[[0,.038,.072],[.08,.037,.078],[.78,.026,.049],[.96,.0001,.0001]],4);
      steel.scaling.set(.73,1.08,.69);steel.rotation.x=Math.PI/2;
      steel.convertToFlatShadedMesh();
    } else {
      grip=joint('shield grip',elbow,-.03,-.28,0)
      grip.rotationQuaternion=Quaternion.Identity()
      const shield=joint('heater shield',grip,-.025,.055,.205)
      const handle=CreateTube('shield handgrip',{path:[new Vector3(-.105,0,.135),new Vector3(-.082,0,0),new Vector3(.082,0,0),new Vector3(.105,0,.135)],radius:.018,tessellation:8},scene)
      handle.parent=grip;chart(handle,trim)
      shield.scaling.set(1.13,1.1,1)
      for(const [m,k] of [[edge,1],[trim,.93],[wine,.80]] as const){
        const panel=plate(shield,'heater face',m,[[-.43,.002,.086],[-.21,.177,.105,.048],[.18,.244,.12,.088],[.272,.216,.115,.076],[.309,.001,.112]])
        panel.scaling.set(k,k,1);panel.position.z=(1-k)*.16
      }
      plate(shield,'backing',trim,[[-.43,.002,-.084],[-.21,.177,-.103,-.048],[.18,.244,-.118,-.088],[.272,.216,-.113,-.076],[.309,.001,-.11]],-1)
      plate(shield,'dawn star',brass,[[-.31,.001,.139],[-.035,.044,.158],[.045,.17,.158,.045],[.081,.045,.159],[.223,.001,.16]])
      oval(shield,'boss',edge,0,.04,.167,.104,.104,.067);
    }
    return {leg,knee,ankle,arm,elbow,s};
  });
  const armQ=Quaternion.Identity(),elbowQ=Quaternion.Identity(),faceQ=Quaternion.Identity()
  const smooth=(v:number)=>{const q=Math.max(0,Math.min(1,v));return q*q*(3-2*q)}
  let cut=0,lastSwing=-1
  let board:TransformNode|undefined,lean=0,tuck=0,hover=0;
  let skates:TransformNode[]=[]
  let frost=0,wallLean=0,flight=0,drive=0
  const wakes:{anchor:TransformNode,side:number,board:boolean,update:(active:boolean)=>void}[]=[]
  function wake(anchor:TransformNode,side:number,isBoard:boolean,light:PBRMaterial){
    const lines=[Array.from({length:17},()=>Vector3.Zero()),Array.from({length:17},()=>Vector3.Zero())]
    const mesh=CreateRibbon('Fading frost wake',{pathArray:lines,updatable:true},scene)
    mesh.material=light;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true
    const centre=Vector3.Zero(),last=Vector3.Zero()
    const history=Array.from({length:17},()=>Vector3.Zero())
    let was=false
    wakes.push({anchor,side,board:isBoard,update(active){
      mesh.setEnabled(active)
      if(!active){was=false;return}
      anchor.computeWorldMatrix(true);centre.copyFrom(anchor.absolutePosition)
      if(!was||Vector3.DistanceSquared(last,centre)>6)for(const v of history)v.copyFrom(centre)
      last.copyFrom(centre);was=true
      for(let j=16;j>0;j--)history[j]!.copyFrom(history[j-1]!)
      history[0]!.copyFrom(centre)
      for(let j=0;j<17;j++){
        const point=history[j]!,next=history[Math.min(16,j+1)]!,prev=history[Math.max(0,j-1)]!
        const dx=prev.x-next.x,dz=prev.z-next.z,width=(1-j/16)*(isBoard?.095:.057)/Math.max(.001,Math.hypot(dx,dz))
        lines[0]![j]!.set(point.x+dz*width,point.y,point.z-dx*width)
        lines[1]![j]!.set(point.x-dz*width,point.y,point.z+dx*width)
      }
      CreateRibbon('Fading frost wake',{pathArray:lines,instance:mesh},scene)
    }})
  }
  function tracer(hex:string){
    const mat=paint('Enchanted edge',hex,'steel')
    mat.emissiveColor=Color3.FromHexString(hex).scale(.88);mat.backFaceCulling=false
    return mat
  }
  function deck(){
    const b=joint('Rune board',root,0,.19),glow=tracer('#49ffd9'),brass=paint('Deck filigree','#deb16a','brass')
    // Cross sections run from the split tail to a swept raised nose.
    const hull=shell(b,'Obsidian keel',black,0,0,0,[[-1.12,.22,.055,-.10],[-.84,.39,.09],[-.24,.29,.1],[.35,.31,.105],[.86,.36,.09,-.04],[1.2,.095,.05,-.24],[1.27,0,0,-.28]],8)
    hull.rotation.x=Math.PI/2
    for(const side of [-1,1]){
      const path=[[-1.19,.13,.42],[-.83,.04,.37],[-.24,.035,.27],[.33,.04,.3],[.85,.11,.34],[1.23,.28,.06]].map(([z,y,x])=>new Vector3(side*x!,y!,z!))
      for(const [radius,material,dy] of [[.076,brass,0],[.042,glow,.057]] as const){
        const rail=CreateTube('Inlaid rail',{path,radius,tessellation:6},scene);rail.parent=b;rail.position.y=dy;chart(rail,material)
      }
      const fin=oval(b,'Tail vane',trim,.35*side,.06,-.82,.21,.19,.92);fin.rotation.y=-.22*side;fin.rotation.x=.22
      oval(b,'Jet core',glow,.39*side,.10,-1.18,.14,.125,.28)
      wake(joint('Board trail',b,.39*side,.11,-1.23),side,true,glow)
      oval(b,'Foot plate',trim,0,.11,.32*side,.48,.065,.37)
    }
    for(let i=-1;i<=1;i++)oval(b,'Rune',glow,0,.135,.13*i,.12,.04,.075).rotation.y=.65
    return b
  }
  function boots(){
    const glow=tracer('#89eaff')
    return limbs.map(({knee,s})=>{
      const boot=joint('Frost skate',knee,0,-.43,.07)
      oval(boot,'Ice boot',trim,0,.012,0,.232,.205,.44)
      oval(boot,'Frost toe',edge,0,.025,.157,.222,.15,.213)
      oval(boot,'Ankle cuff',glow,0,.111,-.05,.215,.035,.21)
      for(const z of [-.12,.13])oval(boot,'Blade mount',iron,0,-.107,z,.068,.135,.062)
      const blade=CreateTube('Crystal runner',{path:[new Vector3(0,-.12,-.26),new Vector3(0,-.162,-.19),new Vector3(0,-.162,.18),new Vector3(0,-.08,.29)],radius:.031,tessellation:5},scene)
      blade.parent=boot;chart(blade,glow);wake(joint('Skate trail',boot,0,-.125,-.22),s,false,glow)
      return boot
    })
  }
  let time=0,phase=0,gait=0,pace=0,run=0,dodge=0,air=0,land=0,ground=true,death=0,turnLean=0,priorFacing=0;
  return {root,
    trails(m:Movement,reduced:boolean){
      for(const w of wakes)w.update(!reduced&&!!w.anchor.isEnabled()&&m.grounded&&Math.hypot(m.velocity.x,m.velocity.z)>2&&!m.rolling)
    },
    update(m:Movement,dt:number,reset=false,combat?:Combat){
      if(reset){cut=0;lastSwing=-1;time=phase=gait=pace=run=dodge=air=land=death=turnLean=0;priorFacing=m.facing;ground=true;}
      const speed=combat?.defeated?0:Math.hypot(m.velocity.x,m.velocity.z);
      time+=dt;
      const blend=1-Math.exp(-15*dt);
      const turn=Math.atan2(Math.sin(m.facing-priorFacing),Math.cos(m.facing-priorFacing));priorFacing=m.facing;turnLean+=(Math.max(-.22,Math.min(.22,turn*2.3))-turnLean)*blend;
      if(!ground && m.grounded)land=1;
      ground=m.grounded;
      land=Math.max(0,land-dt*5);
      run+=(Math.min(1,speed/8)-run)*blend;
      const moved=Math.min(.5,Math.hypot(m.position.x-m.previous.x,m.position.z-m.previous.z))
      const sprint=Math.max(0,Math.min(1,(speed-5.4)/2.6))
      pace+=(Math.min(1,speed/2.2)-pace)*(1-Math.exp(-12*dt))
      if(m.grounded&&speed>.12&&m.dashRemaining<=0)gait=advanceGait(gait,moved,dt,sprint)
      air+=(Number(!ground)-air)*blend;
      dodge+=(Number(m.dashRemaining>0)-dodge)*blend;
      phase+=Math.min(speed,8)*dt*2.35*(1-air)*(1-dodge);
      const tr=m.traversal,flags=tr?.kit.features;
      const riding=!!flags?.board&&!m.rolling,skating=!!flags?.ice&&!flags.board&&!m.rolling;
      if(skating&&!skates.length)skates=boots()
      for(const boot of skates)boot.setEnabled(skating)
      if(riding&&!board)board=deck();
      board?.setEnabled(riding);
      const stride=pace*(1-air)*(1-dodge)*(1-tuck)*(riding||skating?0:1);
      const breath=Math.sin(time*2.7);
      const guard=combat?.blockBlend??0,impact=Math.sin(Math.PI*Math.min(1,(combat?.blockImpact??0)/.23))
      const brace=Math.sin(Math.PI*Math.min(1,(combat?.shieldPose??0)/.4))
      const sweep=combat?.swinging?smooth((combat.swingTime-BLADE_HIT+.085)/.17):0
      const contact=Math.sin(Math.PI*sweep)
      const bash=Math.max(brace,combat?.combo===1&&combat.has(0)?contact:0)
      const defend=Math.max(guard,impact*.82,bash)
      // Compress before solving the leg chain, so a weight shift bends the knees
      // instead of pushing the entire boot through the floor.
      const plant=Math.max(defend,contact)*(1-air)*(1-dodge)*(1-tuck)*(riding||skating?0:1)
      hips.position.y=.91-stride*(.078+.014*sprint)+.021*stride*Math.cos(gait*4*Math.PI)-.102*land-.12*dodge
      hips.position.y-=plant*(.068+.024*impact+.023*bash+.018*contact)
      body.rotation.x=.04+.10*run+.12*sprint+.52*dodge+.22*land+.015*breath;
      body.rotation.y=.075*stride*Math.sin(gait*2*Math.PI);body.rotation.z=-turnLean*run;
      head.rotation.x=-body.rotation.x*.62;
      plume.rotation.x=-.13*run+.04*Math.sin(time*6);
      plume.rotation.y=.09*Math.sin(time*4)+.18*air+.045*Math.sin(gait*2*Math.PI)*stride;
      for(const {leg,knee,ankle,arm,elbow,s} of limbs){
        const step=gaitStep(gait+(s===1?.5:0),sprint)
        const lead=-s*plant*(1-pace)*.155
        const pose=legPose(hips.position.y-.075-step.lift*stride,step.z*m.forward*stride+lead)
        const weight=(1-air)*(1-dodge)*(1-tuck)*(riding||skating?0:1)
        leg.rotation.x=pose.hip*weight-air*(.48+s*.38)-.39*land+s*.67*dodge
        knee.rotation.x=.12*(1-weight)+pose.knee*weight+.68*air+.73*land+.63*dodge
        ankle.rotation.x=pose.ankle*weight
        const swing=step.z*m.forward*stride/.35
        arm.rotation.y=0
        arm.rotation.x=.34*swing-.13+.25*dodge+s*.29*air-(s<0?.08*run:0)
        arm.rotation.z=s*(.12+.17*air+.065*run)
        elbow.rotation.x=-.36-.25*run-.28*air
      }
      if(tr&&flags){
        if(reset)lean=tuck=hover=frost=wallLean=flight=drive=0
        frost+=(Number(skating)-frost)*blend
        wallLean+=((tr.running?tr.side:0)-wallLean)*blend
        flight+=(Number(tr.floating||tr.glide)-flight)*blend
        const strike=tr.recharge>1.25?tr.landing:0
        weapon?.setEnabled(true)
        drive+=(Number(tr.plunge)-drive)*blend
        hips.position.y-=.25*strike
        lean+=((riding||flags.ice?tr.bank:0)-lean)*blend
        tuck+=(Number(tr.slide||tr.drifting)-tuck)*blend
        hover+=(Number(riding)-hover)*blend
        const roll=m.rolling&&m.dashRemaining>0?1-m.dashRemaining/m.dodgeDuration:0
        const curl=Math.sin(roll*Math.PI),skate=frost*run*(1-air),beat=Math.sin(phase*.52)
        const slide=tuck*(1-hover),carve=tuck*hover*lean
        hips.rotation.x=roll*2*Math.PI
        hips.rotation.z=-lean*.28+wallLean*.83+beat*skate*.18-carve*.22
        hips.rotation.y=hover*.93+slide*.14+skate*.20*beat
        hips.position.y+=hover*(.34+.035*Math.sin(time*5))+.11*frost-.17*tuck*hover-.18*tr.landing-.07*skate
        hips.position.y=slideHeight(hips.position.y,slide,1,.158)
        body.rotation.x+=.26*tuck-.59*slide+.45*tr.landing+.42*drive+.56*curl+.16*skate
        body.rotation.y+=carve*.42
        if(board){board.rotation.z=-lean*.32-carve*.27;board.rotation.y=-carve*.58;board.position.y=.19+.035*Math.sin(time*5)}
        for(const {arm,elbow,knee,ankle,leg,s} of limbs){
          const push=Math.max(0,s*beat)*skate
          arm.rotation.z+=s*(hover*.65+flight*.88+.36*skate+Math.abs(wallLean)*.47)
          arm.rotation.x+=s*skate*beat*.7+drive*(s>0?-2.3:.45)
          if(strike&&s>0){arm.rotation.x=-body.rotation.x;elbow.rotation.x=0;arm.rotation.z=.07}
          leg.rotation.z=s*(.067+.36*push+.13*hover)+m.lateral*gaitStep(gait+(s===1?.5:0),sprint).z*stride*1.28
          leg.rotation.y=s*(.36*push+.16*frost)
          leg.rotation.x-=curl*1.24+hover*(.31+.42*s)+skate*.23-.52*push
          knee.rotation.x+=curl*1.68+hover*.58+tr.landing*.54+.29*skate
          kneeSlide(leg,knee,ankle,s,slide)
          if(tr.running){leg.rotation.x=.88*s*Math.sin(phase);knee.rotation.x=.25+Math.max(0,s*Math.cos(phase))*.92}
        }
      }
      if(combat){
        const sword=limbs[1]!,shield=limbs[0]!,t=combat.swingTime,side=combat.swingDirection;
        if(combat.swinging&&(lastSwing<0||t<lastSwing))cut=(cut+1)%5
        lastSwing=t
        if(combat.swinging){
          // Twist at the waist and sweep across the body, with a wind-up and a
          // smooth return to locomotion. The arm never detaches from the pauldron.
          const load=smooth(t/(BLADE_HIT-.055)),recover=1-smooth((t-.265)/(BLADE_END-.265))
          const preset=IRONCLAD_COMBAT_PRESETS[combat.combo]??IRONCLAD_COMBAT_PRESETS[0];
          const overhead=combat.combo===2,arc=preset.arc*[1,.92,1.08,.95,1.03][cut]!
          const path=(1-2*sweep)*side*(overhead?.18:1)
          const drop=overhead&&sweep>.5?.45:1
          const weight=load*recover
          body.rotation.y+=preset.twist*path*weight
          body.rotation.x+=(.11*contact-(.10*run+.12*sprint)*weight-arc*(1-sweep)*weight*.31)
          body.rotation.z+=side*.11*contact
          // Aim the grip through the same contact beat as the damage event.
          // Crosscuts travel across the chest. The overhead cut drops vertically.
          sword.arm.rotation.x+=(-1.15+arc*(2*sweep-1)*drop-sword.arm.rotation.x)*weight
          sword.arm.rotation.z+=(.1-sword.arm.rotation.z)*weight
          sword.arm.rotation.y=(-.29+path*preset.sweep*.32)*weight
          sword.elbow.rotation.x+=(-.37-.39*(1-contact)-sword.elbow.rotation.x)*weight
          sword.elbow.rotation.z=arc*contact*.22
          if(weapon)weapon.rotation.set(.35+weight*(1.18+(overhead?1.18:.31)*(2*sweep-1)*drop),1.16+weight*(path*.46-1.11),-.35+.3*side*contact)
          shield.arm.rotation.x-=.24*weight
          if(combat.combo===0&&(combat.has(3)||combat.evolved))hips.rotation.y+=Math.PI*(combat.run.masteryLevel>=40?4:2)*smooth(combat.swingProgress)
        }else {weapon?.rotation.set(.35,1.16,-.35);sword.arm.rotation.y=0;sword.elbow.rotation.z=0}
        if(weapon&&tr&&(tr.plunge||tr.blast||tr.recharge>1.25)){
          sword.arm.rotation.set(-.84,0,.08);sword.elbow.rotation.set(-.2,0,0)
          weapon.rotation.set(2.03,0,0)
        }
        shield.arm.rotation.x+=(-.89-.37*bash+.17*impact-shield.arm.rotation.x)*defend
        shield.arm.rotation.y=(.69-.17*bash)*defend
        shield.arm.rotation.z+=(.03-shield.arm.rotation.z)*defend
        shield.elbow.rotation.x+=(-1.18+.58*bash-.29*impact-shield.elbow.rotation.x)*defend
        sword.arm.rotation.x-=.22*guard
        body.rotation.x+=.085*guard-.08*impact+.18*bash
        body.rotation.y+=.09*guard-.1*bash
        const recoil=Math.sin(Math.PI*Math.min(1,combat.hurtPose/.28))
        body.rotation.x-=.24*recoil;head.rotation.x+=.22*recoil
        death+=(Number(combat.defeated)-death)*(1-Math.exp(-5*dt))
        body.rotation.x+=death*.92;body.rotation.z+=death*.36;hips.position.y-=death*.46;head.rotation.x+=death*.40
        if(tip&&tr?.blast)hips.position.y-=tip.computeWorldMatrix(true).getTranslation().y-root.computeWorldMatrix(true).getTranslation().y
      }
      // Cancel the pitch inherited from the forearm at the actual handgrip.
      // Keep the painted face towards incoming attacks while the elbow recoils.
      const left=limbs[0]!
      Quaternion.FromEulerVectorToRef(left.arm.rotation,armQ)
      Quaternion.FromEulerVectorToRef(left.elbow.rotation,elbowQ)
      Quaternion.FromEulerAnglesToRef(-.16-.08*impact,-.37+.31*defend,-.09+.05*defend,faceQ)
      armQ.multiplyInPlace(elbowQ).conjugateInPlace().multiplyToRef(faceQ,grip.rotationQuaternion!)
    }
  };
}
