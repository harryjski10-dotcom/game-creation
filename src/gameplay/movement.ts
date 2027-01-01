import {Traversal,type Kit} from './traversal.ts';
import { COURSE, COURSE_RADIUS, SPAWN } from './course.ts';
import type { Box } from './course.ts';

export type Position = { x: number; y: number; z: number };
export type Intent = { x: number; z: number; sprint: boolean; jump: boolean; dash: boolean; reset?: boolean; ability?: boolean; aimYaw?:number; special?:boolean; attack?: boolean; attackPressed?:boolean; block?: boolean; roll?: boolean; slide?: boolean; heldJump?: boolean; grapple?:boolean; dodgeAngle?:number };
export type MovementProfile = {
  speed: number; sprintSpeed: number; acceleration: number; braking: number;
  airControl: number; jumpSpeed: number; dashSpeed: number; dashDuration: number; dashCooldown: number;
  knockbackResistance: number; turnRate: number;
};
export const BALANCED: MovementProfile = {
  speed: 7, sprintSpeed: 10, acceleration: 44, braking: 52, airControl: .42,
  jumpSpeed: 9, dashSpeed: 19, dashDuration: .18, dashCooldown: .95, knockbackResistance: .4, turnRate: 15,
};
export const LIGHT: MovementProfile = {...BALANCED,speed:8.3,sprintSpeed:11.8,acceleration:56,airControl:.68,jumpSpeed:10,dashSpeed:22,knockbackResistance:.15,turnRate:20};
export const HEAVY: MovementProfile = {...BALANCED,speed:5.8,sprintSpeed:8,acceleration:30,airControl:.3,jumpSpeed:7.6,dashSpeed:15,knockbackResistance:.75,turnRate:11};
export const PLAYER_RADIUS = .44;
export const PLAYER_HEIGHT = 1.72;
const GRAVITY = 23;
const MAX_STEP_UP = .28;
const EPS = 1e-6;
const approach = (from:number,to:number,amount:number) => from + Math.max(-amount, Math.min(amount,to-from));
const overlap = (a:number,b:number,lo:number,hi:number) => a < hi-EPS && b > lo+EPS;
const norm = (x:number,z:number) => {
  const length=Math.hypot(x,z);
  return length>1 ? {x:x/length,z:z/length} : {x,z};
};

