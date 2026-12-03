"""Append purely presentation-only reactions to the approved, existing Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_reactions.py -- output_dir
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
source=(Path(__file__).with_name('rebuild_tripo_traveler.py')).read_text()
kinematics=source[source.index('axes={'):source.index('def walk(')]
quiet=source[source.index('def quiet('):source.index('scenes=[]')]
baker=source[source.index('scenes=[]'):source.index('arm.animation_data_create()',source.index('scenes=[]'))]
exec(kinematics,globals())
exec(quiet,globals())
exec(baker,globals())

def reaction(t,kind):
    energy,detail=keyed([(0,(0,0)),(.17,(.92,.57)),(.33,(1,1)),(.52,(.44,-.25)),(.74,(.14,.1)),(1,(0,0))],t)
    is_hit=kind=='HitReact'
    is_parry=kind=='ParryCatch'
    quiet(0,'Ready' if is_hit else 'Guard')
    if is_hit:
        offset('Hips',-.024*energy,-.041*energy,-.038-.045*energy)
        rot('Hips',.055*energy,-.05*detail,-.051*energy)
        rot('Waist',.08*energy,-.07*detail,-.061*energy)
        rot('Chest',-.035+.258*energy,-.113*detail,.069*energy)
        rot('Neck',-.104*energy,.057*detail)
        rot('Head',-.065*energy,.075*detail,.038*energy)
        rot('RightArm',-.59+.18*energy,-.20-.07*energy,-.19-.067*detail)
        rot('RightForeArm',-.38-.23*energy,0,-.09+.058*detail)
        rot('LeftArm',-.08-.19*energy,0,.17+.085*detail)
        rot('LeftForeArm',-.22-.28*energy)
    elif is_parry:
        offset('Hips',.032*detail,-.016*energy,-.085-.018*energy)
        rot('Hips',.041*energy,-.078*detail,.028*energy)
        rot('Waist',.052*energy,-.114*detail,.026*energy)
        rot('Chest',-.032+.092*energy,-.149*detail,.069*energy)
        rot('Head',.022-.076*energy,.092*detail,.036*energy)
        rot('RightArm',-.87+.151*energy,-.20-.105*detail,-.19+.083*detail)
        rot('RightForeArm',-.76-.155*energy,.064*energy,-.09-.078*detail)
        rot('RightHand',-.10-.094*detail)
        rot('LeftArm',-.41-.071*energy,.031*detail,.17+.088*energy)
        rot('LeftForeArm',-.66-.10*energy)
    else:
        offset('Hips',0,-.028*energy,-.085-.055*energy)
        rot('Hips',.038*energy,0,.020*energy)
        rot('Waist',.09*energy,-.045*detail)
        rot('Chest',-.032+.176*energy,-.038*detail,-.049*energy)
        rot('Neck',-.087*energy,.035*detail)
        rot('RightArm',-.87+.09*energy,-.20-.064*detail,-.19-.133*energy)
        rot('RightForeArm',-.76-.253*energy,0,-.09-.062*detail)
        rot('RightHand',-.10-.105*energy)
    rot('LeftCoat',.041*detail,0,.03*energy)
    rot('RightCoat',.032*energy,0,-.033*detail)
    bpy.context.view_layer.update()
    leg('Right',foot_target('Right',.124,.12,0,0,-.10),0,-.10)
    leg('Left',foot_target('Left',-.124,-.11,0,0,.10),0,.10)

for name,n in [('GuardCatch',9),('ParryCatch',11),('HitReact',12)]:
    assert arm.animation_data.nla_tracks.get(name) is None, name
    bake(name,n,lambda t,name=name:reaction(t,name))
assert len(arm.animation_data.nla_tracks)==27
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
