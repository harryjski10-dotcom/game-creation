"""Run blender -b --factory-startup --python-exit-code 1 -P tools/ash/pickup-cuts.py to regenerate pickup geometry."""
import bpy,bmesh,math,json
from math import cos,sin,pi
def create(name,n,layers,tones):
    bm=bmesh.new()
    prev=None
    for j,(z,r,phase) in enumerate(layers):
        row=[bm.verts.new((cos(2*pi*i/n+phase)*r,sin(2*pi*i/n+phase)*r,z)) for i in range(n)] if r else [bm.verts.new((0,0,z))]*n
        if prev:
            for i in range(n):
                k=(i+1)%n
                corners=list(dict.fromkeys([prev[i],prev[k],row[k],row[i]]))
                color=tones[j-1]
                if name=='gem' and len(corners)==4:
                    for part,verts in enumerate([[corners[0],corners[1],corners[2]],[corners[0],corners[2],corners[3]]]):
                        bm.faces.new(verts).material_index=color[(i+part)%len(color)]
                else: bm.faces.new(corners).material_index=color[i%len(color)]
        prev=row
    if name=='coin':
        for sign in [-1,1]:
            row=[bm.verts.new((cos(i*pi/4)*r,sin(i*pi/4)*r*1.1,sign*27)) for i,r in enumerate([85,34]*4)]
            eye=bm.verts.new((0,0,sign*41))
            for i in range(8):
                f=bm.faces.new([row[i],row[(i+1)%8],eye][::sign])
                f.material_index=3+i%2
    m=bpy.data.meshes.new(name)
    bm.to_mesh(m);bm.free()
    assert not m.validate()
    obj=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(obj)
    # Convert Z-up to left-handed Y-up. Faces carry individual colour indices.
    return [[[round(v.co.x),round(v.co.z),round(v.co.y)] for v in m.vertices],[[p.material_index,*p.vertices] for p in m.polygons]]
coin=create('coin',12,[(-24,0,0),(-24,103,0),(-32,114,0),(-32,135,0),(-20,147,0),(20,147,0),(32,135,0),(32,114,0),(24,103,0),(24,0,0)],[[0],[1],[2],[3,2],[1,0],[3,2],[2],[1],[0]])
gem=create('gem',6,[(-246,0,0),(-63,133,0),(100,117,.25),(179,66,.25),(234,0,0)],[[0,1,2],[1,2,3,1,3,2],[2,4,3],[4,3]])
from pathlib import Path
path=Path(__file__).resolve().parents[2]/'src/rendering/drops.ts'
source=path.read_text()
start=source.index('// Begin pickup cuts\n')+len('// Begin pickup cuts\n')
end=source.index('// End pickup cuts',start)
encoded=''.join('const '+name+':Facets='+json.dumps(data,separators=(',',':'))+'\n'
                for name,data in [('coinData',coin),('gemData',gem)])
path.write_text(source[:start]+encoded+source[end:])
