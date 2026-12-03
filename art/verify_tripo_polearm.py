"""Check both hand attachments and ground contact during actual Blender polearm actions."""
import bpy
from math import sin, cos
from mathutils import Vector

scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
boot_ids=[v.index for v in body.data.vertices if abs(v.co.x)>.10 and v.co.z<.05]
rest_shaft=Vector((0,sin(.78),cos(.78)))
rest_hand=rig.data.bones['RightHand'].matrix_local.to_quaternion()

for name in ('Spear','SpearSweep'):
    track=rig.animation_data.nla_tracks.get(name)
    assert track, 'Missing Blender action '+name
    for item in rig.animation_data.nla_tracks:
        item.mute=item.name!=name
    strip=track.strips[0]
    tips, wrists=[],[]
    for f in range(round(strip.frame_start),round(strip.frame_end)+1):
        scene.frame_set(f)
        left=rig.pose.bones['LeftHand'].head.copy()
        right=rig.pose.bones['RightHand'].head.copy()
        shaft=rig.pose.bones['RightHand'].matrix.to_quaternion()@rest_hand.inverted()@rest_shaft
        diff=left-right
        station=diff.dot(shaft)
        assert .16 < station < .43 and (diff-station*shaft).length < .074,(name,f,station, (diff-station*shaft).length)
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=ev.to_mesh()
        try:
            sole=min(mesh.vertices[i].co.z for i in boot_ids)
            assert -.027 < sole < .035,(name,f,sole)
        finally:
            ev.to_mesh_clear()
        tips.append(right+1.54*shaft);wrists.append(right)
    assert (wrists[-1]-wrists[0]).length < .012,(name,wrists[-1],wrists[0])
    if name=='Spear':
        assert max(w.y for w in wrists)-min(w.y for w in wrists) > .29,wrists
        assert max(w.y for w in tips) > 1.58,tips
    else:
        assert max(t.x for t in tips)-min(t.x for t in tips)>.96,tips
    print('PASS',name,'has a locked off-hand grip, grounded boot, distinct follow-through and recovered pose')
