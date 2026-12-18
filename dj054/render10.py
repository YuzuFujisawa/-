"""Render the real exported default STL pair and flat-shaded nose crops.
blender -b -t 3 --python-exit-code 1 -P dj054/render10.py -- v92_dir v10_dir out_dir
"""
from pathlib import Path
import bpy, sys, numpy as np
old,new,out=map(Path,sys.argv[sys.argv.index('--')+1:])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
s=bpy.context.scene
s.render.engine='BLENDER_WORKBENCH'
sh=s.display.shading
sh.light='STUDIO'
sh.color_type='OBJECT'
sh.show_cavity=True
sh.cavity_type='WORLD'
sh.show_shadows=False
sh.background_type='WORLD'
s.world.color=(.018,.028,.046)
s.view_settings.view_transform='Standard'
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
bpy.ops.object.camera_add()
cam=bpy.context.object
s.camera=cam
cam.data.type='ORTHO'
cam.data.clip_end=2000
cam.rotation_euler=(np.pi/2,0,0)
def mesh(f,color):
    a=np.fromfile(f,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v']
    v,i=np.unique(a.reshape(-1,3),axis=0,return_inverse=True)
    print(f,len(a),v.min(0),v.max(0),flush=True)
    m=bpy.data.meshes.new(f.stem)
    m.from_pydata(v.tolist(),[],i.reshape(-1,3).tolist())
    m.update()
    o=bpy.data.objects.new(f.stem,m)
    s.collection.objects.link(o)
    o.color=(*color,1)
    return o
def view(name,w,h,span,z):
    cam.location=(0,-600,z)
    cam.data.ortho_scale=span
    s.render.resolution_x=w
    s.render.resolution_y=h
    s.render.filepath=str((out/name).resolve())
    bpy.ops.render.render(write_still=True)
ivory=(.88,.77,.65)
front=mesh(new/'1-front.stl',ivory)
back=mesh(new/'1-back.stl',(.31,.48,.62))
for o in [front,back]:
    for p in o.data.polygons:p.use_smooth=True
view('V10-front.png',1200,1200,338,0)
for o in [front,back]:o.rotation_euler.z=np.deg2rad(58)
view('V10-side.png',1200,1200,338,0)
back.hide_render=True
front.rotation_euler.z=0
for p in front.data.polygons:p.use_smooth=False
sh.show_cavity=False
view('V10-nose.png',960,720,48,-81)
front.hide_render=True
mesh(old/'1-front.stl',ivory)
view('V92-nose.png',960,720,48,-81)
