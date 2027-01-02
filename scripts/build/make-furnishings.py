#!/usr/bin/env python3
"""Models furnishings of the museum's rooms in Blender and writes them to assets/emergence/furnishings.js.

    /tmp/blender/bin/python scripts/build/make-furnishings.py [file to write]

(make-foliage.py says how to get Blender as a Python module.) Each piece stands on its own origin, in metres: the garden's stone lantern,
the post and the light of its lamps, and the sorting hall's desk and its swivel chair. The tools are those of make-fittings.py. A room's own numbers say what a part is made of
(materials.js), and the room works out the way its corners face, so a piece is only its corners, their materials and its triangles.
"""
import base64
import gzip
import sys
from importlib.machinery import SourceFileLoader
from math import cos, pi, sin
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve()
tools = SourceFileLoader("fittings", str(HERE.with_name("make-fittings.py"))).load_module()
TAU = tools.TAU
# The garden's numbers of what its lanterns are made of (flora.js).
GARDEN = {"brass": 0, "bronze": 3, "timber": 12, "paper": 26, "granite": 29}
# The great hall's (hallwork.js), which gives two of them a metal of the library.
HALL = {"bronze": 1, "gilt": 2, "opal": 5}
# And the sorting hall's (mailroom.js).
SORTING = {"brass": 0, "iron": 2, "leather": 3, "oak": 12}


def hexagon(a, round_=0.0):
    """How far out the side of a hexagon lies in the direction a, where its corners are 1 away. round_ bends it towards a circle."""
    side = cos(pi / 6) / cos((a + pi / 6) % (pi / 3) - pi / 6)
    return side + (1 - side) * round_


def corner(a):
    """1 at a corner of the hexagon, 0 in the middle of a side."""
    return abs((a / (pi / 3)) % 1 * 2 - 1) ** 2.2


def slab(w, half, low, high, kind, edge, at=(0, 0)):
    """A block with its edges taken off."""
    box = [(at[0] + x * half[0], at[1] + y * half[1], z) for z in (low, high) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    w.add(box, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], kind, bevel=edge, flat=True)


def yukimi():
    """A snow-viewing lantern: four bowed legs, a chamber of six windows and a broad hexagonal roof whose corners turn up."""
    w = tools.Work()
    for k in range(4):
        a = (k + 0.5) * TAU / 4
        line = [(0.262, -0.05), (0.262, 0.03), (0.240, 0.11), (0.190, 0.185), (0.110, 0.225), (0.02, 0.235)]
        w.tube([(d * sin(a), d * cos(a), z) for d, z in line], lambda t: 0.040 + 0.014 * sin(pi * t), 6, "granite")
    hexed = lambda a, t: hexagon(a, 0.10)
    w.turned([(0.02, 0.222), (0.175, 0.226), (0.225, 0.246), (0.228, 0.276), (0.205, 0.292), (0.02, 0.292)], 12, "granite", hexed)
    # The chamber: a sill, six posts, a lintel, and lit paper behind them.
    w.turned([(0.02, 0.285), (0.172, 0.288), (0.172, 0.308), (0.120, 0.311)], 6, "granite", flat=True)
    w.turned([(0.128, 0.300), (0.128, 0.476)], 6, "paper", flat=True)
    w.turned([(0.120, 0.466), (0.168, 0.469), (0.168, 0.492), (0.02, 0.495)], 6, "granite", flat=True)
    for k in range(6):
        a, b = k * TAU / 6, (k + 0.5) * TAU / 6
        w.tube([(0.150 * sin(a), 0.150 * cos(a), z) for z in (0.300, 0.478)], 0.0235, 6, "granite")
        if k % 2:
            # Every other window is latticed.
            for s in (-0.5, 0.5):
                x, y = 0.124 * sin(b) + s * 0.052 * cos(b), 0.124 * cos(b) - s * 0.052 * sin(b)
                w.tube([(x, y, 0.306), (x, y, 0.472)], 0.0062, 4, "granite")
            w.tube([(0.124 * sin(b) + s * 0.068 * cos(b), 0.124 * cos(b) - s * 0.068 * sin(b), 0.389) for s in (-1, 1)], 0.0062, 4, "granite")
    # The roof: hollow slopes, a thick edge, and the underside drawn back to the lintel.
    n, rows = 24, []
    for r, z, up in ((0.055, 0.668, 0), (0.110, 0.632, 0), (0.190, 0.585, 0.05), (0.285, 0.548, 0.30), (0.375, 0.526, 0.75), (0.440, 0.520, 1.0), (0.447, 0.500, 1.0), (0.428, 0.484, 0.95), (0.300, 0.492, 0.35), (0.150, 0.492, 0)):
        for i in range(n):
            a = TAU * i / n
            k = r * hexagon(a, 0.25 if r > 0.2 else 0.6)
            rows.append((k * sin(a), k * cos(a), z + 0.052 * up * corner(a)))
    m = len(rows) // n
    w.add(rows, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)], "granite")
    for k in range(6):
        a = k * TAU / 6
        line = [(0.060, 0.668), (0.190, 0.590), (0.310, 0.568), (0.415, 0.577), (0.462, 0.598), (0.470, 0.625), (0.446, 0.634)]
        w.tube([(d * sin(a), d * cos(a), z) for d, z in line], lambda t: 0.012 + 0.007 * t, 5, "granite")
    # A ring of lotus petals, and the jewel.
    w.turned([(0.030, 0.655), (0.078, 0.668), (0.086, 0.684), (0.060, 0.698), (0.030, 0.702), (0.054, 0.722), (0.064, 0.748), (0.050, 0.778), (0.020, 0.802), (0.001, 0.824)], 12, "granite", lambda a, t: 1 + (0.08 * abs(cos(3 * a)) if t < 0.3 else 0))
    return w.whole(1750)


