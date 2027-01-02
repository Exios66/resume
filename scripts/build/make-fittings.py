#!/usr/bin/env python3
"""Models the fittings of the museum's entrance in Blender and writes them to assets/emergence/fittings.js.

    /tmp/blender/bin/python scripts/build/make-fittings.py [file to write]

(make-foliage.py says how to get Blender as a Python module.) Five pieces, each standing on its own origin: the lamp standard with five
globes, the lotus of the pools' fountains, the lantern that hangs in the portico, the tripod of fire on the stairs' walls and the
armillary sphere below it. Leaves are
sculpted from a cage that Blender smooths, arrises are bevelled, and every piece is then thinned to the corners it can afford. A corner
is a place in quarters of a millimetre, the way it faces and its material. portico.js sets the pieces in their places.
Run make-entrance.mjs afterwards: the light is worked out for every corner.
"""
import base64
import math
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils.kdtree import KDTree
import numpy as np

TAU = 2 * math.pi
MATERIALS = ["bronze", "gilt", "verde", "lamp", "stone"]
sin, cos, pi = math.sin, math.cos, math.pi


class Work:
    """Parts of one piece, each a mesh of its own until they are joined."""

    def __init__(self):
        self.parts = []

    def add(self, at, faces, material, smooth=True, bevel=0.0, soften=0, thin=0.0, flat=False):
        mesh = bpy.data.meshes.new("part")
        mesh.from_pydata([tuple(map(float, p)) for p in at], [], [tuple(map(int, f)) for f in faces])
        mesh.validate()
        for f in mesh.polygons:
            f.use_smooth = not flat
        thing = bpy.data.objects.new("part", mesh)
        bpy.context.scene.collection.objects.link(thing)
        if soften:
            m = thing.modifiers.new("soft", "SUBSURF")
            m.levels = m.render_levels = soften
        if bevel:
            m = thing.modifiers.new("edge", "BEVEL")
            m.width, m.segments, m.limit_method, m.angle_limit, m.harden_normals = bevel, 2, "ANGLE", math.radians(40), True
        if thin:
            m = thing.modifiers.new("thin", "DECIMATE")
            m.ratio = thin
        self.parts.append((thing, MATERIALS.index(material)))

    def turned(self, profile, count, material, shape=None, at=(0, 0), start=0.0, **more):
        """Turned on a lathe from a profile of (radius, height). shape(angle, row) swells or cuts it as it goes round."""
        rows = []
        for j, (r, z) in enumerate(profile):
            for i in range(count):
                a = start + TAU * i / count
                k = shape(a, j / (len(profile) - 1)) if shape else 1
                rows.append((at[0] + r * k * sin(a), at[1] + r * k * cos(a), z))
        faces = [(j * count + i, (j + 1) * count + i, (j + 1) * count + (i + 1) % count, j * count + (i + 1) % count) for j in range(len(profile) - 1) for i in range(count)]
        self.add(rows, faces, material, **more)

    def tube(self, line, thick, sides, material, **more):
        line = np.asarray(line, float)
        n, rows, u = len(line), [], None
        for i, p in enumerate(line):
            way = line[min(i + 1, n - 1)] - line[max(i - 1, 0)]
            way /= np.linalg.norm(way)
            if u is None:
                u = np.cross(way, [0.3, 0.5, 0.81] if abs(way[2]) < 0.9 else [1, 0, 0])
            u = u - way * np.dot(u, way)
            u /= np.linalg.norm(u)
            v, r = np.cross(way, u), thick(i / (n - 1)) if callable(thick) else thick
            rows += [p + r * (cos(TAU * k / sides) * u + sin(TAU * k / sides) * v) for k in range(sides)]
        faces = [(j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + (i + 1) % sides, (j + 1) * sides + i) for j in range(n - 1) for i in range(sides)]
        faces += [tuple(range(sides))[::-1], tuple((n - 1) * sides + i for i in range(sides))]
        self.add(rows, faces, material, **more)

    def ball(self, at, r, material, across=16, up=10, tall=1.0):
        profile = [(r * sin(pi * j / up), at[2] - tall * r * cos(pi * j / up)) for j in range(up + 1)]
        self.turned([(max(p, 1e-5), z) for p, z in profile], across, material, at=at[:2])

    def leaf(self, line, wide, turn, material="bronze", at=(0, 0), lobes=3, cup=0.35, thin=0.0):
        """An acanthus leaf laid along a line of (distance from the axis, height), lobed at its sides and ribbed in the middle."""
        line, rows, n = np.asarray(line, float), [], len(line)
        for j, (r, z) in enumerate(line):
            t = j / (n - 1)
            half = wide * 0.5 * (sin(pi * min(1, 0.16 + 0.84 * t)) ** 0.6) * (0.74 + 0.30 * abs(sin(lobes * pi * t + 0.5)))
            way = line[min(j + 1, n - 1)] - line[max(j - 1, 0)]
            way /= np.linalg.norm(way)
            out = np.array([way[1], -way[0]])
            for s in (-1, -0.5, 0, 0.5, 1):
                lift = (-cup * abs(s) ** 1.6 + (0.16 if s == 0 else 0)) * half
                d, h = r + out[0] * lift, z + out[1] * lift
                side = half * s
                rows.append((at[0] + d * sin(turn) + side * cos(turn), at[1] + d * cos(turn) - side * sin(turn), h))
        faces = [(5 * j + i, 5 * j + i + 1, 5 * j + i + 6, 5 * j + i + 5) for j in range(n - 1) for i in range(4)]
        self.add(rows, faces, material, soften=0, thin=thin)

    def whole(self, budget):
        """All of it as one list of corners and triangles, thinned evenly to the number of triangles it may have."""
        graph = bpy.context.evaluated_depsgraph_get()
        table, at, normal, material, index = {}, [], [], [], []
        total = 0
        meshes = []
        for thing, kind in self.parts:
            mesh = bpy.data.meshes.new_from_object(thing.evaluated_get(graph))
            mesh.calc_loop_triangles()
            total += len(mesh.loop_triangles)
            meshes.append((mesh, kind))
        for mesh, kind in meshes:
            for tri in mesh.loop_triangles:
                a, b, c = (np.array(mesh.vertices[v].co) for v in tri.vertices)
                if np.linalg.norm(np.cross(b - a, c - a)) < 1e-9:
                    continue
                for v, loop in zip(tri.vertices, tri.loops):
                    p, q = mesh.vertices[v].co, mesh.corner_normals[loop].vector
                    key = (*[round(c * 4000) for c in p], *[max(-127, min(127, round(c * 127))) for c in q], kind)
                    if key not in table:
                        table[key] = len(at)
                        at.append(key[:3])
                        normal.append(key[3:6])
                        material.append(kind)
                    index.append(table[key])
        assert total <= budget, f"{total} triangles of {budget}"
        return np.array(at, "<i2"), np.array(normal, "i1"), np.array(material, "u1"), np.array(index, "<u2")


