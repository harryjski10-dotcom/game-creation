"""Run with Blender 4.3+ in background. Original V3 geometry only, no external services."""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:]
source,out=Path(args[0]),Path(args[1]);out.mkdir(parents=True,exist_ok=True)
chosen=set(args[2:])
def conv(p): return Vector((p[0],-p[2],p[1]))
def srgb(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def make(asset):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    name=asset["kind"];parts=asset["parts"]
    verts=[];faces=[];uvs=[];colours=[];normals=[];weights=[]
    pivots={p["name"]:conv(p["pivot"]) for p in parts}
    for p in parts:
        start=len(verts);pivot=pivots[p["name"]]
        for i in range(len(p["p"])//3):
            local=conv(p["p"][i*3:i*3+3])
            verts.append(local+pivot);uvs.append(p["uv"][i*2:i*2+2])
            colours.append(tuple(srgb(v) for v in p["color"][i*4:i*4+3])+(1,))
            normals.append(conv(p["n"][i*3:i*3+3]).normalized())
            # Soft attachment around the limb root; rigid distal plate/weapon.
            width=.24 if name=="Barkbound" else .12 if name=="Ruinboar" else .10
            t=min(1,local.length/width);t=t*t*(3-2*t)
            weights.append((p["name"],1 if p["name"]=="body" else t))
        for i in range(0,len(p["indices"]),3):
            ids=[start+k for k in p["indices"][i:i+3]]
            a,b,c=(verts[k] for k in ids)
            cross=(b-a).cross(c-a)
            if cross.length_squared<1e-14: continue
            if cross.dot(sum((normals[k] for k in ids),Vector()))<0:ids.reverse()
            faces.append(ids)
    mesh=bpy.data.meshes.new(name+" original surface")
    mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    colors=mesh.color_attributes.new(name="Colour",type="FLOAT_COLOR",domain="POINT")
    for i,c in enumerate(colours):colors.data[i].color=c
    uv=mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
    for poly in mesh.polygons:poly.use_smooth=True
    mesh.normals_split_custom_set_from_vertices(normals)
    mat=bpy.data.materials.new("Eldergrove pixel enamel");mat.use_nodes=True
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    bs=nodes.get("Principled BSDF");bs.inputs["Roughness"].default_value=.83
    attr=nodes.new("ShaderNodeVertexColor");attr.layer_name="Colour"
    tex=nodes.new("ShaderNodeTexImage");tex.interpolation="Closest"
    image=bpy.data.images.new("Original pixel pattern",width=16,height=16)
    pixels=[]
    for i in range(256):
        r=(i*57+(i//16)*23+i*i*3)%31
        val=(165 if i%16==2 and r<19 else 190 if r<3 else 225 if r<10 else 255 if r>27 else 241)/255
        pixels.extend([val,val,val,1])
    image.pixels=pixels;image.pack();tex.image=image
    mix=nodes.new("ShaderNodeMixRGB");mix.blend_type="MULTIPLY";mix.inputs[0].default_value=1
    links.new(attr.outputs["Color"],mix.inputs[1]);links.new(tex.outputs["Color"],mix.inputs[2]);links.new(mix.outputs["Color"],bs.inputs["Base Color"])
    obj.data.materials.append(mat)
    bones=bpy.data.armatures.new(name+" skeleton");arm=bpy.data.objects.new(name+" rig",bones);bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode="EDIT")
    for key,pivot in pivots.items():
        bone=bones.edit_bones.new(key);bone.head=pivot;bone.tail=pivot+Vector((0,0,.22))
        if key!="body":bone.parent=bones.edit_bones["body"]
    bpy.ops.object.mode_set(mode="OBJECT")
    groups={key:obj.vertex_groups.new(name=key) for key in pivots}
    for i,(key,t) in enumerate(weights):
        if t>0:groups[key].add([i],t,"REPLACE")
        if key!="body" and t<1:groups["body"].add([i],1-t,"REPLACE")
    mod=obj.modifiers.new("Joint skin","ARMATURE");mod.object=arm;obj.parent=arm
    # A short motion validation clip tests deformation. Production combat clips are separate.
    for frame in [1,9,17,25,33]:
        phase=(frame-1)*math.pi/16
        for pb in arm.pose.bones:
            pb.rotation_mode="XYZ";key=pb.name;sign=-1 if key.endswith("-1") else 1
            angle=0 if key=="body" or (name=="Thornstalker" and key.startswith("arm")) else math.sin(phase)*sign*(.48 if key.startswith("leg") else .25)
            pb.rotation_euler=(angle,0,0);pb.keyframe_insert("rotation_euler",frame=frame,group=key)
    if arm.animation_data and arm.animation_data.action:arm.animation_data.action.name="JointCheck"
    bpy.context.scene.frame_start=1;bpy.context.scene.frame_end=33;bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+".blend")))
    # The saved Blender source uses both layers; export the texture and active vertex colours separately.
    links.new(tex.outputs["Color"],bs.inputs["Base Color"])
    bpy.ops.export_scene.gltf(filepath=str(out/(name+".glb")),export_format="GLB",export_animations=True,export_image_format="AUTO",export_vertex_color="ACTIVE")
    print("ASSET",name,"vertices",len(verts),"triangles",len(faces),"bones",len(bones.bones),flush=True)
for asset in json.loads(source.read_text()):
    if not chosen or asset["kind"] in chosen:make(asset)
