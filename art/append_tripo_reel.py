"""Append the two-arm wooden line reel to the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_reel.py -- output_dir
"""
import bpy, sys, math
from pathlib import Path
from mathutils import Vector, Quaternion

out=Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
scene.render.fps=30
arm=next(o for o in scene.objects if o.type=='ARMATURE')
body=next(o for o in scene.objects if 'restored coat' in o.name)
pb=arm.pose.bones
arm.animation_data.action=None
arm.data.pose_position='POSE'
for track in arm.animation_data.nla_tracks: track.mute=True
scene.frame_set(1)
for b in pb: b.rotation_mode='QUATERNION'
def smooth(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)

# Keep the same basis, contact sole points and leg solve used by the existing clips.
source=Path(__file__).with_name('rebuild_tripo_traveler.py').read_text()
kinematics=source[source.index('axes={'):source.index('def walk(')]
quiet=source[source.index('def quiet('):source.index('scenes=[]')]
baker=source[source.index('scenes=[]'):source.index('arm.animation_data_create()',source.index('scenes=[]'))]
exec(kinematics,globals())
exec(quiet,globals())
exec(baker,globals())

arm_solve=source[source.index('def arm_to_hand('):source.index('def polearm(')]
exec(arm_solve,globals())
def fishing_reel(t):
    spin=math.tau*t
    # A planted left wrist carries the wooden spindle; the right follows its handle.
    rot('LeftClavicle',-.035,.047,.038)
    rot('RightClavicle',-.032,-.044,-.041)
    rot('Head',.102+.025*math.sin(spin),.02,-.025)
    bpy.context.view_layer.update()
    arm_to_hand('Left',(-.146+.012*math.sin(spin),.319+.012*math.cos(spin),1.249))
    arm_to_hand('Right',(.036+.036*math.cos(spin),.337+.035*math.sin(spin),1.261-.048*math.sin(spin)))
    rot('LeftHand',-.064,-.071,.164)
    rot('RightHand',-.121+.15*math.sin(spin),.13*math.cos(spin),-.097)

assert arm.animation_data.nla_tracks.get('FishingReel') is None
bake('FishingReel',24,fishing_reel)
assert len(arm.animation_data.nla_tracks)==31
for obj in scene.objects: obj.select_set(obj==arm or obj.type=='MESH')
bpy.context.view_layer.objects.active=arm
scene.frame_set(1)
for tr in arm.animation_data.nla_tracks: tr.mute=False
bpy.ops.export_scene.gltf(filepath=str(out/'Yunlan_Blender_Motion.glb'),use_selection=True,export_format='GLB',
    export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
    export_all_influences=False,export_force_sampling=True,export_cameras=False,export_lights=False)
for tr in arm.animation_data.nla_tracks: tr.mute=tr.name!='Idle'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Yunlan_Blender_Motion.blend'),compress=True)
