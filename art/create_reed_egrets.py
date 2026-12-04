"""Build winter egret body, two feathered wings, and a separate long-leg mesh in Blender."""
import bpy,bmesh,math,random,json,base64,struct,sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(765599)
groups={g:[] for g in ['body','left','right','legs']}
palette={}
def mat(c):
    if c not in palette:
        m=bpy.data.materials.new('feather '+''.join('%02x'%v for v in c))
        m.diffuse_color=(*(v/255 for v in c),1.0);palette[c]=m
    return palette[c]
def shade(c,k):return tuple(max(0,min(255,round(v*k))) for v in c)
def mesh(group,name,verts,faces,colors,smooth=False):
    data=bpy.data.meshes.new(name);data.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(data);bm.free()
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
    for i,c in enumerate(colors):
        m=mat(c);j=data.materials.find(m.name)
        if j<0:data.materials.append(m);j=len(data.materials)-1
        data.polygons[i].material_index=j;data.polygons[i].use_smooth=smooth
    groups[group].append(obj)
def tube(group,name,points,radii,color,n=8):
    verts=[];faces=[];cols=[]
    p=[Vector(q) for q in points]
    for i,q in enumerate(p):
        forward=(p[min(i+1,len(p)-1)]-p[max(0,i-1)]).normalized()
        ref=Vector((0,1,0)) if abs(forward.y)<.88 else Vector((1,0,0))
        u=forward.cross(ref).normalized();v=forward.cross(u).normalized()
        for j in range(n):
            a=math.tau*j/n;verts.append(tuple(q+radii[i]*(math.cos(a)*u+math.sin(a)*v)))
    for j in range(len(p)-1):
        for i in range(n):
            k=j*n+i;t=j*n+(i+1)%n
            faces.append((k,t,t+n,k+n));cols.append(shade(color,.92+.15*random.random()))
    faces.append(tuple(range(n-1,-1,-1)));cols.append(shade(color,.86))
    faces.append(tuple(range(len(verts)-n,len(verts))));cols.append(shade(color,1.05))
    mesh(group,name,verts,faces,cols,True)
def ellipsoid(group,name,center,radii,color,yaw=0,n=11,r=7):
    vs=[];fs=[];colors=[];c,s=math.cos(yaw),math.sin(yaw)
    for j in range(r+1):
        b=math.pi*j/r
        for i in range(n):
            a=math.tau*i/n;x=radii[0]*math.sin(b)*math.cos(a);z=radii[2]*math.sin(b)*math.sin(a)
            vs.append((center[0]+x*c+z*s,center[1]+radii[1]*math.cos(b),center[2]-x*s+z*c))
    for j in range(r):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            if j==0:fs.append((a,b+n,a+n))
            elif j==r-1:fs.append((a,b,b+n))
            else:fs.append((a,b,b+n,a+n))
            colors.append(shade(color,.93+.10*random.random()))
    mesh(group,name,vs,fs,colors,True)
plume=(222,228,216);ivory=(241,240,221);sand=(143,145,130);eye=(30,29,27);beak=(195,147,81)
ellipsoid('body','Tapered egret chest',(0,.555,.048),(.141,.178,.360),plume)
ellipsoid('body','Cropped flank',(0,.506,.122),(.152,.120,.295),ivory)
tube('body','Soft S neck',[(0,.60,-.17),(0,.63,-.27),(0,.77,-.36),(0,.92,-.40),(0,1.03,-.49),(0,1.041,-.54)],
     [.096,.075,.050,.047,.042,.041],ivory,10)
ellipsoid('body','Small egret head',(0,1.05,-.578),(.062,.074,.106),ivory)
tube('body','Tapered amber bill',[(0,1.017,-.646),(0,1.007,-.739),(0,.994,-.857)],[.041,.022,.003],beak,7)
for side in (-1,1):
    ellipsoid('body','Small eye',(side*.059,1.078,-.621),(.012,.015,.019),eye,n=6,r=5)
    tube('body','Rear neck plumage',[(side*.025,1.104,-.540),(side*.045,1.111,-.453),(side*.059,1.080,-.389)],[.010,.007,.002],plume,5)
    for j in range(3):
        tube('body','Tail plume',[(side*(.036+j*.024),.540,.208),(side*(.05+j*.032),.503,.472),(side*(.031+j*.048),.496,.632)],
         [.043,.026,.004],shade(plume,1.01-.025*j),6)
    tube('legs','Long angular legs',[(side*.073,0,0),(side*.077,-.235,.038),(side*.091,-.405,.050),(side*.094,-.490,.022)],[.017,.011,.009,.012],sand,7)
    for t in [-1,0,1]:
        tube('legs','Web-less fine toes',[(side*.094,-.49,.023),(side*.095+t*.044,-.508,-.020),(side*.106+t*.067,-.508,-.080)],[.010,.007,.003],sand,5)
for side,group in [(-1,'left'),(1,'right')]:
    root=Vector((0,0,0))
    cross=Vector((side*.3,.035,-.154))
    tip=Vector((side*.92,-.028,.021))
    bend=Vector((side*.58,-.006,.240))
    body=[tuple(root),tuple(cross),tuple(tip),tuple(bend),(side*.074,.015,.265)]
    bottom=[(x,y-.029,z) for x,y,z in body]
    mesh(group,'Thin wing shell',body+bottom,[(0,1,2,3,4),(9,8,7,6,5),*((i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5))],
      [ivory,plume,*[plume]*5],True)
    for j in range(10):
        u=j/9;start=(side*(.05+.48*u),-.015+.051*u,.065-.054*u)
        end=(side*(.115+.91*u),-.029-.047*u,.325+.083*math.sin(u*2.77))
        mid=tuple(.34*a+.66*b for a,b in zip(start,end))
        ellipsoid(group,'Layered tapered primaries',mid,(.051,.017,.196+.020*u),shade(plume,1.01-.032*u),
                  yaw=side*(.33+.49*u),n=7,r=4)
def pack(group):
    raw=bytearray();count=0
    for obj in groups[group]:
        me=obj.data;me.calc_loop_triangles()
        for tri in me.loop_triangles:
            poly=me.polygons[tri.polygon_index];co=tuple(round(v*255) for v in me.materials[poly.material_index].diffuse_color[:3])
            for loop in tri.loops:
                p=me.vertices[me.loops[loop].vertex_index].co;n=me.corner_normals[loop].vector if poly.use_smooth else tri.normal
                q=[round(v*4096) for v in (p.x,p.z,-p.y)];v=[round(c*127) for c in (n.x,n.z,-n.y)]
                raw.extend(struct.pack('<hhhbbbBBBB',*q,*v,*co,11));count+=1
    assert 100<count<11000 and len(raw)==count*13
    return count,base64.b64encode(raw).decode()
parts={g:pack(g) for g in groups}
out.write_text(json.dumps({k:{'vertices':v[0],'mesh':v[1]} for k,v in parts.items()}))
bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix('.blend')),compress=True)
print('PASS Blender built independent egret body, feather wings and articulated leg mesh',{k:v[0] for k,v in parts.items()})
