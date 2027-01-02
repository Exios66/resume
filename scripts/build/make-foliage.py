#!/usr/bin/env python3
"""Models the leaves of the museum's entrance in Blender and writes their pictures to assets/emergence/firmament/.

    python3 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1 pillow
    /tmp/blender/bin/python scripts/build/make-foliage.py [folder to write to]

Eight pieces, each 512 pixels square and one below the other: three sprays of Italian cypress, a young cypress shoot, two twigs of
box, the face of a clipped box hedge and a piece of turf. The hedge and the turf repeat without a seam.

foliage.webp holds the colour of each (as its square root) already darkened where its own leaves shut out the sky, and how much of a
pixel is leaf. foliage-relief.webp holds the way a leaf faces (red to the right, green up) and, in blue, how deep in the piece it lies.
grove.js says where they go. The same seed gives the same leaves. It takes about a minute on four processors.
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

SIDE, TAU = 512, 2 * math.pi
rng = np.random.default_rng(31)


def unit(v):
    return v / max(1e-9, np.linalg.norm(v))


class Piece:
    """Corners with a colour each, gathered into one mesh."""

    def __init__(self):
        self.at, self.hue, self.faces = [], [], []

    def cord(self, line, thick, hue):
        """A green shoot: a tube of four sides along a line, beaded by the scales that clothe it."""
        line, first, sides = np.asarray(line), len(self.at), 4
        for i, p in enumerate(line):
            way = unit(line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)])
            u = unit(np.cross(way, [0.0, 1.0, 0.0]) + 1e-6)
            v = np.cross(way, u)
            t = i / (len(line) - 1)
            r = thick * (1 - 0.72 * t) * (1.18 if i % 2 else 0.86)
            for k in range(sides):
                a = TAU * k / sides
                self.at.append(p + r * (math.cos(a) * u + math.sin(a) * v))
                self.hue.append(np.asarray(hue) * (1 + 0.25 * t))
            if i:
                a, b = first + (i - 1) * sides, first + i * sides
                self.faces += [(a + k, a + (k + 1) % sides, b + (k + 1) % sides, b + k) for k in range(sides)]

    def leaf(self, foot, way, face, long, wide, hue):
        """An oval leaf, folded a little along its midrib and bent back at its tip."""
        way, face = unit(np.asarray(way, float)), np.asarray(face, float)
        side = unit(np.cross(way, face))
        face, first, rows = np.cross(side, way), len(self.at), 5
        for i in range(rows):
            t = i / (rows - 1)
            half = wide * 0.5 * math.sin(math.pi * min(1, 0.06 + 0.94 * t) ** 0.85)
            mid = np.asarray(foot) + way * long * t - face * long * 0.16 * t * t
            for s in (-1, 0, 1):
                self.at.append(mid + side * half * s + face * half * 0.34 * abs(s))
                self.hue.append(np.asarray(hue) * (1.22 if s == 0 else 1.0))
            if i:
                a, b = first + 3 * (i - 1), first + 3 * i
                self.faces += [(a, a + 1, b + 1, b), (a + 1, a + 2, b + 2, b + 1)]


OLD, YOUNG, WOOD = np.array([0.020, 0.047, 0.026]), np.array([0.070, 0.118, 0.042]), np.array([0.085, 0.060, 0.038])


def cypress(tall, wide, seed, loose=1.0):
    """A feather of scale-leaved shoots, three times branched. It stands on its foot, 1 high."""
    own, piece = np.random.default_rng(seed), Piece()

    def grow(foot, way, long, level, age):
        n = max(3, int(long / 0.011) + 1)
        line, p, d = [np.array(foot, float)], np.array(foot, float), unit(np.array(way, float))
        drift = own.normal(0, 0.10, 3) * [1, 0.7, 0.4]
        for _ in range(n - 1):
            d = unit(d + drift * 0.16 + np.array([0, 0, 0.05 + 0.05 * level]))
            p = p + d * long / (n - 1)
            line.append(p.copy())
        hue = WOOD if level == 0 else OLD + (YOUNG - OLD) * np.clip(age + own.normal(0, 0.16), 0, 1)
        piece.cord(line, [0.0085, 0.0074, 0.0068, 0.0060][level], hue)
        if level == 3:
            return
        gap, s = [0.040, 0.019, 0.0135][level], 1 if own.random() < 0.5 else -1
        for k in np.arange(0.04 if level else 0.05, 1.0, gap / long):
            i = min(n - 2, int(k * (n - 1)))
            d = unit(line[i + 1] - line[i])
            s = -s
            # Shoots leave it by turns to the left and to the right, now and then to the front.
            out = np.array([s * d[2], 0, -s * d[0]]) + own.normal(0, [0.06, 0.55, 0.06])
            lean = math.radians(own.uniform(26, 50) if level else own.uniform(20, 44))
            reach = [wide * math.sin(math.pi * min(1, 0.10 + 0.90 * k) ** 0.72), long * 0.44 * (1 - 0.72 * k), long * 0.46 * (1 - 0.6 * k)][level]
            reach *= (own.uniform(0.38, 1.22) * loose) if level == 0 else own.uniform(0.62, 1.12)
            if reach > 0.010:
                grow(line[i], d * math.cos(lean) + unit(out) * math.sin(lean), reach, level + 1, 0.25 + 0.3 * level * k + 0.30 * k)

    grow([0, 0, 0.005], [own.normal(0, 0.04), 0, 1], tall, 0, 0)
    return piece


def box_hue(own):
    young = own.random() ** 2.2
    return np.array([0.032, 0.070, 0.022]) * (1 - young) + np.array([0.135, 0.205, 0.052]) * young


def twig(seed):
    """Shoots of box: pairs of small leaves, each pair across the last."""
    own, piece = np.random.default_rng(seed), Piece()
    for _ in range(15):
        a = own.uniform(-1.05, 1.05)
        foot, way = np.array([own.normal(0, 0.03), own.normal(0, 0.02), 0.01]), unit(np.array([math.sin(a), own.normal(0, 0.5), math.cos(a)]))
        long, p, turn = own.uniform(0.48, 0.90) * (1 - 0.22 * abs(a)), np.array([0.0, 0, 0]), own.uniform(0, TAU)
        line = [foot]
        for _ in range(12):
            way = unit(way + [0, 0, 0.07])
            line.append(line[-1] + way * long / 12)
        piece.cord(line, 0.0075, WOOD)
        for i in range(2, 13):
            p, u = line[i], unit(np.cross(way, [0.3, 1, 0.1]))
            v = np.cross(way, u)
            for s in (0, math.pi):
                h = turn + s + i * math.pi / 2
                out = math.cos(h) * u + math.sin(h) * v
                size = own.uniform(0.085, 0.13) * (1 - 0.25 * (i / 12) ** 3)
                piece.leaf(p, out + way * own.uniform(0.35, 0.9), way - 0.3 * out + own.normal(0, 0.2, 3), size, size * 0.56, box_hue(own))
    return piece


def around(scatter):
    """The same leaves again on every side, so that the edges meet."""
    whole = Piece()
    for x in (-1, 0, 1):
        for z in (-1, 0, 1):
            at = np.asarray(scatter.at) + [x, 0, z]
            # Only what comes into the picture, or near enough to shade it.
            near = (abs(at[:, 0]) < 0.62) & (at[:, 2] > -0.12) & (at[:, 2] < 1.12)
            faces = [f for f in scatter.faces if near[f[0]]]
            used = sorted({k for f in faces for k in f})
            of = {k: len(whole.at) + i for i, k in enumerate(used)}
            whole.at += [at[k] for k in used]
            whole.hue += [scatter.hue[k] for k in used]
            whole.faces += [tuple(of[k] for k in f) for f in faces]
    return whole


def hedge():
    """A square of clipped box, seen from in front: leaves at every depth, and the cut ones on top."""
    piece = Piece()
    for k in range(2600):
        deep = rng.random() ** 0.6 * 0.20
        foot = np.array([rng.uniform(-0.5, 0.5), deep, rng.uniform(0, 1)])
        face = unit(np.array([rng.normal(0, 0.62), -1, rng.normal(0.35, 0.62)]))
        h = rng.uniform(0, TAU)
        way = np.array([math.cos(h), rng.normal(0, 0.25), math.sin(h)])
        size = rng.uniform(0.040, 0.066)
        piece.leaf(foot, way - face * np.dot(way, face), face, size, size * 0.58, box_hue(rng) * (1.05 - 2.2 * deep))
    return around(piece)


def turf():
    """A square of mown grass from above: blades that lean every way, and a few daisies' leaves among them."""
    piece = Piece()
    for k in range(5200):
        foot = np.array([rng.uniform(-0.5, 0.5), 0.10 * rng.random(), rng.uniform(0, 1)])
        h, lean = rng.uniform(0, TAU), rng.uniform(0.35, 1.5)
        young = rng.random()
        hue = np.array([0.040, 0.082, 0.022]) * (1 - young) + np.array([0.110, 0.170, 0.050]) * young
        if rng.random() < 0.05:
            hue = np.array([0.20, 0.17, 0.085])
        way = np.array([math.cos(h) * lean, -1, math.sin(h) * lean])
        piece.leaf(foot, way, np.array([math.cos(h), 0.5, math.sin(h)]), rng.uniform(0.05, 0.10), rng.uniform(0.006, 0.010), hue)
    return around(piece)


