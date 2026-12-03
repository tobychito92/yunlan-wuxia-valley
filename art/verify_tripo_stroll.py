"""Measure on actual skinned boot sole vertices, including stationary-world drift."""
import bpy, math, statistics, json, sys
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
ids={sign:[v.index for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.195] for sign in (-1,1)}
track=next(t for t in arm.animation_data.nla_tracks if t.name=='Stroll')
for tr in arm.animation_data.nla_tracks: tr.mute=tr!=track
start,end=map(int,(track.strips[0].frame_start,track.strips[0].frame_end))
rows=[]
for frame in range(start,end+1):
    scene.frame_set(frame)
    ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=ev.to_mesh()
    soles={}
    for sign in (-1,1):
        coords=[mesh.vertices[i].co.copy() for i in ids[sign]]
        soles[sign]=(statistics.median(v.x for v in coords),statistics.median(v.y for v in coords),min(v.z for v in coords),min(v.x for v in coords),max(v.x for v in coords))
    ev.to_mesh_clear()
    rows.append(soles)
grounded=[min(row[-1][2],row[1][2]) for row in rows]
assert -.018<min(grounded)<max(grounded)<.043,(min(grounded),max(grounded))
width=[row[1][0]-row[-1][0] for row in rows]
assert .145<min(width)<=max(width)<.27,(min(width),max(width))
assert all(row[1][3]-row[-1][4]>-.036 for row in rows if abs(row[1][1]-row[-1][1])<.11)
assert all(abs(a-b)<.002 for k in (-1,1) for a,b in zip(rows[0][k],rows[-1][k]))
speeds=[]
for i,(a,b) in enumerate(zip(rows,rows[1:])):
    for s in (-1,1):
        phase=(i/(end-start)+(0 if s>0 else .5))%1
        if .16<phase<.48 and a[s][2]<.019 and b[s][2]<.019:
            speeds.append((a[s][1]-b[s][1])*scene.render.fps)
    assert abs(a[1][0]-b[1][0])<.045
assert len(speeds)>10
v=statistics.median(speeds)
assert .62<v<.88,v
drift=statistics.median(abs(speed-v) for speed in speeds)
assert drift<.12,drift
print('PASS calibrated visible slow walk',json.dumps({'sole_range': [min(grounded),max(grounded)],'median_width':statistics.median(width),'natural_world_speed_before_render_scale':v,'median_plant_speed_error':drift,'samples':len(speeds)}))
