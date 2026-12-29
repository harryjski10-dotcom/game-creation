// The same colliders define the course meshes and simulation geometry.
export type Box = { x: number; z: number; width: number; depth: number; bottom: number; height: number; kind: 'ruin' | 'step' };
export const COURSE_RADIUS = 26;
export const SPAWN = { x: 0, y: 0, z: -12 };
export const COURSE: readonly Box[] = [
  {x:-6,z:-3,width:3,depth:3,bottom:0,height:0.75,kind:'step'},
  {x:-6,z:1,width:3,depth:3,bottom:0,height:1.45,kind:'step'},
  {x:-6,z:5,width:3,depth:3,bottom:0,height:2.2,kind:'step'},
  {x:6,z:-2,width:2,depth:6,bottom:0,height:3.5,kind:'ruin'},
  {x:10,z:5,width:5,depth:2,bottom:0,height:2.4,kind:'ruin'},
  {x:1,z:8,width:5,depth:2,bottom:0,height:1.05,kind:'step'},
  {x:-13,z:8,width:2,depth:7,bottom:0,height:2.7,kind:'ruin'},
  {x:0,z:16,width:8,depth:3,bottom:0,height:0.65,kind:'step'},
  {x:5,z:19,width:3,depth:3,bottom:0,height:1.3,kind:'step'},
  {x:14,z:-11,width:3,depth:3,bottom:0,height:1.8,kind:'ruin'},
];