def from_afar(at, material, index, share=0.36):
    """Fewer triangles on the same corners: Blender takes edges away where that changes the shape least, and every corner it leaves
    goes back to the nearest one of the piece that is made of the same, so that the light worked out there serves both."""
    places, few, seen = at / 4000.0, [], set()
    for kind in np.unique(material):
        mine = index.reshape(-1, 3)[material[index.reshape(-1, 3)[:, 0]] == kind]
        used, faces = np.unique(mine, return_inverse=True)
        mesh = bpy.data.meshes.new("afar")
        mesh.from_pydata(places[used].tolist(), [], faces.reshape(-1, 3).tolist())
        bm = bmesh.new()
        bm.from_mesh(mesh)
        # Corners that differ only in their shading are one here, or the piece would come apart at its creases.
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.to_mesh(mesh)
        bm.free()
        thing = bpy.data.objects.new("afar", mesh)
        bpy.context.scene.collection.objects.link(thing)
        fewer = thing.modifiers.new("fewer", "DECIMATE")
        fewer.ratio, fewer.use_collapse_triangulate = share, True
        done = thing.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        nearest = KDTree(len(used))
        for k, place in enumerate(places[used]):
            nearest.insert(place, k)
        nearest.balance()
        to = [int(used[nearest.find(v.co)[1]]) for v in done.vertices]
        for face in done.polygons:
            tri = [to[k] for k in face.vertices]
            if len(set(tri)) == 3 and tuple(sorted(tri)) not in seen:
                seen.add(tuple(sorted(tri)))
                few += tri
        bpy.data.objects.remove(thing)
    return np.array(few, "<u2")


