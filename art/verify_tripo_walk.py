"""Focused visual gait regression: compare the boot meshes, not just the ankle joints."""
import bpy, math, statistics, sys
from mathutils import Vector

def measure(file):
    bpy.ops.wm.open_mainfile(filepath=file)
    scene=bpy.context.scene
    arm=next(o for o in scene.objects if o.type=='ARMATURE')
    body=next(o for o in scene.objects if 'restored coat' in o.name)
    ids={side:[v.index for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.195]
        for side,sign in [('Left',-1),('Right',1)]}
    rows=[]
    for tr in arm.animation_data.nla_tracks: tr.mute=tr.name!='Walk'
    walk=next(tr for tr in arm.animation_data.nla_tracks if tr.name=='Walk')
    start,end=map(int,(walk.strips[0].frame_start,walk.strips[0].frame_end))
    for f in range(start,end+1):
        scene.frame_set(f)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=ev.to_mesh()
        left,right=([mesh.vertices[ix].co.copy() for ix in ids[s]] for s in ('Left','Right'))
        med=lambda vs,k: statistics.median(v[k] for v in vs)
        width=med(right,0)-med(left,0)
        step=med(right,1)-med(left,1)
        lz=min(v.z for v in left);rz=min(v.z for v in right)
        if abs(step)<.12:
            assert min(v.x for v in right)-max(v.x for v in left)>-.033,(f,'boot overlap')
        rows.append((width,step,lz,rz))
        ev.to_mesh_clear()
    return rows
prev,cur=map(measure,sys.argv[sys.argv.index('--')+1:])
width=lambda q:statistics.median([r[0] for r in q])
before,after=width(prev),width(cur)
print(f'Median visible boot spacing: {before:.3f} m -> {after:.3f} m')
assert after<before*.67 and .15<after<.28
assert min(r[0] for r in cur)>.145
assert min(r[1] for r in cur)<-.22 and max(r[1] for r in cur)>.22,'both strides must travel forward'
assert max(min(r[2],r[3]) for r in cur)<.045,'there must be a grounded boot throughout the walk'
assert min(min(r[2],r[3]) for r in cur)>-.022,'boots must not sink through ground'
assert all(abs(a-b)<.002 for a,b in zip(cur[0],cur[-1])),'walk loop must close'
print('PASS: visible boot width, non-crossing feet, alternating planted steps and seamless loop')
