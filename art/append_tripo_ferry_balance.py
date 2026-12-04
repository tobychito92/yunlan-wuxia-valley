"""Bake a planted passenger balance loop on the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_ferry_balance.py -- output_dir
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
source=(Path.cwd()/'art'/'rebuild_tripo_traveler.py').read_text()
kinematics=source[source.index('axes={'):source.index('def walk(')]
quiet=source[source.index('def quiet('):source.index('scenes=[]')]
baker=source[source.index('scenes=[]'):source.index('arm.animation_data_create()',source.index('scenes=[]'))]
exec(kinematics,globals())
exec(quiet,globals())
exec(baker,globals())


# Weighted hip sway against a small pitch/roll; feet remain planted on the deck.
def deck_balance(t):
    w=math.sin(math.tau*t)
    q=math.cos(math.tau*t)
    sway=.041*w
    offset('Hips',sway,.015*q,-.071+.011*q-.007*w*w)
    rot('Hips',.033*q,.049*w,-.047*w)
    rot('Waist',-.047*q,-.059*w,.037*w)
    rot('Chest',-.030-.035*q,.066*w,.059*w)
    rot('Neck',.022+.019*q,-.037*w,-.026*w)
    rot('Head',.012+.019*q,-.026*w,-.019*w)
    for side,sign in [('Right',1),('Left',-1)]:
        k=sign*w
        rot(side+'Clavicle',-.03*q,sign*.017,sign*(.037+.016*k))
        rot(side+'Arm',-.102-.071*q,sign*.022,-sign*(.245+.100*k))
        rot(side+'ForeArm',-.27+.083*k,sign*.023,sign*.067)
        rot(side+'Hand',.046*q,sign*.042,-sign*.028)
        rot(side+'Coat',.034*q-.018,.024*w,-sign*.045+.052*w)
    bpy.context.view_layer.update()
    leg('Right',foot_target('Right',.137,.073,.012,0,-.083),0,-.083)
    leg('Left',foot_target('Left',-.136,-.064,.012,0,.060),0,.060)

assert arm.animation_data.nla_tracks.get('BoatBalance') is None
bake('BoatBalance',75,deck_balance)
assert len(arm.animation_data.nla_tracks)==38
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
