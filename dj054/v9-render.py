import bpy, numpy as np
from pathlib import Path
from mathutils import Vector
import sys
p=Path(sys.argv[sys.argv.index("--")+1]).resolve() if "--" in sys.argv else Path(__file__).resolve().parent/"mesh"
def read(name):
 return np.fromfile(p/('60-0-'+name+'.stl'),offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
a=read('front');b=read('back')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';sh=s.display.shading;sh.light='STUDIO';sh.color_type='OBJECT';sh.show_cavity=True;sh.cavity_type='WORLD';sh.curvature_ridge_factor=1;sh.curvature_valley_factor=1;sh.show_shadows=False;sh.background_type='WORLD';s.world.color=(.015,.023,.033);s.view_settings.view_transform='Standard'
ivory=(.91,.81,.67);back=(.34,.44,.55);mint=(.13,.83,.66);gray=(.64,.75,.85);white=(.87,.92,.99);gold=(1,.67,.27)
fontfile=next(iter(Path('/usr/share/fonts').rglob('NotoSansCJK-Regular.ttc')),None)
font=bpy.data.fonts.load(str(fontfile)) if fontfile else None
def obj(name,data,col):
 o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);o.color=(*col,1);return o
def mesh(name,tris,col,center=(0,0,0),scale=1,angle=0,origin=(0,0,0)):
 v,i=np.unique(tris.reshape(-1,3),axis=0,return_inverse=True);v-=np.array(origin);m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],i.reshape(-1,3).tolist());m.update()
 o=obj(name,m,col);o.location=center;o.scale=(scale,)*3;o.rotation_euler[2]=angle
 for f in m.polygons:f.use_smooth=True
 return o
def text(label,x,z,size,col=white,align='CENTER'):
 c=bpy.data.curves.new(label,'FONT');c.body=label;c.size=size;c.align_x=align
 if font:c.font=font
 o=obj(label,c,col);o.rotation_euler[0]=np.pi/2;o.location=(x,-270,z)
def lines(name,segments,col,r=.25,y=-220):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2
 for A,B in segments:
  l=c.splines.new('POLY');l.points.add(1)
  for pt,(x,z) in zip(l.points,[A,B]):pt.co=(x,y,z,1)
 obj(name,c,col)
text('V9 · B 型眉部视窗 · 实际 STL',0,130,20)
for cx,ang in [(-207,0),(-26,np.deg2rad(57))]:
 for ar,n,col in [(a,'front',ivory),(b,'back',back)]:
  mesh(n,ar,col,(cx,0,4),.62,ang,(0,0,0))
text('正面  ·  60 mm',-207,-110,14,gray)
text('斜侧  ·  前后壳',-26,-110,14,gray)
lines('separator',[((88,-122),(88,120))],(.18,.26,.34),.2)
# Actual brow patch crop, only triangles fully in bounds.
sel=(a[:,:,0].min(1)>10)&(a[:,:,0].max(1)<51)&(a[:,:,2].min(1)>-38)&(a[:,:,2].max(1)<-9)&(a[:,:,1].max(1)<-75)
mesh('actual brow',a[sel],ivory,(191,0,75),2.7,np.deg2rad(-10),(30,-104,-23.5))
text('眉部局部放大',191,120,13,gray)
# Section, X = 30. Only actual segments intersecting the plane.
at=a[(a[:,:,0].min(1)<30)&(a[:,:,0].max(1)>30)&(a[:,:,1].mean(1)<-60)]
segments=[]
def xy(q):return (186+(q[1]+103.5)*10,-55+(q[2]+23.5)*7)
for tri in at:
 pts=[]
 for u,v in zip(tri,tri[[1,2,0]]):
  if (u[0]>30)==(v[0]>30):continue
  pts.append(u+(v-u)*(30-u[0])/(v[0]-u[0]))
 if len(pts)!=2:continue
 u,v=sorted(pts,key=lambda q:q[2])
 lo=max(-31,u[2]);hi=min(-16,v[2])
 if hi<=lo:continue
 c=u+(v-u)*(lo-u[2])/(v[2]-u[2]);d=u+(v-u)*(hi-u[2])/(v[2]-u[2])
 segments.append((xy(c),xy(d)))
lines('actual section',segments,mint,.55)
text('X = 30 mm 剖面',191,13,13,gray)
text('外侧',114,-54,12,gray)
text('内侧',262,-54,12,gray)
text('圆滑扩口 · 真实网格截线',191,-125,12,gray)
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=600;cam.location=(0,-800,8);cam.rotation_euler=(np.pi/2,0,0)
s.render.resolution_x=1920;s.render.resolution_y=940;s.render.resolution_percentage=100;s.render.filepath=str(p/'Mogusha-V9-Viewport.png')
bpy.ops.render.render(write_still=True)
