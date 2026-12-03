"""Blender: close the Tripo coat with source triangles and bake a new traveler rig.
blender -b -t 4 --python art/rebuild_tripo_traveler.py -- live.glb original.glb merged.glb output_dir
"""
import bpy, sys, math, collections
from pathlib import Path
from mathutils import Vector,Quaternion
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
old, original, merged, out = map(Path,sys.argv[sys.argv.index('--')+1:])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=30
def imp(p):
    seen=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(p))
    return [o for o in bpy.data.objects if o not in seen]
base=imp(old)
arm=next(o for o in base if o.type=='ARMATURE')
head=next(o for o in base if 'reference head' in o.name)
rigbody=next(o for o in base if 'coat and body' in o.name)
source=next(o for o in imp(original) if o.type=='MESH')
oldcut=next(o for o in imp(merged) if 'coat and body' in o.name)
arm.animation_data_clear()
scene.frame_set(1)
arm.data.pose_position='REST'

def areas(o):
    vs=[tuple(round(x,5) for x in v.co) for v in o.data.vertices]
    return {tuple(sorted(vs[i] for i in f.vertices)) for f in o.data.polygons},vs
survived,_=areas(oldcut); _,vs=areas(source)
verts=[]; uvs=[]; tris=[]; kept={}; restored=0
for f in source.data.polygons:
    inds=list(f.vertices)
    cx,cy,cz=[sum(vs[j][k] for j in inds)/3 for k in range(3)]
    # Restore the original back through the collar, but leave the original head out.
    # A tapered upper edge avoids duplicating the old hair or face at the sides.
    rear_limit=.854-.026*min(1,abs(cx)/.075)
    restored_face=cy>.012 and cz<rear_limit
    if tuple(sorted(vs[i] for i in inds)) not in survived:
        if not restored_face: continue
        restored+=1
    for i in inds:
        if i not in kept:
            kept[i]=len(verts)
            x,y,z=source.data.vertices[i].co
            verts.append((-2.12*x,-2.12*y,2.12*z))
    tris.append(tuple(kept[i] for i in inds))
    uvs.extend(tuple(source.data.uv_layers.active.data[i].uv) for i in f.loop_indices)
assert restored>1500
print('Restored rear triangles from the original coat:',restored,flush=True)
mesh=bpy.data.meshes.new('Coat repaired from Tripo source')
mesh.from_pydata(verts,[],tris)
mesh.update()
uv=mesh.uv_layers.new(name='UVMap')
uv.data.foreach_set('uv',[a for pair in uvs for a in pair])
body=bpy.data.objects.new('Traveler · restored coat',mesh)
scene.collection.objects.link(body)
for m in rigbody.data.materials: mesh.materials.append(m)
for p in mesh.polygons: p.use_smooth=True
def activate(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
activate(body)
# Weld same-atlas seams before reduction, without losing loop UVs.
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=.000035)
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')
reduce=body.modifiers.new('Game mesh budget','DECIMATE')
reduce.ratio=32500/len(mesh.polygons)
bpy.ops.object.modifier_apply(modifier=reduce.name)

# The original scan included a mound of old hair fused to the coat.
# Reprofile that mound against the actual collar and transfer its cloth UVs.
surface=[v.co.copy() for v in mesh.vertices]
faces=[tuple(p.vertices) for p in mesh.polygons]
coat_tree=BVHTree.FromPolygons(surface,faces,all_triangles=True)
uv_layer=mesh.uv_layers.active.data
old_uv=[d.uv.copy() for d in uv_layer]
def collar_hit(co):
    x,y,z=co
    edge=min(.157,max(.111,.14- max(0,z-1.74)*.82))
    # Pull texture from the contiguous woven collar, not the old hair.
    return coat_tree.ray_cast(Vector((edge+x*.19,-.6,min(1.739,z))),Vector((0,1,0)),.58)
def fused_hair(co):
    x,y,z=co
    return 1.585<z<1.823 and abs(x+.009)<.118 and y<-.087
changed=0
for polygon in mesh.polygons:
    if sum(fused_hair(surface[j]) for j in polygon.vertices)<2: continue
    for li in polygon.loop_indices:
        p,_,i,_=collar_hit(surface[mesh.loops[li].vertex_index])
        if p is None: continue
        a,b,c=[surface[j] for j in faces[i]]
        u=(b-a);v=(c-a);w=p-a
        uu,uvv,vv=u.dot(u),u.dot(v),v.dot(v)
        det=uu*vv-uvv*uvv
        if abs(det)<1e-14: continue
        s=(vv*w.dot(u)-uvv*w.dot(v))/det
        t=(uu*w.dot(v)-uvv*w.dot(u))/det
        ja,jb,jc=mesh.polygons[i].loop_indices
        uv_layer[li].uv=(1-s-t)*old_uv[ja]+s*old_uv[jb]+t*old_uv[jc]
        changed+=1
# A continuous convex rear panel replaces the jagged cross-section of the fused hair.
profile=((1.55,-.172),(1.60,-.179),(1.65,-.174),(1.69,-.161),(1.73,-.151),
         (1.76,-.134),(1.79,-.119),(1.82,-.112))
def blendstep(x):
    a=max(0.,min(1.,x));return a*a*(3-2*a)
