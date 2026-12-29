"""Sculpts the seated Swayambhu Buddha and saves it as a .blend file.

Run from the repository root:
  Blender -b --factory-startup -P tools/blender/swayambhu_buddha.py -- out.blend [preview-dir]

All coordinates below use the game's axes: x right, y up, z towards the viewer.
Units are metres before the pedestal scale. Blender's axes are applied on output.
"""
import math
import sys

import bmesh
import bpy
import numpy as np
import openvdb
from mathutils import Vector
from mathutils.bvhtree import BVHTree

GOLD, ROBE, HEM = '#f2b33d', '#cf6a3f', '#b9552f'
BLUE, HALO, HAIR = '#356aa3', '#79c4bd', '#28496e'
LIFT = 0.34  # the lotus base raises everything above it
rng = np.random.default_rng(7)


def rgb(h):
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])


# ---- signed distance shapes ------------------------------------------------
class Field:
    def __init__(self, lo, hi, voxel):
        self.lo, self.voxel = np.array(lo, float), voxel
        n = [int((b - a) / voxel) + 1 for a, b in zip(lo, hi)]
        axes = [np.float32(l + voxel * np.arange(k)) for l, k in zip(lo, n)]
        self.x, self.y, self.z = np.meshgrid(*axes, indexing='ij')

    def ball(self, c, r):
        r = np.broadcast_to(np.array(r, float), 3)
        q = [(a - b) / s for a, b, s in zip((self.x, self.y, self.z), c, r)]
        k0 = np.sqrt(sum(v * v for v in q))
        k1 = np.sqrt(sum((v / s) ** 2 for v, s in zip(q, r)))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

    def block(self, c, r, p=2.8):
        """An ellipsoid with squarer sides as p grows."""
        k = sum(np.abs((a - b) / s) ** p for a, b, s in zip((self.x, self.y, self.z), c, r)) ** (1 / p)
        return (k - 1) * min(r)

    def limb(self, a, b, r, s=None, squash=(1, 1, 1)):
        s = r if s is None else s
        w = np.array(squash, float)
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / w
        p = [(v - o) / k for v, o, k in zip((self.x, self.y, self.z), a, w)]
        t = np.clip(sum(v * k for v, k in zip(p, d)) / max(1e-9, d @ d), 0, 1)
        dist = np.sqrt(sum((v - t * k) ** 2 for v, k in zip(p, d)))
        return (dist - (r + (s - r) * t)) * w.min()

    def chain(self, pts, k=0.02):
        out = None
        for (a, r), (b, s) in zip(pts, pts[1:]):
            out = join(out, self.limb(a, b, r, s), k)
        return out

    def mesh(self, d):
        d = np.pad(d, 1, constant_values=1.0).astype(np.float32)
        grid = openvdb.FloatGrid(1.0)
        grid.copyFromArray(d)
        points, quads = grid.convertToQuads(0.0)
        return (points - 1) * self.voxel + self.lo, quads


def join(a, b, k=0.05):
    if a is None:
        return b
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def cut(a, b, k=0.02):
    return -join(-a, b, k)


# ---- scene helpers ---------------------------------------------------------
parts = []


def add(name, points, faces, color, tris=None, angle=50, wear=0.0, smooth=True):
    """color is a hex string or a function of vertex positions."""
    points = np.asarray(points, float)
    me = bpy.data.meshes.new(name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in points], [], [list(map(int, f)) for f in faces])
    me.validate()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    if tris:
        me.calc_loop_triangles()
        if len(me.loop_triangles) > tris:
            mod = ob.modifiers.new('Reduce', 'DECIMATE')
            mod.ratio = tris / len(me.loop_triangles)
            bpy.context.view_layer.objects.active = ob
            bpy.ops.object.modifier_apply(modifier=mod.name)
    me = ob.data
    me.shade_smooth() if smooth else me.shade_flat()
    if smooth:
        me.set_sharp_from_angle(angle=math.radians(angle))
    parts.append((ob, color, wear))
    return ob


def tree(ob):
    me = ob.data
    pts = [Vector((v.co.x, v.co.z, -v.co.y)) for v in me.vertices]
    return BVHTree.FromPolygons(pts, [p.vertices[:] for p in me.polygons])


def front(bvh, x, y, lift=0.006):
    hit, normal, *_ = bvh.ray_cast(Vector((x, y, 4)), Vector((0, 0, -1)))
    if hit is None:
        return (x, y, 0)
    return tuple(hit + Vector((0, 0, 1)) * lift)


def ribbon(name, bvh, pts, widths, color, n=14, lift=0.006):
    """A painted brush stroke lying on the surface below it."""
    pts, widths = np.array(pts, float), np.array(widths, float)
    s = np.linspace(0, len(pts) - 1, n)
    # Catmull-Rom keeps the strokes free of corners.
    def at(t):
        i = min(int(t), len(pts) - 2)
        f = t - i
        p = [pts[max(0, min(len(pts) - 1, i + k))] for k in (-1, 0, 1, 2)]
        return 0.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f**2
                      + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f**3)
    c = np.array([at(t) for t in s])
    w = np.interp(s, range(len(widths)), widths)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    nrm = np.stack([-t[:, 1], t[:, 0]], 1)
    v = [front(bvh, *(c[i] + k * w[i] * nrm[i]), lift) for i in range(n) for k in (-1, 1)]
    f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)]
    return add(name, v, facing(v, f), color, angle=80)


