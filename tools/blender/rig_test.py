"""Rigged-character feasibility test. NOT the character design.

blender --background --factory-startup --python tools/blender/rig_test.py -- <out.glb> [preview folder]

One skeleton, one body, and separate garments bound to the same skeleton:
body, hair, shoes, trousers, jacket, coat. Clips: idle, walk, sit.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Shape  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
kit.reset()
scene = bpy.context.scene
scene.render.fps = 30
V = Vector
rng = random.Random(3)

# ---------- skeleton (1.60 m, 4.25 heads, facing -Y) ----------
J = {'pelvis': (0, 0, 0.70), 'spine1': (0, 0, 0.78), 'spine2': (0, 0.005, 0.89), 'spine3': (0, 0.008, 1.0), 'neck': (0, 0.008, 1.155), 'head': (0, 0.0, 1.225), 'top': (0, 0, 1.6)}
BONES = [('pelvis', 'pelvis', 'spine1', None), ('spine1', 'spine1', 'spine2', 'pelvis'), ('spine2', 'spine2', 'spine3', 'spine1'), ('spine3', 'spine3', 'neck', 'spine2'), ('neck', 'neck', 'head', 'spine3'), ('head', 'head', 'top', 'neck')]
for s, k in (('L', 1), ('R', -1)):
    J.update({'sh' + s: (0.045 * k, 0.01, 1.12), 'ua' + s: (0.135 * k, 0.012, 1.105), 'fa' + s: (0.275 * k, 0.015, 0.955), 'ha' + s: (0.395 * k, 0.0, 0.83), 'hb' + s: (0.425 * k, -0.005, 0.797),
              'th' + s: (0.078 * k, 0, 0.685), 'kn' + s: (0.086 * k, -0.006, 0.375), 'an' + s: (0.088 * k, 0.018, 0.085), 'to' + s: (0.092 * k, -0.075, 0.03), 'te' + s: (0.094 * k, -0.13, 0.03)})
    BONES += [('clavicle' + s, 'sh' + s, 'ua' + s, 'spine3'), ('upperarm' + s, 'ua' + s, 'fa' + s, 'clavicle' + s), ('forearm' + s, 'fa' + s, 'ha' + s, 'upperarm' + s), ('hand' + s, 'ha' + s, 'hb' + s, 'forearm' + s),
              ('thigh' + s, 'th' + s, 'kn' + s, 'pelvis'), ('shin' + s, 'kn' + s, 'an' + s, 'thigh' + s), ('foot' + s, 'an' + s, 'to' + s, 'shin' + s), ('toe' + s, 'to' + s, 'te' + s, 'foot' + s)]
    d = (V(J['hb' + s]) - V(J['ha' + s])).normalized()
    for i, (name, y, ln) in enumerate((('thumb', -0.034, 0.034), ('index', -0.024, 0.044), ('middle', -0.008, 0.048), ('ring', 0.008, 0.044), ('little', 0.022, 0.036))):
        a = V(J['hb' + s]) + V((0, y, 0)) - (d * 0.026 if i == 0 else V())
        dd = (d + V((0, -0.9 if i == 0 else 0, 0))).normalized()
        for q in range(3):
            J[f'{name}{q}{s}'] = tuple(a + dd * ln * q * 0.55)
        BONES += [(f'{name}1{s}', f'{name}0{s}', f'{name}1{s}', 'hand' + s), (f'{name}2{s}', f'{name}1{s}', f'{name}2{s}', f'{name}1{s}')]

arm = bpy.data.objects.new('rig', bpy.data.armatures.new('rig'))
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, a, b, parent in BONES:
    e = arm.data.edit_bones.new(name)
    e.head, e.tail = J[a], J[b]
    if parent:
        e.parent = arm.data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
SEG = [(n, V(J[a]), V(J[b])) for n, a, b, _ in BONES]


# ---------- surfaces ----------
def blob(name, tubes, balls, voxel, tris, smooth=6):
    """Round bars joined into one skin, then reduced."""
    s = Shape(name)
    m = kit.flat('#ffffff')
    for pts, rs in tubes:
        pts = [V(p) for p in pts]
        # rounded ends so that the parts close
        a, b = (pts[0] - pts[1]).normalized(), (pts[-1] - pts[-2]).normalized()
        P = [pts[0] + a * rs[0] * 0.9, pts[0] + a * rs[0] * 0.55, *pts, pts[-1] + b * rs[-1] * 0.55, pts[-1] + b * rs[-1] * 0.9]
        s.tube(P, [rs[0] * 0.35, rs[0] * 0.82, *rs, rs[-1] * 0.82, rs[-1] * 0.35], m, 16)
    for c, r in balls:
        n = 14
        s.lathe([(max(0.0001, math.sin(i / n * math.pi)), -math.cos(i / n * math.pi)) for i in range(n + 1)], m, 24)
        for k in range(len(s.v) - n * 24 * 4, len(s.v)):
            v = s.v[k]
            s.v[k] = V(c) + V((v.x * r[0], v.y * r[1], v.z * r[2]))
    ob = s.build()
    for kind, kw in (('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=0.5, iterations=smooth))):
        mod = ob.modifiers.new(kind, kind)
        for k, v in kw.items():
            setattr(mod, k, v)
    bake(ob)
    mod = ob.modifiers.new('d', 'DECIMATE')
    mod.ratio = min(1, tris / (len(ob.data.polygons) * 2))
    bake(ob)
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    return ob


def bake(ob):
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    ob.data = me


LIMBS = lambda r=0.0, long=1.0: [([J['ua' + s], J['fa' + s], V(J['fa' + s]).lerp(V(J['ha' + s]), long)], [0.047 + r, 0.037 + r, 0.029 + r * 1.2]) for s in 'LR']
LEGS = lambda r=0.0, end=1.0: [([J['th' + s], V(J['th' + s]).lerp(V(J['kn' + s]), 0.4), J['kn' + s], V(J['kn' + s]).lerp(V(J['an' + s]), 0.3), V(J['kn' + s]).lerp(V(J['an' + s]), end)], [0.072 + r, 0.07 + r, 0.052 + r, 0.052 + r, 0.034 + r * 1.5]) for s in 'LR']
TORSO = lambda r=0.0: [((0, 0.005, 0.70), (0.128 + r, 0.093 + r, 0.085 + r)), ((0, 0.002, 0.83), (0.104 + r, 0.08 + r, 0.12 + r)), ((0, 0.002, 1.0), (0.128 + r, 0.088 + r, 0.12 + r)), ((0, 0.01, 1.095), (0.135 + r, 0.066 + r, 0.052 + r))]

fingers = [([J[f'{f}0{s}'], J[f'{f}1{s}'], J[f'{f}2{s}']], [0.0115, 0.0105, 0.009]) for s in 'LR' for f in ('thumb', 'index', 'middle', 'ring', 'little')]
palms = [([V(J['ha' + s]) + V((0, y, 0)), V(J['hb' + s]) + V((0, y, 0))], [0.019, 0.017]) for s in 'LR' for y in (-0.017, 0.0, 0.016)]
body = blob('body', LIMBS() + LEGS() + fingers + palms + [([(0, 0.01, 1.12), (0, 0.006, 1.25)], [0.05, 0.043])] + [([J['an' + s], J['to' + s], J['te' + s]], [0.036, 0.034, 0.026]) for s in 'LR'], TORSO(), 0.0065, 6200, 5)
HC = V((0, -0.005, 1.405))
head = blob('headskin', [], [(HC + V((0, 0.008, 0.035)), (0.158, 0.165, 0.158)), (HC + V((0, -0.022, -0.07)), (0.118, 0.118, 0.105)), (HC + V((0, -0.04, -0.125)), (0.06, 0.075, 0.048)), (HC + V((0, -0.163, -0.052)), (0.013, 0.017, 0.013)),
                              (HC + V((0.158, 0.015, -0.035)), (0.016, 0.026, 0.036)), (HC + V((-0.158, 0.015, -0.035)), (0.016, 0.026, 0.036))], 0.007, 3400, 10)

shirt = blob('jacket', LIMBS(0.018, 0.93), TORSO(0.02) + [((0, 0.005, 0.735), (0.172, 0.138, 0.085)), ((0, 0.004, 0.83), (0.15, 0.118, 0.1))], 0.009, 3600, 5)
collar = Shape('collar')
collar.lathe([(0.062, 1.125), (0.077, 1.15), (0.083, 1.18), (0.073, 1.178), (0.06, 1.14)], kit.flat('#ffffff'), 24)
trousers = blob('trousers', LEGS(0.016, 0.97), [((0, 0.005, 0.70), (0.142, 0.108, 0.094))], 0.009, 2400, 5)
coat = Shape('coat')
K = 28
for i in range(K):  # open at the front, flared, thick enough to read
    a0, a1 = math.radians(-76 + 332 * i / K), math.radians(-76 + 332 * (i + 1) / K)
    prof = [(0.76, 0.17, 0.135), (0.68, 0.186, 0.146), (0.58, 0.196, 0.152), (0.48, 0.205, 0.16), (0.4, 0.212, 0.168)]
    for (za, xa, ya), (zb, xb, yb) in zip([(0.88, 0.135, 0.11)] + prof, prof):
        f = lambda t, rx, ry, z: V((math.cos(t) * rx, math.sin(t) * ry + 0.005, z))
        q = [f(a0, xb, yb, zb), f(a1, xb, yb, zb), f(a1, xa, ya, za), f(a0, xa, ya, za)]
        coat.face(q, kit.flat('#ffffff'))
        coat.face([p * 1 + V((0, 0, 0)) for p in q[::-1]], kit.flat('#ffffff'))
coat = coat.build(smooth=True)
coattop = blob('coattop', LIMBS(0.024, 0.95), TORSO(0.027), 0.009, 3200, 5)
shoes = blob('shoes', [([V(J['an' + s]) + V((0, 0.0, -0.005)), V(J['to' + s]) + V((0, 0, 0.012)), V(J['te' + s]) + V((0, 0.004, 0.006))], [0.045, 0.044, 0.036]) for s in 'LR'] + [([V(J['an' + s]) + V((0, 0.02, 0.05)), V(J['an' + s]) + V((0, 0.015, -0.04))], [0.044, 0.042]) for s in 'LR'], [], 0.008, 1400, 4)
for v in shoes.data.vertices:
    v.co.z = max(v.co.z, 0.0)
for v in body.data.vertices:
    v.co.z = max(v.co.z, 0.005)

# hair: a cap and overlapping tapered locks
hair = Shape('hair')
hm = kit.flat('#ffffff')


def on(theta, phi, k=1.0):
    """Point on the skull. theta 0 is the face, phi is the height angle."""
    return HC + V((math.sin(theta) * math.cos(phi) * 0.163 * k, -math.cos(theta) * math.cos(phi) * 0.168 * k + 0.01, math.sin(phi) * 0.162 * k + 0.035))


def lock(pts, w, t=0.016):
    n = len(pts)
    ring = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        out = (p - HC).normalized()
        sd = d.cross(out).normalized()
        out = sd.cross(d).normalized()
        k = math.sin(math.pi * min(1, 0.22 + 0.78 * i / (n - 1))) ** 0.7 if i < n - 1 else 0.05
        ring.append([p - sd * w * k, p + out * t * k * 1.1 - sd * w * k * 0.45, p + out * t * k * 1.25 + sd * w * k * 0.1, p + sd * w * k, p - out * t * k * 0.4])
    for a, b in zip(ring, ring[1:]):
        for j in range(5):
            hair.face([a[j], b[j], b[(j + 1) % 5], a[(j + 1) % 5]], hm)


parting = 0.35
for i in range(34):  # back and sides
    th = math.radians(62 + (360 - 124) * (i + 0.5) / 34)
    end = -0.95 if 110 < math.degrees(th) < 250 else -0.72
    lock([on(parting * 0.4 + (th - parting * 0.4) * min(1, 0.55 + 0.6 * k), 1.38 + (end - 1.38) * k, 1.03 + 0.05 * math.sin(k * 3) + 0.07 * k) for k in [q / 7 for q in range(8)]], 0.032)
for i in range(13):  # fringe, swept from the parting
    u = i / 12
    th = math.radians(-64 + 128 * u)
    start = on(parting, 1.12, 1.02)
    drop = 0.30 + 0.22 * abs(u - 0.64) * 2 - (0.34 if u < 0.1 or u > 0.92 else 0)
    pts = []
    for k in [q / 6 for q in range(7)]:
        pts.append(on(parting + (th - parting) * k ** 0.85, 1.12 + (drop - 1.12) * k, 1.035 + 0.07 * math.sin(k * 2.7)))
    lock(pts, 0.036, 0.018)
cap_rows = [(1.5, 1.015), (1.1, 1.02), (0.75, 1.02), (0.45, 1.02), (0.1, 1.02), (-0.3, 1.01), (-0.7, 0.99)]
for (pa, ka), (pb, kb) in zip(cap_rows, cap_rows[1:]):
    for i in range(30):
        a, b = [math.radians(58 + 244 * (i + j) / 30) if pb < 0.6 else math.radians(-180 + 360 * (i + j) / 30) for j in (0, 1)]
        hair.face([on(a, pb, kb), on(b, pb, kb), on(b, pa, ka), on(a, pa, ka)], hm)
hair = hair.build(smooth=True)

# face: layered shapes laid on the head
face = Shape('face')
bvh = None
from mathutils.bvhtree import BVHTree  # noqa: E402
bvh = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())


def skin(x, z, lift):
    hit = bvh.ray_cast(V((x, -1, HC.z + z)), V((0, 1, 0)))[0]
    return (hit or V((x, -0.15, HC.z + z))) + V((0, -lift, 0))


def patch(cx, cz, rx, rz, lift, col, f=lambda a: 1.0, rings=4):
    n = 22
    P = lambda r, a: skin(cx + math.cos(a) * rx * r, cz + math.sin(a) * rz * r * f(a), lift)
    for q in range(rings):
        for i in range(n):
            a, b = i / n * math.tau, (i + 1) / n * math.tau
            pts = [P(q / rings, a), P((q + 1) / rings, a), P((q + 1) / rings, b), P(q / rings, b)]
            face.face(pts[1:] if q == 0 else pts, kit.flat(col))


for k in (1, -1):
    x = 0.062 * k
    patch(x, -0.028, 0.027, 0.031, 0.0015, '#fbf7f0', lambda a: 0.8 if math.sin(a) < 0 else 1)
    patch(x - 0.002 * k, -0.029, 0.0195, 0.026, 0.0026, '#5b3a24', lambda a: 0.9 if math.sin(a) < 0 else 1)
    patch(x - 0.002 * k, -0.034, 0.0135, 0.015, 0.0034, '#a56a3a')
    patch(x - 0.002 * k, -0.026, 0.0095, 0.013, 0.0041, '#1d1210')
    patch(x + 0.005, -0.016, 0.0055, 0.0065, 0.0052, '#ffffff', rings=2)
    patch(x - 0.008, -0.038, 0.003, 0.003, 0.0052, '#ffffff', rings=2)
    for i in range(10):  # upper lash line, with a small wing
        t0, t1 = [math.radians(22 + 140 * (i + j) / 10) for j in (0, 1)]
        w = lambda t: 0.0045 + 0.0035 * max(0, math.cos(t) * k)
        e = lambda t, r: skin(x + math.cos(t) * (0.028 + r), -0.028 + math.sin(t) * (0.032 + r), 0.0045)
        face.face([e(t0, 0), e(t0, w(t0)), e(t1, w(t1)), e(t1, 0)][::-1], kit.flat('#2a1a16'))
    for i in range(8):  # brow
        a, b = [0.034 + 0.058 * (i + j) / 8 for j in (0, 1)]
        bz = lambda q: 0.029 + 0.012 * math.sin((q - 0.034) / 0.058 * 2.3)
        th = lambda q: 0.0052 * (1 - 0.6 * (q - 0.034) / 0.058)
        q = [skin(a * k, bz(a) - th(a), 0.004), skin(b * k, bz(b) - th(b), 0.004), skin(b * k, bz(b) + th(b), 0.004), skin(a * k, bz(a) + th(a), 0.004)]
        face.face(q if k > 0 else q[::-1], kit.flat('#4a2d20'))
    patch(0.088 * k, -0.078, 0.02, 0.012, 0.0012, '#e79a86')
for i in range(12):  # mouth
    a, b = [-0.024 + 0.048 * (i + j) / 12 for j in (0, 1)]
    mz = lambda q: -0.112 + 0.006 * (q / 0.024) ** 2
    mt = lambda q: 0.0042 * (1 - (q / 0.0245) ** 2) + 0.0006
    face.face([skin(a, mz(a) - mt(a) * 1.5, 0.002), skin(b, mz(b) - mt(b) * 1.5, 0.002), skin(b, mz(b) + mt(b), 0.002), skin(a, mz(a) + mt(a), 0.002)], kit.flat('#b4554f'))
face = face.build(smooth=True)
collar = collar.build(smooth=True)


# ---------- colour, weights ----------
def tint(ob, fn):
    me = ob.data
    ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
    for p in me.polygons:
        for li in p.loop_indices:
            ca.data[li].color = fn(me.vertices[me.loops[li].vertex_index].co, p, me)
    me.color_attributes.active_color = ca
    me.materials.clear()
    me.materials.append(PART)


PART = bpy.data.materials.new('person')
PART.use_nodes = True
vc = PART.node_tree.nodes.new('ShaderNodeVertexColor')
vc.layer_name = 'Color'
pb = next(n for n in PART.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
PART.node_tree.links.new(vc.outputs['Color'], pb.inputs['Base Color'])
pb.inputs['Roughness'].default_value = 0.75
c = kit.srgb
mixc = lambda a, b, t: tuple(x + (y - x) * max(0, min(1, t)) for x, y in zip(a, b))
SKIN = c('#eebf9c')
tint(body, lambda v, p, m: SKIN)
tint(head, lambda v, p, m: mixc(SKIN, c('#e5a489'), max(0, 1 - (v - (HC + V((0, -0.17, -0.055)))).length / 0.04) * 0.5 + (0.45 if abs(v.x) > 0.152 else 0)))
tint(hair, lambda v, p, m: mixc(c('#4a2a1d'), c('#8a5232'), 0.5 + 0.5 * math.sin(v.x * 70 + v.z * 14) * 0.5 + (v.z - 1.45) * 2))
cols = [tuple(m.node_tree.nodes[n.name].inputs['Base Color'].default_value) for m in face.data.materials for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']
tint(face, lambda v, p, m: cols[p.material_index])
face.data.polygons.foreach_set('material_index', [0] * len(face.data.polygons))
tint(shirt, lambda v, p, m: c('#3c5f57') if v.z > 0.69 and not (abs(v.x) > 0.345) else c('#2c4841'))
tint(collar, lambda v, p, m: c('#f2e6cf'))
tint(trousers, lambda v, p, m: c('#d0b48a') if v.z > 0.14 else c('#b9996d'))
tint(coat, lambda v, p, m: c('#a8503f') if v.z > 0.44 else c('#7c3a30'))
tint(coattop, lambda v, p, m: c('#a8503f') if abs(v.x) < 0.345 else c('#7c3a30'))
tint(shoes, lambda v, p, m: c('#f0e7d8') if v.z < 0.022 else c('#6b4330'))


def join(name, obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    obs[0].name = obs[0].data.name = name
    return obs[0]


def closest(p, a, b):
    ab = b - a
    t = max(0, min(1, (p - a).dot(ab) / ab.length_squared))
    return (a + ab * t - p).length


def bind(ob, rigid=None):
    """Up to four bones for each vertex, by distance, kept on the vertex's own side and limb."""
    groups = {}
    for v in ob.data.vertices:
        p = v.co
        if rigid or p.z > 1.26:
            w = [(1.0, rigid or 'head')]
        else:
            w = []
            for n, a, b in SEG:
                if n == 'head' or (n[-1] == 'L' and p.x < -0.004) or (n[-1] == 'R' and p.x > 0.004):
                    continue
                arm_bone = n.startswith(('upperarm', 'forearm', 'hand')) or n[-2] in '12' and n[-1] in 'LR'
                leg_bone = n.startswith(('thigh', 'shin', 'foot', 'toe'))
                if leg_bone and p.z > 0.8 or arm_bone and p.z < 0.6 and abs(p.x) < 0.25:
                    continue
                d = closest(p, a, b) + (0.012 if n.startswith('clavicle') else 0)
                w.append((1 / (d + 0.004) ** 5, n))
            w = sorted(w, reverse=True)[:4]
        t = sum(x for x, _ in w)
        for x, n in w:
            if x / t > 0.01:
                groups.setdefault(n, []).append((v.index, x / t))
    for n, items in groups.items():
        g = ob.vertex_groups.new(name=n)
        for i, x in items:
            g.add([i], x, 'REPLACE')
    # even out the weights, so that joints bend softly
    ob.parent = arm
    mod = ob.modifiers.new('rig', 'ARMATURE')
    mod.object = arm
    if not rigid:
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
        bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=4)
        bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
        bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
        bpy.ops.object.mode_set(mode='OBJECT')


