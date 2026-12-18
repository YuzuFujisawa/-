"""Blender -- OLD NEW OUT. Render actual STL from underneath at matching scale."""
from pathlib import Path
from mathutils import Vector
import bpy,sys,numpy as np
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
def render(name,span,center,eye,w,h):
    cam.location=Vector(center)+Vector(eye)
    cam.rotation_euler=(-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    s.render.resolution_x=w
    s.render.resolution_y=h
    s.render.filepath=str((out/name).resolve())
    bpy.ops.render.render(write_still=True)
for prefix,folder in [('V10',old),('V101',new)]:
    for part,c in [('front',(.91,.79,.63,1)),('back',(.27,.51,.66,1))]:
        f=folder/f'extreme-{part}.stl'
        a=np.fromfile(f,offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v']
        v,i=np.unique(a.reshape(-1,3),axis=0,return_inverse=True)
        m=bpy.data.meshes.new(f.stem)
        m.from_pydata(v.tolist(),[],i.reshape(-1,3).tolist())
        m.update()
        o=bpy.data.objects.new(f.stem,m)
        s.collection.objects.link(o)
        o.color=c
    render(prefix+'-detail.png',16,(79,37.5,-88.0),(-210,0,-300),1100,780)
    if prefix=='V101':
        render(prefix+'-underside.png',323,(0,22,-85),(0,-35,-400),1150,1150)
        render(prefix+'-front.png',338,(0,0,0),(0,-600,0),1150,1150)
    for o in list(s.objects):
        if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