def fluted(n, deep):
    return lambda a, t: 1 - deep * (0.5 + 0.5 * cos(n * a)) ** 2


def swollen(n, deep):
    return lambda a, t: 1 + deep * (abs(sin(n * a / 2)) ** 0.7 - 0.6)


def beads(w, r, z, n, size, material="gilt", at=(0, 0)):
    for k in range(n):
        a = TAU * k / n
        w.ball((at[0] + r * sin(a), at[1] + r * cos(a), z), size * 1.15, material, 4, 2)


def bell(r0, z0, r1, z1, curl, n=5):
    """A line that climbs, leans out and rolls over at its tip."""
    out = []
    for j in range(n):
        t = j / (n - 1)
        out.append((r0 + (r1 - r0) * t ** 2.2 + curl * 0.35 * max(0, t - 0.72), z0 + (z1 - z0) * (t - curl * 2.2 * max(0, t - 0.74) ** 1.5)))
    return out


def volute(centre, r, turns, n, start, way=1, tight=0.16):
    """A scroll in the plane of an arm: (distance, height), winding in."""
    return [(centre[0] + r * (1 - (1 - tight) * j / (n - 1)) * cos(start + way * TAU * turns * j / (n - 1)), centre[1] + r * (1 - (1 - tight) * j / (n - 1)) * sin(start + way * TAU * turns * j / (n - 1))) for j in range(n)]


