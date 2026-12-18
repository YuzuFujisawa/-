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
old=Path(sys.argv[sys.argv.index('--')+2])
v9=np.fromfile(old/'60-0-front.stl',offset=84,dtype=[('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])['v'].astype(float)
text('V9.1   /   实际 STL  ·  下巴内壁修复',0,129,21)
for cx,ang in [(-207,0),(-26,np.deg2rad(57))]:
 for ar,n,col in [(a,'front',ivory),(b,'back',back)]:
  mesh(n,ar,col,(cx,0,7),.62,ang)
text('正面  ·  视窗中心距 60 mm',-207,-110,13,gray)
text('斜侧  ·  前后壳',-26,-110,13,gray)
lines('separator',[((78,-123),(78,111))],(.18,.26,.34),.2)
text('下巴剖面   X = 43.8 mm',184,98,15)
def section(tris):
 plane=43.8
 crop=tris[(tris[:,:,0].min(1)<plane)&(tris[:,:,0].max(1)>plane)]
 def project(pt):return (184+(pt[1]+68)*5,(pt[2]+136)*5+4)
 pairs=[]
 for tri in crop:
  pts=[]
  for u,v in zip(tri,tri[[1,2,0]]):
   if (u[0]>plane)!=(v[0]>plane):pts.append(u+(v-u)*(plane-u[0])/(v[0]-u[0]))
  u,v=pts
  lo,hi=0,1
  for k,l,h in [(1,-86,-50),(2,-150,-122)]:
   if v[k]==u[k]:
    if not l<=u[k]<=h:hi=-1
   else:
    start,end=sorted([(l-u[k])/(v[k]-u[k]),(h-u[k])/(v[k]-u[k])])
    lo,hi=max(lo,start),min(hi,end)
  if lo<hi:pairs.append((project(u+(v-u)*lo),project(u+(v-u)*hi)))
 assert pairs
 return pairs
lines('V9',section(v9),gold,.83,-219)
lines('V9.1',section(a),mint,.65)
text('内侧',200,53,13,gray)
text('外侧',151,-60,13,gray)
lines('scale',[((242,-56),(267,-56)),((242,-54),(242,-58)),((267,-54),(267,-58))],white,.4)
text('5 mm',255,-71,11)
text('V9 原截线',130,-95,13,gold)
text('V9.1 新截线',235,-95,13,mint)
text('外壁重合  ·  等比例放大',184,-117,12,gray)
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=600;cam.location=(0,-800,8);cam.rotation_euler=(np.pi/2,0,0)
s.render.resolution_x=1920;s.render.resolution_y=940;s.render.resolution_percentage=100;s.render.filepath=str(p/'V9.1-Section.png')
bpy.ops.render.render(write_still=True)