def material(kind):
    """Gives back a colour and nothing else: the leaf's own in the sky's light, or the way it faces."""
    made = bpy.data.materials.new(kind)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    nodes.clear()
    out, glow = nodes.new("ShaderNodeOutputMaterial"), nodes.new("ShaderNodeEmission")
    links.new(glow.outputs[0], out.inputs[0])
    if kind == "colour":
        hue, shut, both = nodes.new("ShaderNodeVertexColor"), nodes.new("ShaderNodeAmbientOcclusion"), nodes.new("ShaderNodeVectorMath")
        hue.layer_name, shut.samples, both.operation = "hue", 8, "MULTIPLY"
        shut.inputs["Distance"].default_value = 0.22
        links.new(hue.outputs["Color"], both.inputs[0])
        links.new(shut.outputs["Color"], both.inputs[1])
        links.new(both.outputs[0], glow.inputs[0])
    else:
        # A leaf seen from behind faces us all the same.
        shape, half = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeVectorMath")
        half.operation, half.inputs[1].default_value, half.inputs[2].default_value = "MULTIPLY_ADD", (0.5, 0.5, 0.5), (0.5, 0.5, 0.5)
        links.new(shape.outputs["Normal"], half.inputs[0])
        links.new(half.outputs[0], glow.inputs[0])
    return made


