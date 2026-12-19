"""Blender -- FULL LITE OUT. Flat Workbench, binary STL only."""
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
full,lite,out=map(Path,sys.argv[sys.argv.index('--')+1:])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.world=bpy.data.worlds.new('Slate')
s.world.color=(.036,.051,.077)
s.render.engine='BLENDER_WORKBENCH'
sh=s.display.shading
sh.light='STUDIO'
sh.color_type='OBJECT'
sh.show_cavity=True
sh.cavity_type='WORLD'
sh.background_type='WORLD'
s.view_settings.view_transform='Standard'
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
bpy.ops.object.camera_add()
cam=bpy.context.object
s.camera=cam
cam.data.type='ORTHO'
cam.data.clip_end=2000
def render(name,span,center,eye,w=1350,h=1350):
    cam.location=Vector(center)+Vector(eye)
    cam.rotation_euler=(-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    s.render.resolution_x=w
    s.render.resolution_y=h
    s.render.filepath=str((out/(name+'.png')).resolve())
    bpy.ops.render.render(write_still=True)
def load(folder,id):
    for obj in list(s.objects):
        if obj.type=='MESH':bpy.data.objects.remove(obj,do_unlink=True)
    for part,c in [('front',(.91,.79,.64,1)),('back',(.29,.57,.76,1)),('insert',(.89,.58,.46,1))]:
        f=folder/(id+'-'+part+'.stl')
        if not f.exists():
            assert part=='insert' and id=='1'
            continue
        a=np.fromfile(f,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v']
        assert f.stat().st_size==84+50*len(a)
        v,i=np.unique(a.reshape(-1,3),axis=0,return_inverse=True)
        m=bpy.data.meshes.new(f.stem)
        m.from_pydata(v.tolist(),[],i.reshape(-1,3).tolist())
        m.update()
        o=bpy.data.objects.new(f.stem,m)
        s.collection.objects.link(o)
        o.color=c
for label,folder in [('full',full),('lite',lite)]:
    load(folder,'1')
    render(label+'-front',345,(0,15,2),(0,-600,0))
    render(label+'-side',345,(0,20,2),(600,0,0))
    render(label+'-forehead',135,(22,-84,51),(165,-520,180),1220,840)
    if label=='full':
        render('neck',38,(79,37.5,-89),(-210,0,-300),1220,840)
        render('brow',100,(48,-91,-42),(120,-580,30),1220,840)
        render('ear',126,(108,18,-69),(460,-320,-100),1220,1040)
load(full,'flat')
render('teeth',106,(0,-107,-106),(40,-580,-100),1220,850)