for idx,v in enumerate(mesh.vertices):
    x,y,z=surface[idx]
    if z<1.55 or abs(x+.006)>.145 or y>-.080: continue
    k=next((n for n in range(1,len(profile)) if z<=profile[n][0]),len(profile)-1)
    (a,ya),(b,yb)=profile[k-1:k+1]
    factor=max(0,min(1,(z-a)/(b-a)))
    adjusted=ya+(yb-ya)*factor+.012*(abs(x)/.14)**2
    influence=blendstep((z-1.55)/.09)*blendstep((.145-abs(x+.006))/.045)*blendstep((-.080-y)/.052)
    v.co.y=y+(adjusted-y)*influence
print('Reprofiled collar cloth UV corners:',changed,flush=True)
mesh.update()

# Transfer weights from the released, fitted skeleton across the surface.
rigtris=[tuple(p.vertices) for p in rigbody.data.polygons]
rigpos=[v.co.copy() for v in rigbody.data.vertices]
tree=BVHTree.FromPolygons(rigpos,rigtris,all_triangles=True)
def bary(p,a,b,c):
    e,f,d=b-a,c-a,p-a
    x,y,z=e.dot(e),e.dot(f),f.dot(f)
    div=x*z-y*y
    if abs(div)<1e-16: return (1,0,0)
    v=(z*d.dot(e)-y*d.dot(f))/div
    w=(x*d.dot(f)-y*d.dot(e))/div
    ans=[max(0,min(1,q)) for q in (1-v-w,v,w)]
    return [q/sum(ans) for q in ans]
rw=[{rigbody.vertex_groups[x.group].name:x.weight for x in v.groups} for v in rigbody.data.vertices]
# Blender's fitted deform rig gains a lumbar joint, neck, clavicles and independently weighted coat panels.
activate(arm)
bpy.ops.object.mode_set(mode='EDIT')
eb=arm.data.edit_bones
def insert(name,start,end,parent):
    b=eb.new(name); b.head=start; b.tail=end; b.parent=eb[parent]; return b
insert('Waist',(0,0,.99),(0,0,1.19),'Hips')
eb['Chest'].use_connect=False
eb['Chest'].parent=eb['Waist']
insert('Neck',(0,0,1.66),tuple(eb['Head'].head),'Chest')
eb['Head'].use_connect=False
eb['Head'].parent=eb['Neck']
for side,sign in [('Left',-1),('Right',1)]:
    insert(side+'Clavicle',(sign*.05,0,1.60),tuple(eb[side+'Arm'].head),'Chest')
    eb[side+'Arm'].use_connect=False
    eb[side+'Arm'].parent=eb[side+'Clavicle']
    insert(side+'Coat',(sign*.11,-.07,.91),(sign*.13,-.075,.56),'Hips')
    # The scan stands wider than the template. Pin pivots to the actual boot and knee
    # before putting the two ankles on separate, closer walking tracks.
    side_pivots={
        'Left': ((-.119,-.037,.774),(-.174,-.054,.434),(-.200,-.069,.135)),
        'Right': ((.122,-.035,.774),(.184,-.040,.434),(.225,-.067,.135)),
    }
    hip,knee,ankle=side_pivots[side]
    eb[side+'Leg'].head=hip; eb[side+'Leg'].tail=knee
    eb[side+'Shin'].head=knee; eb[side+'Shin'].tail=ankle
    eb[side+'Foot'].head=ankle
    eb[side+'Foot'].tail=(ankle[0]+sign*.032,ankle[1]+.198,.062)

bpy.ops.object.mode_set(mode='OBJECT')
def sat(x): return max(0.,min(1.,x))
def smooth(x): x=sat(x); return x*x*(3-2*x)
groups={n:body.vertex_groups.new(name=n) for n in arm.data.bones.keys()}
def split(weights,old,new,factor):
    q=weights.get(old,0)*factor
    if q>0: weights[old]-=q; weights[new]+=q
for v in body.data.vertices:
    x,y,z=v.co
    p,_,i,d=tree.find_nearest(v.co)
    w=collections.defaultdict(float)
    ids=rigtris[i]
    for j,f in zip(ids,bary(p,*(rigpos[q] for q in ids))):
        for n,value in rw[j].items(): w[n]+=f*value
    side='Left' if x<0 else 'Right'
    if z<.246 and abs(x)>.105:
        foot=1-smooth((z-.101)/.125)
        w=collections.defaultdict(float,{side+'Foot':foot,side+'Shin':1-foot})
    if z>1.65 and y<-.025 and abs(x)<.17:
        # Coat collar sticks to the torso and upper neck, not the rotating head.
        neck=.28*smooth((z-1.65)/.16)
        w=collections.defaultdict(float,Chest=1-neck,Neck=neck)
    if 1.38<z<1.67 and .12<abs(x)<.32:
        split(w,side+'Arm',side+'Clavicle',.36*smooth((z-1.38)/.27))
    split(w,'Chest','Waist',.6*smooth((1.30-z)/.27))
    split(w,'Hips','Waist',.5*smooth((z-.91)/.20))
    if .55<z<.97 and y<-.045:
        split(w,'Hips',side+'Coat',.45*smooth((.97-z)/.25))
    best=sorted([(v,n) for n,v in w.items() if n in groups and v>.003],reverse=True)[:4] or [(1.,'Chest')]
    total=sum(v for v,_ in best)
    for value,n in best: groups[n].add([v.index],value/total,'REPLACE')