def stage():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.device, scene.cycles.samples = "CYCLES", "CPU", 24
    scene.cycles.use_denoising, scene.cycles.seed = False, 7
    scene.cycles.max_bounces = scene.cycles.transparent_max_bounces = 1
    scene.render.resolution_x = scene.render.resolution_y = SIDE
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_depth = "32"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Raw"
    scene.view_layers[0].use_pass_z = True
    lens = bpy.data.cameras.new("lens")
    lens.type, lens.ortho_scale, lens.clip_start, lens.clip_end = "ORTHO", 1.0, 0.01, 10
    eye = bpy.data.objects.new("eye", lens)
    eye.location, eye.rotation_euler = (0, -2, 0.5), (math.pi / 2, 0, 0)
    scene.collection.objects.link(eye)
    scene.camera = eye
    return scene


def seen(scene, mesh, kind, folder):
    mesh.materials.clear()
    mesh.materials.append(bpy.data.materials.get(kind) or material(kind))
    scene.render.filepath = str(Path(folder) / (kind + ".exr"))
    bpy.ops.render.render(write_still=True)
    picture = bpy.data.images.load(scene.render.filepath)
    picture.colorspace_settings.name = "Non-Color"
    raw = np.empty(SIDE * SIDE * 4, np.float32)
    picture.pixels.foreach_get(raw)
    bpy.data.images.remove(picture)
    return raw.reshape(SIDE, SIDE, 4)[::-1]