def facing(v, f):
    a, b, c = (np.array(v[i]) for i in f[len(f) // 2][:3])
    return f if np.cross(b - a, c - a)[2] > 0 else [q[::-1] for q in f]


def patch(name, bvh, upper, lower, color, lift=0.004, rows=3):
    n = len(upper)
    v = [front(bvh, *((1 - j / rows) * np.array(lower[i]) + j / rows * np.array(upper[i])), lift)
         for j in range(rows + 1) for i in range(n)]
    f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(rows) for i in range(n - 1)]
    return add(name, v, facing(v, f), color, angle=80)


def disc(name, bvh, x, y, r, color, lift, n=12):
    v = [front(bvh, x, y, lift)] + [front(bvh, x + r * math.cos(a), y + r * math.sin(a), lift)
                                    for a in np.linspace(0, math.tau, n, endpoint=False)]
    return add(name, v, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], color, angle=80)


def slab(name, outline, back, near, color, bevel=0.03, edge=None):
    """Extrudes a closed (x, y) outline, with a bevelled front edge."""
    o = np.array(outline, float)
    area = 0.5 * np.sum(o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1])
    if area < 0:
        o = o[::-1]
    t = np.roll(o, -1, 0) - np.roll(o, 1, 0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    inner = o + bevel * np.stack([-t[:, 1], t[:, 0]], 1)
    n = len(o)
    v = [(*p, back) for p in o] + [(*p, near - bevel) for p in o] + [(*p, near) for p in inner]
    side = [(i + k * n, (i + 1) % n + k * n, (i + 1) % n + (k + 1) * n, i + (k + 1) * n) for k in range(2) for i in range(n)]
    if edge:
        add(name + ' edge', v, side, edge, angle=30)
        # The stairs climb past the statue, so the back is seen on the way down.
        add(name + ' back', v[:n], [tuple(range(n))[::-1]], color)
        return add(name, v[2 * n :], [tuple(range(n))], color)
    return add(name, v, side + [tuple(range(2 * n, 3 * n))], color, angle=30)


def lathe(name, c, profile, color, n=12, tilt=None):
    v = [(c[0] + r * math.sin(a), c[1] + y, c[2] + r * math.cos(a)) for r, y in profile
         for a in np.linspace(0, math.tau, n, endpoint=False)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
         for j in range(len(profile) - 1) for i in range(n)]
    return add(name, v, f, color, angle=50)


# ---- body ------------------------------------------------------------------
def trunk(f, grow=0.0):
    t = f.ball((0, 0.86, -0.1), (0.67, 0.42, 0.42))
    t = join(t, f.ball((0, 1.3, -0.1), (0.56, 0.55, 0.36)), 0.2)
    t = join(t, f.ball((0, 1.88, -0.1), (0.72, 0.52, 0.38)), 0.25)
    t = join(t, f.limb((-0.74, 2.12, -0.1), (0.74, 2.12, -0.1), 0.215), 0.18)
    for s in (-1, 1):
        t = join(t, f.ball((s * 0.31, 1.97, 0.12), (0.32, 0.23, 0.17)), 0.12)
        t = join(t, f.limb((s * 0.12, 2.5, -0.1), (s * 0.6, 2.24, -0.1), 0.1, 0.13), 0.16)
    t = join(t, f.ball((0, 1.18, 0.12), (0.4, 0.33, 0.17)), 0.15)
    return t - grow


def shoulder(x, y):
    """Height of the robe's upper edge across the chest."""
    return np.interp(x, [-0.8, -0.56, -0.3, -0.1, 0.08, 0.2, 0.28, 0.36, 0.42],
                     [1.42, 1.5, 1.6, 1.71, 1.87, 2.08, 2.28, 2.5, 3.2])


f = Field((-1.35, 0.6, -0.75), (1.35, 2.8, 0.95), 0.022)
bare = trunk(f)
bare = join(bare, f.limb((0, 2.3, -0.06), (0, 2.8, -0.02), 0.245, 0.225), 0.12)
for y in (2.49, 2.57):  # the neck folds
    groove = np.sqrt((np.hypot(f.x, f.z + 0.04) - 0.25) ** 2 + (f.y - y - 0.1 * np.abs(f.x)) ** 2) - 0.013
    bare = cut(bare, np.maximum(groove, 0.06 - f.z), 0.025)
arm = f.limb((-0.83, 2.1, -0.1), (-0.97, 1.5, -0.03), 0.225, 0.168)
arm = join(arm, f.limb((-0.97, 1.5, -0.03), (-1.03, 0.97, 0.56), 0.168, 0.112), 0.06)
bare = join(bare, arm, 0.07)
# Skin hidden under the robe is removed.
hidden = f.y - np.minimum(shoulder(f.x, f.y), shoulder(f.x - 0.2, f.y)) + 0.3
bare = np.where(f.x > -0.72, np.maximum(bare, -hidden), bare)
bare = np.maximum(bare, 0.75 - f.y - 2 * np.maximum(0, f.z - 0.3))
skin = add('Torso', *f.mesh(bare), GOLD, 2600, wear=0.5)

f = Field((-1.95, 0.24, -0.85), (1.95, 2.6, 1.15), 0.024)
robe = trunk(f, 0.035)
edge = (f.y - shoulder(f.x, f.y)) * 0.75
robe = -join(-robe, -edge, 0.03)
# A rolled hem along the upper edge.
roll = np.sqrt(np.maximum(trunk(f, 0.028), -0.2) ** 2 + (edge + 0.03) ** 2) - 0.026
robe = join(robe, roll, 0.02)
sleeve = f.limb((0.83, 2.1, -0.1), (1.1, 1.27, 0.02), 0.245, 0.185)
sleeve = join(sleeve, f.limb((1.1, 1.27, 0.02), (0.44, 0.94, 0.6), 0.19, 0.135), 0.07)
robe = join(robe, sleeve, 0.08)
legs = f.limb((-0.4, 0.62, -0.05), (-1.52, 0.56, 0.2), 0.27, 0.235)
legs = join(legs, f.limb((0.4, 0.62, -0.05), (1.52, 0.56, 0.2), 0.27, 0.235), 0.1)
legs = join(legs, f.limb((-1.54, 0.55, 0.24), (0.3, 0.56, 0.52), 0.232, 0.17), 0.05)
legs = join(legs, f.limb((1.54, 0.55, 0.24), (-0.3, 0.5, 0.72), 0.232, 0.16), 0.035)
legs = join(legs, f.ball((0, 0.6, 0.2), (0.9, 0.17, 0.42)), 0.08)
cloth = f.ball((0, 0.33, 0.22), (1.62, 0.075, 0.68))
cloth += 0.012 * np.cos(np.arctan2(f.x, f.z + 0.4) * 34) * np.clip((f.z - 0.4) * 4, 0, 1)
legs = join(legs, cloth, 0.05)
robe = join(robe, legs, 0.09)
# Shallow drapery lines on the shins, waist and sleeve.
fold = lambda v: np.maximum(0, np.cos(v)) ** 6
robe += 0.011 * fold(9 * (f.y * 1.5 - 0.42 * f.x + 0.3 * f.x**2)) * np.clip((f.y - 0.95) * 4, 0, 1) * (f.x < 0.72)
robe += 0.012 * fold(11 * (f.y + 0.38 * f.x)) * np.clip((f.x - 0.78) * 6, 0, 1) * np.clip((f.y - 0.85) * 5, 0, 1)
robe += 0.01 * fold(7 * np.abs(f.x) + 9 * f.y) * np.clip((np.abs(f.x) - 0.55) * 4, 0, 1) * (f.y < 0.85)
robe_ob = add('Robe', *f.mesh(robe), ROBE, 5400, wear=0.8)

# ---- hands and feet --------------------------------------------------------
f = Field((-1.42, 0.2, 0.3), (-0.66, 1.2, 1.12), 0.011)
h = f.limb((-1.03, 0.97, 0.56), (-1.045, 0.88, 0.7), 0.112, 0.1)
h = join(h, f.ball((-1.05, 0.79, 0.775), (0.205, 0.15, 0.08)), 0.09)
for x, n in ((-1.215, 0.3), (-1.108, 0.37), (-1.0, 0.385), (-0.893, 0.34)):
    a, b, c = (x * 0.97 - 0.03, 0.75, 0.81), (x, 0.75 - n * 0.52, 0.875), (x, 0.75 - n, 0.875)
    h = join(h, f.chain([(a, 0.052), ((np.array(a) + b) / 2 + (0, 0, 0.012), 0.05), (b, 0.047), ((np.array(b) + c) / 2 + (0, 0, 0.006), 0.044), (c, 0.037)], 0.06), 0.014)
h = join(h, f.chain([((-0.92, 0.86, 0.75), 0.06), ((-0.8, 0.74, 0.82), 0.053), ((-0.775, 0.58, 0.86), 0.04)]), 0.035)
add('Right hand', *f.mesh(h), GOLD, 2400, wear=0.5)
f = Field((-0.62, 0.72, 0.3), (0.62, 1.1, 1.0), 0.012)
h = f.limb((0.46, 0.93, 0.59), (0.3, 0.88, 0.63), 0.105, 0.085)
h = join(h, f.ball((0.13, 0.86, 0.64), (0.22, 0.07, 0.16)), 0.06)
for i in range(4):
    z = 0.52 + i * 0.082
    h = join(h, f.chain([((0.0, 0.87, z), 0.05), ((-0.2, 0.86, z), 0.046), ((-0.36 + 0.03 * abs(i - 1.4), 0.875, z), 0.036)]), 0.018)
h = join(h, f.chain([((0.17, 0.89, 0.53), 0.05), ((0.02, 0.98, 0.52), 0.045), ((-0.1, 1.0, 0.55), 0.036)]), 0.03)
add('Left hand', *f.mesh(h), GOLD, 1200, wear=0.4)
for s in (-1, 1):  # upturned soles resting on the thighs
    f = Field((min(s * 0.35, s * 1.2), 0.6, 0.2), (max(s * 0.35, s * 1.2), 0.95, 0.85), 0.014)
    h = f.limb((s * 0.42, 0.74, 0.5), (s * 0.93, 0.79, 0.46), 0.1, 0.115, (1, 0.7, 1))
    for i in range(5):
        h = join(h, f.limb((s * 0.95, 0.795, 0.36 + i * 0.052), (s * (1.07 - 0.012 * i), 0.8, 0.355 + i * 0.053), 0.036, 0.03), 0.012)
    add('Foot', *f.mesh(h), GOLD, 520, wear=0.4)

# ---- head ------------------------------------------------------------------
f = Field((-0.66, 2.4, -0.55), (0.66, 3.75, 0.68), 0.0125)
head = f.block((0, 3.2, -0.02), (0.41, 0.44, 0.42), 2.5)
# Flat cheeks: the sides ease in from the cheekbones to a firm, broad chin.
wide = f.x
f.x = wide / np.interp(f.y, [2.58, 2.7, 2.8, 2.95, 3.1], [0.82, 0.885, 0.94, 0.985, 1.005])
head = join(head, f.block((0, 2.95, 0.04), (0.37, 0.355, 0.348), 2.5), 0.07)
f.x = wide
head = join(head, f.ball((0, 2.68, 0.29), (0.13, 0.075, 0.1)), 0.1)
for s in (-1, 1):
    head = join(head, f.ball((s * 0.235, 3.0, 0.25), (0.1, 0.075, 0.09)), 0.09)
    head = cut(head, f.ball((s * 0.195, 3.135, 0.49), (0.15, 0.075, 0.095)), 0.08)
    # Heavy, lowered upper lids.
    head = join(head, f.ball((s * 0.195, 3.115, 0.325), (0.128, 0.072, 0.092)), 0.02)
    head = join(head, f.chain([((s * 0.05, 3.2, 0.4), 0.02), ((s * 0.15, 3.262, 0.39), 0.02), ((s * 0.3, 3.255, 0.3), 0.012)]), 0.05)
# A straight, narrow bridge widening to a firm tip.
nose = f.chain([((0, 3.25, 0.395), 0.022), ((0, 3.1, 0.445), 0.023), ((0, 2.978, 0.497), 0.042)], 0.01)
nose = join(nose, f.limb((0, 3.2, 0.36), (0, 2.965, 0.425), 0.034, 0.066), 0.045)
for s in (-1, 1):
    nose = join(nose, f.ball((s * 0.064, 2.953, 0.437), (0.036, 0.031, 0.043)), 0.035)
head = join(head, nose, 0.03)
head = cut(head, f.limb((0, 2.895, 0.45), (0, 2.865, 0.445), 0.016), 0.03)
head = cut(head, f.ball((0, 2.757, 0.445), (0.1, 0.018, 0.05)), 0.05)
head = np.maximum(head, 2.56 - f.y)
for s in (-1, 1):  # broad ears with long, slit lobes
    e = lambda x, y, z=0: (s * x, y, z - 0.03)
    rim = f.chain([(e(0.4, 3.08, 0.04), 0.03), (e(0.435, 3.2, 0.01), 0.031), (e(0.5, 3.243), 0.032), (e(0.565, 3.18), 0.033), (e(0.575, 3.06), 0.033),
                   (e(0.545, 2.93), 0.032), (e(0.51, 2.76, 0.02), 0.032), (e(0.49, 2.55, 0.04), 0.036), (e(0.39, 2.535, 0.05), 0.034),
                   (e(0.385, 2.72, 0.05), 0.031), (e(0.385, 2.92, 0.05), 0.034)], 0.03)
    plate = f.ball(e(0.485, 3.06, -0.025), (0.09, 0.18, 0.026))
    fold = f.chain([(e(0.46, 3.15, 0.0), 0.017), (e(0.515, 3.1, 0.0), 0.018), (e(0.5, 2.98, 0.0), 0.018), (e(0.45, 2.9, 0.01), 0.02)], 0.02)
    lobe = f.limb(e(0.48, 2.95, -0.02), e(0.44, 2.6, 0.02), 0.035, 0.03)
    head = join(head, join(rim, join(join(plate, fold, 0.02), lobe, 0.03), 0.015), 0.02)
head_ob = add('Head', *f.mesh(head), GOLD, 6400, wear=0.35)
skull = tree(head_ob)

f = Field((-0.18, 2.68, 0.2), (0.18, 2.93, 0.62), 0.007)
on = lambda x, y, out: (x, y, front(skull, x, y, out)[2])
upper = f.chain([(on(-0.114, 2.815, -0.001), 0.006), (on(-0.08, 2.824, 0.002), 0.011), (on(-0.035, 2.838, 0.006), 0.0165), (on(0, 2.83, 0.007), 0.0145),
                 (on(0.035, 2.838, 0.006), 0.0165), (on(0.08, 2.824, 0.002), 0.011), (on(0.114, 2.815, -0.001), 0.006)], 0.01)
lower = f.chain([(on(-0.095, 2.813, -0.001), 0.006), (on(-0.035, 2.803, 0.004), 0.0195), (on(0.035, 2.803, 0.004), 0.0195), (on(0.095, 2.813, -0.001), 0.006)], 0.012)
add('Lips', *f.mesh(join(upper, lower, 0.003)), '#b85a44', 600)

for s in (-1, 1):
    m = lambda pts: [(s * x, y) for x, y in pts]
    u = np.linspace(0, 1, 11)
    x = 0.085 + 0.222 * u
    top = 3.082 + 0.02 * np.sin(math.pi * u**0.9) + 0.016 * u
    low = 3.082 - 0.029 * np.sin(math.pi * u) + 0.016 * u
    patch('Eye', skull, list(zip(s * x, top)), list(zip(s * x, low)), '#f3e6cd', 0.006)
    # The gaze is lowered, so the lid covers the top of a dark iris.
    k = np.linspace(-1, 1, 9)
    ix = 0.19 + 0.041 * k
    lid = np.interp(ix, x, top)
    bottom = np.maximum(3.09 - 0.034 * np.sqrt(1 - k * k), np.interp(ix, x, low))
    patch('Iris', skull, list(zip(s * ix, lid)), list(zip(s * ix, bottom)), '#46656e', 0.009, 2)
    disc('Pupil', skull, s * 0.19, 3.083, 0.0165, '#15191f', 0.012, 10)
    ribbon('Upper lid', skull, m([(0.078, 3.077), (0.13, 3.101), (0.195, 3.114), (0.26, 3.11), (0.33, 3.101)]),
           [0.004, 0.008, 0.01, 0.009, 0.003], '#2a72ad', lift=0.013)
    ribbon('Lower lid', skull, m([(0.09, 3.078), (0.195, 3.058), (0.303, 3.095)]), [0.002, 0.0055, 0.003], '#a8573d', lift=0.011)
    ribbon('Crease', skull, m([(0.095, 3.142), (0.195, 3.176), (0.315, 3.145)]), [0.002, 0.004, 0.002], '#a8662a', lift=0.008)
    ribbon('Brow', skull, m([(0.075, 3.254), (0.15, 3.288), (0.24, 3.3), (0.335, 3.272)]), [0.004, 0.008, 0.008, 0.002],
           '#2f79b3', lift=0.008)
z = front(skull, 0, 3.345)[2]
urna = Field((-0.09, 3.25, z - 0.07), (0.09, 3.44, z + 0.06), 0.007)
add('Urna', *urna.mesh(urna.ball((0, 3.345, z), (0.057, 0.06, 0.024))), '#f7cd6c', 180)

# ---- hair ------------------------------------------------------------------
f = Field((-0.6, 2.7, -0.65), (0.6, 4.1, 0.6), 0.02)
cap = f.block((0, 3.27, -0.05), (0.442, 0.375, 0.45), 2.5)
line = 3.465 - 0.98 * np.clip(0.24 - f.z, 0, 0.6) + 0.05 * np.clip(np.abs(f.x) - 0.1, 0, 1)
cap = np.maximum(cap, (line - f.y) * 0.7)
cap = join(cap, f.ball((0, 3.665, -0.05), (0.225, 0.135, 0.225)), 0.05)
hair = add('Hair', *f.mesh(cap), HAIR, 900)
scalp = tree(hair)
v, q = [], []
for i in range(330 + 95):
    knot = i >= 330
    y = 1 - 1.55 * (i + 0.5) / 330 if not knot else 1 - 1.5 * (i - 329.5) / 95
    a = i * math.pi * (3 - math.sqrt(5))
    d = Vector((math.sqrt(1 - y * y) * math.sin(a), y, math.sqrt(1 - y * y) * math.cos(a)))
    for c in [Vector((0, 3.62, -0.05)) if knot else Vector((0, 3.3, -0.05))]:
        hit, n, *_ = scalp.ray_cast(c + d * 2, -d)
        if hit is None or hit.y < 2.95 or hit.z < -0.3 or (hit.y < 3.645 if knot else hit.y > 3.68):
            continue
        if hit.y < 3.465 - 0.98 * min(0.6, max(0, 0.24 - hit.z)) + 0.012:
            continue
        n = (hit - c).normalized() if n.dot(d) < 0.2 else n
        t = n.orthogonal().normalized()
        b, o = n.cross(t), len(v)
        for r, up in ((0.047, -0.012), (0.036, 0.022)):
            v += [tuple(hit + r * (math.cos(k * math.tau / 6) * t + math.sin(k * math.tau / 6) * b) + n * up) for k in range(6)]
        v.append(tuple(hit + n * 0.04))
        q += [(o + k, o + (k + 1) % 6, o + 6 + (k + 1) % 6, o + 6 + k) for k in range(6)]
        q += [(o + 6 + k, o + 6 + (k + 1) % 6, o + 12) for k in range(6)]
add('Curls', v, q, '#335d8a', angle=70)
lathe('Jewel', (0, 3.785, -0.05), [(0.075, 0), (0.1, 0.035), (0.072, 0.06), (0.1, 0.095), (0.104, 0.13), (0.085, 0.175), (0.045, 0.22), (0.022, 0.255), (0.001, 0.28)],
      GOLD, 14)

# ---- robe flower -----------------------------------------------------------
chest = tree(robe_ob)
c = np.array(front(chest, 0.7, 2.14, 0.0))
f = Field(c - 0.22, c + 0.22, 0.012)
g = f.ball(c + (0, 0, 0.035), (0.036, 0.036, 0.032))
for i in range(6):
    a = i * math.tau / 6 + 0.3
    p = (c[0] + 0.088 * math.cos(a), c[1] + 0.088 * math.sin(a))
    d = f.ball((*p, front(chest, *p, 0.008)[2]), (0.062, 0.062, 0.028))
    g = join(g, d, 0.006)
add('Robe flower', *f.mesh(g), '#dc8056', 520)

# ---- back panel ------------------------------------------------------------
half = [(0, 4.24), (0.1, 4.2), (0.24, 4.05), (0.42, 3.88), (0.62, 3.76), (0.7, 3.62), (0.78, 3.45), (0.92, 3.27), (1.1, 3.14), (1.17, 3.03),
        (1.34, 2.99), (1.52, 2.93), (1.7, 2.8), (1.82, 2.64), (2.0, 2.61), (2.18, 2.55), (2.33, 2.42), (2.46, 2.27), (2.5, 2.1), (2.5, 0.12)]
def scallops(p, corners, n=5):
    out, k = [], [0] + [p.index(c) for c in corners] + [len(p) - 1]
    for a, b in zip(k, k[1:]):  # smooth between the cusps only
        q = np.array(p[a : b + 1])
        t = np.linspace(0, len(q) - 1, max(2, (b - a) * n // 2 + 1))
        for u in t[:-1]:
            i = min(int(u), len(q) - 2)
            g = [q[max(0, min(len(q) - 1, i + j))] for j in (-1, 0, 1, 2)]
            v = u - i
            out.append(tuple(0.5 * (2 * g[1] + (g[2] - g[0]) * v + (2 * g[0] - 5 * g[1] + 4 * g[2] - g[3]) * v**2 + (3 * g[1] - g[0] - 3 * g[2] + g[3]) * v**3)))
    return out + [p[-1]]


half = scallops(half, [(0.62, 3.76), (1.17, 3.03), (1.82, 2.64), (2.5, 2.1)])
outline = half + [(-x, y) for x, y in half[:0:-1]]
panel = slab('Panel', outline, -0.9, -0.6, BLUE, 0.035, '#d9b45a')
ring = [(0.76 * math.sin(a), 3.1 + 0.76 * math.cos(a)) for a in np.linspace(0, math.tau, 40, endpoint=False)]
slab('Halo', ring, -0.62, -0.565, HALO, 0.014, '#e8d28a')

# ---- attendants in their niches --------------------------------------------
for s in (-1, 1):
    cx, cy, cz = s * 1.52, 0.92, -0.36
    arch = [(-0.36, 0)] + [(-0.36, 0.7)] + [(-0.36 + 0.36 * t, 0.7 + 0.5 * math.sin(t * math.pi / 2) ** 0.9) for t in np.linspace(0.14, 1, 7)]
    arch += [(-x, y) for x, y in arch[-2::-1]]
    slab('Niche', [(cx + x * 0.97, cy + y * 0.98) for x, y in arch], -0.62, -0.582, '#2b5589', 0.01)
    pts = np.array(arch)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    n = 45
    p = np.stack([np.interp(np.linspace(0, d[-1], n), d, pts[:, i]) for i in (0, 1)], 1)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    v = []
    for i in range(n):  # a beaded frame
        r = 0.05 if i % 2 else 0.034
        for a in np.linspace(0, math.pi, 5):
            o = r * math.cos(a)
            v.append((cx + p[i, 0] - o * t[i, 1], cy + p[i, 1] + o * t[i, 0], -0.61 + 1.5 * r * math.sin(a)))
    q = [(5 * i + k, 5 * i + k + 1, 5 * i + k + 6, 5 * i + k + 5) for i in range(n - 1) for k in range(4)]
    add('Niche frame', v, q, '#d58d78', angle=60)

    f = Field((cx - 0.34, cy - 0.02, cz - 0.24), (cx + 0.34, cy + 1.2, cz + 0.3), 0.012)
    P = lambda x, y, z=0: (cx - s * x, cy + y, cz + z)
    gown = f.limb(P(0, 0.05), P(0, 0.5), 0.165, 0.098, (1, 1, 0.72))
    gown = join(gown, f.limb(P(0, 0.5), P(0, 0.72), 0.1, 0.12, (1, 1, 0.7)), 0.05)
    gown += 0.007 * np.cos(np.arctan2(f.x - cx, f.z - cz) * 15) * np.clip((cy + 0.5 - f.y) * 4, 0, 1)
    gown = np.maximum(gown, cy + 0.04 - f.y)
    gown = np.maximum(gown, 0.7 * (f.y - cy - 0.7 + 0.8 * -s * (f.x - cx)))
    gown = join(gown, f.chain([(P(-0.13, 0.77), 0.056), (P(-0.2, 0.55, 0.02), 0.052), (P(-0.21, 0.28, 0.0), 0.05)]), 0.03)
    add('Attendant robe', *f.mesh(gown), '#b4493a', 700, wear=0.4)
    body = f.limb(P(0, 0.52), P(0, 0.73), 0.085, 0.108, (1, 1, 0.68))
    body = join(body, f.limb(P(-0.12, 0.775), P(0.12, 0.775), 0.05), 0.05)
    body = join(body, f.limb(P(0, 0.8), P(0, 0.9), 0.04), 0.03)
    body = join(body, f.ball(P(0, 0.965, 0.01), (0.075, 0.095, 0.08)), 0.02)
    body = join(body, f.limb(P(0, 0.965, 0.085), P(0, 0.945, 0.097), 0.01, 0.014), 0.015)
    for k in (-1, 1):
        body = join(body, f.limb(P(k * 0.08, 0.98), P(k * 0.082, 0.9), 0.015, 0.018), 0.01)
    body = join(body, f.chain([(P(0.14, 0.77), 0.045), (P(0.2, 0.57, 0.03), 0.037), (P(0.12, 0.67, 0.14), 0.03), (P(0.08, 0.72, 0.15), 0.033)]), 0.02)
    body = join(body, f.chain([(P(-0.2, 0.55, 0.03), 0.034), (P(-0.12, 0.47, 0.15), 0.03), (P(-0.05, 0.47, 0.17), 0.032)]), 0.02)
    for k in (-1, 1):
        body = join(body, f.ball(P(k * 0.06, 0.03, 0.09), (0.045, 0.03, 0.075)), 0.01)
    figure = add('Attendant', *f.mesh(body), GOLD, 1000, wear=0.3)
    face = tree(figure)
    lathe('Attendant hair', P(0, 0.985, -0.012), [(0.088, 0), (0.086, 0.035), (0.062, 0.072), (0.035, 0.085), (0.028, 0.112), (0.001, 0.13)], HAIR, 10)
    lathe('Bowl', P(-0.04, 0.49, 0.18), [(0.02, 0), (0.05, 0.02), (0.056, 0.05), (0.04, 0.05), (0.001, 0.03)], '#34475a', 9)
    for k in (-1, 1):
        ribbon('Attendant eye', face, [(cx + k * 0.014, cy + 0.973), (cx + k * 0.031, cy + 0.979), (cx + k * 0.05, cy + 0.974)],
               [0.002, 0.005, 0.002], '#22344f', 5, 0.004)
    ribbon('Attendant lips', face, [(cx - 0.02, cy + 0.917), (cx, cy + 0.914), (cx + 0.02, cy + 0.917)], [0.002, 0.006, 0.002], '#a8402e', 5, 0.004)
    # The staff rests on the raised hand and passes behind the shoulder.
    a, b = np.array(P(0.05, 0.6, 0.17)), np.array(P(0.25, 0.93, 0.02))
    f = Field(np.minimum(a, b) - 0.11, np.maximum(a, b) + 0.11, 0.013)
    staff = f.limb(a, b, 0.014)
    for i in range(5):
        t = i * math.tau / 5
        staff = join(staff, f.ball(b + (0.045 * math.cos(t), 0.045 * math.sin(t), 0), (0.034, 0.034, 0.024)), 0.01)
    add('Staff', *f.mesh(staff), '#3f4f5c', 260)


def petal(base, out, w, h, color, tip, lean=0.35, core=None):
    """One lotus petal standing on `base`, facing the horizontal direction `out`."""
    side = np.array([out[2], 0, -out[0]])
    rows = ((0, 0.62, 0.0), (0.3, 0.98, 0.85), (0.65, 0.88, 1.0), (0.88, 0.45, 0.75), (1, 0.0, 0.55))
    v = [base + side * w / 2 * r * k + np.array([0, h * t, 0]) + out * (lean * h * d * (1 - 0.45 * k * k)) for t, r, d in rows for k in (-1, -0.5, 0, 0.5, 1)]
    q = [(5 * j + k, 5 * j + k + 1, 5 * j + k + 6, 5 * j + k + 5) for j in range(4) for k in range(4)]
    a, b, c = v[6], v[7], v[12]
    if np.cross(b - a, c - a) @ out < 0:
        q = [i[::-1] for i in q]
    return v, q


def petals(name, spots, w, h, colors, lean=0.35, scale=1.0):
    for n, color in enumerate(colors):
        v, q = [], []
        for base, out in spots[n :: len(colors)]:
            a, b = petal(np.array(base, float), np.array(out, float), w, h, color, None, lean)
            q += [tuple(i + len(v) for i in f) for f in b]
            v += a
        if v:
            add(name, v, q, color, angle=75, wear=0.2)


# Lotus pads support the attendants on both sides of the knees.
for s in (-1, 1):
    pad = [(s * 1.52 + 0.4 * math.sin(a), 0.34, -0.36 + 0.27 * math.cos(a)) for a in np.linspace(-1.9, 1.9, 9)]
    out = [(math.sin(a), 0, math.cos(a)) for a in np.linspace(-1.9, 1.9, 9)]
    lathe('Lotus pad', (s * 1.52, 0.3, -0.36), [(0.36, 0), (0.36, 0.6), (0.33, 0.63), (0.001, 0.63)], '#5e9f8a', 14)
    petals('Pad petals', [((x, 0.62, z), o) for (x, _, z), o in zip(pad, out)], 0.26, 0.26, ['#efb93f', '#d9837f', '#f1e3c4'], 0.3)

# ---- lotus base ------------------------------------------------------------
def rounded(w, d, r, z0, n=5):
    pts = []
    for cx, cz, a0 in ((w - r, d - r, 0), (w - r, -d + r, 1), (-w + r, -d + r, 2), (-w + r, d - r, 3)):
        for a in np.linspace(0, math.pi / 2, n):
            b = a0 * math.pi / 2 + a
            pts.append((cx + r * math.sin(b), z0 + cz + r * math.cos(b)))
    return pts


def tier(name, w, d, y0, y1, color, z0=0.12, r=0.22, bevel=0.025, wear=0.3):
    a = rounded(w, d, r, z0)
    b = rounded(w - bevel, d - bevel, r, z0)
    n = len(a)
    v = [(x, y0, z) for x, z in a] + [(x, y1 - bevel, z) for x, z in a] + [(x, y1, z) for x, z in b]
    q = [(i + k * n, (i + 1) % n + k * n, (i + 1) % n + (k + 1) * n, i + (k + 1) * n) for k in range(2) for i in range(n)]
    add(name, v, q + [tuple(range(2 * n, 3 * n))], color, angle=30, wear=wear)


# These heights are absolute, so the lift is taken off here and added back below.
L = LIFT
tier('Plinth', 2.56, 1.08, 0 - L, 0.09 - L, '#c9a24a')
tier('Plinth band', 2.5, 1.03, 0.09 - L, 0.17 - L, '#a4473a')
tier('Lotus core', 2.34, 0.88, 0.17 - L, 0.44 - L, '#3f8073')
tier('Lotus top', 2.44, 0.98, 0.44 - L, 0.55 - L, '#6dae9b')
tier('Seat', 1.95, 0.86, 0.55 - L, 0.65 - L, '#c4705a', z0=0.18, r=0.5)
spots = []
n = 21
for i in range(n):
    spots.append(((-2.2 + 4.4 * i / (n - 1), 0.17 - L, 1.0), (0, 0, 1)))
for s in (-1, 1):
    for z in (0.72, 0.5, 0.28, 0.06, -0.16, -0.38, -0.6):
        spots.append(((s * 2.34, 0.17 - L, z), (s, 0, 0)))
petals('Lotus petals', spots, 0.225, 0.26, ['#e8b23c', '#d98c86', '#f0dfc0'], 0.3)
petals('Lotus hearts', [((b[0] + o[0] * 0.035, b[1] + 0.025, b[2] + o[2] * 0.035), o) for b, o in spots], 0.12, 0.16, ['#b9552f', '#3f7f9f', '#5a9b72'], 0.36)

for ob, *_ in parts:
    for v in ob.data.vertices:
        v.co.z += LIFT

# ---- colour: pigment, soft contact shade and slight ageing -----------------
points, polys = [], []
for ob, *_ in parts:
    o = len(points)
    points += [v.co.copy() for v in ob.data.vertices]
    polys += [[i + o for i in p.vertices] for p in ob.data.polygons]
everything = BVHTree.FromPolygons(points, polys)
dirs = []
for i in range(56):
    y = (i + 0.5) / 56
    a = i * 2.399963
    dirs.append((math.sqrt(1 - y) * math.cos(a), math.sqrt(1 - y) * math.sin(a), math.sqrt(y)))


def noise(p, s):
    q = np.array(p) * s
    return (math.sin(q[0] * 1.7 + 2 * math.sin(q[1] * 1.3 + 1)) + math.sin(q[1] * 2.1 + 2 * math.sin(q[2] * 1.1)) + math.sin(q[2] * 1.9 + 2 * math.sin(q[0] * 0.9))) / 6 + 0.5


sun = Vector((-0.48, -0.44, 0.88)).normalized()
sheen = (sun + Vector((0, -1, 0.1)).normalized()).normalized()
paint = ('Eye', 'Iris', 'Pupil', 'Upper', 'Lower', 'Crease', 'Brow', 'Attendant eye', 'Attendant lips')
total = 0
for ob, color, wear in parts:
    me = ob.data
    base = rgb(color)
    pigment = me.color_attributes.new('Pigment', 'FLOAT_COLOR', 'CORNER')
    lit = me.color_attributes.new('Game light', 'FLOAT_COLOR', 'CORNER')
    normals = [Vector(c.vector) for c in me.corner_normals]
    flat = ob.name.startswith(paint)
    cache = {}
    me.calc_loop_triangles()
    total += len(me.loop_triangles)
    for loop in me.loops:
        n, p = normals[loop.index], me.vertices[loop.vertex_index].co
        key = (loop.vertex_index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
        if key not in cache:
            t = n.orthogonal().normalized()
            b = n.cross(t)
            hits = 0
            if not flat:
                for x, y, z in dirs:
                    h = everything.ray_cast(p + n * 0.015, t * x + b * y + n * z, 0.75)
                    hits += 0 if h[0] is None else 1 - h[3] / 0.75
            shade = 1 - 0.62 * min(1, hits / len(dirs) * 1.35)
            if ob.name == 'Torso':
                shade = max(shade, 0.72)  # keeps skin under the robe from smudging its edge
            c = base.copy()
            if wear:
                blot = noise(p, 3.1) * 0.6 + noise(p, 9.7) * 0.4
                c *= 1 + wear * 0.16 * (blot - 0.5)
                # Dust settles in hollows and near the seat.
                dust = wear * 0.22 * (1 - shade) + wear * 0.1 * max(0, 1 - (p.z - 0.6) / 0.7)
                c = c * (1 - dust) + rgb('#9b8a70') * dust
            if color == GOLD and not flat:
                # The city shader has no gloss, so a soft gilded sheen is painted in.
                gleam = max(0, n.dot(sheen)) ** 7 * shade
                c = c * (0.93 + 0.07 * shade) + (rgb('#fff3b0') - c) * 0.42 * gleam
                c *= np.array([1, 0.94 + 0.06 * shade, 0.75 + 0.25 * shade])
            # Hollows warm up slightly instead of turning grey.
            cache[key] = np.clip(c * np.array([shade**0.85, shade, shade**1.08]), 0, 1)
        c = cache[key]
        light = 0.75 + 0.31 * max(0, n.dot(sun))
        lin = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
        pigment.data[loop.index].color = (*lin(c), 1)
        lit.data[loop.index].color = (*lin(np.clip(c * light, 0, 1)), 1)
print('TRIANGLES', total)
if '-v' in sys.argv:
    for ob, *_ in parts:
        print(' ', ob.name, len(ob.data.loop_triangles))

mat = bpy.data.materials.new('Painted statue')
nodes, links = mat.node_tree.nodes, mat.node_tree.links
nodes.clear()
attr, emit, out = (nodes.new(k) for k in ('ShaderNodeVertexColor', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
attr.layer_name = 'Game light'
links.new(attr.outputs[0], emit.inputs[0])
links.new(emit.outputs[0], out.inputs[0])
for ob, *_ in parts:
    ob.data.materials.append(mat)
    ob.data.color_attributes.active_color_name = 'Pigment'

scene = bpy.context.scene
for name in ('Cube', 'Light'):
    if name in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[name])
scene.view_settings.view_transform = 'Standard'
world = scene.world or bpy.data.worlds.new('Sky')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.36, 0.5, 0.42, 1)
cam = bpy.data.objects.get('Camera') or bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
if cam.name not in scene.collection.all_objects:
    scene.collection.objects.link(cam)
scene.camera = cam


def shoot(path, at, target, size, lens=60):
    cam.location = (at[0], -at[2], at[1])
    aim = Vector((target[0], -target[2], target[1])) - cam.location
    cam.rotation_euler = aim.to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


args = sys.argv[sys.argv.index('--') + 1 :]
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.use_denoising = False
if len(args) > 1 and not args[1].startswith('-'):
    d = args[1]
    shoot(d + '/front.png', (0, 2.7, 11), (0, 2.27, 0), (1100, 960), 72)
    shoot(d + '/face.png', (0.0, 3.4, 5), (0, 3.4, 0), (900, 900), 95)
    shoot(d + '/angle.png', (-6, 3.3, 8.5), (0, 2.2, 0), (1100, 900), 66)
cam.location, cam.data.lens = (0, -11, 2.7), 72
cam.rotation_euler = (math.radians(87.8), 0, 0)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=args[0], compress=True)
