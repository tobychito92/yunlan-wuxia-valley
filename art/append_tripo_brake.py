"""Append short grounded braking transitions to the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_brake.py -- output_dir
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


def brake(t,lead):
    impact=math.sin(math.pi*min(1,t/.68)) if t<.68 else 0
    tuck=math.sin(math.pi*min(1,max(0,(t-.13)/.64)))**1.6
    if t>=1:
        quiet(0,'Idle')
        return
    offset('Hips',lead*.034*impact,.035*impact,-.038-.045*impact)
    rot('Hips',-.058*impact,.038*lead*impact,-.025*lead*impact)
    rot('Waist',-.025*impact,-.055*lead*impact,.031*lead*impact)
    rot('Chest',-.093*impact,.084*lead*impact,.022*lead*impact)
    rot('Neck',.035*impact,-.045*lead*impact)
    rot('Head',.018,-.020*lead*impact)
    for side,sign in [('Right',1),('Left',-1)]:
        forward=sign==lead
        rot(side+'Arm',-.08+(-.09 if forward else .10)*impact,0,sign*(-.18-.036*impact))
        rot(side+'ForeArm',-.216-.089*impact)
        rot(side+'Coat',-.085*impact,.018*lead*impact,-.044*sign*impact)
    bpy.context.view_layer.update()
    for side,sign in [('Right',1),('Left',-1)]:
        forward=sign==lead
        settled=.025 if sign>0 else -.035
        pos=mix(.215 if forward else -.205,settled,smooth(t))
        lift=.028*tuck if not forward else 0
        pitch=-.078*tuck if not forward else .063*impact*(1-t)
        width=mix(.102,.124,smooth(t))
        yaw=mix(-sign*.057,-sign*.10,smooth(t))
        leg(side,foot_target(side,sign*width,pos,lift,pitch,yaw),pitch,yaw)

for name,lead in [('BrakeLeft',-1),('BrakeRight',1)]:
    assert arm.animation_data.nla_tracks.get(name) is None
    bake(name,10,lambda t,lead=lead:brake(t,lead))
assert len(arm.animation_data.nla_tracks)==33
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
