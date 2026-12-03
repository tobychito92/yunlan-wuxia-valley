"""Append a two-hand skiff rowing cycle to the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_skiff.py -- output_dir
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
def scull(t):
    wave=math.sin(math.tau*t);pull=(1-math.cos(math.tau*t))*.5;rock=math.sin(math.tau*(t-.1))
    offset('Hips',.027*rock,.014*wave,-.059-.014*pull)
    rot('Hips',-.04,.105*wave,.044*rock)
    rot('Waist',-.061,-.051*wave,-.038*rock)
    rot('Chest',-.077-.060*pull,.123*wave,-.044*rock)
    rot('Neck',.042+.029*pull,-.041*wave,.021*rock)
    rot('Head',.023,-.022*wave,.009*rock)
    rot('LeftClavicle',-.014,.028,.04)
    rot('RightClavicle',-.040,-.033,-.048)
    rot('LeftCoat',.016+.047*wave,-.021,.019)
    rot('RightCoat',.030-.061*wave,.018,-.024)
    bpy.context.view_layer.update()
    brace=.02*wave
    leg('Left',foot_target('Left',-.153,.085,0,0,.055),0,.055)
    leg('Right',foot_target('Right',.153,-.061,0,0,-.064),0,-.064)
    angle=math.tau*t
    upper_handle=(.045+.036*wave,.227-.152*pull,1.317+.045*wave)
    lower_handle=(.266+.032*wave,.088-.238*pull,.956+.054*rock)
    arm_to_hand('Left',upper_handle)
    arm_to_hand('Right',lower_handle)
    rot('LeftHand',-.133+.054*wave,.074,-.069)
    rot('RightHand',-.147-.063*wave,-.114,.042)
assert arm.animation_data.nla_tracks.get('Skiff') is None
bake('Skiff',36,scull)
assert len(arm.animation_data.nla_tracks)==29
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
