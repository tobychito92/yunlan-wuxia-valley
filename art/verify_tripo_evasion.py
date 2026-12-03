"""Confirm mirrored hip movement and a planted foot for the actual side-evade asset."""
import bpy, statistics
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
source={s:[v.index for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.10]
        for s,sign in [('Left',-1),('Right',1)]}
for side,sign in [('Left',-1),('Right',1)]:
    name='Dodge'+side
    for track in rig.animation_data.nla_tracks: track.mute=track.name!=name
    track=next(t for t in rig.animation_data.nla_tracks if t.name==name)
    strip=track.strips[0]
    travel=[]
    for f in range(round(strip.frame_start),round(strip.frame_end)+1):
        scene.frame_set(f)
        travel.append(rig.pose.bones['Hips'].head.x*sign)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=ev.to_mesh()
        l,r=([mesh.vertices[i].co.copy() for i in source[s]] for s in ('Left','Right'))
        width=statistics.median(v.x for v in r)-statistics.median(v.x for v in l)
        sole=min(min(v.z for v in l),min(v.z for v in r))
        assert width>.139 and -.024<sole<.047,(name,f,width,sole)
        ev.to_mesh_clear()
    assert max(travel)>.081,(name,travel)
    assert travel[-1]<.01,(name,travel[-1])
    print('PASS',name,'plants one foot, pushes in the intended direction and returns toward neutral')
