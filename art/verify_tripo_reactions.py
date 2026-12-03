"""Verify native Blender reactions, boot support, silhouette bounds and preserved actions."""
import bpy, math, statistics

scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
tracks=rig.animation_data.nla_tracks
assert len(tracks)==27
for n in ['Idle','Walk','Run','Jump','Land','Sword1','SabreHeavy','SpearSweep','GuardCatch','ParryCatch','HitReact']:
    assert tracks.get(n),n
boots=[[v.index for v in body.data.vertices if sign*v.co.x>.08 and v.co.z<.07] for sign in (-1,1)]
measures={}
for name in ('GuardCatch','ParryCatch','HitReact'):
    for track in tracks:track.mute=track.name!=name
    strip=tracks[name].strips[0]
    samples=[]
    deck=[]
    axes=[]
    for f in range(round(strip.frame_start),round(strip.frame_end)+1):
        scene.frame_set(f)
        torso=rig.pose.bones['Chest'].matrix.to_quaternion().copy()
        palm=rig.pose.bones['RightHand'].head.copy()
        samples.append((torso,palm))
        evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=evaluated.to_mesh()
        try:
            left,right=[[mesh.vertices[i].co.copy() for i in group] for group in boots]
            soles=[min(p.z for p in q) for q in (left,right)]
            width=statistics.median(p.x for p in right)-statistics.median(p.x for p in left)
            assert .13<width<.33,(name,f,width)
            assert all(-.028<h<.060 for h in soles),(name,f,soles)
            deck+=soles
        finally:evaluated.to_mesh_clear()
    angles=[samples[0][0].rotation_difference(q).angle for q,_ in samples]
    travel=[(samples[0][1]-p).length for _,p in samples]
    assert .10<max(angles)<.82 and .042<max(travel)<.53,(name,max(angles),max(travel))
    assert angles[-1]<.09 and travel[-1]<.042,(name,angles[-1],travel[-1])
    measures[name]={'chest_degrees':round(math.degrees(max(angles)),2),'wrist_travel':round(max(travel),4),
        'sole_range':[round(min(deck),4),round(max(deck),4)]}
assert len({round(m['chest_degrees'],1) for m in measures.values()})==3,measures
print('PASS Blender baked reactions remain planted, distinct, and return to their source posture',measures)
