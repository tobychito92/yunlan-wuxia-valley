"""Build the game's skinned indigo outfit from the preserved garment meshes."""
import base64
import gzip
import json
import math
import re
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

source, page = map(Path, sys.argv[sys.argv.index('--')+1:])
garments = json.loads(source.read_text())
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.fps = 24

def blender_space(point):
    x, y, z = point
    return (x,-z,y)

def make_armature():
    bones = bpy.data.armatures.new('Indigo armature')
    actor = bpy.data.objects.new('Indigo armature',bones)
    scene.collection.objects.link(actor)
    bpy.context.view_layer.objects.active=actor
    actor.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    def add(name, start, end, parent=None, deform=True):
        bone=bones.edit_bones.new(name)
        bone.head=blender_space(start)
        bone.tail=blender_space(end)
        if parent:
            bone.parent=bones.edit_bones[parent]
        bone.use_deform=deform
    add('Hips',(0,.80,0),(0,1.17,0))
    add('Chest',(0,1.19,0),(0,1.68,0),'Hips')
    add('Head',(0,1.795,.008),(0,2.13,.008),'Chest')
    add('Spine2',(.046,1.54,.232),(.046,1.72,.232),'Chest',False)
    add('Mantle',(-.06,1.185,.107),(-.06,1.39,.107),'Chest')
    for side, sign in [('Left',-1),('Right',1)]:
        sx=sign*.223
        hx=sign*.111
        add(side+'Arm',(sx,1.623,.016),(sx,1.34,.016),'Chest')
        add(side+'ForeArm',(sx,1.34,.016),(sx,1.08,-.006),side+'Arm')
        add(side+'Hand',(sx,1.023,-.024),(sx,1.11,-.024),side+'ForeArm')
        add(side+'Leg',(hx,.755,0),(hx,.415,0),'Hips')
        add(side+'Shin',(hx,.415,0),(hx,.10,0),side+'Leg')
        add(side+'Foot',(hx,.10,0),(hx,.18,-.06),side+'Shin')
    bpy.ops.object.mode_set(mode='OBJECT')
    return actor

def material(name, roughness, metallic):
    result=bpy.data.materials.new(name)
    result.use_nodes=True
    bsdf=result.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(1,1,1,1)
    bsdf.inputs['Roughness'].default_value=roughness
    bsdf.inputs['Metallic'].default_value=metallic
    return result

def weights(primary, secondary, blend):
    value=max(0,min(1,blend))
    return {primary:1-value,secondary:value}

