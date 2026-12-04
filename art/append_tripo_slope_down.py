"""Bake one weight-controlled descending hillside cycle on the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_slope_down.py -- output_dir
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


# Downhill trail: let the hips settle before the lead boot lowers, keeping the
# shoulders back subtly and making the rear toe lift rather than skating.
def descend(t):
    w=math.sin(math.tau*t)
    q=math.cos(math.tau*t)
    offset('Hips',.019*w,-.016,-.056-.017*math.cos(math.tau*2*(t+.062)))
    rot('Hips',.052,.075*q,.026*w)
    rot('Waist',.039,-.053*q,-.032*w)
    rot('Chest',.038,-.058*q,-.016*w)
    rot('Neck',-.062,.024*q,.010*w)
    rot('Head',-.056,.018*q,-.002*w)
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        swing=math.cos(math.tau*(phase-.09))
        rot(side+'Clavicle',-.018*swing,sign*.029,sign*.044)
        rot(side+'Arm',-.218*swing-.046,sign*.031,-sign*.190)
        rot(side+'ForeArm',-.279-.156*(.5-.5*swing),0,sign*.053)
        rot(side+'Hand',.042*swing,sign*.028,0)
        rot(side+'Coat',-.089*swing+.028,.042*swing,-sign*.041+.019*w)
    bpy.context.view_layer.update()
    contact=.623
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        cursor=phase%1
        if cursor<contact:
            u=cursor/contact
            x=.094-.005*math.sin(math.pi*u)
            y=mix(.247,-.226,u)
            raiseFoot=0
            toe=keyed([(0,(.021,)),(.24,(-.163,)),(.72,(-.193,)),(1,(-.285,))],u)[0]
        else:
            u=(cursor-contact)/(1-contact)
            x=.094+.012*math.sin(math.pi*u)**2
            y=mix(-.226,.247,smooth(u))
            raiseFoot=.117*math.sin(math.pi*u)**1.19
            toe=keyed([(0,(-.285,)),(.27,(-.172,)),(.57,(.024,)),(1,(.021,))],u)[0]
        heading=sign*.041
        leg(side,foot_target(side,sign*x,y,-.212*y+raiseFoot-.024,toe,heading),toe,heading)

assert arm.animation_data.nla_tracks.get('SlopeDown') is None
bake('SlopeDown',29,descend)
assert len(arm.animation_data.nla_tracks)==41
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