def lampstand():
    w = Work()
    # A plinth of green marble on a step, its edges taken off.
    for half, low, high, kind, edge in ((0.34, 0, 0.09, "verde", 0.016), (0.285, 0.09, 0.30, "verde", 0.014), (0.315, 0.30, 0.35, "verde", 0.014)):
        box = [(x * half, y * half, z) for z in (low, high) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        w.add(box, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], kind, bevel=edge, flat=True)
    w.turned([(0.27, 0.35), (0.275, 0.375), (0.25, 0.395), (0.225, 0.40), (0.235, 0.42), (0.215, 0.44)], 24, "bronze")
    # The foot: a bell in eight leaves, a ring of beads, and a swelling cut like a melon.
    w.turned([(0.20, 0.44), (0.165, 0.50), (0.125, 0.60), (0.100, 0.74), (0.092, 0.84)], 16, "bronze")
    for k in range(8):
        w.leaf(bell(0.205, 0.44, 0.150, 0.80 if k % 2 else 0.70, 0.5)[::1], 0.135, k * TAU / 8)
    w.turned([(0.092, 0.84), (0.118, 0.855), (0.118, 0.875), (0.095, 0.89)], 20, "gilt")
    w.turned([(0.085, 0.89), (0.128, 0.93), (0.140, 0.985), (0.118, 1.04), (0.078, 1.08)], 24, "bronze", swollen(12, 0.10))
    w.turned([(0.078, 1.08), (0.100, 1.095), (0.100, 1.115), (0.074, 1.13)], 18, "gilt")
    # The shaft, fluted, with a collar of leaves a third of the way up.
    w.turned([(0.070, 1.13), (0.066, 1.60), (0.060, 2.20), (0.053, 2.78)], 32, "bronze", fluted(16, 0.13))
    w.turned([(0.068, 1.72), (0.088, 1.735), (0.088, 1.76), (0.066, 1.775)], 18, "gilt")
    for k in range(6):
        w.leaf(bell(0.064, 1.775, 0.098, 1.96, 0.5), 0.062, k * TAU / 6)
    # Its capital, from which the arms spring.
    w.turned([(0.053, 2.78), (0.078, 2.795), (0.078, 2.82), (0.056, 2.835), (0.060, 2.90), (0.088, 3.00), (0.098, 3.05), (0.072, 3.08)], 18, "bronze")
    for k in range(8):
        w.leaf(bell(0.060, 2.83, 0.125, 3.03, 0.6), 0.060, (k + 0.5) * TAU / 8, "gilt" if k % 2 else "bronze")
    for k in range(4):
        a = k * TAU / 4
        place = lambda line: [(d * sin(a), d * cos(a), z) for d, z in line]
        # The arm dips, swings out and climbs to its cup, a scroll curls under it and a smaller one back over it.
        arm = [(0.075 + 0.445 * t, 2.985 - 0.115 * sin(pi * min(1, t * 1.25)) + 0.145 * t ** 3) for t in np.linspace(0, 1, 9)]
        w.tube(place(arm), lambda t: 0.021 - 0.005 * t, 6, "bronze")
        w.tube(place(volute((0.205, 2.800), 0.078, 1.35, 13, pi * 0.62, 1)), lambda t: 0.013 * (1 - 0.35 * t), 4, "bronze")
        w.tube(place(volute((0.385, 2.985), 0.055, 1.2, 10, -pi * 0.5, 1)), lambda t: 0.010 * (1 - 0.3 * t), 4, "bronze")
        w.ball((0.205 * sin(a), 0.205 * cos(a), 2.800), 0.019, "gilt", 6, 3)
        w.leaf([(0.13, 2.945), (0.19, 2.900), (0.26, 2.890), (0.33, 2.925), (0.375, 2.985)], 0.070, a, "bronze")
    for x, y, h in ((0, 0, 3.86), (0, 0.52, 3.42), (0, -0.52, 3.42), (0.52, 0, 3.42), (-0.52, 0, 3.42)):
        low = h - 0.205
        if not x and not y:
            w.turned([(0.050, 3.08), (0.040, 3.20), (0.034, 3.40), (0.040, low - 0.08)], 16, "bronze", fluted(8, 0.12))
        # The cup under the globe: a gadrooned bowl, a gallery of beads and a pierced crown over it.
        w.turned([(0.030, low - 0.085), (0.046, low - 0.065), (0.030, low - 0.045), (0.060, low - 0.020), (0.112, low + 0.020), (0.126, low + 0.045), (0.116, low + 0.050)], 16, "bronze", swollen(8, 0.07), at=(x, y))
        beads(w, 0.124, low + 0.053, 12, 0.0105, at=(x, y))
        w.ball((x, y, h), 0.205, "lamp", 20, 12)
        for k in range(4):
            a = (k + 0.5) * TAU / 4
            rib = [(x + 0.210 * sin(b) * sin(a), y + 0.210 * sin(b) * cos(a), h - 0.210 * cos(b)) for b in np.linspace(0.62, 2.86, 7)]
            w.tube(rib, 0.0052, 3, "bronze")
        w.turned([(0.066, h + 0.196), (0.072, h + 0.206), (0.050, h + 0.222), (0.022, h + 0.245), (0.030, h + 0.262), (0.012, h + 0.290), (0.001, h + 0.350)], 8, "gilt", at=(x, y))
    return w.whole(9300)


def fountain():
    """Stands in the water, whose surface is at -0.16."""
    w = Work()
    w.turned([(0.200, -0.30), (0.190, -0.16), (0.150, -0.09), (0.082, -0.03), (0.070, 0.03), (0.105, 0.055), (0.105, 0.072), (0.074, 0.085)], 20, "bronze")
    for k in range(8):
        w.leaf(bell(0.168, -0.15, 0.070, 0.045, 0.2, 5), 0.100, k * TAU / 8, "bronze", cup=0.25)
    # The bowl, cut in twenty gadroons, with a beaded lip and two rings of petals in it.
    w.turned([(0.074, 0.085), (0.190, 0.115), (0.300, 0.170), (0.372, 0.235), (0.392, 0.262)], 40, "bronze", swollen(20, 0.055))
    w.turned([(0.392, 0.262), (0.408, 0.274), (0.400, 0.288), (0.375, 0.282), (0.250, 0.235), (0.060, 0.215)], 40, "bronze")
    for k in range(10):
        w.leaf([(0.085, 0.215), (0.135, 0.270), (0.185, 0.330), (0.232, 0.352), (0.262, 0.338)], 0.105, k * TAU / 10, "gilt", lobes=1, cup=-0.45)
    for k in range(7):
        w.leaf([(0.048, 0.225), (0.074, 0.305), (0.094, 0.385), (0.120, 0.420)], 0.078, (k + 0.5) * TAU / 7, "gilt", lobes=1, cup=-0.45)
    w.turned([(0.050, 0.215), (0.044, 0.300), (0.030, 0.380), (0.022, 0.430), (0.028, 0.445), (0.012, 0.450)], 14, "bronze")
    return w.whole(1900)