# what clothes always cover is removed from the body, so nothing can poke through
import bmesh  # noqa: E402
bm = bmesh.new()
bm.from_mesh(body.data)
gone = [f for f in bm.faces if 0.12 < f.calc_center_median().z < 1.10 and abs(f.calc_center_median().x) < 0.34]
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(body.data)
bm.free()
parts = {'body': join('body', [body, head, face]), 'hair': hair, 'shoes': shoes, 'trousers': trousers, 'jacket': join('jacket', [shirt, collar]), 'coat': join('coat', [coat, coattop])}
parts['hair'].name = 'hair'
for n, o in parts.items():
    bind(o, 'head' if n == 'hair' else None)

# ---------- clips ----------
arm.animation_data_create()
for pbone in arm.pose.bones:
    pbone.rotation_mode = 'QUATERNION'
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def turn(name, *spins):
    """Rotations around the body's own axes, whatever way the bone points."""
    b = arm.pose.bones[name]
    r = b.bone.matrix_local.to_quaternion()
    q = Quaternion()
    for axis, deg in spins:
        q = Quaternion(axis, math.radians(deg)) @ q
    b.rotation_quaternion = r.inverted() @ q @ r


def clip(name, frames, pose):
    act = bpy.data.actions.new(name)
    arm.animation_data.action = act
    last = {}
    for f in range(0, frames + 1, 2):
        for b in arm.pose.bones:
            b.rotation_quaternion = Quaternion()
            b.location = V()
        pose(f / frames)
        for b in arm.pose.bones:
            if b.name in last and last[b.name].dot(b.rotation_quaternion) < 0:
                b.rotation_quaternion.negate()
            last[b.name] = b.rotation_quaternion.copy()
            b.keyframe_insert('rotation_quaternion', frame=f)
        arm.pose.bones['pelvis'].keyframe_insert('location', frame=f)
    tr = arm.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, 0, act)
    arm.animation_data.action = None


