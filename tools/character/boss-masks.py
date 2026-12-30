"""Original head cages, in game coordinates. From repository root run
blender -b -t 2 --factory-startup --python tools/character/boss-masks.py
The two mirrored halves share a midline. Export only the evaluated surface.
"""
import bpy, json
from pathlib import Path

# Each row traces bridge, inner orbit, cheek, temple, side and rear skull.
# Sentinel runs chin to crown. Stag runs jaw to poll with a long muzzle.
oak = [
 [(-.0,-.68,.41),(.10,-.66,.4),(.19,-.63,.32),(.24,-.61,.24),(.23,-.6,.02),(.19,-.56,-.14),(0,-.54,-.23)],
 [(0,-.53,.68),(.15,-.52,.66),(.26,-.48,.6),(.38,-.43,.49),(.47,-.35,.16),(.38,-.34,-.27),(0,-.35,-.39)],
 [(0,-.29,.72),(.14,-.28,.67),(.33,-.21,.63),(.49,-.14,.55),(.6,-.12,.17),(.46,-.13,-.34),(0,-.11,-.47)],
 [(0,-.12,.81),(.15,-.10,.68),(.33,-.06,.69),(.54,.01,.62),(.66,.01,.19),(.51,0,-.38),(0,0,-.52)],
 [(0,.08,.76),(.14,.04,.59),(.34,.10,.46),(.55,.18,.54),(.7,.17,.14),(.54,.16,-.39),(0,.14,-.56)],
 [(0,.19,.73),(.15,.15,.78),(.34,.23,.8),(.59,.33,.66),(.73,.34,.13),(.54,.32,-.44),(0,.32,-.58)],
 [(0,.33,.71),(.18,.31,.75),(.38,.39,.74),(.58,.5,.57),(.68,.49,.06),(.52,.52,-.45),(0,.49,-.56)],
 [(0,.65,.6),(.15,.64,.57),(.33,.68,.49),(.5,.73,.32),(.52,.71,-.06),(.39,.69,-.4),(0,.67,-.5)],
 [(0,.91,.24),(.1,.88,.22),(.2,.88,.17),(.3,.87,.09),(.31,.85,-.12),(.2,.84,-.29),(0,.86,-.34)]
]
stag = [
 [(0,-.86,1.16),(.16,-.83,1.12),(.22,-.79,.93),(.26,-.76,.7),(.28,-.73,.4),(.22,-.66,.16),(0,-.67,.12)],
 [(0,-.69,1.82),(.22,-.68,1.76),(.29,-.66,1.55),(.36,-.66,1.1),(.46,-.59,.49),(.41,-.44,-.1),(0,-.42,-.38)],
 [(0,-.39,1.85),(.24,-.38,1.83),(.33,-.37,1.6),(.42,-.36,1.14),(.61,-.32,.55),(.54,-.25,-.23),(0,-.24,-.5)],
 [(0,-.19,1.65),(.28,-.18,1.55),(.36,-.17,1.24),(.5,-.14,.97),(.72,-.07,.61),(.71,-.09,-.2),(0,-.06,-.63)],
 [(0,.09,1.28),(.26,.08,1.18),(.42,.06,.98),(.52,.05,.78),(.59,.15,.55),(.77,.12,-.12),(0,.15,-.67)],
 [(0,.34,1.02),(.24,.32,.99),(.42,.29,.92),(.55,.22,.9),(.79,.34,.61),(.78,.32,-.16),(0,.33,-.64)],
 [(0,.57,.85),(.29,.55,.79),(.45,.49,.74),(.57,.45,.69),(.79,.49,.41),(.68,.55,-.25),(0,.54,-.61)],
 [(0,.82,.49),(.23,.78,.5),(.37,.72,.44),(.48,.69,.36),(.59,.71,.13),(.54,.73,-.28),(0,.73,-.52)],
 [(0,.9,.19),(.16,.89,.16),(.26,.86,.11),(.35,.85,.04),(.36,.85,-.09),(.28,.84,-.26),(0,.84,-.37)]
]

def sculpt(name, rows):
    n = 2*(len(rows[0])-1)
    vertices = [v for row in rows for v in row+[(-x,y,z) for x,y,z in row[-2:0:-1]]]
    faces = []
    for base in range(0,len(vertices)-n,n):
        for j in range(n):
            a,b = base+j,base+(j+1)%n
            faces.append((a,b,b+n,a+n))
    faces.extend([list(reversed(range(n))),list(range(len(vertices)-n,len(vertices)))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.modifiers.new('Contour refinement','SUBSURF').levels = 2
    reduce = obj.modifiers.new('Preserve curvature','DECIMATE')
    reduce.ratio = .34
    reduce.use_symmetry = True
    surface = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    surface.calc_loop_triangles()
    # Reverse winding for Babylon. Integer millimetres keep source data compact.
    return dict(p=[round(c*1000) for v in surface.vertices for c in v.co],
                i=[i for tri in surface.loop_triangles for i in reversed(tri.vertices)])
out = {name:sculpt(name,rows) for name,rows in [('oak',oak),('stag',stag)]}
Path('src/rendering/boss-masks.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
