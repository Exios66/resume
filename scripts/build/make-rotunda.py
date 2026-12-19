"""Bake the six matching gallery bays. Python 3.11, bpy 4.3, numpy 1.26, Pillow."""
import math
import struct
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from PIL import Image

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 1920, 960
scene.render.resolution_percentage = 100
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Twilight')
scene.world.color = (.08, .12, .28)
pi, sin, cos = math.pi, math.sin, math.cos


def material(name, color, metal=0, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = m.node_tree.nodes.get('Principled BSDF')
    for key, value in [('Base Color', (*color, 1)), ('Metallic', metal),
                       ('Roughness', .29), ('Emission Color', (*color, 1)),
                       ('Emission Strength', glow)]:
        node.inputs[key].default_value = value
    return m


gold = material('Brass', (.88, .42, .09), .67, .17)
stone = material('Travertine', (.76, .52, .35))
blue = material('Lapis', (.023, .047, .14), .35)
jade = material('Malachite', (.02, .22, .22), .35)
glass = material('Clerestory', (.18, .67, 1), glow=3)
fire = material('Opal', (1, .53, .16), glow=6)
# Build a single mesh in local bay coordinates, turning each bay about the oculus.
vertices, faces, materials = [], [], []
palette = [gold, stone, blue, jade, glass, fire]


def prism(x, y, z, w, d, h, mat, sides=4, roll=0):
    start = len(vertices)
    for level in [-h/2, h/2]:
        for i in range(sides):
            a = (2*i+1)*pi/sides
            u, v = w*cos(a)/2/cos(pi/sides), d*sin(a)/2/cos(pi/sides)
            X, Y = x+u*cos(roll)+level*sin(roll), y+v
            vertices.append((X*cos(turn)+Y*sin(turn), Y*cos(turn)-X*sin(turn),
                             z+level*cos(roll)-u*sin(roll)))
    ring = list(range(start, start+sides))
    faces.extend([ring[::-1], [i+sides for i in ring]])
    for i, j in zip(ring, ring[1:]+ring[:1]):
        faces.append([i, j, j+sides, i+sides])
    materials.extend([palette.index(mat)]*(sides+2))


turn = 0
for i in range(-9, 9):
    for j in range(-9, 9):
        prism(i+.5, j+.5, -.055, .99, .99, .1, blue if (i+j)%2 else jade)
for r in [1.5, 1.62, 4.35, 4.53]:
    for k in range(96):
        turn = k*pi/48
        prism(0, r, 0, .066*r, .045, .012, gold)
for k in range(6):
    turn = k*pi/3
    prism(0, 8, 5, 9.4, .4, 10, blue)
    for j in range(-8, 9):
        x = j*.38
        top = 4.2+math.sqrt(11-x*x)
        prism(x, 7.7, top/2, .345, .1, top, jade)
        prism(x, 7.6, top-.8, .23, .1, 1.5, glass)
        prism(x, 7.5, 3.8, .048, .1, 3.4, gold, roll=x*.29)
    for z, h, mat in [(.25,.5,stone), (.55,.08,gold), (7.8,.3,stone),
                      (8.1,.18,gold), (8.45,.5,jade), (8.8,.12,fire)]:
        prism(0, 7.56, z, 8.8, .5, h, mat)
    for j in range(25):
        a = (j-12)*pi/25
        for r, width, mat in [(3,.42,stone), (2.74,.08,gold), (3.28,.1,gold)]:
            prism(r*sin(a), 6, 4.4+r*cos(a), r*.123, .65, width, mat, roll=a)
    for sign in [-1, 1]:
        x = sign*3
        for z, w, h, mat in [(.32,1.22,.64,stone), (.7,1,.13,gold),
                             (2.5,.82,3.5,stone), (4.12,.96,.17,gold),
                             (4.33,1.24,.25,stone), (4.49,1.29,.08,gold)]:
            prism(x, 6, z, w, w, h, mat, 20 if w<1 else 4)
        for j in range(16):
            a = j*pi/8
            prism(x+.41*sin(a), 6+.41*cos(a), 2.5, .085,.085,3.22,stone,8)
        for j in range(5):
            prism(sign*(2+j*.13), 6, 2.8, .09,.15,1.8-abs(j-2)*.42,fire)
    for z,w,h,mat in [(.07,3,.14,stone),(.18,2.7,.1,gold),(.3,2.4,.15,blue),
                      (.68,1.75,.68,jade),(1,2,.09,gold),(1.1,2.2,.12,stone),
                      (1.18,1.85,.04,glass)]:
        prism(0,5.4,z,w,w,h,mat,12)
    prism(0,4.51,.68,.39,.05,.39,gold,roll=pi/4)
    for y,z,power,color in [(4,3.6,540,(1,.53,.26)),(6.7,5,420,(.18,.55,1))]:
        bpy.ops.object.light_add(type='POINT', location=(sin(turn)*y,cos(turn)*y,z))
        light = bpy.context.object.data
        light.energy, light.color, light.shadow_soft_size = power, color, .86
turn = 0
prism(0,0,9,16,16,.4,jade,48)
# Central lantern.
prism(0,0,8.76,5,5,.1,glass,48)
mesh = bpy.data.meshes.new('Rotunda')
mesh.from_pydata(vertices, [], faces)
for mat in palette:
    mesh.materials.append(mat)
mesh.polygons.foreach_set('material_index', materials)
scene.collection.objects.link(bpy.data.objects.new('Gallery', mesh))
# Indexed triangles for the optional real-time walk. Prisms do not share
# vertices across materials, so one palette index per vertex is sufficient.
mesh.calc_loop_triangles()
assert len(mesh.vertices) < 65536
with Path('assets/emergence/rotunda.bin').open('wb') as out:
    out.write(struct.pack('<I', len(mesh.vertices)))
    colors = [0] * len(mesh.vertices)
    for face in mesh.polygons:
        for vertex in face.vertices:
            colors[vertex] = face.material_index
    for v in mesh.vertices:
        out.write(struct.pack('<4h', *(round(c*1000) for c in v.co), colors[v.index]))
    for tri in mesh.loop_triangles:
        out.write(struct.pack('<3H', *tri.vertices))
if '--mesh-only' in sys.argv:
    sys.exit(0)

bpy.ops.object.camera_add(rotation=(pi/2,0,0))
scene.camera = bpy.context.object
scene.camera.data.type = 'PANO'
scene.camera.data.panorama_type = 'EQUIRECTANGULAR'
with TemporaryDirectory() as tmp:
    scene.render.filepath = tmp+'/view.png'
    for name, distance in [('atrium',0), ('plinth',2.9)]:
        scene.camera.location = (0,distance,1.8)
        bpy.ops.render.render(write_still=True)
        art = Image.open(scene.render.filepath).convert('RGB').quantize(128)
        art.convert('RGB').save(Path('assets/emergence')/(name+'.webp'), quality=94)
