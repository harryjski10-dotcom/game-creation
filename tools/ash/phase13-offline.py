"""Offline geometry inspection from Babylon NullEngine export.
Not a live WebGL screenshot, not shader-equivalent, no GPU performance claims.
Run blender -b --python tools/ash/phase13-offline.py -- /tmp/ash-phase13
"""
import bpy,json,sys,os,math
from mathutils import Vector
root=sys.argv[sys.argv.index('--')+1]
selected_modes=sys.argv[sys.argv.index('--')+2:] or ['Retro','Smooth','Realistic']
with open(os.path.join(root,'geometry.json')) as f:data=json.load(f)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=10
scene.cycles.use_denoising=False;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED';scene.render.threads=6
scene.world.color=(.26,.33,.38);scene.view_settings.view_transform='Standard'
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
materials={}
for name,g in data['groups'].items():
 kind=g.get('type',name)
 vertices=list(zip(g['position'][::3],g['position'][1::3],g['position'][2::3]))
 faces=list(zip(g['indices'][::3],g['indices'][1::3],g['indices'][2::3]))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
 colors=mesh.color_attributes.new(name='AshColour',type='FLOAT_COLOR',domain='POINT')
 colors.data.foreach_set('color',g['colour'])
 mat=bpy.data.materials.new(name);mat.use_nodes=True;nt=mat.node_tree;nodes=nt.nodes;links=nt.links
 principled=nodes.get('Principled BSDF');vertex=nodes.new('ShaderNodeVertexColor');vertex.layer_name='AshColour'
 if name in data.get('textures',{}):
  info=data['textures'][name];layer=mesh.uv_layers.new(name='Game UV')
  texcoords=list(zip(g['uv'][::2],g['uv'][1::2]))
  layer.data.foreach_set('uv',[v for loop in mesh.loops for v in texcoords[loop.vertex_index]])
  tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(root,info['filename']));tex.interpolation='Closest' if 'Retro' in selected_modes else 'Linear'
  multiply=nodes.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1
  links.new(vertex.outputs['Color'],multiply.inputs[1]);links.new(tex.outputs['Color'],multiply.inputs[2]);links.new(multiply.outputs['Color'],principled.inputs['Base Color'])
  if info.get('alpha'):
   threshold=nodes.new('ShaderNodeMath');threshold.operation='GREATER_THAN';threshold.inputs[1].default_value=.35
   links.new(tex.outputs['Alpha'],threshold.inputs[0]);links.new(threshold.outputs[0],principled.inputs['Alpha'])
 else:links.new(vertex.outputs['Color'],principled.inputs['Base Color'])
 principled.inputs['Metallic'].default_value=.68 if kind=='metal' else .07 if kind=='river' else .0
 principled.inputs['Roughness'].default_value=.35 if kind=='metal' else .21 if kind=='river' else .85
 noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=65 if kind=='terrain' else 21
 noise.inputs['Detail'].default_value=3
 bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.0;bump.inputs['Distance'].default_value=.07
 links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],principled.inputs['Normal'])
 obj.data.materials.append(mat);materials[name]=(principled,bump)
 # Keep architectural facets and slope shading; only soil/water use interpolated normals.
 if kind in ('terrain','river') or data.get('turntable'):
  for p in mesh.polygons:p.use_smooth=True
 del vertices,faces
sun_data=bpy.data.lights.new('Sun','SUN');sun=bpy.data.objects.new('Sun',sun_data);scene.collection.objects.link(sun)
sun.rotation_euler=Vector((-.55,.45,-1)).to_track_quat('-Z','Y').to_euler();sun_data.energy=2.4;sun_data.angle=.13
cam_data=bpy.data.cameras.new('Matched camera');camera=bpy.data.objects.new('Matched camera',cam_data);scene.collection.objects.link(camera);scene.camera=camera
cam_data.sensor_fit='VERTICAL';cam_data.clip_end=200;cam_data.clip_start=.08
for mode in selected_modes:
  sun_data.energy={'Retro':1.9,'Smooth':2.3,'Realistic':2.8}[mode]
  sun_data.color=(1,.91,.78) if mode!='Realistic' else (1,.83,.66)
  scene.world.color={'Retro':(.38,.43,.45),'Smooth':(.32,.38,.45),'Realistic':(.20,.26,.34)}[mode]
  for name,(mat,bump) in materials.items():
    bump.inputs['Strength'].default_value={'Retro':.08,'Smooth':.15,'Realistic':.28}[mode]
  if data.get('turntable'):
    scene.world.color=(.57,.60,.64)
    sun_data.energy=3.6
    scene.render.resolution_x=560;scene.render.resolution_y=620;scene.cycles.samples=24
  scene.render.resolution_percentage=90 if mode=='Retro' else 100
  for view,v in data['views'].items():
    p=v['position'];t=v['target'];camera.location=(p[0],p[2],p[1]);target=Vector((t[0],t[2],t[1]))
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();cam_data.angle=v['fov']
    if data.get('turntable'):
      sun.rotation_euler=Vector((target-camera.location)+Vector((-.6,.3,-1.8))).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=os.path.join(root,mode+'-'+view+'.png');bpy.ops.render.render(write_still=True)