mod=body.modifiers.new('Yunlan deform rig','ARMATURE'); mod.object=arm
body.parent=arm
# Retain the approved head and skin its lower neck separately to relieve collar distortion.
nh=head.vertex_groups.get('Neck') or head.vertex_groups.new(name='Neck')
hh=head.vertex_groups.get('Head') or head.vertex_groups.new(name='Head')
for v in head.data.vertices:
    a=.85*smooth((1.785-v.co.z)/.076)
    if a<.003: a=0
    hh.add([v.index],1-a,'REPLACE')
    if a>0.003: nh.add([v.index],a,'REPLACE')
# Rebuild the back of the collar as a small, fully skinned cloth lining.
# The fitted surface covers the fused-scan marks without introducing an unweighted overlay.
lining_points=[]; lining_faces=[]; lining_uv=[]
fit_tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],faces,all_triangles=True)
nx=16
for iz in range(21):
    v=iz/20
    for ix in range(nx+1):
        u=(ix/nx)*2-1
        width=(.089+.043*math.sin(math.pi*v))*(1-.28*v**4)
        x=u*width-.006
        lo=1.574+.034*abs(u)**2
        hi=1.825-.052*abs(u)**1.6
        z=lo+(hi-lo)*v
        y= -.176+.060*blendstep((z-1.64)/.18)+.010*u*u
        hit,*_=fit_tree.ray_cast(Vector((x,-.60,z)),Vector((0,1,0)),.52)
        if hit is not None:
            e=blendstep((abs(u)-.68)/.31)
            y=min(y-.012,hit.y-.004)*(1-e)+(hit.y-.002)*e
        lining_points.append((x,y,z))
        p,_,fi,_=collar_hit(Vector((x,0,z)))
        if p is None: lining_uv.append((.4,.4))
        else:
            a,b,c=[surface[j] for j in faces[fi]]
            e=b-a;f=c-a;h=p-a
            aa,ab,bb=e.dot(e),e.dot(f),f.dot(f)
            det=aa*bb-ab*ab
            if abs(det)<1e-15: lining_uv.append((.4,.4))
            else:
                tx=(bb*h.dot(e)-ab*h.dot(f))/det
                ty=(aa*h.dot(f)-ab*h.dot(e))/det
                ia,ib,ic=mesh.polygons[fi].loop_indices
                lining_uv.append(tuple((1-tx-ty)*old_uv[ia]+tx*old_uv[ib]+ty*old_uv[ic]))
for i in range(20):
    for k in range(nx):
        a=i*(nx+1)+k
        lining_faces.append((a,a+1,a+nx+2,a+nx+1))
lining_mesh=bpy.data.meshes.new('Closed collar lining surface')
lining_mesh.from_pydata(lining_points,[],lining_faces)
lining_mesh.update()
lining=bpy.data.objects.new('Traveler · fitted back collar lining',lining_mesh)
scene.collection.objects.link(lining)
lining.parent=arm
lining_mesh.materials.append(body.data.materials[0])
uv=lining_mesh.uv_layers.new(name='UVMap')
for loop in lining_mesh.loops: uv.data[loop.index].uv=lining_uv[loop.vertex_index]
for f in lining_mesh.polygons: f.use_smooth=True
cg=lining.vertex_groups.new(name='Chest');ng=lining.vertex_groups.new(name='Neck')
for v in lining_mesh.vertices:
    k=.28*blendstep((v.co.z-1.65)/.16)
    if k<.003:k=0
    cg.add([v.index],1-k,'REPLACE')
    if k>.002: ng.add([v.index],k,'REPLACE')
m=lining.modifiers.new('Collar follows the fitted skeleton','ARMATURE'); m.object=arm
for o in list(scene.objects):
    if o not in {arm,head,body,lining}: bpy.data.objects.remove(o,do_unlink=True)
arm.name='Yunlan · fitted traveler rig'
arm.data.pose_position='POSE'
arm.show_in_front=True
pb=arm.pose.bones
for b in pb: b.rotation_mode='QUATERNION'
axes={b.name:[b.bone.matrix_local.to_3x3().inverted()@Vector(axis)
    for axis in ((1,0,0),(0,0,1),(0,-1,0))] for b in pb}
def rot(n,p=0,y=0,r=0):
    x,z,k=axes[n]
    pb[n].rotation_quaternion=Quaternion(z,y)@Quaternion(x,p)@Quaternion(k,r)
def offset(n,x=0,y=0,z=0):
    pb[n].location=pb[n].bone.matrix_local.to_3x3().inverted()@Vector((x,y,z))
def aim(b,delta):
    desired=delta.normalized()
    rest=b.bone.matrix_local.to_quaternion()
    if b.parent:
        rest=b.parent.matrix.to_quaternion()@b.parent.bone.matrix_local.to_quaternion().inverted()@rest
    current=rest@Vector((0,1,0))
    b.rotation_quaternion=rest.inverted()@current.rotation_difference(desired)@rest
    bpy.context.view_layer.update()
sole_points={}
for s,sign in [('Left',-1),('Right',1)]:
    rest=pb[s+'Foot'].bone.head_local
    sole_points[s]=[v.co-rest for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.042]
    assert len(sole_points[s])>15

