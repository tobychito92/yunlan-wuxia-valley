"""Blender scene acceptance: sampled rear cover in rest/animated poses and valid normalized weights."""
import bpy, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
meshes=[o for o in scene.objects if o.type=='MESH']
def in_range(v): return all(math.isfinite(x) for x in v)
assert len(arm.data.bones)==23 and len(arm.animation_data.nla_tracks)==24 and all(arm.animation_data.nla_tracks.get(name) for name in ('Land','Spear','SpearSweep','Sabre1','Sabre2','SabreHeavy'))
for o in meshes:
    for v in o.data.vertices:
        assert in_range(v.co)
        assert abs(sum(g.weight for g in v.groups)-1)<.002,(o.name,v.index,[(o.vertex_groups[g.group].name,g.weight) for g in v.groups])
        assert len(v.groups)<=4
rest_chest=arm.data.bones['Chest'].matrix_local.copy()
def check(label):
    depsgraph=bpy.context.evaluated_depsgraph_get()
    pose=arm.pose.bones['Chest'].matrix@rest_chest.inverted()
    if label=='rest': pose.identity()
    verts=[];faces=[]
    for obj in meshes:
        if 'head' in obj.name: continue
        ev=obj.evaluated_get(depsgraph); m=ev.to_mesh(); off=len(verts)
        verts.extend(ev.matrix_world@v.co for v in m.vertices)
        faces.extend(tuple(i+off for i in polygon.vertices) for polygon in m.polygons)
        ev.to_mesh_clear()
    assert all(in_range(v) for v in verts)
    tree=BVHTree.FromPolygons(verts,faces)
    direction=pose.to_3x3()@Vector((0,1,0))
    for ix in range(-5,6):
        for iz in range(7):
            x,z=ix*.018,1.622+iz*.018
            ray=pose@Vector((x,-.40,z))
            p,*_=tree.ray_cast(ray,direction,.315)
            assert p is not None,(label,x,z,'rear coat gap')
    print('PASS 77 rear surface rays',label)
arm.data.pose_position='REST'
bpy.context.view_layer.update()
check('rest')
arm.data.pose_position='POSE'
for name,frame in [('Idle',10),('Run',7),('Jump',11),('Land',4),('Dodge',8),('Sword1',9),('Sword2',10),('Sword3',14),('StrafeLeft',10),('StrafeRight',11),('Retreat',13),('DodgeLeft',8),('DodgeRight',8),('Spear',10),('SpearSweep',14),('Sabre1',10),('Sabre2',11),('SabreHeavy',11)]:
    for tr in arm.animation_data.nla_tracks: tr.mute=tr.name!=name
    scene.frame_set(frame)
    check(name)
