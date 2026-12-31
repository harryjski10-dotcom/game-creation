import {Quaternion} from '@babylonjs/core/Maths/math.vector'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'

// Express the desired shaft angle in the torso frame. Invert the full arm
// chain rather than subtracting Euler pitch, which drifts on lateral swings.
export function grip(tool:TransformNode,arm:TransformNode,elbow:TransformNode,pitch:number,yaw:number,roll:number){
 const forearm=Quaternion.FromEulerVector(arm.rotation).multiply(Quaternion.FromEulerVector(elbow.rotation))
 tool.rotationQuaternion=forearm.conjugate().multiply(Quaternion.RotationYawPitchRoll(yaw,pitch,roll))
}
