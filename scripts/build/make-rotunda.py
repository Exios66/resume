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
scene.world.color = (.025, .035, .08)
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
stone = material('Travertine', (.58, .48, .40))
blue = material('Lapis', (.012, .022, .055), .35)
jade = material('Malachite', (.012, .076, .095), .35)
glass = material('Clerestory', (.36, .75, .85), glow=1.6)
fire = material('Opal', (1, .53, .16), glow=6)
# Build a single mesh in local bay coordinates, turning each bay about the oculus.
vertices, faces, materials = [], [], []
palette = [gold, stone, blue, jade, glass, fire]
# Mineral layers on the stone and lacquer, shared across the entire model.
for mat, base in [(stone,(.58,.48,.40)), (blue,(.018,.032,.063)), (jade,(.02,.095,.104))]:
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 18
    noise.inputs['Detail'].default_value = 7
    noise.inputs['Distortion'].default_value = 1.8
    ramp = nodes.new('ShaderNodeValToRGB')
    for stop, t, a in [(ramp.color_ramp.elements[0], .2, .4),
                       (ramp.color_ramp.elements[1], .78, 1.4),
                       (ramp.color_ramp.elements.new(.54), .54, .88),
                       (ramp.color_ramp.elements.new(.55), .55, 2.1)]:
        stop.position = t
        stop.color = (*(v*a for v in base),1)
    links.new(noise.outputs['Fac'],ramp.inputs[0])
    links.new(ramp.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])

atlas = bpy.data.images.load(str(Path('assets/emergence/murals.webp').resolve()))
mural = material('Painted glass',(0,0,0),glow=1.28)
nodes = mural.node_tree.nodes
panel = nodes.new('ShaderNodeTexImage')
panel.image, panel.interpolation = atlas, 'Closest'
mural.node_tree.links.new(panel.outputs[0],nodes.get('Principled BSDF').inputs['Emission Color'])
palette.append(mural)
windows = []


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
prism(0,0,-.09,18,18,.15,blue)
# The floor is a compass rose surrounded by three concentric brass borders.
for i in range(-7,7):
    for j in range(-7,7):
        prism(i+.5,j+.5,-.055,.992,.992,.1,jade if (i+j)%2 else blue)
for r in [1.16,1.32,3.94,4.02,4.48]:
    for j in range(72):
        turn = j*pi/36
        prism(0,r,0,.0875*r,.024,.012,gold)
for j in range(48):
    turn = j*pi/24
    prism(0,4.25,.002,.17,.31,.013,stone if j%4==0 else gold)
    if j%4==0:
        prism(0,2.6,.002,.032,2.5,.01,gold)
        prism(0,1.62,.008,.14,.38,.02,gold)
