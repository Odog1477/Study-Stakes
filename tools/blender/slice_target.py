"""Visual target for the Lantern Square to Market Street slice. A still picture, not a game asset.

blender --background --factory-startup --python tools/blender/slice_target.py -- <out folder> [day|golden|night ...] [--view=play|hero|square] [--scale=50] [--samples=96]

Positions follow tools/greybox/layout.mjs (Blender x = east, y = north = -z).
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Shape, facade, leaves, window  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]
opt = dict(a[2:].split('=') for a in args[1:] if a.startswith('--'))
MOODS = [a for a in args[1:] if not a.startswith('--')] or ['golden']
VIEW = opt.get('view', 'play')
rng = random.Random(11)

kit.reset()
scene = bpy.context.scene

# ---------- the street, from the greybox ----------
RAW = [(-3, 0.5, 5), (-11, -1, 5), (-19, -3, 5.4), (-26, 3, 6.4), (-27, 13, 7.8), (-21, 21, 9.2), (-24, 30, 10.8), (-26, 36, 12)]


def smooth(pts, n):
    for _ in range(n):
        q = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            q += [tuple(a[i] * 0.75 + b[i] * 0.25 for i in range(3)), tuple(a[i] * 0.25 + b[i] * 0.75 for i in range(3))]
        pts = q + [pts[-1]]
    return pts


PATH = [Vector(p) for p in smooth(RAW, 3)]
LEN = [0.0]
for a, b in zip(PATH, PATH[1:]):
    LEN.append(LEN[-1] + (b.xy - a.xy).length)


def along(s):
    for i in range(len(PATH) - 1):
        if LEN[i + 1] >= s:
            k = (s - LEN[i]) / (LEN[i + 1] - LEN[i])
            d = (PATH[i + 1].xy - PATH[i].xy).normalized()
            return PATH[i].lerp(PATH[i + 1], k), d
    return PATH[-1], (PATH[-1].xy - PATH[-2].xy).normalized()


def ground(x, y):
    """Height of the land beside the street."""
    best, h = 1e9, 5
    p = Vector((x, y))
    for a, b in zip(PATH, PATH[1:]):
        ab = b.xy - a.xy
        k = max(0, min(1, (p - a.xy).dot(ab) / ab.length_squared))
        q = a.lerp(b, k)
        d = (q.xy - p).length
        if d < best:
            best, h = d, q.z
    return h


WIDTH = 4.6
WALK = 1.15
C = {
    'cobble': kit.cobble(), 'flag': kit.stone('#b9b0a3', '#8e867b', 0.45), 'brick': kit.brick(), 'brick2': kit.brick('#a65a48', '#743a32', '#b9ab9a'),
    'brick3': kit.brick('#c98a62', '#a0623f', '#d8c8b0'), 'stone': kit.stone(), 'stone2': kit.stone('#b7aea4', '#857d78', 0.36),
    'dress': kit.plaster('#d8ccb6'), 'cream': kit.plaster('#ecdcbe'), 'rose': kit.plaster('#dca992'), 'slate': kit.slate(), 'tile': kit.slate('#a4583f', '#74392c'),
    'white': kit.paint('#eee5d2'), 'green': kit.paint('#2f5548'), 'blue': kit.paint('#3c5877'), 'plum': kit.paint('#6a3346'), 'teal': kit.paint('#3f7370'), 'mustard': kit.paint('#c8923f'),
    'oak': kit.wood(), 'iron': kit.iron(), 'glass': kit.glass(), 'glow': kit.glow(), 'leaf': kit.leaf(), 'leaf2': kit.leaf('#b7a24c', '#6e7a37'), 'ivy': kit.leaf('#6f8f45', '#31512c'),
    'gold': kit.flat('#d8aa55', 0.35), 'soil': kit.flat('#4a3a2c'), 'terra': kit.flat('#b5694a', 0.85), 'grass': kit.leaf('#8a9a55', '#5c7340'),
}


def strip(name, mat, offs, lift, s0=0.0, s1=LEN[-1] - 0.5, step=0.6):
    s = Shape(name)
    n = int((s1 - s0) / step)
    for i in range(n):
        a, b = s0 + i * (s1 - s0) / n, s0 + (i + 1) * (s1 - s0) / n
        row = []
        for t in (a, b):
            p, d = along(t)
            nrm = Vector((-d.y, d.x))
            row.append([(p.x + nrm.x * o, p.y + nrm.y * o, p.z + lift + (z if isinstance(z, float) else 0)) for o, z in offs])
        for k in range(len(offs) - 1):
            s.face([row[0][k + 1], row[0][k], row[1][k], row[1][k + 1]], mat, [(offs[k + 1][0], a), (offs[k][0], a), (offs[k][0], b), (offs[k + 1][0], b)])
    return s.build()


h = WIDTH / 2
# a gutter line and a slight crown make the paving read as a real street
strip('street', C['cobble'], [(-h, -0.02), (-h + 0.25, -0.05), (-h * 0.5, 0.01), (0.0, 0.05), (h * 0.5, 0.01), (h - 0.25, -0.05), (h, -0.02)], 0.0)
for side in (1, -1):
    pts = [(side * (h - 0.02), -0.1), (side * h, 0.1), (side * (h + 0.16), 0.11), (side * (h + WALK + 1.2), 0.12)]
    strip('walk', C['flag'], pts[::side], 0.0)

# square paving and the land around
land = Shape('land')
G = 1.0
for i in range(-62, 26):
    for j in range(-40, 70):
        q = [(x, y, ground(x, y) - 0.06) for x, y in ((i * G, j * G), ((i + 1) * G, j * G), ((i + 1) * G, (j + 1) * G), (i * G, (j + 1) * G))]
        land.face(q, C['cobble'] if i * G > -12 else C['grass'])
land.build()


# ---------- buildings ----------
def place(s_at, side, setback=WALK, turn=0.0):
    """Frame with its origin on the building line and -Y towards the street. side 1 is the right when walking up."""
    p, d = along(s_at)
    right = Vector((d.y, -d.x))
    out = right * side
    o = p.xy + out * (h + setback)
    yaw = math.atan2(out.y, out.x) - math.pi / 2 + turn
    return Matrix.Translation((o.x, o.y, p.z + 0.1)) @ Matrix.Rotation(yaw, 4, 'Z')


def lantern(trim, glow, x, y, z, k=1.0):
    trim.lathe([(0.0, z + 0.44 * k), (0.03 * k, z + 0.42 * k), (0.05 * k, z + 0.36 * k), (0.17 * k, z + 0.27 * k), (0.17 * k, z + 0.25 * k), (0.12 * k, z + 0.25 * k)], C['iron'], 6, (x, y, 0))
    trim.lathe([(0.12 * k, z + 0.02 * k), (0.09 * k, z - 0.12 * k), (0.02 * k, z - 0.16 * k)], C['iron'], 6, (x, y, 0))
    for i in range(6):
        a = i / 6 * math.tau
        trim.tube([(x + math.cos(a) * 0.09 * k, y + math.sin(a) * 0.09 * k, z - 0.12 * k), (x + math.cos(a) * 0.15 * k, y + math.sin(a) * 0.15 * k, z + 0.25 * k)], 0.009 * k, C['iron'], 4)
    glow.lathe([(0.0, z - 0.1 * k), (0.06 * k, z - 0.05 * k), (0.075 * k, z + 0.08 * k), (0.0, z + 0.2 * k)], C['glow'], 10, (x, y, 0))


LIGHTS = []
GROUPS = {}  # everything that belongs to a building, so the camera rule can remove it


def bracket(trim, glow, frame, x, z):
    trim.tube([(x, 0, z + 0.5), (x, -0.25, z + 0.62), (x, -0.5, z + 0.58), (x, -0.55, z + 0.44)], 0.016, C['iron'], 6)
    trim.tube([(x, 0, z + 0.1), (x, -0.3, z + 0.35), (x, -0.5, z + 0.58)], 0.01, C['iron'], 6)
    trim.box(x - 0.05, x + 0.05, -0.03, 0.0, z, z + 0.6, C['iron'])
    lantern(trim, glow, x, -0.55, z, 0.85)
    LIGHTS.append((frame @ Vector((x, -0.62, z)), 40))


def flower_box(trim, frame, a, b, z, mats=('ivy', 'rose')):
    trim.box(a, b, -0.32, -0.06, z - 0.24, z - 0.02, C['oak'])
    pts, fl = [], []
    for i in range(int((b - a) * 90)):
        x = rng.uniform(a, b)
        drop = rng.random() ** 2
        y = -0.2 - 0.18 * drop + rng.gauss(0, 0.06)
        zz = z + 0.1 * rng.random() - 0.32 * drop
        pts.append((frame @ Vector((x, y, zz)), frame.to_3x3() @ Vector((0, -1, 0.5))))
        if rng.random() < 0.35:
            fl.append((frame @ Vector((x, y - 0.05, zz + 0.07)), frame.to_3x3() @ Vector((0, -1, 0.6))))
    leaves('box_leaf', pts, C['ivy'], 0.045, 2, 0.04)
    leaves('box_flower', fl, kit.flat(rng.choice(['#d9587a', '#e9e2d8', '#8d6bb8', '#e8a13c'])), 0.032, 4, 0.03)


def ivy(frame, x0, x1, z0, z1, n, lean=0.0):
    pts = []
    for _ in range(n):
        t = rng.random() ** 0.7
        x = x0 + (x1 - x0) * (0.5 + (rng.random() - 0.5) * (1 - 0.55 * t)) + lean * t
        pts.append((frame @ Vector((x + 0.25 * math.sin(t * 9), -0.05 - 0.08 * rng.random(), z0 + (z1 - z0) * t)), frame.to_3x3() @ Vector((0, -1, 0.15))))
    leaves('ivy', pts, C['ivy'], 0.06, 3, 0.07)


def roof(s, trim, w, d, z, rise, mat, kind, gable, over=0.32, chimney=None, dormers=0, frame=None):
    e = over
    if kind == 'side':  # ridge parallel to the street
        L, R, F, B, M = -w / 2 - 0.06, w / 2 + 0.06, -e, d + e, d / 2
        drop = rise * e / (d / 2)
        for y0, flip in ((F, False), (B, True)):
            q = [(L, y0, z - drop), (R, y0, z - drop), (R, M, z + rise), (L, M, z + rise)]
            s.face(q if not flip else q[::-1], mat)
            g = [(p[0], p[1], p[2] + 0.09) for p in q]
            s.face(g if not flip else g[::-1], mat)
        trim.box(L, R, F - 0.02, F + 0.04, z - drop - 0.06, z - drop + 0.11, C['white'])
        for x in (-w / 2, w / 2):
            q = [(x, 0, z), (x, d, z), (x, M, z + rise)]
            s.face(q if x > 0 else q[::-1], gable)
            for ya, yb in ((F, M), (B, M)):
                za = z - drop
                trim.tube([(x * 1.0 + math.copysign(0.07, x), ya, za + 0.05), (x + math.copysign(0.07, x), yb, z + rise + 0.05)], 0.06, C['white'], 4)
        trim.tube([(L, M, z + rise + 0.1), (R, M, z + rise + 0.1)], 0.09, mat, 8)
        trim.tube([(L, F - 0.06, z - drop), (R, F - 0.06, z - drop)], 0.055, C['iron'], 8)
        for i in range(dormers):
            x = -w / 2 + w * (i + 0.5) / dormers
            y = d * 0.12
            zb = z + rise * y / (d / 2) - 0.05
            dw, dh = 0.5, 1.15
            o = (x - 0.36, x + 0.36, zb + 0.22, zb + 1.05)
            m0 = s.at.copy()
            s.at = m0 @ Matrix.Translation((x, y, 0))
            trim_at = trim.at.copy()
            trim.at = s.at
            oo = (-0.36, 0.36, o[2], o[3])
            facade(s, dw * 2, zb, zb + dh, [oo], C['white'], C['white'], 0.08)
            window(s, trim, oo, C['white'], C['white'], C['glass'], 0.08, panes=(2, 2))
            back = (dh + 0.0) * (d / 2) / rise + 0.6
            for sx in (-dw, dw):
                q = [(sx, 0, zb), (sx, back, zb + dh), (sx, 0, zb + dh)]
                s.face(q if sx > 0 else q[::-1], mat)
            top = zb + dh + 0.42
            s.face([(-dw, 0, zb + dh), (dw, 0, zb + dh), (0, 0, top)], C['white'])
            for sx in (-1, 1):
                q = [(sx * (dw + 0.14), -0.16, zb + dh - 0.1), (0, -0.16, top + 0.06), (0, back + 0.8, top + 0.06), (sx * (dw + 0.14), back + 0.5, zb + dh - 0.1)]
                s.face(q if sx > 0 else q[::-1], mat)
                trim.tube([(sx * (dw + 0.14), -0.17, zb + dh - 0.08), (0, -0.17, top + 0.08)], 0.04, C['white'], 4)
            s.at, trim.at = m0, trim_at
    else:  # gable to the street
        F, B = -e, d + 0.1
        drop = rise * e / (w / 2)
        X = w / 2 + e
        for sx in (-1, 1):
            q = [(sx * X, F, z - drop), (sx * X, B, z - drop), (0, B, z + rise), (0, F, z + rise)]
            s.face(q if sx > 0 else q[::-1], mat)
            g = [(p[0], p[1], p[2] + 0.1) for p in q]
            s.face(g if sx > 0 else g[::-1], mat)
            # carved barge boards
            trim.box(0, 0.001, 0, 0.001, 0, 0.001, C['white'])
            a, b = Vector((sx * X, F - 0.02, z - drop)), Vector((0, F - 0.02, z + rise))
            for k in range(2):
                o = Vector((0, -0.02 * k, 0.06 - 0.12 * k))
                trim.tube([a + o, b + o], 0.065 - 0.02 * k, C['white'], 4)
        s.face([(-w / 2, 0, z), (w / 2, 0, z), (0, 0, z + rise)], gable)
        s.face([(w / 2, d, z), (-w / 2, d, z), (0, d, z + rise)], gable)
        trim.tube([(0, F, z + rise + 0.12), (0, B, z + rise + 0.12)], 0.09, mat, 8)
        trim.lathe([(0.03, z + rise + 0.1), (0.06, z + rise + 0.3), (0.02, z + rise + 0.42), (0.05, z + rise + 0.52), (0, z + rise + 0.75)], C['iron'], 8, (0, F + 0.05, 0))
    if chimney is not None:
        x = chimney
        y = d * 0.62
        zt = z + rise + 0.85
        s.box(x - 0.36, x + 0.36, y - 0.26, y + 0.26, z, zt, C['brick2'], 'b')
        trim.box(x - 0.43, x + 0.43, y - 0.33, y + 0.33, zt, zt + 0.1, C['dress'])
        for k in (-0.18, 0.18):
            trim.lathe([(0.1, zt + 0.1), (0.085, zt + 0.42), (0.11, zt + 0.45), (0.11, zt + 0.5), (0.07, zt + 0.5)], C['terra'], 10, (x + k, y, 0))


def shopfront(s, trim, glow, frame, w, z1, color, awning, name_color='gold', door_x=None, bow=False):
    """Panelled stall riser, tall glazing, recessed door, pilasters, fascia with lettering, awning."""
    col = C[color]
    door = door_x if door_x is not None else w * 0.28
    L, R = -w / 2 + 0.25, w / 2 - 0.25
    z0, sill, head = 0.0, 0.62, z1 - 0.62
    doors = (door - 0.5, door + 0.5)
    spans = [(L + 0.12, doors[0] - 0.12), (doors[1] + 0.12, R - 0.12)]
    ops = [(doors[0], doors[1], 0.02, head)] + [(a, b, sill, head) for a, b in spans if b - a > 0.5]
    facade(s, w, z0, z1, ops, col, col, 0.22)
    # display: a warm, shallow room with shelves and goods, so the window is never a flat panel
    for a, b, c, dd in ops[1:]:
        s.face([(a, 0.9, c), (b, 0.9, c), (b, 0.9, dd), (a, 0.9, dd)], kit.glow('#d99a5c', 1.0))
        s.box(a, b, 0.1, 0.9, c - 0.02, c + 0.03, C['oak'])
        for row, zz in enumerate((c + 0.03, c + 0.55, c + 1.0)):
            if row:
                trim.box(a, b, 0.45, 0.85, zz - 0.03, zz, C['oak'])
            x = a + 0.12
            while x < b - 0.12:
                r = rng.uniform(0.06, 0.12)
                m = kit.flat(rng.choice(['#d9a05c', '#c97f45', '#e8cf9c', '#a9533f', '#7f9a86', '#e6d9c4', '#7a5a86']))
                if awning[0] == 'cafe':
                    trim.lathe([(0, zz), (r, zz + 0.02), (r * 1.05, zz + r * 0.7), (r * 0.5, zz + r * 1.3), (0, zz + r * 1.4)], m, 8, (x, 0.3 + 0.32 * (row > 0), 0))
                elif row == 0:
                    trim.lathe([(0.07, zz), (0.02, zz + 0.1), (0.02, zz + 0.4), (0.13, zz + 0.5), (0.1, zz + 0.75), (0.17, zz + 0.98), (0.05, zz + 1.06), (0, zz + 1.07)], m, 10, (x + 0.15, 0.42, 0))
                    x += 0.45
                x += r * 2 + 0.07
        n = max(2, round((b - a) / 0.62))
        for i in range(n + 1):
            x = a + (b - a) * i / n
            trim.box(x - 0.02, x + 0.02, 0.02, 0.09, c, dd, col)
        trim.box(a, b, 0.02, 0.09, dd - 0.45, dd - 0.41, col)
        trim.box(a - 0.06, b + 0.06, -0.08, 0.1, c - 0.07, c, col)
        for i in range(n):
            xa, xb = a + (b - a) * i / n + 0.06, a + (b - a) * (i + 1) / n - 0.06
            trim.box(xa, xb, -0.025, 0.0, 0.14, sill - 0.14, col)
    # door
    a, b = doors
    trim.box(a, b, 0.14, 0.19, 0.02, 0.85, col)
    trim.box(a + 0.1, b - 0.1, 0.115, 0.15, 0.14, 0.72, col)
    for q in ((a, a + 0.1, 0.85, head - 0.4), (b - 0.1, b, 0.85, head - 0.4), (a, b, head - 0.5, head - 0.4)):
        trim.box(q[0], q[1], 0.13, 0.19, q[2], q[3], col)
    s.face([(a, 0.17, 0.85), (b, 0.17, 0.85), (b, 0.17, head), (a, 0.17, head)], kit.glow('#d99a5c', 1.0))
    trim.lathe([(0.0, 0.0), (0.028, 0.01), (0.03, 0.04), (0, 0.06)], C['gold'], 8, (a + 0.06, 0.1, 0.98))
    trim.box(a - 0.12, b + 0.12, -0.3, 0.2, -0.12, 0.02, C['dress'])
    # pilasters, fascia and cornice
    for x in (-w / 2 + 0.13, w / 2 - 0.13):
        trim.box(x - 0.13, x + 0.13, -0.09, 0.02, 0, z1 - 0.5, col)
        trim.box(x - 0.08, x + 0.08, -0.115, -0.08, 0.35, z1 - 0.72, col)
        trim.box(x - 0.16, x + 0.16, -0.13, 0.02, 0, 0.22, col)
        trim.box(x - 0.16, x + 0.16, -0.2, 0.02, z1 - 0.5, z1 - 0.02, col)
    trim.box(-w / 2, w / 2, -0.11, 0.02, z1 - 0.5, z1 - 0.06, col)
    trim.box(-w / 2 - 0.06, w / 2 + 0.06, -0.24, 0.03, z1 - 0.06, z1 + 0.02, col)
    trim.box(-w / 2 - 0.1, w / 2 + 0.1, -0.3, 0.03, z1 + 0.02, z1 + 0.07, col)
    txt = bpy.data.curves.new('sign', 'FONT')
    txt.body = awning[1]
    txt.size = 0.31
    txt.align_x, txt.align_y = 'CENTER', 'CENTER'
    txt.extrude = 0.012
    try:
        txt.font = bpy.data.fonts.load(os.path.join(os.path.dirname(__file__), '../../node_modules/@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf'))
    except RuntimeError:
        pass
    txt.materials.append(C[name_color])
    t = bpy.data.objects.new('sign', txt)
    t.matrix_world = frame @ Matrix.Translation((0, -0.125, z1 - 0.28)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    scene.collection.objects.link(t)
    # awning with a scalloped valance
    if awning[2]:
        m = kit.cloth(*awning[2])
        a0, b0, zt, zb, out = -w / 2 + 0.3, w / 2 - 0.3, z1 - 0.52, z1 - 1.0, -1.15
        n = round((b0 - a0) / 0.22)
        for i in range(n):
            xa, xb = a0 + (b0 - a0) * i / n, a0 + (b0 - a0) * (i + 1) / n
            mid = (zt + zb) / 2 - 0.05
            u = i * 0.11
            for (ya, za), (yb, zb2) in (((-0.1, zt), (out / 2, mid)), ((out / 2, mid), (out, zb))):
                s.face([(xa, yb, zb2), (xb, yb, zb2), (xb, ya, za), (xa, ya, za)], m, [(u, 0), (u + 0.1, 0), (u + 0.1, 1), (u, 1)])
            c = [(xa + (xb - xa) * (0.5 - 0.5 * math.cos(k / 6 * math.pi)), out, zb - 0.14 - 0.07 * math.sin(k / 6 * math.pi)) for k in range(7)]
            s.face([*c, (xb, out, zb), (xa, out, zb)], m, [(u + 0.05, 0)] * 9)
        trim.tube([(a0, out, zb), (b0, out, zb)], 0.018, C['iron'], 6)
        for x in (a0, b0):
            trim.tube([(x, 0, zb - 0.35), (x, out, zb)], 0.013, C['iron'], 6)
    for x in (-w / 4, w / 4):
        LIGHTS.append((frame @ Vector((x, 0.45, 2.0)), 55))
        LIGHTS.append((frame @ Vector((x, -1.0, 1.9)), 22))


def building(name, frame, w, d, floors, wall, dress='dress', frame_color='white', shutters=None, roof_kind='side', roof_mat='slate', rise=2.2,
             bays=2, shop=None, chimney=None, dormers=0, boxes=(), door=None, lamp=None, quoins=False, panes=(2, 4), creeper=None, win=(0.95, 1.5), oriel=False, timber=False):
    before = set(bpy.data.objects)
    s, trim, glow = Shape(name), Shape(name + '_trim'), Shape(name + '_glow')
    s.at = trim.at = glow.at = frame
    z = 0.0
    W, D = C[wall], C[dress]
    top = sum(floors)
    if not shop:
        trim.box(-w / 2 - 0.04, w / 2 + 0.04, -0.07, 0.05, -1.5, 0.42, D)
    else:
        s.box(-w / 2, w / 2, 0.0, 0.3, -1.5, 0.0, D)
    for f, fh in enumerate(floors):
        if f == 0 and shop:
            shopfront(s, trim, glow, frame, w, fh, *shop)
        else:
            ops = []
            ww, wh = win
            for i in range(bays):
                x = -w / 2 + w * (i + 0.5) / bays
                if f == 0 and door == i:
                    ops.append((x - 0.5, x + 0.5, 0.3, 2.65))
                else:
                    base = z + (1.0 if f == 0 else 0.72)
                    ops.append((x - ww / 2, x + ww / 2, base, min(base + wh * (0.82 if f == len(floors) - 1 and f > 1 else 1), z + fh - 0.35)))
            use = C['cream'] if timber and f > 0 else W
            facade(s, w, z, z + fh, ops, use, D, 0.17)
            for i, o in enumerate(ops):
                if f == 0 and door == i:
                    c = C[frame_color if frame_color != 'white' else 'green']
                    trim.box(o[0], o[1], 0.12, 0.17, 0.3, 2.3, c)
                    for px in (o[0] + 0.1, (o[0] + o[1]) / 2 + 0.04):
                        for pz in ((0.42, 1.05), (1.18, 2.15)):
                            trim.box(px, px + 0.36, 0.09, 0.13, pz[0], pz[1], c)
                    s.face([(o[0], 0.15, 2.3), (o[1], 0.15, 2.3), (o[1], 0.15, o[3]), (o[0], 0.15, o[3])], C['glass'])
                    trim.lathe([(0, 0), (0.03, 0.01), (0.03, 0.04), (0, 0.06)], C['gold'], 8, (o[1] - 0.1, 0.08, 1.2))
                    for px in (o[0] - 0.2, o[1] + 0.04):
                        trim.box(px, px + 0.16, -0.08, 0.04, 0.3, o[3], D)
                    trim.box(o[0] - 0.3, o[1] + 0.3, -0.28, 0.04, o[3], o[3] + 0.14, D)
                    trim.box(o[0] - 0.24, o[1] + 0.24, -0.2, 0.04, o[3] + 0.14, o[3] + 0.24, D)
                    for k in range(2):
                        trim.box(o[0] - 0.15 - 0.1 * k, o[1] + 0.15 + 0.1 * k, -0.35 - 0.3 * k, 0.1, 0.15 - 0.16 * k, 0.3 - 0.15 * k, D)
                    continue
                window(s, trim, o, C['white'], D, C['glass'], 0.17, panes=panes, shutters=C[shutters] if shutters else None, lintel=None if timber and f else D)
                if (f, i) in boxes:
                    flower_box(trim, frame, o[0] - 0.05, o[1] + 0.05, o[2])
            if timber and f > 0:
                for x in [-w / 2 + 0.09] + [(-w / 2 + w * k / bays) for k in range(1, bays)] + [w / 2 - 0.09]:
                    trim.box(x - 0.09, x + 0.09, -0.04, 0.04, z, z + fh, C['oak'])
                for zz in (z + 0.08, z + 0.6, z + fh - 0.1):
                    trim.box(-w / 2, w / 2, -0.05, 0.04, zz - 0.08, zz + 0.08, C['oak'])
                for k in range(bays):
                    x0, x1 = -w / 2 + w * k / bays + 0.09, -w / 2 + w * (k + 1) / bays - 0.09
                    trim.tube([(x0, -0.01, z + 0.12), ((x0 + x1) / 2, -0.01, z + 0.56)], 0.05, C['oak'], 4)
                    trim.tube([(x1, -0.01, z + 0.12), ((x0 + x1) / 2, -0.01, z + 0.56)], 0.05, C['oak'], 4)
        z += fh
        if f < len(floors) - 1 and not (f == 0 and shop) and not timber:
            trim.box(-w / 2 - 0.02, w / 2 + 0.02, -0.07, 0.04, z - 0.1, z + 0.07, D)
    s.face([(w / 2, 0, -1.5), (w / 2, d, -1.5), (w / 2, d, top), (w / 2, 0, top)], W)
    s.face([(-w / 2, d, -1.5), (-w / 2, 0, -1.5), (-w / 2, 0, top), (-w / 2, d, top)], W)
    s.face([(w / 2, d, -1.5), (-w / 2, d, -1.5), (-w / 2, d, top), (w / 2, d, top)], W)
    if quoins:
        k, zz = 0, 0.42 if not shop else floors[0] + 0.1
        while zz < top - 0.3:
            t = 0.36 if k % 2 else 0.22
            for sx in (-1, 1):
                a, b = sorted((sx * (w / 2 + 0.03), sx * (w / 2 - t)))
                trim.box(a, b, -0.035, 0.36 if not k % 2 else 0.22, zz, zz + 0.29, D)
            zz += 0.31
            k += 1
    # eaves cornice with small brackets
    if roof_kind == 'side':
        trim.box(-w / 2 - 0.02, w / 2 + 0.02, -0.14, 0.04, top - 0.16, top - 0.02, D)
        x = -w / 2 + 0.15
        while x < w / 2:
            trim.box(x - 0.045, x + 0.045, -0.2, 0.0, top - 0.3, top - 0.12, C['white'])
            x += 0.36
    roof(s, trim, w, d, top, rise, C[roof_mat], roof_kind, C['cream'] if timber else W, chimney=chimney, dormers=dormers)
    if roof_kind == 'front' and rise > 1.8:
        o = (-0.33, 0.33, top + 0.35, top + 1.15)
        s.face([(o[0], -0.02, o[2]), (o[1], -0.02, o[2]), (o[1], -0.02, o[3]), (o[0], -0.02, o[3])], C['glass'])
        for q in ((o[0] - 0.07, o[0], o[2], o[3]), (o[1], o[1] + 0.07, o[2], o[3]), (o[0] - 0.07, o[1] + 0.07, o[3], o[3] + 0.08), (o[0] - 0.12, o[1] + 0.12, o[2] - 0.08, o[2]), (-0.02, 0.02, o[2], o[3]), (o[0], o[1], (o[2] + o[3]) / 2 - 0.02, (o[2] + o[3]) / 2 + 0.02)):
            trim.box(q[0], q[1], -0.08, 0.0, q[2], q[3], C['white'])
    if oriel:
        z0 = floors[0] + 0.35
        z1 = floors[0] + floors[1] - 0.15
        pr = [(-0.95, 0.0), (-0.62, -0.62), (0.62, -0.62), (0.95, 0.0)]
        for (xa, ya), (xb, yb) in zip(pr, pr[1:]):
            s.face([(xa, ya, z0), (xb, yb, z0), (xb, yb, z0 + 0.55), (xa, ya, z0 + 0.55)], C[frame_color])
            s.face([(xa, ya, z0 + 0.55), (xb, yb, z0 + 0.55), (xb, yb, z1), (xa, ya, z1)], C['glass'])
            n = 3 if abs(yb - ya) < 0.01 else 2
            for i in range(n + 1):
                t = i / n
                x, y = xa + (xb - xa) * t, ya + (yb - ya) * t
                trim.tube([(x, y - 0.01, z0), (x, y - 0.01, z1)], 0.03, C[frame_color], 4)
            for zz in (z0 + 0.55, (z0 + 0.55 + z1) / 2 + 0.2, z1):
                trim.tube([(xa, ya - 0.01, zz), (xb, yb - 0.01, zz)], 0.04, C[frame_color], 4)
            s.face([(xb, yb - 0.02, z1), (0, 0, z1 + 0.5), (xa, ya - 0.02, z1)][::-1], C[roof_mat])
            s.face([(xa, ya, z0), (0, 0, z0 - 0.55), (xb, yb, z0)], C[frame_color])
    if lamp is not None:
        bracket(trim, glow, frame, lamp, 2.75)
    if creeper:
        ivy(frame, *creeper)
    s.build()
    trim.build(bevel=0.012)
    glow.build()
    GROUPS[name] = [o for o in bpy.data.objects if o not in before]


# left side of the street, walking up from the square (side -1): connected brick townhouses
building('corner', place(11.2, -1), 4.4, 8, [3.3, 3.0, 2.6], 'brick', frame_color='green', bays=2, door=1, boxes=[(1, 0)], chimney=-1.7, dormers=2, lamp=0.0, rise=2.3)
building('town2', place(15.6, -1), 4.5, 8.4, [3.3, 3.2, 2.9], 'brick2', frame_color='blue', shutters=None, bays=2, door=0, roof_kind='front', rise=2.6, boxes=[(1, 1), (2, 0)], quoins=True)
building('town3', place(20.4, -1, turn=-0.05), 4.6, 8, [3.4, 3.1, 2.4], 'brick3', frame_color='plum', shutters='teal', bays=2, door=1, chimney=1.6, dormers=1, boxes=[(1, 0), (1, 1)], lamp=0.1, win=(0.85, 1.45), creeper=(-2.4, -0.9, 0.2, 7.2, 900, 0.5))
# the boutique closes the view at the bend
building('boutique', place(26.4, -1, turn=0.0), 5.8, 8, [3.7, 3.2], 'rose', frame_color='plum', bays=3, shop=('plum', ('shop', 'Thistle & Thread', ('#f1e4d2', '#8d4a5d')), 'gold', 1.7), roof_kind='side', rise=2.8, dormers=2, chimney=2.2, boxes=[(1, 0), (1, 2)], quoins=True, oriel=False, shutters=None, lamp=None)
building('stone_l', place(33.2, -1), 5.4, 8, [3.0, 2.8], 'stone', roof_mat='tile', roof_kind='front', rise=3.0, bays=2, door=0, shutters='green', frame_color='green', boxes=[(1, 0)], creeper=(1.2, 2.7, 0, 5.5, 900, -0.3), win=(0.85, 1.3), panes=(2, 3))
building('tall_l', place(39.6, -1), 5.0, 8, [3.3, 3.0, 2.8], 'cream', roof_kind='side', rise=2.4, bays=2, door=1, shutters='blue', dormers=2, chimney=-1.8, frame_color='blue')
# right side: cafe on the corner, steps and arch beside it, a timbered house, stone cottage
building('cafe', place(13.6, 1), 7.0, 8.5, [3.6, 3.1], 'cream', frame_color='green', bays=3, shop=('green', ('cafe', 'The Copper Kettle', ('#f3e8d3', '#2f5548')), 'gold', -0.2), roof_kind='side', roof_mat='tile', rise=3.0, dormers=2, chimney=2.6, boxes=[(1, 0), (1, 1), (1, 2)], timber=True, lamp=None, win=(0.95, 1.4), panes=(3, 4))
building('upper_r', place(24.6, 1, turn=0.12), 4.2, 7, [3.0, 2.7], 'stone2', roof_kind='front', rise=2.9, bays=2, door=1, shutters='mustard', frame_color='teal', boxes=[(1, 0), (1, 1)], lamp=-0.05, win=(0.8, 1.25), panes=(2, 3), creeper=(-2.2, -1.0, 0, 4.6, 700, 0.3))
building('upper_r2', place(30.6, 1, turn=-0.05), 4.8, 7.5, [3.2, 3.0, 2.6], 'brick', roof_kind='side', rise=2.3, bays=2, door=0, dormers=1, chimney=1.7, frame_color='mustard')
building('upper_r3', place(37.0, 1), 5.6, 7.5, [3.1, 2.8], 'rose', roof_kind='front', roof_mat='tile', rise=3.2, bays=2, door=0, shutters='green')


# steps and archway between the cafe and the timbered house
def steps():
    fr = place(19.6, 1, 0.35, turn=0.1)
    s, trim, glow = Shape('steps'), Shape('steps_trim'), Shape('steps_glow')
    s.at = trim.at = glow.at = fr
    n = 15
    for i in range(n):
        trim.box(-1.05, 1.05, 0.9 + i * 0.34, 0.9 + (i + 1) * 0.34 + 0.05, -0.6, 0.02 + (i + 1) * 0.165, C['flag'])
    zt = n * 0.165
    trim.box(-1.4, 1.4, 0.9 + n * 0.34, 14, -0.6, zt + 0.02, C['flag'])
    for sx in (-1, 1):
        a, b = sorted((sx * 1.05, sx * 1.42))
        for i in range(6):
            trim.box(a, b, 0.8 + i * 0.86, 0.8 + (i + 1) * 0.86, -1, 0.75 + (i + 0.6) * 0.42, C['stone'])
            trim.box(a - 0.04, b + 0.04, 0.8 + i * 0.86, 0.82 + (i + 1) * 0.86, 0.75 + (i + 0.6) * 0.42, 0.83 + (i + 0.6) * 0.42, C['dress'])
        x = sx * 1.24
        trim.lathe([(0.12, 1.06), (0.2, 1.1), (0.24, 1.38), (0.27, 1.42), (0.22, 1.42)], C['terra'], 12, (x, 1.1, 0))
        leaves('pot', [(fr @ Vector((x + rng.gauss(0, 0.13), 1.1 + rng.gauss(0, 0.13), 1.55 + abs(rng.gauss(0, 0.16)))), Vector((0, 0, 1))) for _ in range(90)], C['ivy'], 0.06, 3, 0.04)
        leaves('pot_f', [(fr @ Vector((x + rng.gauss(0, 0.17), 1.1 + rng.gauss(0, 0.17), 1.75 + 0.12 * rng.random())), Vector((0, -1, 1))) for _ in range(30)], kit.flat('#e7b9c8'), 0.035, 4, 0.02)
    # the arch: a small room over the steps
    y0, y1, zs, r = 3.6, 5.6, 3.4, 1.05
    W = C['stone']
    for y, flip in ((y0, False), (y1, True)):
        K = 12
        for i in range(K):
            a, b = math.pi * i / K, math.pi * (i + 1) / K
            q = [(r * math.cos(b), y, zs + r * math.sin(b)), (r * math.cos(a), y, zs + r * math.sin(a)), (1.9 * math.cos(a) / max(abs(math.cos(a)), abs(math.sin(a)) * 0.85), y, zs + 1.9 * math.sin(a) / max(abs(math.cos(a)), abs(math.sin(a)) * 0.85)), (1.9 * math.cos(b) / max(abs(math.cos(b)), abs(math.sin(b)) * 0.85), y, zs + 1.9 * math.sin(b) / max(abs(math.cos(b)), abs(math.sin(b)) * 0.85))]
            s.face(q[::-1] if not flip else q, W)
            s.face([(r * math.cos(a), y0, zs + r * math.sin(a)), (r * math.cos(b), y0, zs + r * math.sin(b)), (r * math.cos(b), y1, zs + r * math.sin(b)), (r * math.cos(a), y1, zs + r * math.sin(a))], W)
            if not flip:
                m = (a + b) / 2
                for t in (0,):
                    rot = Matrix.Translation((0, 0, zs)) @ Matrix.Rotation(-m + math.pi / 2, 4, 'Y')
                    keep = trim.at.copy()
                    trim.at = fr @ rot
                    trim.box(-0.15, 0.15, y0 - 0.06, y0 + 0.1, r - 0.01, r + 0.3, C['dress'])
                    trim.at = keep
        for sx in (-1, 1):
            a, b = sorted((sx * r, sx * 1.9))
            q = [(a, y, -0.5), (b, y, -0.5), (b, y, zs), (a, y, zs)]
            s.face(q if not flip else q[::-1], W)
    top = zs + 1.9 / 0.85
    o = [(-0.4, 0.4, top + 0.55, top + 1.6)]
    keep = s.at.copy()
    s.at = trim.at = fr @ Matrix.Translation((0, y0, 0))
    facade(s, 3.8, top, top + 2.1, o, C['cream'], C['dress'])
    window(s, trim, o[0], C['white'], C['dress'], C['glass'], panes=(2, 3))
    flower_box(trim, s.at, -0.45, 0.45, top + 0.55)
    for x in (-1.82, -0.9, 0.9, 1.82):
        trim.box(x - 0.08, x + 0.08, -0.04, 0.05, top, top + 2.1, C['oak'])
    for zz in (top + 0.06, top + 2.0):
        trim.box(-1.9, 1.9, -0.06, 0.05, zz - 0.09, zz + 0.09, C['oak'])
    roof(s, trim, 3.8, y1 - y0, top + 2.1, 1.1, C['slate'], 'side', C['cream'], over=0.25)
    s.at = trim.at = keep
    trim.tube([(0, y0 + 0.5, zs + r), (0, y0 + 0.5, zs + 0.62)], 0.01, C['iron'], 5)
    lantern(trim, glow, 0, y0 + 0.5, zs + 0.2, 0.9)
    LIGHTS.append((fr @ Vector((0, y0 + 0.5, zs - 0.1)), 70))
    s.build()
    trim.build(bevel=0.015)
    glow.build()


steps()


# ---------- street furniture and plants ----------
def lamp(s_at, side, off=0.35):
    p, d = along(s_at)
    right = Vector((d.y, -d.x)) * side
    o = p.xy + right * (h + off)
    fr = Matrix.Translation((o.x, o.y, p.z + 0.1)) @ Matrix.Rotation(math.atan2(right.y, right.x) + math.pi / 2, 4, 'Z')
    t, g = Shape('lamp'), Shape('lamp_glow')
    t.at = g.at = fr
    t.lathe([(0.21, 0), (0.21, 0.1), (0.16, 0.16), (0.15, 0.5), (0.1, 0.58), (0.075, 0.8), (0.055, 1.0), (0.05, 2.0), (0.075, 2.04), (0.05, 2.1), (0.042, 3.05), (0.07, 3.1), (0.06, 3.18), (0.02, 3.5)], C['iron'], 14)
    for a in (0, math.pi):
        c, sn = math.cos(a), math.sin(a)
        curve = [(c * r, 0, z) for r, z in ((0.03, 2.72), (0.22, 2.78), (0.42, 2.98), (0.52, 3.2), (0.46, 3.38), (0.36, 3.36), (0.36, 3.27))]
        t.tube(curve, 0.02, C['iron'], 6)
        t.tube([(c * 0.52, 0, 3.2), (c * 0.62, 0, 3.2), (c * 0.62, 0, 3.12)], 0.014, C['iron'], 6)
        lantern(t, g, c * 0.62, 0, 2.66, 1.15)
        LIGHTS.append((fr @ Vector((c * 0.62, 0, 2.62)), 75))
    t.build(bevel=0)
    g.build()
    # hanging flower ball under the arms
    q = fr @ Vector((0, 0, 2.3))
    leaves('hang', [(q + Vector((rng.gauss(0, 0.2), rng.gauss(0, 0.2), rng.gauss(0, 0.16))), Vector((0, 0, 1))) for _ in range(130)], C['ivy'], 0.05, 3, 0.05)
    leaves('hang_f', [(q + Vector((rng.gauss(0, 0.25), rng.gauss(0, 0.25), rng.gauss(0, 0.2))), Vector((0, 0, 1))) for _ in range(60)], kit.flat('#e48aa3'), 0.034, 3, 0.02)


for s_at, side in ((5.5, 1), (9.4, -1), (18.6, -1), (23.0, 1), (29.5, -1), (34.4, 1)):
    lamp(s_at, side)


def tree(x, y, z, k, mat, n=2600, seed=1):
    r = random.Random(seed)
    s = Shape('trunk')
    tips = []

    def grow(p, d, length, rad, level):
        pts, rs = [p], [rad]
        for i in range(4):
            d = (d + Vector((r.gauss(0, 0.13), r.gauss(0, 0.13), 0.05))).normalized()
            p = p + d * length / 4
            pts.append(p)
            rs.append(rad * (1 - 0.1 * (i + 1)))
        s.tube(pts, rs, C['oak'], 7, False)
        if level == 0:
            tips.append((p, d))
            return
        for i in range(3 if level > 1 else 4):
            a = r.uniform(0, math.tau)
            side = Vector((math.cos(a), math.sin(a), r.uniform(0.1, 0.75)))
            grow(pts[-1 - (i % 2)], (d * 0.5 + side * 0.8).normalized(), length * r.uniform(0.6, 0.8), rs[-1] * 0.66, level - 1)

    grow(Vector((x, y, z - 0.1)), Vector((0, 0, 1)), 2.1 * k, 0.17 * k, 3)
    s.build(smooth=True)
    pts = []
    c = sum((t[0] for t in tips), Vector()) / len(tips)
    for i in range(n):
        t, d = tips[i % len(tips)]
        q = t + Vector((r.gauss(0, 0.34), r.gauss(0, 0.34), r.gauss(0, 0.26))) * k
        pts.append((q, (q - c).normalized()))
    leaves('tree_leaf', pts, mat, 0.085 * k, 5, 0.13 * k)


def spot(s_at, side, off):
    p, d = along(s_at)
    o = p.xy + Vector((d.y, -d.x)) * side * (h + off)
    return o.x, o.y, p.z + 0.1


tree(*spot(7.2, 1, 1.6), 1.0, C['leaf2'], seed=4)
tree(*spot(28.4, 1, 1.5), 0.72, C['leaf'], seed=9, n=1800)
for k, (sx, side, off, size) in enumerate([(22.0, 1, 12, 1.5), (27, 1, 15, 1.6), (18, 1, 17, 1.7), (33, -1, 14, 1.6), (41, -1, 4, 1.5), (45, 1, 6, 1.5), (24, -1, 15, 1.6), (12, -1, 15, 1.6)]):
    tree(*spot(sx, side, off), size, C['leaf' if k % 2 else 'leaf2'], n=2200, seed=20 + k)

# cafe tables, planters, crates, bicycle-free clutter that tells a story
def cafe_set(s_at, side, off):
    x, y, z = spot(s_at, side, off)
    t = Shape('table')
    t.at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rng.uniform(0, 3), 4, 'Z')
    t.lathe([(0.0, 0.74), (0.33, 0.74), (0.34, 0.715), (0.0, 0.71)], C['oak'], 20)
    t.tube([(0, 0, 0.05), (0, 0, 0.72)], 0.025, C['iron'], 8)
    for a in range(3):
        c, sn = math.cos(a * 2.09), math.sin(a * 2.09)
        t.tube([(0, 0, 0.12), (c * 0.2, sn * 0.2, 0.06), (c * 0.27, sn * 0.27, 0.0)], 0.016, C['iron'], 6)
    t.lathe([(0.035, 0.75), (0.05, 0.82), (0.045, 0.82)], C['white'], 10, (0.12, 0.05, 0))
    t.lathe([(0.04, 0.75), (0.035, 0.86), (0.03, 0.86)], C['teal'], 10, (-0.08, -0.06, 0))
    for a in (0.3, 3.3):
        base = t.at.copy()
        t.at = base @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0.62, 0, 0))
        t.box(-0.2, 0.2, -0.2, 0.2, 0.43, 0.47, C['oak'])
        for lx, ly in ((-0.18, -0.18), (-0.18, 0.18), (0.18, -0.18), (0.18, 0.18)):
            t.tube([(lx, ly, 0.45), (lx * 1.15, ly * 1.15, 0)], 0.014, C['green'], 6)
        t.tube([(0.19, -0.18, 0.45), (0.25, -0.17, 0.85), (0.26, 0, 0.93), (0.25, 0.17, 0.85), (0.19, 0.18, 0.45)], 0.015, C['green'], 6)
        for b in (-0.08, 0.0, 0.08):
            t.tube([(0.2, b, 0.45), (0.255, b, 0.9)], 0.009, C['green'], 5)
        t.at = base
    t.build(bevel=0.004)


for q in ((11.4, 1, 0.5), (13.4, 1, 0.45), (15.6, 1, 0.5)):
    cafe_set(*q)


def planter(s_at, side, off, flower):
    x, y, z = spot(s_at, side, off)
    t = Shape('planter')
    t.at = Matrix.Translation((x, y, z))
    t.lathe([(0.2, 0), (0.28, 0.06), (0.33, 0.42), (0.37, 0.46), (0.37, 0.52), (0.31, 0.52), (0.29, 0.46), (0, 0.46)], rng.choice([C['terra'], C['dress']]), 18)
    t.build(bevel=0, smooth=False)
    v = Vector((x, y, z + 0.7))
    leaves('pl', [(v + Vector((rng.gauss(0, 0.17), rng.gauss(0, 0.17), rng.gauss(0, 0.17))), Vector((0, 0, 1))) for _ in range(160)], C['ivy'], 0.055, 3, 0.05)
    leaves('pl_f', [(v + Vector((rng.gauss(0, 0.22), rng.gauss(0, 0.22), 0.16 + rng.gauss(0, 0.1))), Vector((0, 0, 1))) for _ in range(55)], kit.flat(flower), 0.036, 4, 0.02)


for s_at, side, off, f in ((10.2, 1, 0.8, '#e9e2d8'), (17.0, 1, 0.75, '#c96a8c'), (24.2, -1, 0.8, '#8d6bb8'), (29.0, -1, 0.8, '#e8a13c'), (13.4, -1, 0.85, '#e48aa3'), (21.9, -1, 0.85, '#e9e2d8'), (26.9, 1, 0.8, '#e8a13c')):
    planter(s_at, side, off, f)

# string lights over the street
for a, b in ((13.0, 15.4), (16.9, 18.0), (23.8, 25.2)):
    p = Vector(spot(a, 1, 1.1)) + Vector((0, 0, 5.3))
    q = Vector(spot(b, -1, 1.1)) + Vector((0, 0, 5.6))
    w, g = Shape('wire'), Shape('bulb_glow')
    pts = [p.lerp(q, i / 14) - Vector((0, 0, 0.75 * math.sin(math.pi * i / 14))) for i in range(15)]
    w.tube(pts, 0.008, C['iron'], 4)
    for v in pts[1:-1]:
        g.lathe([(0, -0.14), (0.045, -0.1), (0.04, -0.04), (0.015, 0)], C['glow'], 8, v)
        LIGHTS.append((v - Vector((0, 0, 0.1)), 2.2))
    w.build()
    g.build()

# distant skyline: roofs stepping up the hill to the clock tower
far = Shape('far')
for i in range(70):
    x, y = rng.uniform(-62, 8), rng.uniform(44, 84)
    z = 8 + (y - 36) * 0.18
    w, d, t = rng.uniform(5, 8), rng.uniform(6, 9), rng.uniform(5, 9)
    far.at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rng.uniform(-0.4, 0.4), 4, 'Z')
    m = C[rng.choice(['cream', 'brick', 'rose', 'stone', 'brick3'])]
    far.box(-w / 2, w / 2, -d / 2, d / 2, -6, t, m)
    for wx in (-w / 4, w / 4):
        for wz in (t - 2, t - 4.6):
            far.box(wx - 0.4, wx + 0.4, -d / 2 - 0.03, -d / 2, wz, wz + 1.3, C['glass'])
    r = rng.uniform(2.4, 3.6)
    for sx in (-1, 1):
        q = [(sx * (w / 2 + 0.3), -d / 2 - 0.3, t - 0.2), (sx * (w / 2 + 0.3), d / 2 + 0.3, t - 0.2), (0, d / 2 + 0.3, t + r), (0, -d / 2 - 0.3, t + r)]
        far.face(q if sx > 0 else q[::-1], C[rng.choice(['slate', 'tile'])])
    far.face([(-w / 2, -d / 2, t), (w / 2, -d / 2, t), (0, -d / 2, t + r)], m)
far.at = Matrix.Translation((-26, 60, 12))
far.box(-2.4, 2.4, -2.4, 2.4, -4, 21, C['stone'])
far.box(-2.8, 2.8, -2.8, 2.8, 14.6, 15.1, C['dress'])
far.box(-2.8, 2.8, -2.8, 2.8, 20.6, 21.1, C['dress'])
far.lathe([(0, 0), (0.1, 0)], C['gold'], 6)
K = 24
far.face([(1.5 * math.cos(i / K * math.tau), -2.46, 18 + 1.5 * math.sin(i / K * math.tau)) for i in range(K)], kit.glow('#f4e3bd', 1.0))
for i in range(4):
    a, b = [(math.cos((i + k) * math.pi / 2 + math.pi / 4) * 3.9, math.sin((i + k) * math.pi / 2 + math.pi / 4) * 3.9, 21.1) for k in (0, 1)]
    far.face([a, b, (0, 0, 31)], C['slate'])
far.build()
hills = Shape('hills')
for x, y, r, t in ((-95, 170, 80, 46), (-20, 210, 95, 62), (60, 190, 80, 48), (-160, 120, 80, 44)):
    K = 40
    for i in range(K):
        a, b = i / K * math.tau, (i + 1) / K * math.tau
        wob = lambda q: 1 + 0.12 * math.sin(q * 5 + x) + 0.06 * math.sin(q * 11)
        hills.face([(x + r * wob(a) * math.cos(a), y + r * wob(a) * math.sin(a), -5), (x + r * wob(b) * math.cos(b), y + r * wob(b) * math.sin(b), -5), (x + r * 0.45 * wob(b) * math.cos(b), y + r * 0.45 * wob(b) * math.sin(b), t * 0.72), (x + r * 0.45 * wob(a) * math.cos(a), y + r * 0.45 * wob(a) * math.sin(a), t * 0.72)], C['grass'])
        hills.face([(x + r * 0.45 * wob(a) * math.cos(a), y + r * 0.45 * wob(a) * math.sin(a), t * 0.72), (x + r * 0.45 * wob(b) * math.cos(b), y + r * 0.45 * wob(b) * math.sin(b), t * 0.72), (x, y, t)], C['grass'])
hills.build(smooth=True)

# a person for scale, from the rig test when it exists
person = os.path.join(os.path.dirname(__file__), '../../assets/world/models/rig_test.glb')
if os.path.exists(person) and not opt.get('bake'):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=person)
    new = [o for o in bpy.data.objects if o not in before]
    p, d = along(float(opt.get('person', 12.6)))
    for o in new:
        o.hide_render = o.name.startswith('coat')
        if o.parent is None:
            o.location = (p.x, p.y, p.z + 0.04)
            o.rotation_mode = 'XYZ'
            o.rotation_euler = (0, 0, math.atan2(d.y, d.x) + math.pi / 2)
    arm = next((o for o in new if o.type == 'ARMATURE'), None)
    walk = next((a for a in bpy.data.actions if 'walk' in a.name.lower()), None)
    if arm and walk:
        arm.animation_data_create()
        for tr in arm.animation_data.nla_tracks:
            tr.mute = True
        arm.animation_data.action = walk
        if hasattr(arm.animation_data, 'action_slot') and walk.slots:
            arm.animation_data.action_slot = walk.slots[0]
        scene.frame_set(int(opt.get('frame', 7)))

# ---------- camera, light, render ----------
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.sensor_fit = 'VERTICAL'
# s of the player, distance, pitch, vertical fov, extra yaw
V = {'play': (14.2, 13, 20, 46, 0.0), 'hero': (16.6, 6.2, 5, 58, 0.0), 'square': (7.0, 13, 18, 50, 0.0), 'cafe': (14.0, 9, 10, 50, -1.0), 'bend': (22.5, 13, 20, 48, 0.3)}[VIEW]
p, d = along(V[0])
ahead, _ = along(V[0] + 9)
back, _ = along(max(0, V[0] - 7))
dirn = (ahead.xy - p.xy).normalized() if VIEW in ('play', 'hero', 'bend') else d
yaw = math.atan2(dirn.y, dirn.x) + V[4]
t = math.radians(V[2])
target = p + Vector((0, 0, 1.5))
pos = target - Vector((math.cos(yaw) * math.cos(t), math.sin(yaw) * math.cos(t), -math.sin(t))) * V[1]
cam.location = pos
cam.rotation_euler = (target - pos).to_track_quat('-Z', 'Y').to_euler()
cam.data.angle = math.radians(V[3])
cam.data.shift_y = 0.14
cam.data.clip_start = 0.3
cam.data.clip_end = 600

# the same rule as the greybox camera: a building that hides the player goes away as a whole
owner = {o.name: g for g, obs in GROUPS.items() for o in obs}
side = Vector((math.sin(yaw), -math.cos(yaw), 0))
for goal in [target, target + side * 1.1, target - side * 1.1, target + Vector((0, 0, 2.2)), p + Vector((0, 0, 0.3))]:
    for _ in range(12):
        bpy.context.view_layer.update()
        hit, _l, _n, _i, ob, _m = scene.ray_cast(bpy.context.evaluated_depsgraph_get(), pos - (goal - pos).normalized() * 6, (goal - pos).normalized(), distance=(goal - pos).length + 5.6)
        if not hit or ob.name not in owner:
            break
        print('faded', owner[ob.name])
        for o in GROUPS[owner[ob.name]]:
            o.hide_render = o.hide_viewport = True
            o.hide_set(True)

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = int(opt.get('samples', 64))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 3
scene.cycles.transparent_max_bounces = 4
scene.cycles.sample_clamp_indirect = 4
scene.render.resolution_x, scene.render.resolution_y = (1920, 1080) if opt.get('wide') else (1170, 2532)
scene.render.resolution_percentage = int(opt.get('scale', 50))
scene.view_settings.view_transform = 'AgX'
for look in ('AgX - Medium High Contrast', 'Medium High Contrast'):
    try:
        scene.view_settings.look = look
        break
    except TypeError:
        pass

world = bpy.data.worlds.new('sky')
scene.world = world
world.use_nodes = True
wt = world.node_tree
wt.nodes.clear()
wo, bg = wt.nodes.new('ShaderNodeOutputWorld'), wt.nodes.new('ShaderNodeBackground')
tc, sep, ramp = wt.nodes.new('ShaderNodeTexCoord'), wt.nodes.new('ShaderNodeSeparateXYZ'), wt.nodes.new('ShaderNodeValToRGB')
wt.links.new(tc.outputs['Generated'], sep.inputs[0])
wt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
# soft broken cloud, brighter towards the horizon
cl, clr, cm = wt.nodes.new('ShaderNodeTexNoise'), wt.nodes.new('ShaderNodeValToRGB'), wt.nodes.new('ShaderNodeMix')
mp = wt.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (2.2, 2.2, 7)
wt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
wt.links.new(mp.outputs[0], cl.inputs['Vector'])
cl.inputs['Detail'].default_value = 8
clr.color_ramp.elements[0].position, clr.color_ramp.elements[1].position = 0.5, 0.72
clr.color_ramp.elements[0].color, clr.color_ramp.elements[1].color = (0, 0, 0, 1), (0.7, 0.7, 0.7, 1)
wt.links.new(cl.outputs[0], clr.inputs['Fac'])
cm.data_type = 'RGBA'
wt.links.new(clr.outputs['Color'], cm.inputs[0])
wt.links.new(ramp.outputs['Color'], cm.inputs[6])
wt.links.new(cm.outputs[2], bg.inputs['Color'])
wt.links.new(bg.outputs[0], wo.inputs['Surface'])
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
scene.collection.objects.link(sun)
lamps = []
for pos, power in LIGHTS:
    l = bpy.data.lights.new('l', 'POINT')
    l.color = (1.0, 0.66, 0.34)
    l.shadow_soft_size = 0.12
    o = bpy.data.objects.new('l', l)
    o.location = pos
    scene.collection.objects.link(o)
    lamps.append((l, power))

MOOD = {
    # sky low, sky high, cloud, sky strength, sun colour, sun strength, sun elevation, sun compass, lamp share, window glow, shop glow, fog, exposure
    'day': ('#dbe7ee', '#5f94cc', '#ffffff', 0.95, (1, 0.94, 0.84), 4.4, 43, 128, 0.0, 0.0, 0.5, '#bcd0e0', 0.0),
    'golden': ('#ffd49a', '#7d97c0', '#ffcfa4', 0.62, (1, 0.62, 0.32), 6.0, 17, 112, 0.35, 0.6, 1.6, '#e3b893', 0.1),
    'night': ('#4a5684', '#141c3c', '#39446e', 0.34, (0.5, 0.62, 1.0), 0.32, 42, 160, 1.0, 2.4, 2.8, '#2a3459', 0.35),
}
def apply_mood(mood):
    lo, hi, cloud, sky, sc, ss, el, az, share, wglow, sglow, fog, ev = MOOD[mood]
    e = ramp.color_ramp.elements
    e[0].position, e[1].position = 0.0, 0.55
    e[0].color, e[1].color = kit.srgb(lo), kit.srgb(hi)
    cm.inputs[7].default_value = kit.srgb(cloud)
    bg.inputs['Strength'].default_value = sky
    sun.data.color, sun.data.energy, sun.data.angle = sc, ss, math.radians(1.5 if mood != 'night' else 4)
    a = math.radians(90 - az)
    v = Vector((math.cos(a) * math.cos(math.radians(el)), math.sin(a) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    sun.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    for l, power in lamps:
        l.energy = power * share
    for (kind, *key), m in kit.MATS.items():
        n = m.node_tree.nodes
        if 'FOG' in n:
            n['FOG'].inputs['Color'].default_value = kit.srgb(fog)
            n['FOG'].inputs['Strength'].default_value = {'day': 0.9, 'golden': 0.75, 'night': 0.3}[mood]
        b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
        if kind == 'glass':
            b.inputs['Emission Strength'].default_value = wglow
        if kind == 'glow':
            b.inputs['Emission Strength'].default_value = sglow * (0.4 if key and key[0] == '#d99a5c' else 3 if mood != 'day' else 1)
    scene.view_settings.exposure = ev


os.makedirs(OUT, exist_ok=True)
if opt.get('bake'):
    import bake_slice
    bake_slice.run(globals())
    sys.exit(0)
for mood in MOODS:
    apply_mood(mood)
    scene.render.filepath = os.path.join(OUT, f'{VIEW}-{mood}.png')
    bpy.ops.render.render(write_still=True)
print('objects', len(bpy.data.objects), 'triangles about', sum(len(o.data.polygons) * 2 for o in bpy.data.objects if o.type == 'MESH'))
if opt.get('save'):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'slice.blend'))
