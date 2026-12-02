"""Rebuild the embedded 墨鱗劍 pair: blender -b --factory-startup -P art/nightscale_sword.py -- index.html"""
import base64
import math
import re
import sys
import tempfile
from pathlib import Path

import bmesh
import bpy

# Geometry is described in grip-local glTF space (+Y toward the tip).
# Blender converts X,Y,Z-up to glTF X,Y-up,-Z on export.
def sculpt(name, points, faces, material):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for x, y, z in points], [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def material(name, color, metallic, roughness, coat=0, coat_roughness=.25):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Coat Weight'].default_value = coat
    bsdf.inputs['Coat Roughness'].default_value = coat_roughness
    return mat


def sections(name, rings, mat):
    count = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count))), tuple(range(len(vertices)-count, len(vertices)))]
    for ring in range(len(rings)-1):
        for i in range(count):
            j = (i+1) % count
            start = ring*count
            faces.append((start+i, start+j, start+j+count, start+i+count))
    return sculpt(name, vertices, faces, mat)


def collar(name, levels, mat, sides=12):
    rings = []
    for y, xrad, zrad in levels:
        rings.append([(xrad*math.cos(i*2*math.pi/sides), y, zrad*math.sin(i*2*math.pi/sides))
                      for i in range(sides)])
    return sections(name, rings, mat)


def relief(name, outline, z, thickness, mat):
    # Thin solid relief, including its reverse face for weapon inspection.
    return sections(name, [[(x,y,depth) for x,y in outline] for depth in (z,z+thickness)], mat)


def join_parts(name, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = name


def make_pair(slot, target):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    metal = material('折光刃鋼', (.48,.57,.61), .97, .23)
    silver = material('錯銀護口', (.68,.74,.72), .91, .29)
    bronze = material('燻銅', (.34,.178,.062), .86, .34)
    leather = material('靛染纏柄', (.024,.043,.058), .02, .78)
    lacquer = material('墨漆', (.014,.033,.037), .13, .29, .72, .21)
    jade = material('碧玉', (.062,.32,.23), .06, .21, .48, .18)

    collar('纏柄', [(-.124,.026,.021),(-.088,.032,.025),(.046,.030,.024),(.098,.025,.02)], leather)
    for i in range(7):
        y = -.10+i*.028
        collar('柄繩', [(y,.032,.026),(y+.007,.033,.027),(y+.010,.03,.024)], lacquer)
    collar('劍首', [(-.185,.017,.012),(-.172,.040,.025),(-.150,.047,.028),
                  (-.128,.036,.025),(-.121,.025,.020)], bronze, 8)
    collar('鐔', [(.085,.048,.034),(.097,.095,.042),(.119,.112,.038),
                 (.138,.070,.032),(.147,.042,.025)], bronze, 8)
    # Two swept quillons create a forked swallow silhouette.
    for sign in (-1,1):
        wing = [(sign*x,y) for x,y in ((.028,.10),(.092,.101),(.157,.157),(.154,.186),
                                        (.128,.161),(.071,.143),(.036,.143))]
        relief('燕尾鐔', wing, -.014, .028, silver)
    for side in (-1,1):
        z = side*.04
        relief('鐔心嵌玉', [(0,.143),(.025,.116),(0,.096),(-.025,.116)], z, side*.006, jade)

    grip_parts = list(bpy.context.collection.objects)
    if slot == 'hand':
        # Broad taper with a stepped medial ridge: four distinct highlight planes.
        rings = []
        for y, width, thickness in ((.132,.036,.011),(.190,.054,.014),(.292,.049,.013),
                                     (.85,.037,.009),(1.16,.025,.007),(1.31,.0006,.0008)):
            rings.append([(x*width,y,z*thickness) for x,z in
                         ((-1,0),(-.68,.60),(0,1),(.68,.6),(1,0),(.68,-.6),(0,-1),(-.68,-.6))])
        sections('墨鱗八面刃', rings, metal)
        for side in (-1,1):
            relief('劍脊錯銀', [(0,.19),(.011,.244),(0,.32),(-.011,.244)], side*.014, side*.0015, silver)
    else:
        collar('漆鞘', [(.132,.065,.032),(.22,.063,.032),(.85,.047,.025),
                      (1.20,.035,.02),(1.33,.018,.015)], lacquer)
        for y, width, depth in ((.158,.068,.036),(.36,.063,.033),(.77,.055,.030),(1.24,.037,.022)):
            collar('錯銀束口', [(y-.014,width-.003,depth-.002),(y-.009,width,depth),
                               (y+.007,width,depth),(y+.012,width-.003,depth-.002)], silver)
        collar('鞘尾', [(1.23,.037,.022),(1.30,.030,.021),(1.35,.010,.009)], bronze, 8)
        for i in range(7):
            y = .405+i*.049
            for side in (-1,1):
                relief('疊鱗紋', [(-.026,y),(0,y+.017),(.026,y),(0,y+.027)],
                       side*(.030-i*.00065), side*.0025, bronze)

    if slot == 'hand':
        join_parts('Blade', list(bpy.context.collection.objects))
    else:
        scabbard_parts = [obj for obj in bpy.context.collection.objects if obj not in grip_parts]
        join_parts('Hilt', grip_parts)
        join_parts('Scabbard', scabbard_parts)
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_animations=False,
                              export_texcoords=False, export_tangents=False, export_cameras=False,
                              export_lights=False, export_yup=True)


page = Path(sys.argv[sys.argv.index('--')+1])
source = page.read_text()
with tempfile.TemporaryDirectory() as tmp:
    for slot in ('hand','back'):
        file = Path(tmp)/(slot+'.glb')
        make_pair(slot, file)
        data = base64.b64encode(file.read_bytes()).decode()
        key = 'nightscale' + slot.title() + 'GLB'
        pattern = r"(const " + key + r"=')[^']*(';)"
        source, count = re.subn(pattern, lambda m: m[1]+data+m[2], source)
        if count != 1:
            raise ValueError('Missing asset declaration '+key)
page.write_text(source)
