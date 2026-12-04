"""Bake one relaxed travel jog on the existing approved Blender rig.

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

# Ordinary full-stick travel is above realistic walking pace. Show a relaxed
# jog rather than repeating the slow walk faster. The feet keep staggered,
# separate rails with modest outward heading. No model or face changes.
def jog(t):
    w=math.sin(math.tau*t)
    q=math.cos(math.tau*t)
    dip=.040+.020*math.cos(math.tau*2*t)
    offset('Hips',.022*w,-.012,-dip)
    rot('Hips',-.048,.103*q,.028*w)
    rot('Waist',-.048,-.079*q,-.031*w)
    rot('Chest',-.056,-.123*q,-.026*w)
    rot('Neck',.077,.039*q,.013*w)
    rot('Head',.036,.021*q,.006*w)
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        swing=math.cos(math.tau*(phase-.047))
        lag=math.cos(math.tau*(phase-.125))
        rot(side+'Clavicle',-.057*swing,sign*.018,sign*.025)
        rot(side+'Arm',-.38*swing-.043,sign*.015,-sign*.167)
        rot(side+'ForeArm',-.50-.30*(.5-.5*swing),0,sign*.056)
        rot(side+'Hand',.067*swing,sign*.027,0)
        rot(side+'Coat',-.104*lag-.038,.060*lag,-sign*.040+.020*w)

    bpy.context.view_layer.update()
    contact=.526
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        q=phase%1
        if q<contact:
            u=q/contact
            x=.096-.005*math.sin(math.pi*u)
            y=mix(.282,-.245,u)
            clear=0
            pitch=keyed([(0,(.133,)),(.18,(0,)),(.71,(0,)),(1,(-.317,))],u)[0]
        else:
            u=(q-contact)/(1-contact)
            x=.096+.010*math.sin(math.pi*u)**2
            y=mix(-.245,.282,smooth(u))
            clear=.147*math.sin(math.pi*u)**1.49
            pitch=keyed([(0,(-.317,)),(.25,(-.218,)),(.63,(.025,)),(1,(.133,))],u)[0]
        heading=sign*.044
        leg(side,foot_target(side,sign*x,y,clear,pitch,heading),pitch,heading)

assert arm.animation_data.nla_tracks.get('TravelJog') is None
bake('TravelJog',24,jog)
assert len(arm.animation_data.nla_tracks)==36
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
