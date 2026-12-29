// Geometry preflight for original triangle meshes, before material/rig export.
export function checkMesh({positions:p,indices:f,uv,normals}){
  if(!p?.length || p.length%3 || !f?.length || f.length%3 ||
    uv?.length!==p.length/3*2 || normals?.length!==p.length ||
    ![p,uv,normals].every(a=>a.every(Number.isFinite)))throw Error('Invalid vertex attributes')
  if(!f.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3))throw Error('Invalid index')
  for(let i=0;i<f.length;i+=3){
    const [a,b,c]=f.slice(i,i+3).map(n=>3*n)
    const [x,y,z]=[0,1,2].map(j=>p[b+j]-p[a+j])
    const [u,v,w]=[0,1,2].map(j=>p[c+j]-p[a+j])
    if(!Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u))throw Error('Collapsed triangle')
  }
  return f.length/3
}