def post():
    """The walk lamp's stand: a stone, a chamfered post with a collar, and the board its light stands on. The light goes at 0.865."""
    w = tools.Work()
    w.turned([(0.205, -0.03), (0.200, 0.055), (0.172, 0.105), (0.110, 0.128), (0.02, 0.130)], 14, "granite", lambda a, t: 1 + 0.05 * sin(2 * a + 1) + 0.03 * sin(5 * a))
    slab(w, (0.047, 0.047), 0.10, 0.665, "timber", 0.011)
    slab(w, (0.062, 0.062), 0.125, 0.165, "bronze", 0.006)
    # Four brackets curve out from the post to the board.
    for k in range(4):
        a = k * TAU / 4
        w.tube([(d * sin(a), d * cos(a), z) for d, z in ((0.040, 0.525), (0.060, 0.580), (0.095, 0.630), (0.138, 0.655))], 0.012, 5, "timber")
    slab(w, (0.160, 0.160), 0.655, 0.688, "timber", 0.007)
    return w.whole(600)


def light():
    """A paper light in a timber frame under a bronze roof. Its origin is the flame."""
    w = tools.Work()
    half, tall = 0.118, 0.160
    w.turned([(0.108 * 2 ** 0.5, -tall), (0.108 * 2 ** 0.5, tall)], 4, "paper", start=pi / 4, flat=True)
    for low, high in ((-0.178, -0.146), (0.140, 0.172)):
        slab(w, (half + 0.016, half + 0.016), low, high, "timber", 0.005)
    for x in (-1, 1):
        for y in (-1, 1):
            w.turned([(0.0195, -0.150), (0.0195, 0.145)], 4, "timber", at=(x * half, y * half), start=pi / 4, flat=True)
    for k in range(4):
        a = k * TAU / 4
        at = lambda side, z: (0.113 * sin(a) + side * cos(a), 0.113 * cos(a) - side * sin(a), z)
        # Bars: two upright, and two across in the upper half.
        for s in (-0.036, 0.036):
            w.tube([at(s, -0.15), at(s, 0.15)], 0.0042, 4, "timber")
        for z in (0.030, 0.088):
            w.tube([at(-0.112, z), at(0.112, z)], 0.0042, 4, "timber")
    # The roof's four slopes are hollow, and its corners lift. Rolls of bronze cover the ridges.
    n, rows = 16, []
    square = lambda a: cos(pi / 4) / cos(a % (pi / 2) - pi / 4)
    lifted = lambda a: abs((a / (pi / 2)) % 1 * 2 - 1) ** 3
    for r, z, up in ((0.045, 0.342, 0), (0.090, 0.305, 0), (0.170, 0.252, 0.10), (0.260, 0.218, 0.55), (0.335, 0.204, 1), (0.338, 0.190, 1), (0.320, 0.182, 1), (0.140, 0.180, 0)):
        for i in range(n):
            a = TAU * i / n
            k = r * square(a + 0.0)
            rows.append((k * sin(a + pi / 4), k * cos(a + pi / 4), z + 0.026 * up * lifted(a)))
    m = len(rows) // n
    w.add(rows, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)], "bronze")
    for k in range(4):
        a = (k + 0.5) * TAU / 4
        w.tube([(d * sin(a), d * cos(a), z) for d, z in ((0.045, 0.345), (0.170, 0.258), (0.260, 0.237), (0.345, 0.236), (0.362, 0.250))], 0.0095, 5, "bronze")
    w.turned([(0.052, 0.335), (0.058, 0.350), (0.030, 0.362), (0.024, 0.372), (0.040, 0.390), (0.036, 0.412), (0.012, 0.432), (0.001, 0.446)], 10, "brass")
    return w.whole(1100)