def foot_target(side,x,y,clearance,pitch,heading):
    q=Quaternion(Vector((0,0,1)),heading)@Quaternion(Vector((1,0,0)),pitch)
    # Ground on the heel early and on the toes late, based on the real mesh soles.
    floor=min((q@p).z for p in sole_points[side])
    return (x,y,.004-floor+clearance)

def leg(side,ankle,toe,heading=0):
    upper,lower,foot=[pb[side+n] for n in ('Leg','Shin','Foot')]
    hip=upper.head.copy()
    d=Vector(ankle)-hip
    a=(lower.bone.head_local-upper.bone.head_local).length
    b=(foot.bone.head_local-lower.bone.head_local).length
    u=d.normalized(); L=max(.16,min(a+b-.002,d.length))
    forward=Vector((0,1,0))
    pole=(forward-u*forward.dot(u)).normalized()
    along=(a*a-b*b+L*L)/(2*L)
    knee=hip+u*along+pole*math.sqrt(max(0,a*a-along*along))
    aim(upper,knee-hip); aim(lower,hip+u*L-lower.head)
    rest=foot.bone.matrix_local.to_quaternion()
    base=foot.parent.matrix.to_quaternion()@foot.parent.bone.matrix_local.to_quaternion().inverted()@rest
    target=Quaternion(Vector((0,0,1)),heading)@Quaternion(Vector((1,0,0)),toe)@rest
    foot.rotation_quaternion=base.inverted()@target
def mix(a,b,t):
    return a+(b-a)*t
def keyed(rows,t):
    for (a,p),(b,q) in zip(rows,rows[1:]):
        if t<=b: return tuple(mix(x,y,smooth((t-a)/(b-a))) for x,y in zip(p,q))
    return rows[-1][1]
def walk(t):
    wave=math.sin(math.tau*t)
    cross=math.cos(math.tau*t)
    offset('Hips',.031*wave,.011*math.sin(2*math.tau*t),-.020-.018*math.cos(2*math.tau*t))
    rot('Hips',-.019,.082*cross,.037*wave)
    rot('Waist',-.018,-.042*cross,-.033*wave)
    rot('Chest',-.008,-.083*cross,-.027*wave)
    rot('Neck',.023,.029*cross,.015*wave)
    rot('Head',.008,.021*cross,.008*wave)
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        a=math.cos(math.tau*(phase-.055))
        rot(side+'Clavicle',-.029*a,0,sign*.019)
        rot(side+'Arm',-.253*a-.035,-sign*.021,-sign*.196)
        rot(side+'ForeArm',-.20-.17*(.5-.5*a),0,sign*.055)
        rot(side+'Hand',.038*a,sign*.018,0)
        rot(side+'Coat',-.056*a-.028,.043*a,-sign*.035+.028*wave)
    bpy.context.view_layer.update()
    contact=.625
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        q=phase%1
        if q < contact:
            u=q/contact
            x=.094
            y=mix(.214,-.185,u)
            clear=0
            pitch=keyed([(0,(.135,)),(.22,(0,)),(.72,(0,)),(1,(-.22,))],u)[0]
        else:
            u=(q-contact)/(1-contact)
            # Each foot stays on its own rail. The small swing arc clears the opposite boot.
            x=.094+.009*math.sin(math.pi*u)**2
            y=mix(-.185,.214,smooth(u))
            clear=.098*math.sin(math.pi*u)**1.6
            pitch=keyed([(0,(-.22,)),(.23,(-.13,)),(.58,(.025,)),(1,(.135,))],u)[0]
        heading=sign*.045
        leg(side,foot_target(side,sign*x,y,clear,pitch,heading),pitch,heading)

def move(t,run=False):
    if not run: return walk(t)
    wave=math.sin(math.tau*t)
    shift=math.cos(math.tau*t)
    offset('Hips',.022*wave,0,-(.045 if run else .037)-(.023 if run else .016)*math.cos(2*math.tau*t))
    rot('Hips',-.08 if run else -.01,.15*wave,.046*shift)
    rot('Waist',-.07 if run else -.035,-.10*wave,-.047*shift)
    rot('Chest',-.08 if run else -.02,-.17*wave,-.045*shift)
    rot('Neck',.085 if run else .018,.055*wave,.028*shift)
    rot('Head',.055 if run else .022,.042*wave,.012*shift)
    for s,sign,p in [('Right',1,t),('Left',-1,t+.5)]:
        w=math.sin(math.tau*(p-.06))
        rot(s+'Clavicle',.10*w,sign*.03,.04*w)
        rot(s+'Arm',(.56 if run else .32)*w+.03,-sign*.04,-sign*.17)
        rot(s+'ForeArm',-.44-(.37 if run else .23)*(.5+.5*w),0,sign*.06)
        rot(s+'Hand',-.08+.08*w,sign*.055,0)
        rot(s+'Coat',(.20 if run else .11)*math.sin(math.tau*(p-.10))-.08,.10*w,.07*wave)
    bpy.context.view_layer.update()
    stance=.53 if run else .64
    stride=.30 if run else .22
    for s,sign,p in [('Right',1,t),('Left',-1,t+.5)]:
        q=p%1.
        if q<stance:
            u=q/stance
            y=mix(stride,-stride,u)
            z=.135
            toe=mix(-.17,0,smooth(u/.22))+.28*smooth((u-.75)/.25)
        else:
            u=(q-stance)/(1-stance)
            y=mix(-stride,stride,smooth(u))
            z=.135+(.22 if run else .13)*math.sin(math.pi*u)**1.45
            toe=mix(.28,-.17,smooth(u))
        leg(s,(sign*.111,y,z),toe)