def spread(rgb, cover):
    """Colour for the pixels round a leaf, from the nearest leaf, so that no edge turns dark when it is made smaller."""
    out, known = rgb.copy(), cover > 0.02
    out[known] = rgb[known] / cover[known][:, None]
    step = 1
    while step < SIDE and not known.all():
        sums, count = np.zeros_like(out), np.zeros(known.shape)
        for dy in (-step, 0, step):
            for dx in (-step, 0, step):
                near = np.roll(known, (dy, dx), (0, 1))
                sums += np.roll(out, (dy, dx), (0, 1)) * near[..., None]
                count += near
        new = ~known & (count > 0)
        out[new] = sums[new] / count[new][:, None]
        known |= new
        step = max(step + 1, int(step * 1.6))
    return out


def main():
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "assets/emergence/firmament"
    scene = stage()
    pieces = [cypress(0.97, 0.44, 5), cypress(0.97, 0.47, 11, 1.1), cypress(0.95, 0.40, 23), cypress(0.97, 0.25, 42, 0.9), twig(3), twig(8), hedge(), turf()]
    colours, reliefs = [], []
    with tempfile.TemporaryDirectory() as work:
        for k, piece in enumerate(pieces):
            mesh = bpy.data.meshes.new("piece")
            mesh.from_pydata([tuple(p) for p in piece.at], [], piece.faces)
            hue = mesh.color_attributes.new("hue", "FLOAT_COLOR", "POINT")
            hue.data.foreach_set("color", np.column_stack([np.clip(piece.hue, 0, 1), np.ones(len(piece.hue))]).astype(np.float32).ravel())
            for face in mesh.polygons:
                face.use_smooth = True
            mesh.update()
            thing = bpy.data.objects.new("piece", mesh)
            scene.collection.objects.link(thing)
            colour, way = seen(scene, mesh, "colour", work), seen(scene, mesh, "way", work)
            cover = np.clip(colour[..., 3], 0, 1)
            rgb = spread(colour[..., :3], cover)
            # Seen from the south: x to the right, z up, and y away from us.
            facing = spread(way[..., :3], np.clip(way[..., 3], 0, 1)) * 2 - 1
            shut = np.clip(rgb.max(-1) / 0.16, 0, 1)
            colours.append(np.dstack([np.sqrt(np.clip(rgb * 2.2, 0, 1)), cover]))
            reliefs.append(np.dstack([facing[..., 0] * 0.5 + 0.5, facing[..., 2] * 0.5 + 0.5, shut]))
            bpy.data.objects.remove(thing)
            bpy.data.meshes.remove(mesh)
            print(k, len(piece.at), "corners, covers", round(float(cover.mean()), 3), flush=True)
    whole = (np.clip(np.vstack(colours), 0, 1) * 255 + 0.5).astype(np.uint8)
    # Both are written in full before either takes the old one's place: a colour and a relief that do not belong together would show.
    relief = Image.fromarray((np.clip(np.vstack(reliefs), 0, 1) * 255 + 0.5).astype(np.uint8), "RGB").resize((256, 2048), Image.LANCZOS)
    with tempfile.TemporaryDirectory(dir=folder) as ready:
        Image.fromarray(whole, "RGBA").save(Path(ready) / "foliage.webp", quality=55, alpha_quality=30, method=6, exact=True)
        relief.save(Path(ready) / "foliage-relief.webp", quality=50, method=6)
        for name in ("foliage.webp", "foliage-relief.webp"):
            (Path(ready) / name).replace(folder / name)
    for name in ("foliage.webp", "foliage-relief.webp"):
        print(name, (folder / name).stat().st_size // 1024, "kB")


main()
