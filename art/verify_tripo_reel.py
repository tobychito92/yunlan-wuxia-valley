"""Prove the actual baked hand path, closed take-up loop and static support clips."""
import bpy, math
from mathutils import Vector
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
reel=arm.animation_data.nla_tracks.get('FishingReel')
assert reel is not None and len(arm.animation_data.nla_tracks)==31
for track in arm.animation_data.nla_tracks: track.mute=track!=reel
start,end=map(int,(reel.strips[0].frame_start,reel.strips[0].frame_end))
hands=[]
for f in range(start,end+1):
    scene.frame_set(f)
    pair=[(arm.matrix_world@arm.pose.bones[name+'Hand'].head).copy() for name in ('Left','Right')]
    assert all(.22<q.y<.45 and 1.11<q.z<1.39 for q in pair),(f,pair)
    assert .11<(pair[1]-pair[0]).length<.27,(f,pair)
    hands.append(pair)
sweep=[max((p[i]-hands[0][i]).length for p in hands) for i in (0,1)]
assert .012<sweep[0]<.051
assert .072<sweep[1]<.16
assert all((a-b).length<.002 for a,b in zip(hands[0],hands[-1]))
print('PASS Blender FishingReel brace/sweep',len(hands),[round(s,4) for s in sweep],flush=True)
