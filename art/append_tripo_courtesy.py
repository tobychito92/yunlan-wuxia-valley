"""Bake one weight-controlled courteous nod on the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_courtesy.py -- output_dir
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


# A quiet nod over a finished craft: the chest dips and the shoulders relax
# together, while the head lifts back to eye contact before the root rises.
def courtesy(t):
    down=smooth(t/.24)*(1-smooth((t-.53)/.40))
    small=math.sin(t*math.pi)**2
    look=smooth((t-.35)/.22)*(1-smooth((t-.63)/.34)) if t>.35 else 0.
    offset('Hips',.007*small,-.019*down,-.020*down)
    rot('Hips',.048*down,0,.012*small)
    rot('Waist',.137*down,.016*down,.013*small)
    rot('Chest',.147*down,-.025*small,0)
    rot('Neck',.085*down-.077*look,0,.022*small)
    rot('Head',.105*down-.084*look,.016*small,0)
    for side,sign in [('Right',1),('Left',-1)]:
        rot(side+'Clavicle',.055*down,sign*.015*down,sign*.026*small)
        rot(side+'Arm',-.153*down,sign*.039*down,-sign*(.061+.071*down))
        rot(side+'ForeArm',-.185*down,sign*.041*down,sign*.061*down)
        rot(side+'Hand',.097*down,sign*.038*small,-sign*.039*small)
        rot(side+'Coat',-.042*down,sign*.022*small,sign*.054*down)
        offset(side+'Coat',sign*.017*down,.019*small,.022*down)
    bpy.context.view_layer.update()
    for side,sign in [('Right',1),('Left',-1)]:
        x=.112*sign;y=.037*sign
        leg(side,foot_target(side,x,y,0,.006,sign*.041),.006,sign*.041)

assert arm.animation_data.nla_tracks.get('TravelerCourtesy') is None
bake('TravelerCourtesy',34,courtesy)
assert len(arm.animation_data.nla_tracks)==43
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