export class Movement {
  position: Position = {...SPAWN};
  previous: Position = {...SPAWN};
  velocity: Position = {x:0,y:0,z:0};
  sprinting=false;
  facing = 0;
  forward=1; lateral=0; stopping=false
  get skating(){return !!this.traversal?.kit.features.ice}
  get speedRatio(){return Math.min(1,Math.hypot(this.velocity.x,this.velocity.z)/this.profile.speed)}
  grounded = true;
  didJump=false;
  dashRemaining = 0;
  cooldown = 0;
  rolling=false; dodgeDuration=.18;
  private dashDirection = {x:0,z:1};
  private coyote = .10;
  private jumpBuffer = 0;
  profile: MovementProfile;
  traversal?:Traversal;
  grappleSurfaces?:readonly Box[];
  setKit(kit:Kit){
    this.profile=kit.profile;this.traversal=new Traversal(kit);
    this.rolling=false;this.dashRemaining=this.cooldown=this.jumpBuffer=0;
    this.coyote=this.grounded?.1:0;
  }
  readonly obstacles: readonly Box[];
  readonly radius: number;
  readonly floor:(x:number,z:number)=>number;
  constructor(profile: MovementProfile = BALANCED, obstacles: readonly Box[] = COURSE, radius = COURSE_RADIUS, floor:(x:number,z:number)=>number=()=>0) {
    this.floor=floor;
    this.profile=profile;this.obstacles=obstacles;this.radius=radius;
  }
  reset() {
    this.rolling=false;this.traversal?.reset();this.position={...SPAWN}; this.previous={...SPAWN}; this.velocity={x:0,y:0,z:0};
    this.sprinting=false;this.forward=1;this.lateral=0;this.facing=0; this.grounded=true; this.dashRemaining=0; this.cooldown=0;
    this.coyote=.10; this.jumpBuffer=0;
  }
  // Non-input launches still obey the same floor, ceiling and wall sweeps.
  launch(speed:number){
    this.velocity.y=speed;this.grounded=false;this.coyote=this.jumpBuffer=0
    if(this.traversal)this.traversal.slide=false
  }
  applyKnockback(x:number,z:number) {
    this.dashRemaining=0;
    this.velocity.x+=x*(1-this.profile.knockbackResistance);
    this.velocity.z+=z*(1-this.profile.knockbackResistance);
  }
  update(dt:number, input:Intent, speedFactor=1,jumpFactor=1) {
    this.didJump=false;
    if (input.reset) {this.reset();return;}
    this.previous={...this.position};
    const move = norm(input.x,input.z);
    const moving=Math.hypot(move.x,move.z)>EPS;
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.coyote=this.grounded ? .10 : Math.max(0,this.coyote-dt);
    const tr=this.traversal,f=tr?.kit.features;
    const jump=input.jump&&f?.jump!==false;
    // The double jump belongs to a second press even during coyote time.
    if(tr?.wind&&!this.grounded&&this.velocity.y>0)this.coyote=0
    tr?.prepare(this,{...input,jump:jump&&this.coyote<=0},dt);
    this.jumpBuffer=jump&&!(tr&&!this.coyote&&(f?.double||f?.kick)) ? .12 : Math.max(0,this.jumpBuffer-dt);
    if (this.jumpBuffer>0 && this.coyote>0) {
      this.didJump=true;this.launch(this.profile.jumpSpeed*jumpFactor)
      if(moving&&tr?.wind&&!tr.plunge&&!this.dashRemaining){
        // Resolve the takeoff direction once in camera space. A diagonal tie
        // favours pitch, independent of camera yaw and floating point noise.
        const yaw=input.aimYaw??0
        const forward=move.z*Math.cos(yaw)+move.x*Math.sin(yaw)
        const right=move.x*Math.cos(yaw)-move.z*Math.sin(yaw)
        const flip=Math.abs(right)>Math.abs(forward)+EPS
          ? right>0?'right':'left'
          : forward>0?'front':'back'
        tr.wind.start(flip,.71*jumpFactor)
      }
    }
    if(this.didJump&&input.attack&&tr&&!input.block&&!tr.recharge&&!tr.plunge)tr.dive(this)
    if(!this.dashRemaining)this.rolling=false;
    if (((input.dash&&f?.dash!==false)||(input.roll&&f?.roll)) && this.cooldown<=EPS && !this.dashRemaining && !tr?.plunge) {
      this.rolling=!!input.roll&&!!f?.roll;
      this.dashDirection = moving ? move : {x:Math.sin(this.facing),z:Math.cos(this.facing)};
      this.dashRemaining=this.dodgeDuration=this.rolling?.38:this.profile.dashDuration;
      this.cooldown=this.profile.dashCooldown;
      if(tr?.wind&&this.rolling)tr.wind.kind=undefined
      if(tr?.wind&&!this.rolling){
        const a=input.dodgeAngle??Math.atan2(move.x,move.z)
        const kind=Math.cos(a)<-.66?'back':Math.sin(a)>.66?'right':Math.sin(a)<-.66?'left':'front'
        if(this.grounded)this.launch(5.65)
        tr.wind.start(kind,.43)
      }
    }
    if (this.dashRemaining>0) {
      this.velocity.x=this.dashDirection.x*(this.rolling?11:this.profile.dashSpeed);
      this.velocity.z=this.dashDirection.z*(this.rolling?11:this.profile.dashSpeed);
      if(!tr?.wind||this.rolling)this.facing=Math.atan2(this.dashDirection.x,this.dashDirection.z);
      this.dashRemaining=Math.max(0,this.dashRemaining-dt);
    } else {
      // Bare movement profiles have no camera. Let them steer into travel,
      // retaining camera-relative strafing for equipped forms and explicit aim.
      const yaw=input.aimYaw??(tr?0:Math.atan2(move.x,move.z))
      const along=move.z*Math.cos(yaw)+move.x*Math.sin(yaw),across=move.x*Math.cos(yaw)-move.z*Math.sin(yaw)
      const length=Math.hypot(along,across)||1
      const directional=f?.board||f?.ice?1:.9+.1*along/length
      this.stopping=!!input.slide||!moving
      const target = speedFactor*directional*(input.sprint && f?.sprint!==false ? this.profile.sprintSpeed : this.profile.speed);
      const rate=(input.sprint&&moving?1.35:1)*(tr?.steer(this,dt,moving)??1)*(moving?this.profile.acceleration:this.profile.braking)*(this.grounded?1:this.profile.airControl);
      // Limit the length of the acceleration vector, not each diagonal axis.
      const dx=move.x*target-this.velocity.x, dz=move.z*target-this.velocity.z;
      const delta=Math.hypot(dx,dz), ratio=delta>EPS?Math.min(1,rate*dt/delta):0;
      this.velocity.x+=dx*ratio;this.velocity.z+=dz*ratio;
      const flipping=tr?.wind?.kind
      if(moving&&flipping!=='back'&&flipping!=='left'&&flipping!=='right') {
        const targetAngle=yaw;
        const diff=Math.atan2(Math.sin(targetAngle-this.facing),Math.cos(targetAngle-this.facing));
        this.facing+=approach(0,diff,this.profile.turnRate*dt);
      }
    }
    if(input.aimYaw!==undefined&&!this.dashRemaining)this.facing=input.aimYaw
    this.sprinting=!!(moving&&input.sprint&&f?.sprint!==false&&!this.dashRemaining&&!tr?.slide&&!tr?.plunge)
    const speed=Math.hypot(this.velocity.x,this.velocity.z)
    if(speed>.15){
      const k=1-Math.exp(-22*dt)
      this.forward+=((this.velocity.z*Math.cos(this.facing)+this.velocity.x*Math.sin(this.facing))/speed-this.forward)*k
      this.lateral+=((this.velocity.x*Math.cos(this.facing)-this.velocity.z*Math.sin(this.facing))/speed-this.lateral)*k
    }
    if(tr?.running)this.facing=Math.atan2(this.velocity.x,this.velocity.z)
    this.moveAxis('x',this.velocity.x*dt);
    this.moveAxis('z',this.velocity.z*dt);
    this.velocity.y-=GRAVITY*dt;
    tr?.vertical(this,dt);
    const airborne=!this.grounded,impact=-this.velocity.y;
    this.vertical(this.velocity.y*dt);
    if(airborne&&this.grounded)tr?.land(this,impact,input);
  }
  private moveAxis(axis:'x'|'z', delta:number) {
    const other=axis==='x'?'z':'x';
    const p=this.position;
    const start=p[axis];
    let end=Math.max(-this.radius+PLAYER_RADIUS,Math.min(this.radius-PLAYER_RADIUS,start+delta));
    for(const box of this.obstacles) {
      if(!overlap(p.y,p.y+PLAYER_HEIGHT,box.bottom,box.bottom+box.height)) continue;
      const half=axis==='x'?box.width/2:box.depth/2;
      const crossHalf=axis==='x'?box.depth/2:box.width/2;
      if(!overlap(p[other]-PLAYER_RADIUS,p[other]+PLAYER_RADIUS,box[other]-crossHalf,box[other]+crossHalf)) continue;
      const lo=box[axis]-half-PLAYER_RADIUS, hi=box[axis]+half+PLAYER_RADIUS;
      if(delta>0 && start<=lo+EPS && end>lo) end=Math.min(end,lo);
      if(delta<0 && start>=hi-EPS && end<hi) end=Math.max(end,hi);
    }
    // Use the original foot height for both axes, including diagonal dashes.
    // A jump must clear the lip before entering its footprint.
    if(end!==start){
      const nextFloor=axis==='x'?this.floor(end,p.z):this.floor(p.x,end);
      if(nextFloor>p.y+(this.grounded?MAX_STEP_UP:0)+EPS)end=start;
    }
    p[axis]=end;
    if(Math.abs(end-start-delta)>EPS) {this.velocity[axis]=0;this.dashRemaining=0;}
  }
  private vertical(delta:number) {
    const p=this.position, start=p.y;
    let end=start+delta;
    const floor=this.floor(p.x,p.z);
    const walking=this.grounded && Math.abs(start-this.floor(this.previous.x,this.previous.z))<EPS;
    this.grounded=false;
    if(delta<=0 && (end<=floor || (walking && start-floor<.28))) {end=floor;this.grounded=true;}
    for(const box of this.obstacles) {
      if(!overlap(p.x-PLAYER_RADIUS,p.x+PLAYER_RADIUS,box.x-box.width/2,box.x+box.width/2) ||
         !overlap(p.z-PLAYER_RADIUS,p.z+PLAYER_RADIUS,box.z-box.depth/2,box.z+box.depth/2)) continue;
      const top=box.bottom+box.height;
      if(delta<=0 && start>=top-EPS && end<=top){
        end=Math.max(end,top);this.grounded=true;
      } else if(delta>0 && start+PLAYER_HEIGHT<=box.bottom+EPS && end+PLAYER_HEIGHT>box.bottom) {
        end=Math.min(end,box.bottom-PLAYER_HEIGHT);
      }
    }
    if(Math.abs(end-start-delta)>EPS || this.grounded) this.velocity.y=0;
    p.y=end;
  }
  sample(alpha:number):Position {
    const a=Math.max(0,Math.min(1,alpha));
    return {x:this.previous.x+(this.position.x-this.previous.x)*a,y:this.previous.y+(this.position.y-this.previous.y)*a,z:this.previous.z+(this.position.z-this.previous.z)*a};
  }
}