def scuffle(t,direction):
    # Locally authored footwork for facing an opponent while moving sideways/back.
    swing=math.sin(math.tau*t)
    lead=math.cos(math.tau*t)
    offset('Hips',.024*swing*direction,0,-.081-.014*lead)
    rot('Hips',-.055,.078*swing*direction,.041*lead*direction)
    rot('Waist',-.014,-.041*swing*direction,-.024*lead*direction)
    rot('Chest',-.063,-.034*swing*direction,-.035*lead*direction)
    rot('Head',.09,.026*swing*direction,.01*lead*direction)
    rot('RightClavicle',-.049,0,.04)
    rot('LeftClavicle',.049,0,-.03)
    rot('RightArm',-.67-.052*swing,-.18,-.22)
    rot('LeftArm',-.28+.102*swing,0,.204)
    rot('RightForeArm',-.55+.078*swing,0,-.108)
    rot('LeftForeArm',-.66-.10*swing,0,.043)
    rot('RightHand',-.083,0,-.066)
    rot('RightCoat',-.085-.08*swing,.091*swing,-.06)
    rot('LeftCoat',-.089+.09*swing,-.085*swing,.06)
    bpy.context.view_layer.update()
    for side,sign in [('Right',1),('Left',-1)]:
        heading=-sign*.085
        if direction:
            if sign==direction:
                x,y,clear,pitch=keyed([
                 (0,(.112,.110,0,0)),(.10,(.112,.109,0,-.035)),(.28,(.193,.112,.08,.07)),
                 (.42,(.233,.125,0,.04)),(.72,(.106,.115,0,0)),(1,(.112,.110,0,0))],t)
            else:
                x,y,clear,pitch=keyed([
                 (0,(.111,-.10,0,0)),(.35,(.168,-.11,0,0)),(.56,(.177,-.117,0,-.12)),
                 (.76,(.109,-.108,.070,.04)),(.88,(.102,-.106,.019,.025)),(1,(.111,-.100,0,0))],t)
        else:
            q=(t+(0 if sign==1 else .5))%1
            x=.114
            if q<.62:
                u=q/.62; y=mix(-.162,.141,u);clear=0
                pitch=keyed([(0,(-.12,)),(.3,(0,)),(.74,(0,)),(1,(.14,))],u)[0]
            else:
                u=(q-.62)/.38; y=mix(.141,-.162,smooth(u));clear=.079*math.sin(math.pi*u)**1.6
                pitch=mix(.14,-.12,smooth(u))
        leg(side,foot_target(side,sign*x,y,clear,pitch,heading),pitch,heading)

def air(t,dodge=False):
    tuck,lean,twist,flare=keyed([(0,(.08,-.20,.02,.09)),(.18,(.68,-.27,.16,.28)),
      (.43,(1.0,-.19,.25,.75)),(.68,(.74,-.03,.13,.40)),(.87,(.35,-.12,.02,.19)),(1,(.07,-.22,0,.06))],t)
    if dodge: lean-=.23*tuck;twist+=.38*tuck
    offset('Hips',-.045*tuck if dodge else 0,0,-(.14 if dodge else .065)*tuck)
    rot('Hips',lean*.6,twist*.4,.18*tuck if dodge else 0)
    rot('Waist',lean*.45,twist*.25)
    rot('Chest',lean*.45,twist*.45)
    rot('Head',-lean*.65,-twist*.70)
    for s,sign in [('Right',1),('Left',-1)]:
        rot(s+'Arm',sign*.28*tuck,-sign*.14,-sign*.21*flare)
        rot(s+'ForeArm',-.29-.61*tuck,0,sign*.04)
        rot(s+'Coat',.33*tuck,-sign*.20*tuck,sign*.13*tuck)
    bpy.context.view_layer.update()
    leg('Right',(.133,.13+.16*tuck,.135+.23*tuck),.35*tuck)
    leg('Left',(-.137,-.20*tuck,.135+.31*tuck),.35*tuck)


def land(t):
    # Hold both boot soles on the floor. The pelvis absorbs the drop, then
    # the shoulders follow through before returning to the resting stance.
    drop,lean,counter,flare=keyed([
      (0,(.060,.08,.16,.07)),(.18,(.162,.19,.22,.17)),
      (.36,(.177,.24,.16,.20)),(.57,(.136,.19,.10,.11)),
      (.80,(.071,.07,.035,.03)),(1,(.038,.0,0,0))],t)
    offset('Hips',.014*math.sin(math.pi*t),.018*math.sin(math.pi*t),-drop)
    rot('Hips',-.53*lean,.024*counter,.05*counter)
    rot('Waist',-.34*lean,0,-.19*counter)
    rot('Chest',-.48*lean-.032,-.21*counter,.13*counter)
    rot('Neck',.34*lean)
    rot('Head',.62*lean+.020,.08*counter)
    for side,sign in [('Right',1),('Left',-1)]:
        rot(side+'Arm',-.08-.57*lean,-sign*.28*counter,-sign*(.18+.62*flare))
        rot(side+'ForeArm',-.215-1.10*lean,0,-sign*.26*counter)
        rot(side+'Coat',-.48*lean,-sign*.38*flare,sign*.31*flare)
    bpy.context.view_layer.update()
    leg('Right',foot_target('Right',.124,.025,0,0,-.10),0,-.10)
    leg('Left',foot_target('Left',-.124,-.035,0,0,.10),0,.10)

