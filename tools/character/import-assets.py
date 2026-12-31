"""Offline, trusted-local asset QA and explicit rotational clip transfer.
Run Blender --background --factory-startup --disable-autoexec --python-exit-code 1
--python tools/character/import-assets.py -- audit FILE [FILE...]
or convert INPUT OUTPUT.glb; or retarget SOURCE TARGET OUTPUT.glb [MAP.json].
No downloads, credentials or network. Outputs must be outside approved assets until reviewed.
"""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Quaternion

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def load(path):
    path = Path(path).resolve()
    if not path.is_file(): raise ValueError(f"Missing local asset: {path}")
    before = set(bpy.data.objects)
    ext = path.suffix.lower()
    if ext in {".glb", ".gltf"}: bpy.ops.import_scene.gltf(filepath=str(path))
    elif ext == ".fbx": bpy.ops.import_scene.fbx(filepath=str(path))
    elif ext == ".obj": bpy.ops.wm.obj_import(filepath=str(path))
    else: raise ValueError(f"Unsupported asset format: {ext}")
    objects = [obj for obj in bpy.data.objects if obj not in before]
    if not any(o.type == "MESH" for o in objects) and not any(o.type == "ARMATURE" for o in objects):
        raise ValueError("No geometry or armature")
    return objects

def stats(path, objects):
    meshes = [o for o in objects if o.type == "MESH"]
    arms = [o for o in objects if o.type == "ARMATURE"]
    triangles = 0
    for o in meshes:
        o.data.calc_loop_triangles()
        triangles += len(o.data.loop_triangles)
        if any(not math.isfinite(v) for vertex in o.data.vertices for v in vertex.co):
            raise ValueError("Non-finite vertex")
    report = {"file": Path(path).name, "meshes": len(meshes), "triangles": triangles,
              "uvMeshes": sum(bool(o.data.uv_layers) for o in meshes),
              "materials": sorted({m.name for o in meshes for m in o.data.materials if m}),
              "rigs": [{"name": a.name, "bones": [b.name for b in a.data.bones],
                        "weightedMeshes": sum(any(m.type == "ARMATURE" and m.object == a for m in o.modifiers) for o in meshes)}
                       for a in arms],
              "actions": [{"name": a.name, "range": list(a.frame_range)} for a in bpy.data.actions]}
    print("ASSET_REPORT", json.dumps(report))
    return report

def export(path, objects, active_only=False):
    path = Path(path).resolve()
    if path.suffix.lower() != ".glb" or path.exists(): raise ValueError("Choose a fresh .glb output path")
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = next((o for o in objects if o.type == "ARMATURE"), objects[0])
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIVE_ACTIONS" if active_only else "ACTIONS")
    if not path.is_file() or path.stat().st_size < 20: raise ValueError("Export failed")

def transfer(source, target, output, mapping_path=None):
    reset()
    source_objects = load(source)
    src = next((o for o in source_objects if o.type == "ARMATURE"), None)
    if src is None or src.animation_data is None or src.animation_data.action is None:
        raise ValueError("Source must contain an active skeletal action")
    action = src.animation_data.action
    start, end = map(float, action.frame_range)
    if end <= start or end-start > 3600: raise ValueError("Invalid or overly long source clip")
    target_objects = load(target)
    dst = next((o for o in target_objects if o.type == "ARMATURE"), None)
    if dst is None: raise ValueError("Target has no armature")
    # Map target bone -> source bone. Exact names only unless explicitly supplied.
    mapping = json.loads(Path(mapping_path).read_text()) if mapping_path else {
        b.name: b.name for b in dst.data.bones if b.name in src.data.bones}
    if not isinstance(mapping, dict) or not mapping: raise ValueError("No mapped bones")
    for a,b in mapping.items():
        if a not in dst.data.bones or b not in src.data.bones: raise ValueError(f"Unknown bone mapping {a}: {b}")
        # Parent structure must agree when both parent bones are mapped.
        pa,pb=dst.data.bones[a].parent,src.data.bones[b].parent
        if pa and pa.name in mapping and (pb is None or mapping[pa.name]!=pb.name):
            raise ValueError(f"Hierarchy mismatch for {a}")
    dst.animation_data_clear()
    for p in dst.pose.bones:
        p.rotation_mode="QUATERNION";p.rotation_quaternion=Quaternion();p.location=(0,0,0);p.scale=(1,1,1)
    corrections={}
    for target_name,source_name in mapping.items():
        sb,db=src.data.bones[source_name],dst.data.bones[target_name]
        corrections[target_name]=db.matrix_local.to_quaternion().inverted() @ sb.matrix_local.to_quaternion()
    previous={}
    # Transfer rotational deltas only, intentionally retaining target proportions
    # and simulation-driven world movement. No speculative IK/foot correction.
    for frame in range(math.floor(start),math.ceil(end)+1):
        bpy.context.scene.frame_set(frame)
        for target_name,source_name in mapping.items():
            q=src.pose.bones[source_name].matrix_basis.to_quaternion()
            c=corrections[target_name];rot=(c @ q @ c.inverted()).normalized()
            if target_name in previous and previous[target_name].dot(rot)<0: rot.negate()
            previous[target_name]=rot.copy()
            pose=dst.pose.bones[target_name];pose.rotation_quaternion=rot
            pose.keyframe_insert(data_path="rotation_quaternion",frame=frame-math.floor(start)+1,group=target_name)
    dst.animation_data.action.name="Retargeted_"+action.name
    # Remove the source so only reviewed target mesh/rig/clip leave this scene.
    for obj in source_objects: bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.scene.frame_start=1;bpy.context.scene.frame_end=math.ceil(end)-math.floor(start)+1
    bpy.context.scene.frame_set(1)
    export(output,target_objects,True)
    print("RETARGET_REPORT",json.dumps({"mapped":mapping,"frames":bpy.context.scene.frame_end,"rootMotion":False,"output":Path(output).name}))

args=sys.argv[sys.argv.index("--")+1:]
if args[0]=="audit":
    for file in args[1:]: reset();stats(file,load(file))
elif args[0]=="convert" and len(args)==3:
    reset();objects=load(args[1]);stats(args[1],objects);export(args[2],objects)
elif args[0]=="retarget" and len(args) in {4,5}: transfer(*args[1:])
else: raise ValueError("Use audit FILE..., convert INPUT OUTPUT.glb, or retarget SOURCE TARGET OUTPUT.glb [MAP.json]")
