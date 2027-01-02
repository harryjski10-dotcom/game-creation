import type {Combat} from '../gameplay/combat'

// Lead the pose into a newly accepted block. Release follows Combat's own
// envelope, so a fading pose cannot keep the character mechanically guarded.
export function guardWeight(c?:Combat){
 const w=c?.blockBlend??0
 return w+.65*w*(1-w)
}

// Block impact is a countdown. Start at rest, compress fast and ease out.
export function guardKick(c?:Combat){
 const t=1-Math.min(1,(c?.blockImpact??0)/.23)
 return t<.25?Math.sin(t*Math.PI*2):Math.cos((t-.25)*Math.PI/1.5)**2
}
