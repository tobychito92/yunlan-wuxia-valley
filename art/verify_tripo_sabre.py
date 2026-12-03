"""Check that the baked fictional game saber clips have distinct safe silhouettes."""
import bpy
from math import sin, cos
from mathutils import Vector

scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
boot_ids=[v.index for v in body.data.vertices if abs(v.co.x)>.10 and v.co.z<.05]
rest_axis=Vector((0,sin(1.45),cos(1.45)))
rest_hand=rig.data.bones['RightHand'].matrix_local.to_quaternion()
sequences={}
for name in ('Sabre1','Sabre2','SabreHeavy'):
    track=rig.animation_data.nla_tracks.get(name)
    assert track,'Missing dedicated Blender action '+name
    for item in rig.animation_data.nla_tracks:item.mute=item.name!=name
    strip=track.strips[0]
    probes=[]
    for f in range(round(strip.frame_start),round(strip.frame_end)+1):
        scene.frame_set(f)
        hand=rig.pose.bones['RightHand'].head.copy()
        axis=rig.pose.bones['RightHand'].matrix.to_quaternion()@rest_hand.inverted()@rest_axis
        tip=hand+.79*axis
        ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=ev.to_mesh()
        try:
            sole=min(mesh.vertices[i].co.z for i in boot_ids)
            assert -.026<sole<.043,(name,f,sole)
        finally:
            ev.to_mesh_clear()
        assert tip.z>.72 and tip.y>-.29,(name,f,tip)
        probes.append(tip)
    assert max(p.x for p in probes)-min(p.x for p in probes)>.58,(name,probes)
    assert (probes[-1]-probes[0]).length<.025,(name,probes[0],probes[-1])
    sequences[name]=probes
    print('PASS',name,'plants a foot and swings a finite articulated blade arc')
assert max(v.z for v in sequences['SabreHeavy'])>max(v.z for v in sequences['Sabre1'])+.24
light1=sequences['Sabre1'];light2=sequences['Sabre2']
assert (light1[len(light1)//2]-light2[len(light2)//2]).length>.61,'second playable cut must be visibly different'