def lift(dz, dy=0.0):
    b = arm.pose.bones['pelvis']
    b.location = b.bone.matrix_local.to_quaternion().inverted() @ V((0, dy, dz))


def curl(s, deg):
    k = 1 if s == 'L' else -1
    for f in ('index', 'middle', 'ring', 'little'):
        for q in '12':
            turn(f'{f}{q}{s}', (Y, deg * k))


def idle(t):
    a = math.sin(t * math.tau)
    lift(-0.004 + 0.002 * a)
    turn('spine2', (X, 1.2 * a))
    turn('spine3', (X, 1.0 * a))
    turn('head', (X, -1.5 * a), (Z, 5 * math.sin(t * math.tau + 1)))
    for s, k in (('L', 1), ('R', -1)):
        turn('upperarm' + s, (Y, (33 + a) * k), (X, 4))
        turn('forearm' + s, (X, -14), (Y, 6 * k))
        turn('thigh' + s, (Y, -2 * k))
        curl(s, 16)


def walk(t):
    w = t * math.tau
    lift(-0.016 + 0.013 * math.cos(2 * w))
    turn('pelvis', (Z, 6 * math.sin(w)), (Y, 2.5 * math.sin(w)))
    turn('spine2', (Z, -5 * math.sin(w)), (X, 2))
    turn('spine3', (Z, -6 * math.sin(w)), (X, 1))
    turn('head', (Z, 5 * math.sin(w)), (X, -2))
    for s, k, o in (('L', 1, 0), ('R', -1, math.pi)):
        p = w + o
        turn('thigh' + s, (X, -27 * math.sin(p) - 4))
        turn('shin' + s, (X, 8 + 50 * max(0, math.cos(p)) ** 1.5))
        turn('foot' + s, (X, -12 * math.sin(p) + 14 * max(0, math.sin(p + 2.6))))
        turn('upperarm' + s, (Y, 34 * k), (X, 24 * math.sin(p)))
        turn('forearm' + s, (X, -24 + 12 * math.sin(p)), (Y, 5 * k))
        curl(s, 24)


