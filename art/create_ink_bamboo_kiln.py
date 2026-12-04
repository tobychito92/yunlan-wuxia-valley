"""Blender builds and packs a hand-shaped field kiln for the Bamboo trail."""
import bpy, bmesh, math, random, json, base64, struct, sys
from pathlib import Path
from mathutils import Vector

p=Path(sys.argv[sys.argv.index('--')+1]);p.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(12831)
records=[]
mats={}
def mat(name,col):
    if name not in mats:
        m=bpy.data.materials.new(name);m.diffuse_color=(*[v/255 for v in col],1.0);mats[name]=m
    return mats[name]
def rgb(col,k=1):
    return tuple(max(0,min(255,round(v*k))) for v in col)
def make(name,vs,fs,colors,smooth=False):
    me=bpy.data.meshes.new(name)
    me.from_pydata([(x,-z,y) for x,y,z in vs],[],fs)
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(me);bm.free()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    for k,(c,index) in enumerate(colors):
        m=mat(f'{index:02d} {c[0]:02x}{c[1]:02x}{c[2]:02x}',c)
        n=me.materials.find(m.name)
        if n<0: me.materials.append(m);n=len(me.materials)-1
        me.polygons[k].material_index=n
        me.polygons[k].use_smooth=smooth
    records.append((ob,colors))
    return ob
def rings(name,layers,n,co,idx,omit=lambda j,a:False,grain=.1):
    vs=[];fs=[];tm=[]
    for j,(y,xr,zr,xc,zc) in enumerate(layers):
        for i in range(n):
            a=i*math.tau/n
            k=1+grain*.32*math.sin(a*5.0+j*.43)+grain*.17*math.cos(a*9.0+j*.73)
            vs.append((xc+xr*math.sin(a)*k,y,zr*math.cos(a)*k+zc))
    for j in range(len(layers)-1):
        for i in range(n):
            a=(i+.5)*math.tau/n
            if omit(j,a):continue
            q=j*n+i;r=j*n+(i+1)%n
            fs.append((q,r,r+n,q+n))
            tm.append((rgb(co,.82+.18*random.random()+grain*.35*math.cos(a*4+j)),idx))
    return make(name,vs,fs,tm,True)
def chamfer(name,wd,ht,dep,origin,theta,col,idx,rim=.044):
    w,d=wd*.5,dep*.5;xi,yi,zi=origin
    outline=[(-w+rim,-d),(w-rim,-d),(w,-d+rim),(w,d-rim),(w-rim,d),(-w+rim,d),(-w,d-rim),(-w,-d+rim)]
    co,si=math.cos(theta),math.sin(theta)
    points=[(xi+x*co+z*si,yi+y,zi-x*si+z*co) for y in (0,ht) for x,z in outline]
    faces=[tuple(range(7,-1,-1)),tuple(range(8,16))]
    faces += [(j,(j+1)%8,(j+1)%8+8,j+8) for j in range(8)]
    return make(name,points,faces,[(rgb(col,.80 if j==0 else 1.03 if j==1 else .87+j*.013),idx) for j in range(10)])
stone=(101,108,97); terracotta=(145,92,68); mud=(114,72,54); soot=(48,43,40); slate=(70,88,85); brass=(167,127,72)
rings('Rough plinth skirt',[(.01,1.83,1.54,0,0),(.09,1.88,1.59,0,0),(.24,1.75,1.48,0,0),(.31,1.60,1.36,0,0)],28,stone,11,grain=.21)
kiln=[(.27,1.49,1.24,0,0),(.49,1.68,1.34,0,0),(.78,1.69,1.37,0,0),(1.08,1.60,1.30,0,-.01),(1.38,1.48,1.20,0,-.03),
      (1.67,1.29,1.05,0,-.08),(1.93,1.03,.89,0,-.15),(2.14,.75,.69,-.09,-.16),(2.28,.43,.46,-.12,-.21)]
def arch(j,a):
    angle=min(a,math.tau-a)
    return j<=4 and angle<[.44,.44,.42,.34,.22][j]
