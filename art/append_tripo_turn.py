"""Bake mirrored upper-body turn accents to the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_turn.py -- output_dir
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


def curve(t, keys):
    for (a,u),(b,v) in zip(keys,keys[1:]):
        if t<=b: return mix(u,v,smooth((t-a)/(b-a)))
    return keys[-1][1]

# Shoulder leads and eases back. Waist is subtle so stretched fabric cannot expose seams.
# Leave Hips and all leg bones untouched: runtime adds upper-body deltas only.
def turn(t,side):
    lean=curve(t,[(0,0),(.16,.45),(.32,1),(.60,.59),(.80,.18),(1,0)])
    head=curve(t,[(0,0),(.10,.55),(.25,1),(.48,.5),(.77,.14),(1,0)])
    rot('Waist',-.015*lean,.034*side*lean,.052*side*lean)
    rot('Chest',-.035*lean,.118*side*lean,.084*side*lean)
    rot('Neck',.010*head,.038*side*head,-.023*side*lean)
    rot('Head',.016*head,.079*side*head,-.018*side*lean)
    rot('LeftCoat',.022*lean,-.041*side*lean,.028*side*lean)
    rot('RightCoat',.022*lean,-.041*side*lean,.028*side*lean)

for name,side in [('TurnLeft',1),('TurnRight',-1)]:
    assert arm.animation_data.nla_tracks.get(name) is None
    bake(name,12,lambda t,side=side:turn(t,side))
assert len(arm.animation_data.nla_tracks)==35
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