def lantern():
    """Hangs: its origin is the middle of its light."""
    w, n = Work(), 8
    w.tube([(0, 0, 0.62), (0, 0, 2.0)], 0.012, 5, "bronze")
    w.ball((0, 0, 0.66), 0.040, "gilt", 10, 7)
    # The crown: a dome of eight ribs with a gallery of leaves standing round it.
    w.turned([(0.012, 0.63), (0.055, 0.585), (0.060, 0.555), (0.130, 0.520), (0.205, 0.455), (0.262, 0.395), (0.300, 0.385), (0.300, 0.360), (0.270, 0.345)], n, "bronze", start=pi / n, flat=True)
    for k in range(16):
        w.leaf([(0.285, 0.370), (0.300, 0.425), (0.318, 0.470), (0.345, 0.480)], 0.070, k * TAU / 16, "gilt", lobes=1, cup=0.2)
    w.turned([(0.262, -0.345), (0.292, 0.345)], n, "lamp", start=pi / n, flat=True)
    for k in range(n):
        a = (k + 0.5) * TAU / n
        w.tube([(0.268 * sin(a), 0.268 * cos(a), -0.35), (0.300 * sin(a), 0.300 * cos(a), 0.35)], 0.014, 5, "bronze")
        # Crossed glazing bars, and a small boss where they meet.
        b = k * TAU / n
        for s in (-1, 1):
            edge = lambda h, side: ((0.262 + 0.030 * (h + 0.345) / 0.69) * cos(pi / n) + 0.006, side * (0.262 + 0.030 * (h + 0.345) / 0.69) * sin(pi / n))
            line = []
            for h, side in ((-0.34, -s), (0.34, s)):
                out, by = edge(h, side)
                line.append((out * sin(b) + by * cos(b), out * cos(b) - by * sin(b), h))
            w.tube(line, 0.0050, 4, "bronze")
        w.ball((0.262 * sin(b), 0.262 * cos(b), 0), 0.017, "gilt", 6, 4)
    w.turned([(0.300, -0.345), (0.308, -0.365), (0.290, -0.385), (0.215, -0.420), (0.120, -0.475), (0.050, -0.500)], n, "bronze", start=pi / n, flat=True)
    w.turned([(0.050, -0.500), (0.062, -0.520), (0.034, -0.545), (0.040, -0.575), (0.020, -0.610), (0.001, -0.660)], 12, "gilt")
    return w.whole(1900)


