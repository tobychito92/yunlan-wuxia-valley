"""Check locked-on sidesteps/retreat: ordered soles, one supported foot and loop continuity."""
import bpy,statistics
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
ids={side:[v.index for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.1]
    for side,sign in [('Left',-1),('Right',1)]}
for name in ('StrafeLeft','StrafeRight','Retreat'):
    for track in arm.animation_data.nla_tracks: track.mute=track.name!=name
    active=next(t for t in arm.animation_data.nla_tracks if t.name==name)
    clip=active.strips[0]
    states=[]
    for fr in range(round(clip.frame_start),round(clip.frame_end)+1):
        scene.frame_set(fr)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m=ev.to_mesh()
        left,right=([m.vertices[i].co.copy() for i in ids[side]] for side in ('Left','Right'))
        width=statistics.median(v.x for v in right)-statistics.median(v.x for v in left)
        sole=min(min(v.z for v in left),min(v.z for v in right))
        assert .131<width<.52,(name,fr,width)
        assert -.026<sole<.045,(name,fr,sole)
        states.append([width,sole,*(v for side in ('Right','Left') for v in arm.pose.bones[side+'Foot'].head)])
        ev.to_mesh_clear()
    assert max(abs(a-b) for a,b in zip(states[0],states[-1]))<.002,(name,'loop not closed')
    print('PASS',name,len(states),'frames; feet do not cross, one sole grounded, no discontinuity')