for k in range(6):
    turn = k*pi/3
    prism(0,8,5,9.4,.4,10,blue)
    # Each painting is recessed behind its own stepped stone proscenium.
    windows.append((len(vertices),k))
    prism(0,7.58,3.9,7.4,.06,7.4,mural)
    for z,h,mat in [(.17,.35,blue),(.38,.07,gold),(.64,.45,jade),(.9,.06,gold),
                    (7.65,.3,stone),(7.87,.08,gold),(8.2,.54,blue),(8.52,.1,fire)]:
        prism(0,7.31,z,8.8,.46,h,mat)
    for j in range(-9,10):
        prism(j*.44,7,8.23,.24,.16,.24,gold,roll=pi/4)
    for sign in [-1,1]:
        for j in range(3):
            prism(sign*(2.56+j*.14),7.08,3.47,.115,.28,5.2-j*.44,gold if j==0 else blue)
        for j in range(7):
            prism(sign*(1.62+j*.13),7,1.42+j*.06,.09,.16,1.1+j*.12,gold)
        # Lit niches at the joints between bays.
        prism(sign*3.69,6.46,4,1.1,.89,8.2,jade)
        for j in range(3):
            prism(sign*(3.51+j*.16),5.97,3.85,.08,.19,6.6,gold)
    for j in range(17):
        a = (j-8)*pi/17
        prism(2.32*sin(a),7.12,4.3+2.32*cos(a),.43,.17,.055,gold,roll=a)
        if j%2==0:
            prism(2.19*sin(a),7.1,4.3+2.19*cos(a),.09,.18,.09,fire,roll=a+pi/4)
    for j in range(25):
        a = (j-12)*pi/25
        for r, width, mat in [(3,.42,blue), (2.74,.08,gold), (3.28,.1,gold)]:
            prism(r*sin(a), 6, 4.4+r*cos(a), r*.123, .65, width, mat, roll=a)
        prism(3*sin(a),5.62,4.4+3*cos(a),.11,.1,.11,gold,roll=a+pi/4)
    for sign in [-1, 1]:
        x = sign*3
        for z, w, h, mat in [(.32,1.22,.64,stone), (.7,1,.13,gold),
                             (2.5,.82,3.5,stone), (4.12,.96,.17,gold),
                             (4.33,1.24,.25,stone), (4.49,1.29,.08,gold)]:
            prism(x, 6, z, w, w, h, mat, 20 if w<1 else 4)
        for j in range(16):
            a = j*pi/8
            prism(x+.41*sin(a), 6+.41*cos(a), 2.5, .085,.085,3.22,stone,8)
        for z in [.88,1,3.88,4.02]:
            prism(x,6,z,.96,.96,.055,gold,16)
        # Cased opal lamps, suspended from matching brass drops.
        sx = sign*2.07
        height = [3.6,4.1,3.3,3.9,3.45,4.2][k]
        prism(sx,5.85,(height+6.65)/2,.028,.028,6.65-height,gold)
        for offset,w,h,mat in [(.52,.12,.22,gold),(.37,.37,.08,gold),
                                (0,.26,.69,fire),(-.37,.35,.08,gold),(-.49,.14,.18,gold)]:
            prism(sx,5.85,height+offset,w,w,h,mat,8)
        for dx in [-.1,.1]:
            prism(sx+dx,5.71,height,.023,.028,.68,gold)
        # Marble benches below the pendant lights.
        for z,w,h,mat in [(.2,.82,.4,blue),(.42,.89,.045,gold),(.51,.95,.13,stone)]:
            prism(sx,5.93,z,w,1.02,h,mat)
    for z,w,h,mat in [(.07,3,.14,stone),(.18,2.7,.1,gold),(.3,2.4,.15,blue),
                      (.68,1.75,.68,blue),(1,2,.09,gold),(1.1,2.2,.12,stone),
                      (1.18,1.85,.04,gold)]:
        prism(0,5.4,z,w,w,h,mat,12)
    for j in range(-5,6):
        prism(j*.1,4.5,.68,.035,.04,.5-abs(j)*.065,gold)
    prism(0,4.45,.68,.29,.05,.29,gold,roll=pi/4)
    prism(0,4.41,.68,.19,.05,.19,jade,roll=pi/4)
    prism(0,4.38,.68,.07,.05,.07,fire,roll=pi/4)
    for y,z,power,color in [(4.45,3.55,215,(1,.54,.25)),(6.7,5,180,(.21,.44,1))]:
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
uv = mesh.uv_layers.new()
for start, k in windows:
    for face in mesh.polygons:
        if not start <= face.vertices[0] < start+8:
            continue
        for loop in face.loop_indices:
            x,y,z = mesh.vertices[mesh.loops[loop].vertex_index].co
            u = (x*cos(k*pi/3)-y*sin(k*pi/3))/7.4+.5
            uv.data[loop].uv = ((k%3+u)/3, (1-k//3+(z-.2)/7.4)/2)
scene.collection.objects.link(bpy.data.objects.new('Gallery', mesh))
# Indexed triangles for the optional real-time walk. Prisms do not share
# vertices across materials, so one palette index per vertex is sufficient.
mesh.calc_loop_triangles()
assert len(mesh.vertices) < 65536
# Pack the whole mesh before touching the file, so a value out of range leaves the last good mesh in place.
colors = [0] * len(mesh.vertices)
for face in mesh.polygons:
    for vertex in face.vertices:
        colors[vertex] = face.material_index
packed = [struct.pack('<I', len(mesh.vertices))]
packed += [struct.pack('<4h', *(round(c*1000) for c in v.co), colors[v.index]) for v in mesh.vertices]
packed += [struct.pack('<3H', *tri.vertices) for tri in mesh.loop_triangles]
target = Path('assets/emergence/rotunda.bin')
partial = target.with_suffix('.bin.partial')
partial.write_bytes(b''.join(packed))
partial.replace(target)
if '--mesh-only' in sys.argv:
    sys.exit(0)

bpy.ops.object.camera_add(rotation=(pi/2,0,0))
scene.camera = bpy.context.object
scene.camera.data.type = 'PANO'
scene.camera.data.panorama_type = 'EQUIRECTANGULAR'
with TemporaryDirectory() as tmp:
    scene.render.filepath = tmp+'/view.png'
    for i in range(-1,6):
        near = i >= 0
        a = max(i,0)*pi/3
        name = ('plinth' + (str(i) if i else '')) if near else 'atrium'
        scene.render.resolution_x = 2400 if near else 4608
        scene.render.resolution_y = scene.render.resolution_x//2
        scene.camera.rotation_euler.z = -a
        scene.camera.location = (2.9*sin(a) if near else 0,2.9*cos(a) if near else 0,1.8)
        bpy.ops.render.render(write_still=True)
        art = Image.open(scene.render.filepath).convert('RGB').quantize(240)
        if near:
            w = scene.render.resolution_x//4
            art = art.crop((w,0,3*w,2*w))
        art.convert('RGB').save(Path('assets/emergence')/(name+'.webp'), quality=88, method=6)
