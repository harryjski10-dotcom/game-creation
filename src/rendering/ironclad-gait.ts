// Distance-driven locomotion cycle. World movement is intentionally faster
// than human-scale strides; cap stride length to the rig's actual reach.
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export function gaitStep(phase:number,sprint:number){
 const f=((phase%1)+1)%1,stance=.61-.09*sprint,reach=.28+.07*sprint
 if(f<stance)return {z:reach*(1-2*f/stance),lift:0}
 const u=(f-stance)/(1-stance),ease=u*u*(3-2*u)
 return {z:reach*(2*ease-1),lift:(.13+.07*sprint)*16*u*u*(1-u)*(1-u)}
}
export function legPose(down:number,z:number){
 const upper=.424,lower=.415
 const d=clamp(Math.hypot(down,z),.13,upper+lower-.003)
 const knee=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
 const hip=Math.atan2(-z,down)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee))
 return {hip,knee,ankle:-hip-knee}
}