def side_evade(t,direction):
    # Anticipation, lateral plant, then recovery: neither foot crosses through the other.
    drop,lean,shift,leadLift,trailLift=keyed([
      (0,(.04,.06,0,0,0)),(.12,(.125,.18,.01,.02,0)),
      (.34,(.156,.34,.087,.094,0)),(.52,(.139,.30,.12,0,.036)),
      (.72,(.082,.19,.067,0,.107)),(.88,(.059,.09,.029,.01,.025)),
      (1,(.045,.03,0,0,0))],t)
    offset('Hips',direction*shift,-.028*math.sin(math.pi*t),-drop)
    rot('Hips',-.094,-.132*direction*lean,-.74*direction*lean)
    rot('Waist',-.12*lean,.16*direction*lean,-.30*direction*lean)
    rot('Chest',-.19*lean,.24*direction*lean,-.40*direction*lean)
    rot('Head',.155*lean,-.23*direction*lean,.47*direction*lean)
    rot('RightArm',-.51-.52*lean,-.21,-.26-.21*lean)
    rot('LeftArm',-.40+.24*direction*lean,.11*direction,.24+.17*lean)
    rot('RightForeArm',-.55-.49*lean,0,-.08)
    rot('LeftForeArm',-.61-.16*lean,0,.06)
    rot('RightHand',-.085,0,.07*direction)
    rot('RightCoat',.33*leadLift,.21*direction*lean,-.30*direction*lean)
    rot('LeftCoat',.40*trailLift,.21*direction*lean,-.33*direction*lean)
    bpy.context.view_layer.update()
    for side,sign in [('Right',1),('Left',-1)]:
        ahead=sign==direction
        width=(.119+.23*lean) if ahead else (.118+.12*lean)
        aimYaw=-sign*.095
        tip=.24*leadLift if ahead else -.28*trailLift
        height=leadLift if ahead else trailLift
        leg(side,foot_target(side,sign*width,.09 if ahead else -.075,height,tip,aimYaw),tip,aimYaw)

# Distinct wind-up, cut, and recovery posing for each strike. Angles in game-facing axes.
strikes={
  1:[(0,(0,-.61,-.19,-.35,.0)),(.23,(-.52,-.98,-.68,-.87,-.08)),(.37,(-.32,-1.23,-.29,-.64,-.09)),(.56,(.63,-.91,.72,-.26,.03)),(.77,(.43,-.57,.45,-.44,.05)),(1,(0,-.61,-.19,-.35,0))],
  2:[(0,(.12,-.68,.43,-.39,.0)),(.20,(.54,-.75,.75,-.87,.05)),(.34,(.48,-1.16,.55,-.73,.06)),(.55,(-.58,-.83,-.61,-.24,-.05)),(.75,(-.35,-.56,-.26,-.48,-.03)),(1,(0,-.61,-.19,-.35,0))],
  3:[(0,(0,-.61,-.19,-.35,0)),(.23,(-.28,-1.92,-.33,-1.03,-.06)),(.38,(-.18,-2.03,-.19,-.79,-.09)),(.57,(.54,-.67,.39,-.16,.11)),(.77,(.26,-.39,.30,-.44,.07)),(1,(0,-.61,-.19,-.35,0))]
}
def fight(t,seq):
    turn,lift,sweep,elbow,weight=keyed(strikes[seq],t)
    compress=math.sin(math.pi*t)
    offset('Hips',.17*weight,.54*weight,-.046-.045*compress)
    rot('Hips',-.065-.12*weight,.46*turn,.24*weight)
    rot('Waist',-.09*compress,.30*turn,-.41*weight)
    rot('Chest',-.11*compress,.51*turn,-.57*weight)
    rot('Head',.10*compress,-.75*turn)
    rot('RightClavicle',.06*lift,.18*sweep,.07)
    rot('RightArm',lift,sweep,-.22-.25*abs(sweep))
    rot('RightForeArm',elbow,.06*sweep,-.11*sweep)
    rot('RightHand',-.08-.20*turn,.23*sweep,.19*turn)
    rot('LeftClavicle',-.03*turn,-.17*turn,.08)
    rot('LeftArm',.16+.36*compress,-.24*turn,.21+.22*compress)
    rot('LeftForeArm',-.36-.38*compress)
    for s,k in [('Right',1),('Left',-1)]: rot(s+'Coat',-.15*compress,-.37*turn,k*.15*compress)
    bpy.context.view_layer.update()
    leg('Left',foot_target('Left',-.165,-.14,0,0,.15),0,.15); leg('Right',foot_target('Right',.165,.19,0,0,-.15),0,-.15)
