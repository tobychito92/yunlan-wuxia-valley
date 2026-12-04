"""Measure the animated Blender contact geometry and genuine torso nod."""
import bpy,math,json
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
track=arm.animation_data.nla_tracks['TravelerCourtesy']
for row in arm.animation_data.nla_tracks: row.mute=row!=track
start,end=map(int,(track.strips[0].frame_start,track.strips[0].frame_end))
sides=[list(v.index for v in body.data.vertices if sign*v.co.x>.10 and v.co.z<.145) for sign in (-1,1)]
rows=[]
for f in range(start,end+1):
    scene.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();mesh_obj=body.evaluated_get(dg);mesh=mesh_obj.to_mesh()
    height=[min(mesh.vertices[i].co.z for i in marks) for marks in sides]
    mesh_obj.to_mesh_clear()
    pose=arm.evaluated_get(dg).pose.bones
    rows.append((height,pose['Chest'].matrix.to_quaternion().copy(),pose['Head'].head.copy()))
span=max(rows[0][1].rotation_difference(row[1]).angle for row in rows)
worst=max(abs(height) for row in rows for height in row[0])
cycle=rows[0][1].rotation_difference(rows[-1][1]).angle
head=max((row[2]-rows[0][2]).length for row in rows)
assert .17<span<.83 and head>.10 and worst<.020 and min(z for row in rows for z in row[0])>-.008 and cycle<.018,(span,head,worst,cycle)
print('PASS skinned feet remain on floor during actual Blender courtesy bow, with stable matched end',json.dumps({'chest_radians':span,'head_travel':head,'sole_error':worst,'cycle_radians':cycle}))