def build_garments(actor):
    # Weld only identical corner data so embroidered edges and hard normals survive.
    points,normals,colors,faces,face_slots,influences=[],[],[],[],[],[]
    vertex_ids={}
    recipes=[
        ('body','Indigo cloth',(0,0,0),.74,0,lambda y:weights('Hips','Chest',(y-1.04)/.35)),
        ('cape','Silk mantle',(-.06,1.185,.107),.56,0,lambda y:{'Mantle':1}),
    ]
    for side, sign in [('Left',-1),('Right',1)]:
        recipes.extend([
            ('sleeve','Indigo cloth',(sign*.223,1.623,.016),.74,0,
              lambda y,side=side:weights(side+'ForeArm',side+'Arm',(y+.37)/.17)),
            ('hand','Skin',(sign*.223,1.623,.016),.54,0,lambda y,side=side:{side+'Hand':1}),
            ('leg','Leather and leggings',(sign*.111,.755,0),.78,0,
              lambda y,side=side:weights(side+'Foot',side+'Shin',(y+.72)/.13) if y<-.56
              else weights(side+'Shin',side+'Leg',(y+.45)/.19)),
        ])
    materials={}
    def slot(name, roughness, metallic):
        if name not in materials:
            materials[name]=(len(materials),material(name,roughness,metallic))
        return materials[name][0]
    for part,name,offset,roughness,metallic,bones in recipes:
        stride=garments[part]['stride']
        values=garments[part]['vertices']
        for triangle in range(0,len(values),stride*3):
            corners=[]
            tags=[]
            for first in range(triangle,triangle+3*stride,stride):
                x,y,z,nx,ny,nz,r,g,b=values[first:first+9]
                if stride>9:
                    tags.append(round(values[first+9])-1)
                p=blender_space((x+offset[0],y+offset[1],z+offset[2]))
                n=blender_space((nx,ny,nz))
                c=tuple(max(0,min(1,v))**2.2 for v in (r,g,b))
                weight={joint:round(w,4) for joint,w in bones(y).items() if w>.00005}
                key=tuple(round(v,5) for v in (*p,*n,*c))+tuple(weight.items())
                index=vertex_ids.get(key)
                if index is None:
                    index=len(points)
                    vertex_ids[key]=index
                    points.append(p)
                    normal=Vector(n)
                    normals.append(tuple(normal.normalized()) if normal.length else (0,0,1))
                    colors.append(c)
                    influences.append(weight)
                corners.append(index)
            if len(set(corners))<3:
                continue
            a,b,c=(Vector(points[i]) for i in corners)
            if (b-a).cross(c-a).dot(sum((Vector(normals[i]) for i in corners),Vector()))<0:
                corners.reverse()
            faces.append(corners)
            face_slots.append(slot('Brass fittings',.30,.78) if tags==[7,7,7] else slot(name,roughness,metallic))
    mesh=bpy.data.meshes.new('Indigo garment surfaces')
    mesh.from_pydata(points,[],faces)
    mesh.update()
    for _,mat in materials.values():
        mesh.materials.append(mat)
    for poly,index in zip(mesh.polygons,face_slots):
        poly.material_index=index
        poly.use_smooth=True
    mesh.normals_split_custom_set_from_vertices(normals)
    colors_attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for item,color in zip(colors_attr.data,colors):
        item.color=(*color,1)
    obj=bpy.data.objects.new('Indigo garments',mesh)
    scene.collection.objects.link(obj)
    obj.parent=actor
    rig=obj.modifiers.new('Indigo skin','ARMATURE')
    rig.object=actor
    groups={name:obj.vertex_groups.new(name=name) for name in actor.data.bones.keys()}
    for vertex,weight in enumerate(influences):
        for bone,value in weight.items():
            groups[bone].add([vertex],value,'REPLACE')
    print('Hero rig mesh',len(points),'vertices',len(faces),'triangles')

