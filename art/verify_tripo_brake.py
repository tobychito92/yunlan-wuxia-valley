"""Measure the exported Blender stop actions on actual boot sole vertices."""
import bpy, statistics, json
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
ids={sign:[v.index for v in body.data.vertices if sign*v.co.x>.12 and v.co.z<.195] for sign in (-1,1)}
tracks=arm.animation_data.nla_tracks
arm.animation_data.action=None
def check(name):
    tr=tracks[name]
    for t in tracks:t.mute=t!=tr
    start,end=map(int,(tr.strips[0].frame_start,tr.strips[0].frame_end))
    rows=[]
    for frame in range(start,end+1):
        scene.frame_set(frame)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=ev.to_mesh()
        soles={}
        for sign in (-1,1):
            points=[mesh.vertices[i].co for i in ids[sign]]
            soles[sign]=(statistics.median(p.x for p in points),statistics.median(p.y for p in points),min(p.z for p in points),min(p.x for p in points),max(p.x for p in points))
        ev.to_mesh_clear();rows.append(soles)
    return rows
idle=check('Idle')[0]
for name,lead in [('BrakeLeft',-1),('BrakeRight',1)]:
    rows=check(name)
    assert len(rows)==11
    planted=[min(row[1][2],row[-1][2]) for row in rows]
    width=[row[1][0]-row[-1][0] for row in rows]
    assert -.025<min(planted)<max(planted)<.033,planted
    assert .155<min(width)<=max(width)<.31,width
    assert rows[0][lead][1]-rows[0][-lead][1]>.26,rows[0]
    assert all(max(abs(rows[-1][k][i]-idle[k][i]) for i in range(3))<.004 for k in (-1,1))
    print('PASS',name,'skinned feet',json.dumps({'width':[min(width),max(width)],'support':[min(planted),max(planted)]}))
