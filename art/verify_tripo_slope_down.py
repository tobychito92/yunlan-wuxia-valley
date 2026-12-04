"""Compare visible skinned boot clearance relative to the real stair incline."""
import bpy,statistics,json,math
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
indices={side:[v.index for v in body.data.vertices if side*v.co.x>.12 and v.co.z<.145] for side in [-1,1]}
def grade(name):
    clip=arm.animation_data.nla_tracks[name]
    for tr in arm.animation_data.nla_tracks:tr.mute=tr!=clip
    a,b=map(int,(clip.strips[0].frame_start,clip.strips[0].frame_end))
    view=[]
    for f in range(a,b+1):
        scene.frame_set(f)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=ev.to_mesh()
        row=[]
        for side in [-1,1]:
            p=[mesh.vertices[i].co for i in indices[side]]
            row.append([statistics.median(x.x for x in p),statistics.median(x.y for x in p),min(x.z+.212*x.y for x in p)])
        view.append(row);ev.to_mesh_clear()
    low=[min(r[0][2],r[1][2]) for r in view]
    high=[max(r[0][2],r[1][2]) for r in view]
    gap=[r[1][0]-r[0][0] for r in view]
    off=max(abs(x-y) for a,b in zip(view[0],view[-1]) for x,y in zip(a,b))
    return {'minGap':min(gap),'maxGap':max(gap),'lowestPlaneResidual':min(low),
      'medianNearStanceResidual':statistics.median(low),'swingPlaneClearance':max(high),'frameSeamError':off}
a=grade('TravelJog');b=grade('SlopeDown')
assert b['lowestPlaneResidual']>a['lowestPlaneResidual']+.014,(a,b)
assert b['minGap']>.113 and b['maxGap']<.291,b
assert b['frameSeamError']<.004,b
assert b['swingPlaneClearance']>.083,b
print('PASS actual Blender skinned boots separate, loop connects and meet the descending plane',json.dumps({'TravelJog':a,'SlopeDown':b}))