def create_clips(actor):
    actor.animation_data_create()
    rotations={bone.name:[bone.bone.matrix_local.to_3x3().inverted()@Vector(axis)
      for axis in ((1,0,0),(0,0,1),(0,-1,0))] for bone in actor.pose.bones}
    def clip(name,frames,pose_at):
        action=bpy.data.actions.new(name)
        actor.animation_data.action=action
        frame_count=frames[-1]-1
        for frame in frames:
            p=pose_at((frame-1)/frame_count)
            for bone in actor.pose.bones:
                if bone.name not in p:
                    continue
                pitch,yaw,roll=p[bone.name]
                axes=rotations[bone.name]
                bone.rotation_mode='QUATERNION'
                bone.rotation_quaternion=Quaternion(axes[1],yaw)@Quaternion(axes[0],pitch)@Quaternion(axes[2],roll)
                bone.keyframe_insert('rotation_quaternion',frame=frame,group=bone.name)
        actor.animation_data.action=None
        track=actor.animation_data.nla_tracks.new()
        track.name=name
        track.strips.new(name,1,action)
        track.mute=True
    def idle(t):
        wave=math.sin(math.tau*t)
        return {'Chest':(.025*wave,.032*wave,0),'Head':(-.018*wave,-.020*wave,0),
                'RightArm':(-.025*wave,0,.08),'LeftArm':(.028*wave,0,-.08),'Mantle':(.12+.08*wave,0,0)}
    def pace(t,run):
        stride=math.sin(math.tau*t)
        leading=.68 if run else .43
        return {'Chest':(-.16 if run else -.055,.12*stride,0),'Head':(.11 if run else .045,-.10*stride,0),
                'Mantle':(.48 if run else .28,.12*stride,0),
                'RightArm':(-.58*stride,0,.17),'LeftArm':(.58*stride,0,-.17),
                'RightForeArm':(-.24-.35*max(0,stride),0,0),'LeftForeArm':(-.24-.35*max(0,-stride),0,0),
                'RightLeg':(leading*stride,0,0),'LeftLeg':(-leading*stride,0,0),
                'RightShin':(.67*max(0,-stride),0,0),'LeftShin':(.67*max(0,stride),0,0)}
    def attack(t,sign=1,heavy=False):
        reach=math.sin(math.pi*t)
        arc=math.sin(math.tau*t)
        twist=(.65 if heavy else .43)*arc*sign
        return {'Chest':(-.17*reach,twist,-.12*reach*sign),'Head':(.06,-twist*.76,0),
                'RightArm':(-.44-.73*reach,-.61*arc*sign,.28+.42*reach),
                'RightForeArm':(-.18-.69*reach,0,-.16*arc),'RightHand':(-.15*reach,.22*arc,-.12),
                'LeftArm':(.24*reach,.16*arc,-.34*reach),'LeftForeArm':(-.36*reach,0,0),
                'Mantle':(.32+.52*reach,.33*arc,0),'RightLeg':(-.24*reach,0,.08),'LeftLeg':(.19*reach,0,-.05)}
    def leap(t):
        lift=math.sin(math.pi*t)
        return {'Chest':(-.15*lift,0,0),'Mantle':(.62*lift,0,0),'RightLeg':(-.52*lift,0,.06),
                'LeftLeg':(.26*lift,0,-.05),'RightShin':(.68*lift,0,0),'LeftShin':(.90*lift,0,0),
                'RightArm':(.31*lift,0,.27*lift),'LeftArm':(-.51*lift,0,-.27*lift)}
    def stance(t,guard=False):
        pose=idle(t)
        pose['RightArm']=(-.88 if guard else -.68,0,.42 if guard else .25)
        pose['RightForeArm']=(-.63 if guard else -.29,0,-.22 if guard else 0)
        return pose
    def meditate(t):
        return {'Chest':(.03*math.sin(math.tau*t),0,0),'RightLeg':(-1.05,0,.22),'LeftLeg':(-1.05,0,-.22),
                'RightShin':(1.28,0,.10),'LeftShin':(1.28,0,-.10),'RightArm':(-.35,0,.10),'LeftArm':(-.35,0,-.10)}
    clip('Idle',[1,10,19,28,37],idle)
    clip('Ready',[1,10,19,28,37],stance)
    clip('Guard',[1,10,19,28,37],lambda t:stance(t,True))
    clip('Meditate',[1,10,19,28,37],meditate)
    clip('Walk',[1,6,11,16,21],lambda t:pace(t,False))
    clip('Run',[1,5,9,13,17],lambda t:pace(t,True))
    clip('Jump',[1,5,9,13,17],leap)
    clip('Dodge',[1,4,7,10],lambda t:{**leap(t),'Chest':(-.55*math.sin(math.pi*t),0,.45*math.sin(math.pi*t))})
    clip('Sword1',[1,4,7,10,13],attack)
    clip('Sword2',[1,4,7,10,13],lambda t:attack(t,-1))
    clip('Sword3',[1,5,9,13,17],lambda t:attack(t,1,True))
    clip('Attack',[1,4,7,10,13],attack)
    clip('Heavy',[1,6,11,16,21],lambda t:attack(t,1,True))
    for track in actor.animation_data.nla_tracks:
        track.mute=False
    scene.frame_set(1)

actor=make_armature()
build_garments(actor)
create_clips(actor)
with tempfile.TemporaryDirectory() as temp:
    output=Path(temp)/'indigo.glb'
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
        export_animations=True,export_animation_mode='NLA_TRACKS',export_all_influences=False,export_anim_slide_to_zero=True,
        export_texcoords=False,export_tangents=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
    raw=output.read_bytes()
    packed=base64.b64encode(gzip.compress(raw,compresslevel=9,mtime=0)).decode()
text=page.read_text()
text,count=re.subn(r"(const indigoTravelerGLB=')[^']*(';)",lambda m:m[1]+packed+m[2],text)
if count!=1:
    raise ValueError('missing indigoTravelerGLB declaration')
page.write_text(text)
print('Embedded skinned character',len(raw),'GLB bytes',len(packed),'base64 gzip bytes')
