"""CPU render of actual assembled STL and the back of the optional insert.
blender -b -t 4 -P dj054/render92.py -- <QA_INSERT=1 directory>
"""
import bpy, sys, numpy as np
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.device='CPU'
s.cycles.samples=32
s.cycles.use_denoising=False
s.world=bpy.data.worlds.new('World')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.13,.17,.23,1)
bg.inputs[1].default_value=.55
for name,clr in [('front',(.86,.71,.55)),('back',(.32,.44,.55)),('insert',(.17,.65,.55))]:
    v=np.fromfile(root/f'flat-{name}.stl',offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v']
    vs,ix=np.unique(v.reshape(-1,3),axis=0,return_inverse=True)
    m=bpy.data.meshes.new(name)
    m.from_pydata(vs.tolist(),[],ix.reshape(-1,3).tolist());m.update()
    mat=bpy.data.materials.new(name);mat.diffuse_color=(*clr,1)
    m.materials.append(mat)
    for angle,x in [(0,-183),(.83,105)]:
        o=bpy.data.objects.new(name,m);s.collection.objects.link(o)
        o.rotation_euler.z=angle;o.location=(x,0,0)
    if name=='insert':
        o=bpy.data.objects.new('insert-rear',m);s.collection.objects.link(o)
        o.rotation_euler.z=3.14159;o.scale=(3.8,)*3;o.location=(340,-360,448)
for pos,power,size in [((-300,-450,390),4500000,330),((430,-200,150),1900000,270),((40,200,230),2500000,200)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size
    o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(57,-950,-6))
s.camera=c=bpy.context.object;c.data.type='ORTHO';c.data.ortho_scale=820
c.rotation_euler=(1.57079632679,0,0)
s.render.resolution_x=1400;s.render.resolution_y=605;s.render.resolution_percentage=100
s.render.filepath=str((root/'render92.png').resolve());bpy.ops.render.render(write_still=True)
