"""Append the planted slow walking cycle to the existing Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_stroll.py -- output_dir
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
baker=source[source.index('scenes=[]'):source.index('arm.animation_data_create()',source.index('scenes=[]'))]
exec(kinematics,globals())
exec(baker,globals())

def stroll(t):
    wave=math.sin(math.tau*t)
    swing=math.cos(math.tau*t)
    offset('Hips',.021*wave,.008*math.sin(2*math.tau*t),-.029-.012*math.cos(2*math.tau*t))
    rot('Hips',-.017,.050*swing,.026*wave)
    rot('Waist',-.014,-.039*swing,-.021*wave)
    rot('Chest',.007,-.061*swing,-.019*wave)
    rot('Neck',-.007,.028*swing,.009*wave)
    rot('Head',.004,.012*swing,.009*wave)
    for s,sign in [('Right',1),('Left',-1)]:
        q=(t+(0 if sign>0 else .5))%1
        across=math.cos(math.tau*(q-.09))
        rot(s+'Clavicle',-.019*across,0,sign*.025)
        rot(s+'Arm',-.155*across-.034,-sign*.015,-sign*.181)
        rot(s+'ForeArm',-.205-.088*(.5-.5*across),0,sign*.047)
        rot(s+'Hand',.026*across,sign*.019,0)
        rot(s+'Coat',-.035-.034*across,.022*across,-.026*sign+.018*wave)
    bpy.context.view_layer.update()
    contact=.63
    for s,sign in [('Right',1),('Left',-1)]:
        q=(t+(0 if sign>0 else .5))%1
        if q<contact:
            u=q/contact
            x=.091
            y=mix(.276,-.247,u)
            clear=0
            pitch=keyed([(0,(.101,)),(.21,(0,)),(.72,(0,)),(1,(-.176,))],u)[0]
        else:
            u=(q-contact)/(1-contact)
            x=.091+.0045*math.sin(math.pi*u)**2
            y=mix(-.247,.276,smooth(u))
            clear=.071*math.sin(math.pi*u)**1.58
            pitch=keyed([(0,(-.176,)),(.23,(-.10,)),(.65,(.011,)),(1,(.101,))],u)[0]
        heading=sign*.026
        leg(s,foot_target(s,sign*x,y,clear,pitch,heading),pitch,heading)

assert arm.animation_data.nla_tracks.get('Stroll') is None
bake('Stroll',34,stroll)
assert len(arm.animation_data.nla_tracks)==28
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
