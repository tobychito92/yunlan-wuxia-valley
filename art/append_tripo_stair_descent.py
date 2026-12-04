"""Bake one weight-controlled descending staircase cycle on the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_stair_descent.py -- output_dir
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


# Downstairs: let the hips settle before the lead boot lowers, keeping the
# shoulders back subtly and making the rear toe lift rather than skating.
def descend(t):
    w=math.sin(math.tau*t)
    q=math.cos(math.tau*t)
    offset('Hips',.019*w,-.021,-.071-.021*math.cos(math.tau*2*(t+.08)))
    rot('Hips',.069,.061*q,.025*w)
    rot('Waist',.058,-.059*q,-.039*w)
    rot('Chest',.050,-.065*q,-.017*w)
    rot('Neck',-.082,.025*q,.013*w)
    rot('Head',-.082,.016*q,-.004*w)
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        swing=math.cos(math.tau*(phase-.09))
        rot(side+'Clavicle',-.018*swing,sign*.029,sign*.044)
        rot(side+'Arm',-.199*swing-.056,sign*.031,-sign*.241)
        rot(side+'ForeArm',-.279-.156*(.5-.5*swing),0,sign*.053)
        rot(side+'Hand',.042*swing,sign*.028,0)
        rot(side+'Coat',-.089*swing+.028,.042*swing,-sign*.041+.019*w)
    bpy.context.view_layer.update()
    contact=.607
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        cursor=phase%1
        if cursor<contact:
            u=cursor/contact
            x=.101-.004*math.sin(math.pi*u)
            y=mix(.232,-.202,u)
            raiseFoot=0
            toe=keyed([(0,(-.163,)),(.24,(-.290,)),(.72,(-.263,)),(1,(-.405,))],u)[0]
        else:
            u=(cursor-contact)/(1-contact)
            x=.101+.011*math.sin(math.pi*u)**2
            y=mix(-.202,.232,smooth(u))
            raiseFoot=.155*math.sin(math.pi*u)**1.19
            toe=keyed([(0,(-.405,)),(.27,(-.234,)),(.57,(.021,)),(1,(-.163,))],u)[0]
        heading=sign*.034
        leg(side,foot_target(side,sign*x,y,-.390*y+raiseFoot-.030,toe,heading),toe,heading)

assert arm.animation_data.nla_tracks.get('StairDown') is None
bake('StairDown',27,descend)
assert len(arm.animation_data.nla_tracks)==39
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