def arm_to_hand(side, target):
    upper,lower,hand=[pb[side+n] for n in ('Arm','ForeArm','Hand')]
    shoulder=upper.head.copy()
    d=Vector(target)-shoulder
    a=(lower.bone.head_local-upper.bone.head_local).length
    b=(hand.bone.head_local-lower.bone.head_local).length
    u=d.normalized();length=max(.17,min(a+b-.003,d.length))
    elbow_dir=Vector((.62 if side=='Right' else -.62,-.22,-1))
    pole=(elbow_dir-u*elbow_dir.dot(u)).normalized()
    along=(a*a-b*b+length*length)/(2*length)
    joint=shoulder+u*along+pole*math.sqrt(max(0,a*a-along*along))
    aim(upper,joint-shoulder)
    aim(lower,shoulder+u*length-lower.head)

def polearm(t,sweeping=False):
    hand_y,angle,drive=keyed(([
      (0,(.020,-.09,0)),(.18,(-.102,-.65,.10)),(.37,(.044,-.74,.22)),
      (.60,(.168,.62,.86)),(.77,(.127,.48,.46)),(1,(.020,-.09,0))]
      if sweeping else [
      (0,(.020,-.09,0)),(.17,(-.117,-.10,.07)),(.35,(-.062,-.12,.17)),
      (.51,(.207,-.115,1)),(.63,(.183,-.076,.86)),(.81,(.066,-.066,.28)),(1,(.020,-.09,0))]),t)
    turn=angle*.28
    offset('Hips',.013*angle,.078*drive,-.058-.07*drive)
    rot('Hips',-.08-.11*drive,turn*.45,.018*angle)
    rot('Waist',-.019-.063*drive,turn*.45,-.024*angle)
    rot('Chest',-.042-.07*drive,turn*.55,-.046*angle)
    rot('Head',.087+.082*drive,-turn*.80,.018*angle)
    for side,sign in [('Left',-1),('Right',1)]:
        rot(side+'Coat',-.14*drive,sign*.11*angle,sign*.067*drive)
    bpy.context.view_layer.update()
    leg('Left',foot_target('Left',-.135,.168,0,0,.09),0,.09)
    leg('Right',foot_target('Right',.144,-.134,0,0,-.11),0,-.11)
    shaft=Vector((math.sin(angle),math.cos(angle),.16-.085*drive)).normalized()
    target=Vector((.111+.020*angle,hand_y,1.216+.07*drive))
    arm_to_hand('Right',target)
    hand=pb['RightHand'];rest=hand.bone.matrix_local.to_quaternion()
    socket0=Vector((0,math.sin(.78),math.cos(.78)))
    parent_rest=hand.parent.bone.matrix_local.to_quaternion()
    base=hand.parent.matrix.to_quaternion()@parent_rest.inverted()@rest
    hand.rotation_quaternion=base.inverted()@(socket0.rotation_difference(shaft)@rest)
    bpy.context.view_layer.update()
    arm_to_hand('Left',hand.head+.278*shaft)
    rot('LeftHand',-.31,.26*angle,.18)

blade_ready=(.294,.158,1.296,.29,.16,0)
sabre_strokes={
  1:[(0,blade_ready),(.20,(.397,-.074,1.422,1.04,.50,-.50)),
     (.41,(.280,.305,1.350,.39,.14,.15)),(.57,(.050,.328,1.147,-.92,-.28,.82)),
     (.75,(.073,.230,1.122,-.60,-.14,.47)),(1,blade_ready)],
  2:[(0,blade_ready),(.22,(.060,.148,1.131,-.87,-.16,.42)),
     (.43,(.211,.321,1.319,-.35,.19,.13)),(.59,(.381,.248,1.506,.93,.36,-.71)),
     (.75,(.349,.165,1.448,.70,.24,-.54)),(1,blade_ready)],
  3:[(0,blade_ready),(.28,(.391,-.030,1.716,.81,1.15,-.65)),
     (.42,(.365,.097,1.742,.48,1.02,-.25)),(.58,(.147,.373,1.155,-.67,-.32,.95)),
     (.76,(.095,.271,1.117,-.48,-.24,.53)),(1,blade_ready)]
}
def sabre_cut(t,index):
    x,y,z,sweep,pitch,twist=keyed(sabre_strokes[index],t)
    heavy=index==3
    swing=math.sin(math.pi*t)
    weight=swing*(.076 if heavy else .048)
    offset('Hips',.036*twist,weight,-.046-(.089 if heavy else .057)*swing)
    rot('Hips',-.062-.11*swing,twist*.37,.060*twist)
    rot('Waist',-.093*swing,twist*.43,-.058*twist)
    rot('Chest',-.115*swing,twist*.55,-.09*twist)
    rot('Neck',.04*swing,-.37*twist)
    rot('Head',.055+.075*swing,-.48*twist,.014)
    rot('LeftClavicle',-.02,.11*twist,.055)
    rot('LeftArm',-.27-.17*swing,-.53*twist,.38+.17*swing)
    rot('LeftForeArm',-.54-.12*swing)
    rot('LeftHand',-.082,.14*twist)
    for side,sign in [('Left',-1),('Right',1)]:
        rot(side+'Coat',-.14*swing,-.18*twist,sign*.105*swing)
    bpy.context.view_layer.update()
    leg('Left',foot_target('Left',-.136,.103,0,0,.095),0,.095)
    forward=smooth((t-.22)/.27)*(1-smooth((t-.70)/.30))
    lift=.044*math.sin(math.pi*sat((t-.18)/.31))
    pitch_toe=-.08*swing if heavy else -.033*swing
    leg('Right',foot_target('Right',.145,-.08+(.230 if heavy else .130)*forward,lift,pitch_toe,-.105),pitch_toe,-.105)
    arm_to_hand('Right',(x,y,z))
    blade=Vector((math.sin(sweep)*math.cos(pitch),math.cos(sweep)*math.cos(pitch),math.sin(pitch)))
    hand=pb['RightHand'];rest=hand.bone.matrix_local.to_quaternion()
    socket0=Vector((0,math.sin(1.45),math.cos(1.45)))
    parent_rest=hand.parent.bone.matrix_local.to_quaternion()
    base=hand.parent.matrix.to_quaternion()@parent_rest.inverted()@rest
    hand.rotation_quaternion=base.inverted()@(socket0.rotation_difference(blade)@rest)