def brazier():
    """A tripod after the Roman ones: three legs on paws, two rings, and a bowl of fire. The flame begins 1.80 above its foot."""
    w = Work()
    w.turned([(0.58, 0), (0.58, 0.06), (0.555, 0.085), (0.52, 0.10), (0.02, 0.10)], 32, "verde")
    for k in range(3):
        a = k * TAU / 3 + pi
        place = lambda line: [(d * sin(a), d * cos(a), z) for d, z in line]
        leg = [(0.415, 0.13), (0.385, 0.20), (0.330, 0.34), (0.270, 0.56), (0.245, 0.80), (0.262, 1.04), (0.318, 1.26), (0.385, 1.44), (0.425, 1.58), (0.440, 1.70)]
        w.tube(place(leg), lambda t: 0.034 - 0.012 * sin(pi * t), 8, "bronze")
        for s in (-1, 0, 1):
            # The paw's three toes.
            side = 0.034 * s
            w.ball((0.445 * sin(a) + side * cos(a), 0.445 * cos(a) - side * sin(a), 0.125), 0.030, "bronze", 8, 5, 0.9)
        w.leaf([(0.375, 0.215), (0.325, 0.37), (0.285, 0.55), (0.300, 0.66)], 0.13, a, "bronze")
        w.leaf([(0.350, 1.28), (0.418, 1.43), (0.470, 1.56), (0.525, 1.60)], 0.15, a, "gilt")
        w.tube(place(volute((0.400, 1.24), 0.060, 1.3, 15, pi * 0.75, -1)), lambda t: 0.012 * (1 - 0.3 * t), 6, "bronze")
    for r, z, t in ((0.255, 0.70, 0.013), (0.250, 0.92, 0.013)):
        w.tube([(r * sin(b), r * cos(b), z) for b in np.linspace(0, TAU, 33)], t, 6, "gilt")
    # An urn of green marble stands between the legs.
    w.turned([(0.10, 0.10), (0.115, 0.13), (0.050, 0.19), (0.045, 0.24), (0.110, 0.34), (0.168, 0.48), (0.160, 0.60), (0.080, 0.68), (0.066, 0.74), (0.100, 0.78), (0.020, 0.80)], 24, "verde")
    w.turned([(0.05, 1.36), (0.20, 1.40), (0.36, 1.52), (0.475, 1.68), (0.515, 1.77)], 48, "bronze", swollen(24, 0.045))
    w.turned([(0.515, 1.77), (0.545, 1.785), (0.545, 1.82), (0.505, 1.825), (0.47, 1.79), (0.30, 1.765), (0.02, 1.76)], 48, "bronze")
    # Coals.
    for k in range(26):
        r, a = 0.40 * math.sqrt((k + 0.5) / 26), k * 2.39996
        w.ball((r * sin(a), r * cos(a), 1.795 - 0.05 * r), 0.058, "lamp", 5, 3, 0.7)
    beads(w, 0.536, 1.840, 36, 0.0125)
    w.turned([(0.05, 1.36), (0.07, 1.33), (0.04, 1.30), (0.05, 1.27), (0.001, 1.20)], 12, "gilt")
    return w.whole(5800)


def armillary():
    """The rings of the heavens round a lamp 1.42 above its foot: horizon, meridian, equator, tropics and the sun's path."""
    w, mid = Work(), 1.42
    w.turned([(0.56, 0), (0.56, 0.055), (0.535, 0.08), (0.50, 0.09), (0.50, 0.115), (0.02, 0.115)], 32, "verde")
    w.turned([(0.40, 0.115), (0.41, 0.15), (0.36, 0.175), (0.30, 0.18)], 28, "bronze")
    w.turned([(0.235, 0.18), (0.150, 0.25), (0.085, 0.34), (0.070, 0.40)], 16, "bronze")
    for k in range(8):
        w.leaf(bell(0.245, 0.18, 0.150, 0.39 if k % 2 else 0.33, 0.5), 0.17, k * TAU / 8)
    w.turned([(0.070, 0.40), (0.110, 0.42), (0.110, 0.445), (0.075, 0.46), (0.130, 0.52), (0.140, 0.56), (0.085, 0.62), (0.060, 0.66)], 20, "gilt")

    def ring(r, wide, thick, tilt, turn, kind, n=48):
        """A flat band, its two edges raised."""
        section = [(-thick, -wide), (thick, -wide), (thick * 0.3, -wide * 0.66), (thick * 0.3, wide * 0.66), (thick, wide), (-thick, wide)]
        rows = []
        for i in range(n):
            a = TAU * i / n
            for d, h in section:
                x, y, z = (r + d) * cos(a), (r + d) * sin(a), h
                y, z = y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)
                rows.append((x * cos(turn) - y * sin(turn), x * sin(turn) + y * cos(turn), z + mid))
        m = len(section)
        w.add(rows, [(i * m + k, ((i + 1) % n) * m + k, ((i + 1) % n) * m + (k + 1) % m, i * m + (k + 1) % m) for i in range(n) for k in range(m)], kind)

    lean = math.radians(48)
    ring(0.715, 0.045, 0.010, 0, 0, "gilt")
    ring(0.690, 0.026, 0.010, pi / 2, pi / 2, "bronze")
    ring(0.660, 0.026, 0.010, pi / 2, 0, "bronze")
    ring(0.632, 0.030, 0.008, lean, 0, "gilt")
    ring(0.604, 0.044, 0.008, lean - math.radians(23.4), 0, "gilt")
    # The cradle that holds the horizon: four arms that sweep up from the foot.
    for k in range(4):
        a = (k + 0.5) * TAU / 4
        line = [(0.055, 0.655), (0.17, 0.70), (0.34, 0.80), (0.52, 0.97), (0.655, 1.19), (0.705, 1.375)]
        w.tube([(d * sin(a), d * cos(a), z) for d, z in line], lambda t: 0.021 - 0.007 * t, 7, "bronze")
        w.leaf([(0.15, 0.715), (0.27, 0.775), (0.38, 0.865), (0.47, 0.985)], 0.085, a, "gilt", cup=0.2)
        w.ball((0.705 * sin(a), 0.705 * cos(a), 1.375), 0.030, "gilt", 8, 5)
    # The world's axis, with a point and a feather, and the lamp in the middle that stands for the sun.
    axis = np.array([0, -sin(lean), cos(lean)])
    w.tube([axis * t + [0, 0, mid] for t in (-0.86, 0, 0.90)], 0.011, 6, "gilt")
    for s in (-1, 1):
        p = axis * 0.88 * s + [0, 0, mid]
        w.ball(p, 0.034, "gilt", 8, 5)
    w.ball((0, 0, mid), 0.155, "lamp", 20, 12)
    for k in range(6):
        a = k * TAU / 6
        w.tube([(0.160 * sin(b) * sin(a), 0.160 * sin(b) * cos(a), mid - 0.160 * cos(b)) for b in np.linspace(0.1, 3.04, 8)], 0.0045, 3, "bronze")
    return w.whole(5800)