def sit(t):
    a = math.sin(t * math.tau)
    lift(-0.235, 0.0)
    turn('pelvis', (X, 4))
    turn('spine2', (X, 5 + a))
    turn('head', (X, 12 - a), (Z, 4 * math.sin(t * math.tau + 1)))
    for s, k in (('L', 1), ('R', -1)):
        turn('thigh' + s, (X, -90), (Z, 6 * k))
        turn('shin' + s, (X, 86))
        turn('upperarm' + s, (Y, 34 * k), (X, -26))
        turn('forearm' + s, (X, -62), (Z, -18 * k))
        curl(s, 22)


clip('idle', 90, idle)
clip('walk', 28, walk)
clip('sit', 90, sit)
for b in arm.pose.bones:
    b.rotation_quaternion, b.location = Quaternion(), V()

tri = {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in parts.items()}
print('RIG bones', len(arm.data.bones), 'triangles', tri, 'one outfit', sum(v for k, v in tri.items() if k != 'coat'))
os.makedirs(os.path.dirname(os.path.abspath(args[0])), exist_ok=True)
kit.export_glb(os.path.abspath(args[0]), [arm, *parts.values()], export_animation_mode='NLA_TRACKS', export_vertex_color='ACTIVE', export_materials='EXPORT', export_texcoords=False, export_force_sampling=True, export_def_bones=False)

