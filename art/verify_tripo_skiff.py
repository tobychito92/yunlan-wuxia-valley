import bpy, statistics, math,json
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
ids={sign:[v.index for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.195] for sign in (-1,1)}
track=next(t for t in arm.animation_data.nla_tracks if t.name=='Skiff')
for tr in arm.animation_data.nla_tracks:tr.mute=tr!=track
start,end=map(int,(track.strips[0].frame_start,track.strips[0].frame_end))
soles=[];grips=[];trace=[];tips=[]
for n in range(start,end+1):
    scene.frame_set(n)
    a,b=(arm.pose.bones[x].head.copy() for x in ['LeftHand','RightHand'])
    if not math.isfinite((b-a).length):raise RuntimeError("non-finite grip")
    direction=(b-a).normalized()
    p=b+direction*2.42
    tips.append(p.z+1.218)
    grips.append((b-a).length)
    trace.append(b.y)
    ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=ev.to_mesh()
    soles.append([min(mesh.vertices[i].co.z for i in ids[sign]) for sign in (-1,1)])
    ev.to_mesh_clear()
stats={'grip': [min(grips),max(grips)],'tips': [min(tips),max(tips)],'wrists': [min(trace),max(trace)],
       'visible_sole': [min(min(row) for row in soles),max(max(row) for row in soles)]}
print(json.dumps(stats))
assert .24<min(grips)<=max(grips)<.59
assert max(trace)-min(trace)>.16
assert min(tips)<.53 and min(tips)>-.38 and max(tips)<1.60
assert -.025<stats['visible_sole'][0]<=stats['visible_sole'][1]<.045
assert abs(trace[0]-trace[-1])<.002 and abs(tips[0]-tips[-1])<.002
print('PASS two-hand grip, oar reaches water stage, skinned planted deck stance, closed animation loop')
