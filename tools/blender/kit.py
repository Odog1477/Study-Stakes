"""Shared modelling kit for Blender scripts. Units are metres, Z is up, X east, Y north.

Run scripts with:  blender --background --factory-startup --python tools/blender/<script>.py -- <args>
"""
import math
import random

import bpy
import bmesh
from mathutils import Matrix, Vector


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- materials ----------
FOG = {'color': (0.62, 0.68, 0.78, 1), 'near': 25.0, 'far': 150.0, 'amount': 0.85}


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


class Nodes:
    """Small helper so that materials read top to bottom."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')
        self.bsdf = self.t.nodes.new('ShaderNodeBsdfPrincipled')
        # distance haze, the same idea as the fog in the app
        cam = self.t.nodes.new('ShaderNodeCameraData')
        rng = self.t.nodes.new('ShaderNodeMapRange')
        rng.inputs['From Min'].default_value = FOG['near']
        rng.inputs['From Max'].default_value = FOG['far']
        rng.inputs['To Max'].default_value = FOG['amount']
        em = self.t.nodes.new('ShaderNodeEmission')
        em.name = 'FOG'
        mix = self.t.nodes.new('ShaderNodeMixShader')
        self.link(cam.outputs['View Distance'], rng.inputs['Value'])
        self.link(rng.outputs['Result'], mix.inputs[0])
        self.link(self.bsdf.outputs[0], mix.inputs[1])
        self.link(em.outputs[0], mix.inputs[2])
        self.link(mix.outputs[0], self.out.inputs['Surface'])
        uv = self.t.nodes.new('ShaderNodeTexCoord')
        self.uv = uv.outputs['UV']
        self.obj = uv.outputs['Object']

    def link(self, a, b):
        self.t.links.new(a, b)

    def new(self, kind, **values):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in values.items():
            if k in n.inputs:
                n.inputs[k].default_value = v
            else:
                setattr(n, k, v)
        return n

    def noise(self, scale, detail=4.0, vec=None, rough=0.55):
        n = self.new('TexNoise', Scale=scale, Detail=detail, Roughness=rough)
        self.link(vec or self.obj, n.inputs['Vector'])
        return n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0]

    def ramp(self, fac, stops):
        n = self.t.nodes.new('ShaderNodeValToRGB')
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for i, (p, c) in enumerate(stops):
            e[i].position = p
            e[i].color = srgb(c) if isinstance(c, str) else (c, c, c, 1)
        self.link(fac, n.inputs['Fac'])
        return n.outputs['Color']

    def mix(self, a, b, fac=0.5, blend='MIX'):
        n = self.t.nodes.new('ShaderNodeMix')
        n.data_type = 'RGBA'
        n.blend_type = blend
        for v, i in ((fac, 0), (a, 6), (b, 7)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v if i == 0 else (v, v, v, 1)
            elif isinstance(v, tuple):
                n.inputs[i].default_value = v
            else:
                self.link(v, n.inputs[i])
        return n.outputs[2]

    def bump(self, height, strength=0.4, dist=0.02):
        n = self.new('Bump', Strength=strength, Distance=dist)
        self.link(height, n.inputs['Height'])
        self.link(n.outputs[0], self.bsdf.inputs['Normal'])

    def set(self, name, v):
        s = self.bsdf.inputs[name]
        if hasattr(v, 'is_linked'):
            self.link(v, s)
        else:
            s.default_value = v


MATS = {}


def material(fn):
    def get(*a):
        key = (fn.__name__,) + a
        if key not in MATS:
            m = Nodes('_'.join(str(k).lstrip('#') for k in key))
            fn(m, *a)
            MATS[key] = m.mat
        return MATS[key]
    return get


@material
def brick_drawn(m, light='#b56a4e', dark='#98533f', mortar='#b5a38d'):
    """UVs are metres. Bricks are 21 x 6.5 cm, varied one by one, worn at the edges."""
    b = m.new('TexBrick', Scale=1.0)
    b.inputs['Color1'].default_value = srgb(light)
    b.inputs['Color2'].default_value = srgb(dark)
    b.inputs['Mortar'].default_value = srgb(mortar)
    b.inputs['Mortar Size'].default_value = 0.008
    b.inputs['Mortar Smooth'].default_value = 0.3
    b.inputs['Brick Width'].default_value = 0.23
    b.inputs['Row Height'].default_value = 0.077
    wob = m.mix(m.uv, m.new('TexNoise', Scale=3.0).outputs['Color'], 0.006)
    m.link(wob, b.inputs['Vector'])
    grime = m.ramp(m.noise(0.5, 6), [(0.3, 0.62), (0.7, 1.08)])
    fine = m.ramp(m.noise(22, 3), [(0.25, 0.82), (0.75, 1.1)])
    m.set('Base Color', m.mix(m.mix(b.outputs['Color'], grime, 0.75, 'MULTIPLY'), fine, 0.7, 'MULTIPLY'))
    m.set('Roughness', 0.86)
    inv = m.new('Invert')
    m.link(b.outputs['Fac'], inv.inputs['Color'])
    m.bump(m.mix(inv.outputs[0], m.noise(40, 3), 0.25), 0.7, 0.012)


@material
def stone(m, light='#c9bda8', dark='#9b9082', size=0.42):
    """Coursed rubble: rows of blocks of different width."""
    v = m.new('TexVoronoi', Scale=1 / size, Randomness=0.72)
    v.feature = 'DISTANCE_TO_EDGE'
    c = m.new('TexVoronoi', Scale=1 / size, Randomness=0.72)
    mp = m.new('Mapping')
    mp.inputs['Scale'].default_value = (1.0, 1.75, 1.0)
    m.link(m.uv, mp.inputs['Vector'])
    for t in (v, c):
        m.link(mp.outputs[0], t.inputs['Vector'])
    joint = m.ramp(v.outputs['Distance'], [(0.02, 0.0), (0.11, 1.0)])
    sep = m.new('SeparateColor')
    m.link(c.outputs['Color'], sep.inputs[0])
    tone = m.ramp(sep.outputs[0], [(0.0, dark), (0.5, light), (1.0, '#b5a692')])
    grime = m.ramp(m.noise(0.6, 6), [(0.3, 0.7), (0.7, 1.05)])
    col = m.mix(srgb('#8d8171'), tone, joint)
    m.set('Base Color', m.mix(m.mix(col, grime, 0.8, 'MULTIPLY'), m.ramp(m.noise(18, 4), [(0.3, 0.84), (0.7, 1.08)]), 0.7, 'MULTIPLY'))
    m.set('Roughness', 0.9)
    m.bump(m.mix(joint, m.noise(16, 5), 0.3), 0.75, 0.03)


@material
def plaster(m, color='#e6d5b8'):
    c = m.ramp(m.noise(0.7, 7), [(0.25, 0.72), (0.65, 1.0)])
    m.set('Base Color', m.mix(m.mix(srgb(color), c, 0.65, 'MULTIPLY'), m.ramp(m.noise(9, 5), [(0.3, 0.9), (0.7, 1.04)]), 0.6, 'MULTIPLY'))
    m.set('Roughness', 0.92)
    m.bump(m.noise(14, 6), 0.25, 0.015)


@material
def cobble_drawn(m, light='#b3a594', dark='#857868'):
    """Street setts with worn, rounded tops."""
    b = m.new('TexBrick', Scale=1.0)
    b.inputs['Mortar Size'].default_value = 0.016
    b.inputs['Mortar Smooth'].default_value = 1.0
    b.inputs['Brick Width'].default_value = 0.22
    b.inputs['Row Height'].default_value = 0.15
    b.inputs['Color1'].default_value = srgb(light)
    b.inputs['Color2'].default_value = srgb(dark)
    b.inputs['Mortar'].default_value = srgb('#5d5549')
    m.link(m.mix(m.uv, m.new('TexNoise', Scale=2.2).outputs['Color'], 0.03), b.inputs['Vector'])
    patch = m.ramp(m.noise(0.35, 5), [(0.3, 0.72), (0.7, 1.1)])
    m.set('Base Color', m.mix(m.mix(b.outputs['Color'], patch, 0.8, 'MULTIPLY'), m.ramp(m.noise(30, 3), [(0.3, 0.85), (0.7, 1.1)]), 0.6, 'MULTIPLY'))
    m.set('Roughness', m.ramp(m.noise(1.1, 4), [(0.35, 0.42), (0.65, 0.85)]))
    inv = m.new('Invert')
    m.link(b.outputs['Fac'], inv.inputs['Color'])
    m.bump(m.mix(inv.outputs[0], m.noise(12, 3), 0.2), 0.9, 0.02)


# ---------- scanned textures (CC0, see assets/world/LICENSES.md) ----------
import os
CC0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cc0')
IMAGES = {}


def _image(path, data):
    if path not in IMAGES:
        im = bpy.data.images.load(path, check_existing=True)
        im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
        IMAGES[path] = im
    return IMAGES[path]


def photo(m, asset, size, tint=(1, 1, 1), ao=0.7, normal=1.0):
    """A Poly Haven texture set: colour, OpenGL normal and packed AO/roughness/metal. UVs are metres,
    size is one repeat in metres, tint multiplies the colour (linear)."""
    folder = os.path.join(CC0, 'polyhaven-' + asset)
    mp = m.new('Mapping')
    mp.inputs['Scale'].default_value = (1 / size[0], 1 / size[1], 1.0)
    m.link(m.uv, mp.inputs['Vector'])
    out = {}
    for key, data in (('diff', False), ('nor_gl', True), ('arm', True)):
        n = m.new('TexImage')
        n.image = _image(os.path.join(folder, '%s_%s_1k.jpg' % (asset, key)), data)
        n.interpolation = 'Cubic'
        m.link(mp.outputs[0], n.inputs['Vector'])
        out[key] = n
    arm = m.new('SeparateColor')
    m.link(out['arm'].outputs['Color'], arm.inputs[0])
    occl = m.mix(1.0, arm.outputs[0], ao)
    col = m.mix(out['diff'].outputs['Color'], tuple(tint) + (1.0,), 1.0, 'MULTIPLY')
    m.set('Base Color', m.mix(col, occl, 1.0, 'MULTIPLY'))
    m.link(arm.outputs[1], m.bsdf.inputs['Roughness'])
    nm = m.new('NormalMap', Strength=normal)
    m.link(out['nor_gl'].outputs['Color'], nm.inputs['Color'])
    m.link(nm.outputs[0], m.bsdf.inputs['Normal'])


# Linear colour multipliers that keep each variant close to the drawn colours it replaces.
BRICK_TINT = {'#b56a4e': (1.44, 1.28, 1.15), '#a65a48': (1.35, 1.12, 1.10), '#c98a62': (1.73, 1.59, 1.29)}
BRICK_SIZE = (1.0, 1.0)    # red_brick_03 is 1 x 1 m
COBBLE_SIZE = (2.0, 2.0)   # cobblestone_floor_08 is 2 x 2 m


@material
def brick(m, light='#b56a4e', dark='#98533f', mortar='#b5a38d'):
    """Red Brick 03, tinted per variant. dark and mortar are kept so callers stay the same."""
    photo(m, 'red_brick_03', BRICK_SIZE, BRICK_TINT.get(light, (1.44, 1.28, 1.15)))


@material
def cobble(m, light='#b3a594', dark='#857868'):
    """Cobblestone Floor 08: irregular worn setts about 22 cm across."""
    photo(m, 'cobblestone_floor_08', COBBLE_SIZE, (0.98, 0.95, 0.92), ao=0.8)


@material
def slate(m, light='#6f7886', dark='#4b5361'):
    b = m.new('TexBrick', Scale=1.0)
    b.inputs['Mortar Size'].default_value = 0.006
    b.inputs['Brick Width'].default_value = 0.26
    b.inputs['Row Height'].default_value = 0.17
    b.inputs['Color1'].default_value = srgb(light)
    b.inputs['Color2'].default_value = srgb(dark)
    b.inputs['Mortar'].default_value = srgb('#2b2f38')
    m.link(m.uv, b.inputs['Vector'])
    moss = m.ramp(m.noise(1.3, 6), [(0.56, 0.0), (0.72, 0.6)])
    m.set('Base Color', m.mix(m.mix(b.outputs['Color'], m.ramp(m.noise(0.6, 5), [(0.3, 0.7), (0.7, 1.15)]), 0.8, 'MULTIPLY'), srgb('#6c7350'), moss))
    m.set('Roughness', 0.62)
    # each row tilts up towards its lower edge, so the courses catch the light
    sep = m.new('SeparateXYZ')
    m.link(m.uv, sep.inputs[0])
    saw = m.new('Math', operation='FRACT')
    div = m.new('Math', operation='DIVIDE')
    div.inputs[1].default_value = 0.17
    m.link(sep.outputs['Y'], div.inputs[0])
    m.link(div.outputs[0], saw.inputs[0])
    inv = m.new('Math', operation='SUBTRACT')
    inv.inputs[0].default_value = 1.0
    m.link(saw.outputs[0], inv.inputs[1])
    m.bump(inv.outputs[0], 0.8, 0.03)


@material
def paint(m, color, rough=0.5):
    """Painted wood: slightly uneven, faded."""
    m.set('Base Color', m.mix(srgb(color), m.ramp(m.noise(3, 5), [(0.3, 0.78), (0.7, 1.08)]), 0.7, 'MULTIPLY'))
    m.set('Roughness', rough)
    m.bump(m.noise(25, 4), 0.12, 0.004)


@material
def wood(m, light='#8a5f3d', dark='#5c3c26'):
    w = m.new('TexNoise', Scale=3.0, Detail=8.0)
    mp = m.new('Mapping')
    mp.inputs['Scale'].default_value = (1.0, 14.0, 14.0)
    m.link(m.obj, mp.inputs['Vector'])
    m.link(mp.outputs[0], w.inputs['Vector'])
    m.set('Base Color', m.ramp(w.outputs[0], [(0.3, dark), (0.7, light)]))
    m.set('Roughness', 0.6)
    m.bump(w.outputs[0], 0.3, 0.005)


@material
def iron(m, color='#23272d'):
    m.set('Base Color', srgb(color))
    m.set('Metallic', 0.6)
    m.set('Roughness', 0.45)


@material
def glass(m):
    """Dark, reflective and slightly uneven, over a warm room that only shows in the evening."""
    m.set('Base Color', srgb('#2c3844'))
    m.set('Roughness', 0.08)
    m.set('Emission Color', srgb('#ffb55e'))
    m.set('Emission Strength', 0.0)
    m.bump(m.noise(1.6, 1), 0.05, 0.03)


@material
def glow(m, color='#ffc477', day=1.0):
    m.set('Base Color', srgb(color))
    m.set('Emission Color', srgb(color))
    m.set('Emission Strength', day)


@material
def leaf(m, light='#8fa656', dark='#4c6a34'):
    info = m.new('ObjectInfo')
    geo = m.new('NewGeometry')
    v = m.mix(m.ramp(geo.outputs['Random Per Island'], [(0.0, dark), (1.0, light)]), m.ramp(m.noise(0.8, 3), [(0.3, dark), (0.7, light)]), 0.45)
    m.set('Base Color', v)
    m.set('Roughness', 0.6)
    m.set('Subsurface Weight', 0.0)
    if 'Transmission Weight' in m.bsdf.inputs:
        pass
    # light through the leaves: a share of translucent shading
    tr = m.t.nodes.new('ShaderNodeBsdfTranslucent')
    m.link(v, tr.inputs['Color'])
    mix = m.t.nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = 0.4
    last = [l for l in m.t.links if l.from_node == m.bsdf][0]
    to = last.to_socket
    m.link(m.bsdf.outputs[0], mix.inputs[1])
    m.link(tr.outputs[0], mix.inputs[2])
    m.link(mix.outputs[0], to)
    info.mute = True


@material
def cloth(m, a, b, width=0.22):
    """Striped awning."""
    sep = m.new('SeparateXYZ')
    m.link(m.uv, sep.inputs[0])
    div = m.new('Math', operation='DIVIDE')
    div.inputs[1].default_value = width
    fr = m.new('Math', operation='FRACT')
    gt = m.new('Math', operation='GREATER_THAN')
    gt.inputs[1].default_value = 0.5
    m.link(sep.outputs['X'], div.inputs[0])
    m.link(div.outputs[0], fr.inputs[0])
    m.link(fr.outputs[0], gt.inputs[0])
    m.set('Base Color', m.mix(m.mix(srgb(a), srgb(b), gt.outputs[0]), m.ramp(m.noise(2, 5), [(0.3, 0.8), (0.7, 1.05)]), 0.7, 'MULTIPLY'))
    m.set('Roughness', 0.9)


@material
def flat(m, color, rough=0.8):
    m.set('Base Color', srgb(color))
    m.set('Roughness', rough)


# ---------- geometry ----------
class Shape:
    """Collects faces for one object. `at` is a matrix applied to everything added."""

    def __init__(self, name):
        self.name = name
        self.v, self.f, self.m, self.uv = [], [], [], []
        self.mats = []
        self.at = Matrix()

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def face(self, pts, mat, uv=None):
        """UVs default to metres on the face's own plane, so textures keep their real size."""
        pts = [Vector(p) for p in pts]
        if uv is None:
            n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
            n.normalize()
            if abs(n.z) > 0.94:
                uv = [(p.x, p.y) for p in pts]
            else:
                u = Vector((-n.y, n.x, 0)).normalized()
                w = n.cross(u)
                uv = [(p.dot(u), p.dot(w)) for p in pts]
        i = len(self.v)
        self.v += [self.at @ p for p in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.m.append(self.slot(mat))
        self.uv += uv

    def box(self, x0, x1, y0, y1, z0, z1, mat, skip=''):
        P = lambda x, y, z: (x, y, z)
        faces = {
            's': [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)],
            'n': [P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1)],
            'w': [P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1)],
            'e': [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)],
            't': [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
            'b': [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z0)],
        }
        for k, p in faces.items():
            if k not in skip:
                self.face(p, mat)

    def tube(self, pts, r, mat, sides=8, caps=True):
        """Round bar along points. r may be a list, one radius for each point."""
        pts = [Vector(p) for p in pts]
        rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
        rings = []
        up = Vector((0, 0, 1))
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.cross(up if abs(d.z) < 0.95 else Vector((1, 0, 0))).normalized()
            b = a.cross(d)
            rings.append([p + (a * math.cos(t) + b * math.sin(t)) * rs[i] for t in [k / sides * math.tau for k in range(sides)]])
        for q, s in zip(rings, rings[1:]):
            for k in range(sides):
                j = (k + 1) % sides
                self.face([q[k], s[k], s[j], q[j]], mat)
        if caps:
            self.face(rings[0], mat)
            self.face(rings[-1][::-1], mat)

    def lathe(self, profile, mat, sides=16, at=(0, 0, 0)):
        """profile is a list of (radius, height)."""
        o = Vector(at)
        rings = [[o + Vector((r * math.cos(t), r * math.sin(t), z)) for t in [k / sides * math.tau for k in range(sides)]] for r, z in profile]
        for q, s in zip(rings, rings[1:]):
            for k in range(sides):
                j = (k + 1) % sides
                self.face([q[k], q[j], s[j], s[k]], mat)

    def build(self, bevel=0.0, smooth=False, segments=2):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        for mt in self.mats:
            me.materials.append(mt)
        layer = me.uv_layers.new(name='UV')
        me.polygons.foreach_set('material_index', self.m)
        layer.data.foreach_set('uv', [c for p in self.uv for c in p])
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        if smooth:
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        if bevel:
            mod = ob.modifiers.new('bevel', 'BEVEL')
            mod.width = bevel
            mod.segments = segments
            mod.limit_method = 'ANGLE'
            mod.angle_limit = math.radians(40)
            mod.harden_normals = False
        return ob


