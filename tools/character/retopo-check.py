"""Isolated native Blender quad-remesh test, never modifies production assets."""
import bpy, math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32)
obj=bpy.context.object
before=len(obj.data.polygons)
bpy.ops.object.quadriflow_remesh(target_faces=350,use_mesh_symmetry=False)
faces=obj.data.polygons
assert len(faces)>0 and all(len(f.vertices)==4 for f in faces)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project()
bpy.ops.object.mode_set(mode='OBJECT')
uv=obj.data.uv_layers.active
assert uv and all(math.isfinite(c) for loop in uv.data for c in loop.uv)
print('QUAD TEST',before,len(faces),'finite UVs',len(uv.data))