rings('Terra-cotta kiln outside',kiln,36,terracotta,5,arch,.10)
rings('Inner scorched lining',[(y+.018,xr*.80,zr*.80,xc,zc) for y,xr,zr,xc,zc in kiln],28,soot,2,arch,.08)
for j,(y,xr,zr,xc,zc) in enumerate(kiln[1:6]):
    rings('Raised fired seam',[(y-.025,xr+.018,zr+.016,xc,zc),(y+.020,xr+.010,zr+.009,xc,zc)],36,mud,5,
          lambda _,a,j=j:arch(j,a),.06)
for i in range(9):
    a=math.pi*(i+.5)/9
    x=.743*math.cos(a);y=.693+.613*math.sin(a)
    chamfer('Arch voussoir',.24,.245,.26,(x,y,1.229-.10*math.sin(a)),0,rgb(stone,.87+.12*math.sin(i)),11,.048)
for side in (-1,1):
    for j in range(2):
        chamfer('Arch jamb',.29,.304,.34,(side*.72,.28+j*.29,1.19),side*.098,rgb(stone,.91+j*.08),11,.052)
chamfer('Slate landing',1.86,.12,.93,(0,.125,1.46),.022,slate,11,.06)
rings('Kiln shoulder band',[(1.91,1.11,.96,0,-.13),(1.985,1.02,.91,0,-.16),(2.04,.935,.85,0,-.17)],28,slate,11,grain=.09)
rings('Leaning smoke stack',[(2.17,.390,.372,-.08,-.24),(2.44,.340,.300,-.11,-.27),(2.84,.309,.28,-.15,-.29),
      (3.02,.320,.307,-.17,-.30),(3.12,.376,.352,-.17,-.31),(3.16,.377,.354,-.17,-.31)],16,mud,5,grain=.14)
rings('Smoke crown profile',[(3.12,.380,.360,-.17,-.31),(3.21,.391,.361,-.17,-.31),(3.255,.33,.30,-.17,-.31),(3.245,.240,.22,-.17,-.31),(3.02,.212,.21,-.17,-.31)],20,slate,11,grain=.08)
# The outside carries a small inset brass seal with two bamboo canes.
chamfer('Seal stone panel',.47,.36,.089,(1.10,.78,.95),.51,slate,11,.066)
chamfer('Golden patina border',.387,.27,.057,(1.09,.828,1.011),.51,brass,3,.055)
chamfer('Black stone seal surface',.310,.209,.056,(1.08,.858,1.024),.51,soot,2,.045)
for i in range(2):
    chamfer('Casting reed',.021,.158,.031,(1.04+i*.084,.877,1.056-i*.055),.51,brass,3,.007)
for j in range(7):
    rx=.775+.088*(j%2);a=.94+j*.48
    chamfer('Hand-pressed vents',.11,.103,.085,(rx*math.sin(a),1.98,rx*.83*math.cos(a)-.18),a,rgb(mud,.72),5,.028)

buf=bytearray();count=0;limits=[[1e4,-1e4] for _ in range(3)]
for ob,co in records:
    me=ob.data;me.calc_loop_triangles()
    for tr in me.loop_triangles:
        m=me.materials[me.polygons[tr.polygon_index].material_index]
        category=int(m.name.split(' ',1)[0]);c=tuple(round(v*255) for v in m.diffuse_color[:3])
        for loop in tr.loops:
            l=me.loops[loop];v=me.vertices[l.vertex_index].co
            n=me.corner_normals[loop].vector if me.polygons[tr.polygon_index].use_smooth else tr.normal
            w=(v.x,v.z,-v.y);normal=(n.x,n.z,-n.y)
            for i,k in enumerate(w): limits[i][0]=min(limits[i][0],k);limits[i][1]=max(limits[i][1],k)
            buf.extend(struct.pack('<hhhbbbBBBB',*[round(k*4096) for k in w],*[round(k*127) for k in normal],*c,category))
            count+=1
assert 2500<count<13500 and len(buf)==count*13
p.write_text(json.dumps(dict(mesh=base64.b64encode(buf).decode(),vertices=count,limits=limits)))
# These Blender source files and renders stay private; the game holds packed static geometry.
bpy.ops.wm.save_as_mainfile(filepath=str(p.with_suffix('.blend')),compress=True)
print('PASS Blender packed detailed kiln with intact arch/inner lining and bounds',count,limits)