def frame(w, half, low, high, edges, kind):
    """A moulding round a rectangle: edges are (how far out, height) from its foot to its top, mitred at the corners."""
    rows = [(x * (half[0] + d), y * (half[1] + d), z) for d, z in edges for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    w.add(rows, [(4 * j + i, 4 * j + (i + 1) % 4, 4 * j + 4 + (i + 1) % 4, 4 * j + 4 + i) for j in range(len(edges) - 1) for i in range(4)], kind, smooth=False, flat=True)


def front(w, x, z, wide, tall, y):
    """A drawer's front, which looks south: a raised panel in a bead, with a brass plate and a ring to pull."""
    rows, steps = [], ((0, 0), (0, 0.010), (0.014, 0.014), (0.022, 0.006), (0.034, 0.006), (0.052, 0.014))
    for inner, out in steps:
        rows += [(x + a * (wide / 2 - inner), y - out, z + b * (tall / 2 - inner)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    last = 4 * (len(steps) - 1)
    w.add(rows, [(4 * j + i, 4 * j + (i + 1) % 4, 4 * j + 4 + (i + 1) % 4, 4 * j + 4 + i) for j in range(len(steps) - 1) for i in range(4)] + [(last, last + 1, last + 2, last + 3)], "oak", flat=True)
    lens = [(x + 0.034 * sin(a) * (1 + 0.5 * abs(sin(a))), y - 0.0165, z + 0.017 * cos(a)) for a in np.linspace(0, TAU, 14, endpoint=False)]
    w.add(lens, [tuple(range(14))[::-1]], "brass", flat=True)
    w.tube([(x + 0.024 * sin(a), y - 0.024 - 0.006 * sin(pi * k / 6), z + 0.004 - 0.026 * sin(pi * k / 6)) for k, a in enumerate(np.linspace(-pi / 2, pi / 2, 7))], 0.0032, 4, "brass")
    for side in (-1, 1):
        w.ball((x + side * 0.024, y - 0.022, z + 0.004), 0.0065, "brass", 6, 4)


def desk():
    """A partners' desk: a leather top in an oak frame, a frieze of three drawers and two pedestals of three. 1.42 by 0.80, 0.785 high."""
    w = tools.Work()
    half = (0.690, 0.380)
    frame(w, half, 0, 0, ((-0.02, 0.735), (0.000, 0.737), (0.008, 0.744), (0.010, 0.754), (0.018, 0.758), (0.020, 0.770), (0.014, 0.781), (0.004, 0.785), (-0.118, 0.785), (-0.121, 0.783)), "oak")
    inner = (half[0] - 0.121, half[1] - 0.121)
    w.add([(x * inner[0], y * inner[1], 0.7845) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "leather", flat=True)
    # A line of gilt tooling runs round the leather.
    frame(w, (inner[0] - 0.026, inner[1] - 0.026), 0, 0, ((0, 0.7849), (0.004, 0.7849)), "brass")
    slab(w, (0.668, 0.358), 0.628, 0.738, "oak", 0.003)
    for x, wide in ((-0.47, 0.345), (0, 0.50), (0.47, 0.345)):
        front(w, x, 0.683, wide, 0.088, -0.358)
    for s in (-1, 1):
        slab(w, (0.184, 0.342), 0.075, 0.632, "oak", 0.003, at=(s * 0.476, 0))
        frame(w, (0.184, 0.342), 0, 0, ((0.022, 0.0), (0.022, 0.062), (0.014, 0.074), (0.004, 0.082), (0.0, 0.090)), "oak")
        # The plinth belongs to its own pedestal.
        part = w.parts[-1][0]
        part.location.x = s * 0.476
        part.data.transform(part.matrix_basis.__class__.Translation((s * 0.476, 0, 0)))
        part.location.x = 0
        for k in range(3):
            front(w, s * 0.476, 0.179 + k * 0.178, 0.296, 0.164, -0.342)
        for side in (-1, 1):
            # Quarter columns, turned and reeded, at the corners that are seen.
            w.turned([(0.020, 0.092), (0.020, 0.112), (0.014, 0.120), (0.0155, 0.135), (0.0155, 0.570), (0.014, 0.585), (0.020, 0.593), (0.020, 0.628)], 10, "oak", lambda a, t: 1, at=(s * 0.476 + side * 0.172, -0.344))
    return w.whole(2900)


def chair():
    """A captain's swivel chair, which faces north: five feet on castors, a saddle seat of oak and leather, and a bow of turned spindles."""
    w = tools.Work()
    for k in range(5):
        a = k * TAU / 5
        place = lambda line: [(d * sin(a), d * cos(a), z) for d, z in line]
        w.tube(place([(0.030, 0.150), (0.090, 0.142), (0.170, 0.108), (0.235, 0.082), (0.262, 0.078)]), lambda t: 0.021 - 0.007 * t, 6, "oak")
        w.tube(place([(0.262, 0.078), (0.262, 0.044)]), 0.0075, 5, "brass")
        x, y = 0.266 * sin(a), 0.266 * cos(a)
        w.tube([(x - 0.011 * cos(a), y + 0.011 * sin(a), 0.022), (x + 0.011 * cos(a), y - 0.011 * sin(a), 0.022)], 0.022, 10, "brass")
    w.turned([(0.020, 0.100), (0.040, 0.112), (0.046, 0.140), (0.036, 0.168), (0.024, 0.182), (0.030, 0.200), (0.020, 0.215)], 12, "oak")
    w.turned([(0.015, 0.20), (0.015, 0.415)], 10, "iron")
    w.turned([(0.02, 0.405), (0.105, 0.410), (0.110, 0.425), (0.02, 0.430)], 12, "iron")
    # The seat, wider at the front and hollowed for who sits on it.
    n, rings = 24, ((0.02, 0.428), (0.80, 0.428), (0.96, 0.438), (1.0, 0.452), (0.97, 0.470), (0.90, 0.476), (0.60, 0.462), (0.25, 0.456), (0.02, 0.456))
    rows = []
    for d, z in rings:
        for i in range(n):
            a = TAU * i / n
            r = d * (0.232 + 0.012 * cos(a) + 0.010 * cos(2 * a + pi))
            rows.append((r * sin(a) * 1.04, r * cos(a), z))
    w.add(rows, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)], "oak")
    w.turned([(0.196, 0.470), (0.186, 0.484), (0.130, 0.488), (0.001, 0.482)], 20, "leather")
    # The bow: arms that sweep round into the back, and the crest over it.
    bow = lambda t: (0.262 * sin(pi + t) * 1.06, 0.250 * cos(pi + t))
    w.tube([(*bow(t), 0.680 + 0.022 * cos(t / 2)) for t in np.linspace(-2.05, 2.05, 21)], lambda t: 0.0165 + 0.005 * (abs(2 * t - 1) > 0.9), 7, "oak")
    w.tube([(bow(t)[0] * 1.10, bow(t)[1] * 1.10, 0.868 + 0.018 * cos(t)) for t in np.linspace(-0.92, 0.92, 11)], lambda t: 0.019 * (0.45 + 0.55 * sin(pi * min(1, max(0, t)) ** 1.0) ** 0.4), 7, "oak")
    spindle = lambda t: 0.0068 + 0.0062 * max(0, sin(pi * (2 * t % 1))) ** 2
    for t in np.linspace(-0.84, 0.84, 8):
        x, y = bow(t)
        w.tube([(x * (0.84 + 0.26 * q), y * (0.84 + 0.26 * q), 0.468 + 0.405 * q) for q in np.linspace(0, 1, 8)], spindle, 6, "oak")
    for t in (-1.95, -1.45, 1.45, 1.95):
        x, y = bow(t)
        w.tube([(x * (0.84 + 0.16 * q), y * (0.84 + 0.16 * q), 0.468 + 0.215 * q) for q in np.linspace(0, 1, 6)], lambda q: 0.0075 + 0.0075 * sin(pi * q) ** 2, 6, "oak")
    return w.whole(2800)


def pendant():
    """A lantern of the great hall, in eight sides: its origin is the middle of its light, and its rod goes on from 0.72 up."""
    w, n = tools.Work(), 8
    place = lambda a, r, z: (r * sin(a), r * cos(a), z)
    # Opal glass, a little wider at the top, with a waist of bronze a third of the way up.
    w.turned([(0.108, -0.350), (0.122, -0.120), (0.136, 0.120), (0.146, 0.350)], n, "opal", start=pi / n, flat=True)
    for k in range(n):
        a = (k + 0.5) * TAU / n
        w.tube([place(a, 0.116, -0.360), place(a, 0.154, 0.360)], 0.0085, 4, "bronze")
        # Between them a thin bar on each pane, which ends in a small arrow.
        b = k * TAU / n
        w.tube([place(b, 0.108, -0.350), place(b, 0.118, -0.095)], 0.0045, 3, "gilt")
        w.ball(place(b, 0.120, -0.080), 0.0125, "gilt", 4, 2, tall=1.9)
    for z, r in ((-0.135, 0.128), (0.245, 0.149)):
        w.turned([(r, z - 0.012), (r + 0.011, z), (r, z + 0.012)], n, "bronze", start=pi / n, flat=True)
    # The crown steps in and up like the tops of the doorways, with a fin over every corner.
    w.turned([(0.120, 0.345), (0.176, 0.348), (0.186, 0.360), (0.186, 0.384), (0.150, 0.392), (0.150, 0.428), (0.116, 0.438), (0.116, 0.478), (0.080, 0.490), (0.072, 0.540), (0.040, 0.565), (0.030, 0.620)], n, "bronze", start=pi / n, flat=True)
    for k in range(n):
        a, t = (k + 0.5) * TAU / n, 0.005
        # Each fin is a plate 10 mm thick.
        side = (cos(a) * t, -sin(a) * t)
        edge = [(0.176, 0.372), (0.206, 0.392), (0.198, 0.460), (0.158, 0.474), (0.148, 0.534), (0.106, 0.546), (0.090, 0.600), (0.030, 0.606)]
        rows = [(*[c + s * d for c, d in zip(place(a, r, z)[:2], side)], z) for s in (-1, 1) for r, z in edge]
        m = len(edge)
        w.add(rows, [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(i, i + m, (i + 1) % m + m, (i + 1) % m) for i in range(m)], "gilt", flat=True)
    w.turned([(0.030, 0.610), (0.044, 0.622), (0.044, 0.642), (0.022, 0.656), (0.030, 0.680), (0.014, 0.740)], 6, "gilt")
    # Its foot steps in and down to a drop.
    w.turned([(0.100, -0.345), (0.142, -0.348), (0.150, -0.360), (0.150, -0.380), (0.116, -0.390), (0.116, -0.418), (0.080, -0.428), (0.080, -0.452), (0.046, -0.462), (0.030, -0.490)], n, "bronze", start=pi / n, flat=True)
    w.turned([(0.030, -0.484), (0.040, -0.500), (0.026, -0.518), (0.038, -0.550), (0.030, -0.580), (0.001, -0.640)], 6, "gilt")
    return w.whole(1500)


def riding():
    """A ship's lantern of brass: a ribbed glass in a cage of six wires, under a vented cap. Its origin is the ring it hangs from."""
    w = tools.Work()
    w.tube([(0.016 * sin(a), 0, -0.014 + 0.016 * cos(a)) for a in np.linspace(0, TAU, 11)], 0.0035, 4, "gilt")
    w.turned([(0.006, -0.026), (0.012, -0.036), (0.022, -0.040), (0.024, -0.056), (0.046, -0.066), (0.050, -0.074), (0.032, -0.080), (0.034, -0.092), (0.064, -0.108), (0.068, -0.118), (0.056, -0.124)], 12, "gilt")
    w.turned([(0.040, -0.122), (0.050, -0.150), (0.053, -0.182), (0.050, -0.214), (0.040, -0.240)], 12, "opal")
    for z in (-0.160, -0.204):
        w.turned([(0.056, z - 0.003), (0.062, z), (0.056, z + 0.003)], 12, "gilt")
    for k in range(6):
        a = k * TAU / 6
        w.tube([(r * sin(a), r * cos(a), z) for r, z in ((0.056, -0.118), (0.061, -0.182), (0.052, -0.244))], 0.0034, 4, "gilt")
    w.turned([(0.040, -0.236), (0.058, -0.240), (0.062, -0.250), (0.058, -0.262), (0.038, -0.270), (0.030, -0.284), (0.001, -0.288)], 12, "gilt")
    return w.whole(900)


def bulb():
    """A lamp of the arches: a small globe of opal glass in a turned cup, which points the way the cup does, down."""
    w = tools.Work()
    w.turned([(0.026, 0.100), (0.030, 0.068), (0.050, 0.056), (0.050, 0.036)], 6, "bronze")
    w.turned([(0.040, 0.040), (0.058, 0.004), (0.046, -0.042), (0.001, -0.066)], 6, "opal")
    return w.whole(180)


PIECES = {pendant: HALL, bulb: HALL, riding: HALL, yukimi: GARDEN, post: GARDEN, light: GARDEN, desk: SORTING, chair: SORTING}


def main():
    file = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parents[2] / "assets/emergence/furnishings.js"
    lines = ["// Written by scripts/build/make-furnishings.py, which models these pieces in Blender. Do not edit it by hand.",
             "// Each: its corners' places in quarters of a millimetre, what they are made of, and its triangles. Numbers are stored as in fittings.js.",
             'const bytes = text => Uint8Array.from(atob(text),c => c.charCodeAt(0));',
             'function summed(text, each, out) { const b = bytes(text), n = b.length/2, m = n/each; for (let c=0,i=0;c<each;c++) for (let k=0,v=0;k<m;k++,i++) { const z = b[i]|b[n+i]<<8; out[k*each+c] = v += z>>>1^-(z&1); } return out; }',
             'const list = (kind, text, each = 1) => summed(text,each,new kind(atob(text).length/2));',
             'const piece = (at, material, index) => ({ at:list(Int16Array,at,3), material:list(Int16Array,material), index:list(Uint16Array,index) });']
    for make, numbers in PIECES.items():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        tools.MATERIALS[:] = list(numbers)
        at, _, material, index = make()
        # Corners that differ only in the way they face are one here.
        number = np.array(list(numbers.values()), np.int16)[material]
        corners, to = np.unique(np.column_stack([at, number]), axis=0, return_inverse=True)
        # A sliver that rounding has shut shows nothing.
        faces = to.ravel()[index].reshape(-1, 3)
        u, v = (corners[faces[:, k], :3].astype(float) - corners[faces[:, 0], :3] for k in (1, 2))
        index = faces[np.linalg.norm(np.cross(u, v), axis=1) > 0.5].ravel()
        # In the order the triangles meet them, neighbours have numbers close together, and the file packs better.
        order, first = np.unique(index, return_index=True)
        order = order[np.argsort(first)]
        new = np.empty(len(corners), int)
        new[order] = np.arange(len(order))
        corners, index = corners[order], new[index]
        text = ",".join('"' + base64.b64encode(part.tobytes()).decode() + '"' for part in (tools.differences(corners[:, :3], 3), tools.differences(corners[:, 3]), tools.differences(index)))
        lines.append(f"export const {make.__name__} = /* @__PURE__ */ piece({text});")
        print(make.__name__, len(corners), "corners,", len(index) // 3, "triangles", flush=True)
    file.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(file.stat().st_size // 1024, "kB,", len(gzip.compress(file.read_bytes())) // 1024, "kB sent")


if __name__ == "__main__":
    main()