def differences(numbers, each=1):
    """Every number less the one before it, each coordinate by itself, with the sign in the lowest bit: first all low bytes and
    then all high ones. Packed for sending, the pieces take a third of what the plain numbers do."""
    rows = np.asarray(numbers).reshape(-1, each).astype(np.int32)
    step = np.diff(rows, axis=0, prepend=0).T.ravel()
    code = np.where(step < 0, -2 * step - 1, 2 * step)
    assert code.max() < 65536
    return np.concatenate([code & 255, code >> 8]).astype(np.uint8)


def main():
    file = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "assets/emergence/fittings.js"
    lines = ["// Written by scripts/build/make-fittings.py, which models these pieces in Blender. Do not edit it by hand.",
             "// Each: its corners' places in quarters of a millimetre, the way they face, their materials, the triangles, and the few that are drawn from afar.",
             "// Every number is stored as its difference from the one before (corners: each coordinate by itself), low bytes first and then high ones.",
             'const bytes = text => Uint8Array.from(atob(text),c => c.charCodeAt(0));',
             'function summed(text, each, out) { const b = bytes(text), n = b.length/2, m = n/each; for (let c=0,i=0;c<each;c++) for (let k=0,v=0;k<m;k++,i++) { const z = b[i]|b[n+i]<<8; out[k*each+c] = v += z>>>1^-(z&1); } return out; }',
             'const list = (kind, text, each = 1) => summed(text,each,new kind(atob(text).length/2));',
             'const piece = (at, normal, material, index, few) => ({ at:list(Int16Array,at,3), normal:list(Int8Array,normal,3), material:bytes(material), index:list(Uint16Array,index), few:list(Uint16Array,few) });',
             "export const names = " + str(MATERIALS).replace("'", '"') + ";"]
    for make in (lampstand, fountain, lantern, brazier, armillary):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        at, normal, material, index = make()
        assert len(at) < 65536
        few = from_afar(at, material, index)
        text = ",".join('"' + base64.b64encode(part.tobytes()).decode() + '"' for part in (differences(at, 3), differences(normal, 3), material, differences(index), differences(few)))
        lines.append(f"export const {make.__name__} = /* @__PURE__ */ piece({text});")
        print(make.__name__, len(at), "corners,", len(index) // 3, "triangles,", len(few) // 3, "from afar", flush=True)
    file.write_text("\n".join(lines) + "\n", encoding="utf-8")
    import gzip
    print(file.stat().st_size // 1024, "kB,", len(gzip.compress(file.read_bytes())) // 1024, "kB sent")


if __name__ == "__main__":
    main()
