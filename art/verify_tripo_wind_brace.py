"""Verify skinned coat dynamics rather than unweighted Blender bone motion."""
import bpy,statistics,json,math
scene=bpy.context.scene;arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
clothGroups=[g.index for g in body.vertex_groups if 'Coat' in g.name]
indices=[v.index for v in body.data.vertices if any(w.group in clothGroups and w.weight>.05 for w in v.groups) and .26<v.co.z<1.04]
feet={s:[v.index for v in body.data.vertices if s*v.co.x>.12 and v.co.z<.145] for s in [-1,1]}
assert clothGroups and len(indices)>40
def data(name):
    clip=arm.animation_data.nla_tracks[name]
    for tr in arm.animation_data.nla_tracks:tr.mute=tr!=clip
    start,end=map(int,(clip.strips[0].frame_start,clip.strips[0].frame_end))
    verts=[];gaps=[];lowest=[];ranges=[]
    for f in range(start,end+1):
        scene.frame_set(f)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=ev.to_mesh()
        samples=[mesh.vertices[i].co.copy() for i in indices]
        verts.append(samples)
        L,R=[[mesh.vertices[i].co.copy() for i in feet[k]] for k in (-1,1)]
        gaps.append(statistics.median(v.x for v in R)-statistics.median(v.x for v in L))
        lowest.append(min(v.z for v in L+R))
        ev.to_mesh_clear()
    motion=[max((v-w).length for v,w in zip(s,verts[0])) for s in verts]
    return {'maxCoatTravel':max(motion),'cycleError':motion[-1], 'lowest':min(lowest),'peakContact':max(lowest),'minGap':min(gaps),'maxGap':max(gaps)}
old=data('Idle');new=data('WindBrace')
assert .025<new['maxCoatTravel']<.41 and new['maxCoatTravel']>old['maxCoatTravel']+.013,(old,new)
assert new['cycleError']<.013 and new['lowest']>-.065 and new['peakContact']<.052 and new['minGap']>.155,new
print('PASS real Blender weighted coat moves in the gust while boots stay planted and the loop matches',json.dumps({'idle':old,'wind':new}))