def quiet(t,mode):
    w=math.sin(math.tau*t)
    weight=.012*w
    if mode=='Meditate':
        offset('Hips',0,0,-.34)
        rot('Chest',.04*w)
        for s,k in [('Right',1),('Left',-1)]:
            rot(s+'Leg',-.84,0,-.52*k);rot(s+'Shin',1.35,0,.21*k)
            rot(s+'Arm',-.19,0,-.13*k);rot(s+'ForeArm',-.68)
            rot(s+'Coat',-.21,0,-.25*k)
        return
    guard=mode=='Guard'
    ready=mode in ('Ready','Guard')
    offset('Hips',weight,0,-(.085 if guard else .038)+.008*w)
    rot('Waist',-.038*w,.032*w)
    rot('Chest',-.032-.023*w,.04*w,-.02*w)
    rot('Neck',.03*w,-.02*w)
    rot('Head',.02+.013*w,-.017*w)
    rot('LeftArm',-.08 if not guard else -.41,0,.17)
    rot('LeftForeArm',-.22 if not guard else -.66)
    rot('RightArm',(-.87 if guard else -.59) if ready else -.08,-.20 if ready else 0,-.19)
    rot('RightForeArm',(-.76 if guard else -.38) if ready else -.21,0,-.09 if ready else 0)
    rot('RightHand',-.10 if ready else 0)
    rot('RightCoat',.025*w);rot('LeftCoat',-.026*w)
    bpy.context.view_layer.update()
    leg('Right',foot_target('Right',.124,.12 if ready else .025,0,0,-.10),0,-.10)
    leg('Left',foot_target('Left',-.124,-.11 if ready else -.035,0,0,.10),0,.10)

scenes=[]
def bake(name,n,fn):
    action=bpy.data.actions.new(name)
    arm.animation_data.action=action
    last={}
    for f in range(n+1):
        scene.frame_set(f+1)
        for b in pb: b.location=(0,0,0);b.rotation_quaternion=(1,0,0,0);b.scale=(1,1,1)
        fn(f/n)
        for b in pb:
            q=b.rotation_quaternion
            if b.name in last and q.dot(last[b.name])<0: b.rotation_quaternion=-q
            last[b.name]=b.rotation_quaternion.copy()
            b.keyframe_insert('rotation_quaternion',frame=f+1,group=b.name)
            if b.name=='Hips': b.keyframe_insert('location',frame=f+1,group=b.name)
    for curve in action.fcurves:
        for key in curve.keyframe_points: key.interpolation='LINEAR'
    arm.animation_data.action=None
    tr=arm.animation_data.nla_tracks.new();tr.name=name; tr.strips.new(name,1,action);tr.mute=True
    scenes.append((name,tr,n))
    print('Baked',name,n+1,'frames',flush=True)
arm.animation_data_create()
for name,n in [('Idle',75),('Ready',66),('Guard',57),('Meditate',85)]:
    bake(name,n,lambda t,name=name:quiet(t,name))
for name,n,fn in [('Walk',32,walk),('Run',21,lambda t:move(t,True)),
                   ('StrafeLeft',21,lambda t:scuffle(t,-1)),('StrafeRight',21,lambda t:scuffle(t,1)),('Retreat',24,lambda t:scuffle(t,0)),('Jump',24,air),('Land',9,land),('Dodge',15,lambda t:air(t,True)),
                   ('DodgeLeft',13,lambda t:side_evade(t,-1)),('DodgeRight',13,lambda t:side_evade(t,1)),
                   ('Sword1',17,lambda t:fight(t,1)),('Sword2',17,lambda t:fight(t,2)),('Sword3',23,lambda t:fight(t,3)),
                   ('Attack',17,lambda t:fight(t,1)),('Heavy',24,lambda t:fight(t,3)),
                   ('Spear',18,polearm),('SpearSweep',23,lambda t:polearm(t,True)),
                   ('Sabre1',17,lambda t:sabre_cut(t,1)),('Sabre2',18,lambda t:sabre_cut(t,2)),
                   ('SabreHeavy',24,lambda t:sabre_cut(t,3))]:
    bake(name,n,fn)
scene.frame_set(1)
activate(arm)
for o in (head,body,lining): o.select_set(True)
for _,tr,_ in scenes: tr.mute=False
bpy.ops.export_scene.gltf(filepath=str(out/'Yunlan_Blender_Motion.glb'),use_selection=True,export_format='GLB',
    export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
    export_all_influences=False,export_force_sampling=True,export_cameras=False,export_lights=False)
for name,tr,n in scenes: tr.mute=name!='Idle'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Yunlan_Blender_Motion.blend'),compress=True)
