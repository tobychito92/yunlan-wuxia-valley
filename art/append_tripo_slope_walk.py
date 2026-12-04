"""Bake one relaxed ascending hillside cycle on the existing approved Blender rig.

blender -b Traveler.blend --python-exit-code 9 --python art/append_tripo_slope_walk.py -- output_dir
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


# Uphill field gait: longer stance time, lower feet, mild torso lean, no stair high-step.
# The approved character asset and its previous animation tracks are unchanged.
def slope_walk(t):
    w=math.sin(math.tau*t)
    q=math.cos(math.tau*t)
    offset('Hips',.020*w,.031,-.039-.018*math.cos(math.tau*2*t))
    rot('Hips',-.071,.079*q,.025*w)
    rot('Waist',-.062,-.054*q,-.030*w)
    rot('Chest',-.055,-.085*q,-.021*w)
    rot('Neck',.086,.025*q,.009*w)
    rot('Head',.040,.018*q,.003*w)
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        swing=math.cos(math.tau*(phase-.08))
        rot(side+'Clavicle',-.04*swing,sign*.02,sign*.029)
        rot(side+'Arm',-.275*swing-.067,sign*.024,-sign*.185)
        rot(side+'ForeArm',-.37-.19*(.5-.5*swing),0,sign*.057)
        rot(side+'Hand',.055*swing,sign*.022,0)
        rot(side+'Coat',-.109*swing-.061,.052*swing,-sign*.042+.021*w)
    bpy.context.view_layer.update()
    contact=.594
    for side,sign,phase in [('Right',1,t),('Left',-1,t+.5)]:
        cursor=phase%1
        if cursor<contact:
            u=cursor/contact
            x=.093-.006*math.sin(math.pi*u)
            y=mix(.264,-.242,u)
            raiseFoot=0
            toe=keyed([(0,(.342,)),(.22,(.218,)),(.73,(.169,)),(1,(-.079,))],u)[0]
        else:
            u=(cursor-contact)/(1-contact)
            x=.093+.012*math.sin(math.pi*u)**2
            y=mix(-.242,.264,smooth(u))
            raiseFoot=.135*math.sin(math.pi*u)**1.21
            toe=keyed([(0,(-.079,)),(.23,(-.153,)),(.62,(.196,)),(1,(.342,))],u)[0]
        heading=sign*.042
        leg(side,foot_target(side,sign*x,y,.218*y+raiseFoot,toe,heading),toe,heading)

assert arm.animation_data.nla_tracks.get('SlopeWalk') is None
bake('SlopeWalk',28,slope_walk)
assert len(arm.animation_data.nla_tracks)==40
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