if len(args) > 1:
    for o in parts.values():
        o.hide_render = False
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    w = bpy.data.worlds.new('w')
    scene.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = kit.srgb('#c9cfd8')
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN'))
    sun.data.energy, sun.data.angle = 3, 0.2
    sun.rotation_euler = (0.9, 0.2, -0.6)
    scene.collection.objects.link(sun)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.render.resolution_x, scene.render.resolution_y = 420, 640
    scene.view_settings.view_transform = 'AgX'
    for tr in arm.animation_data.nla_tracks:
        tr.mute = True
    shots = [('a-rest', None, 0, 'jacket', 25, 0.8, 2.9), ('b-idle', 'idle', 0, 'jacket', 25, 0.8, 2.9), ('c-walk', 'walk', 7, 'jacket', 70, 0.8, 2.9), ('d-walk2', 'walk', 0, 'coat', 60, 0.8, 2.9), ('e-sit', 'sit', 0, 'coat', 55, 0.65, 2.9), ('f-face', 'idle', 0, 'jacket', 20, 1.36, 1.15)]
    for nm, act, fr, wear, az, z, dist in shots:
        for tr in arm.animation_data.nla_tracks:
            tr.mute = tr.name != act
        parts['jacket'].hide_render, parts['coat'].hide_render = wear != 'jacket', wear != 'coat'
        scene.frame_set(fr)
        a = math.radians(az)
        cam.location = (math.sin(a) * dist, -math.cos(a) * dist, z + 0.12)
        cam.rotation_euler = (V((0, 0, z)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(args[1], nm + '.png')
        bpy.ops.render.render(write_still=True)