def facade(s, width, z0, z1, openings, wall, reveal, depth=0.16, y=0.0):
    """Wall in the plane y, facing -Y, with real openings. openings: (x0, x1, z0, z1)."""
    xs = sorted({-width / 2, width / 2, *[o[0] for o in openings], *[o[1] for o in openings]})
    zs = sorted({z0, z1, *[o[2] for o in openings], *[o[3] for o in openings]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if b - a < 1e-4 or d - c < 1e-4:
                continue
            mx, mz = (a + b) / 2, (c + d) / 2
            if any(o[0] < mx < o[1] and o[2] < mz < o[3] for o in openings):
                continue
            s.face([(a, y, c), (b, y, c), (b, y, d), (a, y, d)], wall)
    for a, b, c, d in openings:
        e = y + depth
        s.face([(a, y, c), (a, y, d), (a, e, d), (a, e, c)], reveal)
        s.face([(b, e, c), (b, e, d), (b, y, d), (b, y, c)], reveal)
        s.face([(a, y, d), (b, y, d), (b, e, d), (a, e, d)], reveal)
        s.face([(a, e, c), (b, e, c), (b, y, c), (a, y, c)], reveal)


def window(s, trim, o, frame, sill, lit, depth=0.16, y=0.0, panes=(2, 3), shutters=None, lintel=None):
    """Frame, glazing bars, sill, lintel and shutters for an opening. `trim` holds the bevelled parts."""
    a, b, c, d = o
    e = y + depth
    s.face([(a, e - 0.01, c), (b, e - 0.01, c), (b, e - 0.01, d), (a, e - 0.01, d)], lit)
    t = 0.055
    for q in ((a, a + t, c, d), (b - t, b, c, d), (a, b, c, c + t), (a, b, d - t, d)):
        trim.box(q[0], q[1], e - 0.075, e - 0.005, q[2], q[3], frame)
    for i in range(1, panes[0]):
        x = a + (b - a) * i / panes[0]
        trim.box(x - 0.016, x + 0.016, e - 0.05, e - 0.005, c, d, frame)
    for i in range(1, panes[1]):
        z = c + (d - c) * i / panes[1]
        k = 0.026 if panes[1] % 2 == 0 and i == panes[1] // 2 else 0.016
        trim.box(a, b, e - 0.055, e - 0.005, z - k, z + k, frame)
    if sill:
        trim.box(a - 0.08, b + 0.08, y - 0.09, y + depth, c - 0.075, c, sill)
    if lintel:
        trim.box(a - 0.12, b + 0.12, y - 0.03, y + 0.06, d, d + 0.2, lintel)
        trim.box((a + b) / 2 - 0.09, (a + b) / 2 + 0.09, y - 0.06, y + 0.06, d, d + 0.25, lintel)
    if shutters:
        w = (b - a) / 2
        for x0 in (a - w - 0.04, b + 0.04):
            trim.box(x0, x0 + w, y - 0.045, y - 0.008, c, d, shutters)
            n = int((d - c - 0.16) / 0.07)
            for i in range(n):
                z = c + 0.08 + i * 0.07
                trim.box(x0 + 0.05, x0 + w - 0.05, y - 0.06, y - 0.04, z, z + 0.05, shutters)


_leaf_rng = random.Random(7)


def leaves(name, points, mat, size=0.1, count=1, spread=0.1, flat_to=None):
    """Small folded leaves. points: list of (position, outward direction)."""
    r = _leaf_rng
    vs, fs = [], []
    for p, out in points:
        for _ in range(count):
            q = Vector(p) + Vector((r.gauss(0, spread), r.gauss(0, spread), r.gauss(0, spread)))
            n = (Vector(out) + Vector((r.gauss(0, 0.55), r.gauss(0, 0.55), r.gauss(0, 0.45) + 0.25))).normalized()
            a = n.cross(Vector((r.random() - 0.5, r.random() - 0.5, r.random() - 0.5))).normalized()
            b = n.cross(a)
            k = size * r.uniform(0.65, 1.3)
            i = len(vs)
            vs += [q - a * k, q + b * k * 0.5 + n * k * 0.12, q + a * k, q - b * k * 0.5 + n * k * 0.12]
            fs += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in vs], [], fs)
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def export_glb(path, objects=None, **kw):
    if objects:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:
            o.select_set(True)
    opts = dict(filepath=path, export_format='GLB', use_selection=bool(objects), export_yup=True, export_apply=False)
    opts.update(kw)
    bpy.ops.export_scene.gltf(**opts)
