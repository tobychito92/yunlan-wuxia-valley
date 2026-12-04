"""Bake one weight-controlled wind brace and loose coat cycle on the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_wind_brace.py -- output_dir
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
exec(baker.replace("if b.name=='Hips':","if b.name in ('Hips','LeftCoat','RightCoat'):"),globals())


# A poised traveler's body balances against the gust, while both coat panels
# flutter at different phase offsets. Feet keep their existing contact solve.
def brace(t):
    w=math.sin(math.tau*t);q=math.cos(math.tau*t)
    pulse=.52+.31*w+.14*math.sin(math.tau*(2*t-.13))
    offset('Hips',.012*w,.018+.011*pulse,-.024-.013*pulse)
    rot('Hips',-.037-.013*pulse,.021*w,.021*q)
    rot('Waist',-.047-.036*pulse,-.016*w,-.012*q)
    rot('Chest',-.041-.038*pulse,-.027*w,-.014*q)
    rot('Neck',.041+.038*pulse,.018*w,.013*q)
    rot('Head',.034+.015*pulse,.021*w,.008*q)
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.18)]:
        gust=math.sin(math.tau*(2*phase+.12))
        wave=.5+.5*math.sin(math.tau*phase)
        rot(side+'Clavicle',-.018*wave,sign*.014,sign*.028)
        rot(side+'Arm',-.09-.085*wave,sign*.021,-sign*(.14+.045*pulse))
        rot(side+'ForeArm',-.24-.105*wave,0,sign*.042)
        rot(side+'Hand',.018*gust,sign*.019,0)
        rot(side+'Coat',-.13-.206*wave-.175*gust,.090*gust,-sign*(.081+.108*wave))
        offset(side+'Coat',sign*(.026+.046*wave),.046+.128*wave+.043*gust,.014*gust)
    bpy.context.view_layer.update()
    for side,sign in [('Right',1),('Left',-1)]:
        y=.049*sign
        leg(side,foot_target(side,sign*.102,y,0,.006,sign*.043),.006,sign*.043)

assert arm.animation_data.nla_tracks.get('WindBrace') is None
bake('WindBrace',46,brace)
assert len(arm.animation_data.nla_tracks)==42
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
