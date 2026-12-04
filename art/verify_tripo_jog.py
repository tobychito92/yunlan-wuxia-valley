"""Measure the actual visible boot soles on the two Blender cycles."""
import bpy,statistics,json,math
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
ids={side:[v.index for v in body.data.vertices if side*v.co.x>.12 and v.co.z<.16] for side in (-1,1)}
def measure(name):
    track=next(t for t in arm.animation_data.nla_tracks if t.name==name)
    for tr in arm.animation_data.nla_tracks: tr.mute=tr!=track
    a,b=map(int,(track.strips[0].frame_start,track.strips[0].frame_end))
    poses=[]
    for f in range(a,b+1):
        scene.frame_set(f)
        live=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=live.to_mesh()
        row={}
        for si in (-1,1):
            p=[mesh.vertices[i].co.copy() for i in ids[si]]
            row[si]=[statistics.median(v.x for v in p),statistics.median(v.y for v in p),min(v.z for v in p),min(v.x for v in p),max(v.x for v in p)]
        poses.append(row)
        live.to_mesh_clear()
    widths=[r[1][0]-r[-1][0] for r in poses]
    soles=[min(r[1][2],r[-1][2]) for r in poses]
    clear=max(max(r[1][2],r[-1][2]) for r in poses)
    front=max(abs(r[1][1]-r[-1][1]) for r in poses)
    eps=max(abs(x-y) for side in (-1,1) for x,y in zip(poses[0][side],poses[-1][side]))
    contact=[]
    for f,(u,v) in enumerate(zip(poses,poses[1:])):
        for side in (1,-1):
            phase=(f/(b-a)+(0 if side==1 else .5))%1
            if .14<phase<.447 and max(u[side][2],v[side][2])<.032:
                contact.append((u[side][1]-v[side][1])*scene.render.fps)
    assert min(widths)>.124 and max(widths)<.29,(name,widths)
    assert all(r[1][3]-r[-1][4]>-.037 for r in poses if abs(r[1][1]-r[-1][1])<.114),name
    assert -.038<min(soles)<=max(soles)<.055,(name,soles)
    assert eps<.003,(name,eps)
    assert len(contact)>=7,(name,contact)
    return {'width':min(widths),'max_width':max(widths),'sole_range':[min(soles),max(soles)],'stride_span':front,'swing_clearance':clear,
            'contact_mesh_speed':statistics.median(contact),'cycle_frames':b-a}
walk=measure('Walk');jog=measure('TravelJog')
assert jog['contact_mesh_speed']>1.37*walk['contact_mesh_speed']
assert .43<jog['stride_span']<.69
assert .116<jog['swing_clearance']<.20
assert jog['cycle_frames']==24
print('PASS Blender skinned boot contacts, separate knees and feet, loop seam, and higher plausible ground-contact sweep',json.dumps({'Walk':walk,'TravelJog':jog}))
