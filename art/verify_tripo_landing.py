"""Check the ground contact and recoil of the actual Blender landing rig."""
import bpy, statistics

scene = bpy.context.scene
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
body = next(o for o in scene.objects if 'restored coat' in o.name)
tracks = rig.animation_data.nla_tracks
assert tracks.get('Land'), 'Missing baked Blender Land action'
for track in tracks:
    track.mute = track.name != 'Land'
strip = tracks['Land'].strips[0]
boots = [[v.index for v in body.data.vertices if sign*v.co.x > .08 and v.co.z < .07]
         for sign in (-1, 1)]
heights = []
for f in range(round(strip.frame_start), round(strip.frame_end)+1):
    scene.frame_set(f)
    heights.append(rig.pose.bones['Hips'].head.z)
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = ev.to_mesh()
    try:
        left, right = [[mesh.vertices[i].co.copy() for i in group] for group in boots]
        soles = [min(p.z for p in side) for side in (left, right)]
        width = statistics.median(p.x for p in right) - statistics.median(p.x for p in left)
        assert .14 < width < .33, (f, width)
        assert all(-.028 < h < .055 for h in soles), (f, soles)
    finally:
        ev.to_mesh_clear()
assert heights[-1]-min(heights) > .072, heights
assert heights[-1]-heights[0] < .065, heights
print('PASS landing: both soles remain at the ground, stance stays narrow, knees compress and recover')
