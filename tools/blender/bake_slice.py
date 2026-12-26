"""Turns one corner of the street into files the app can draw. Called by slice_target.py --bake=1.

Writes assets/world/models/slice_test.glb and assets/world/textures/slice/*.jpg:
  tile_<material>   walls and paving: a small tiling texture (uv) and a baked light texture (uv1)
  detail            everything small: colour and light baked into the corners, one set per mood
Only features of three.js's built-in materials are needed to draw it.
"""
import math
import os
import time

import bpy
import bmesh
import numpy as np

import kit

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
TEX = os.path.join(ROOT, 'assets/world/textures/slice')
LIGHT = {'golden': 2.5, 'night': 1.2}  # brightest value the light textures can hold. Repeated in ArtLabScene.tsx
DETAIL = 6.0  # the same for the baked corner colours
TILES = {'brick': (1.0, 1.0), 'stone': (2.1, 2.1), 'plaster': (2.0, 2.0), 'cobble': (2.0, 2.0), 'slate': (1.82, 2.04)}
TILE_RES = {'cobble': 1024}  # pixels per repeat, 512 unless listed. The street is closest to the camera
WANT = ('cafe', 'boutique', 'town3', 'steps', 'street', 'walk', 'lamp', 'table', 'planter', 'pl', 'pot', 'hang', 'wire', 'bulb', 'land', 'far', 'hills')
BUILDINGS = ('cafe', 'boutique', 'town3', 'stone_l', 'tall_l', 'upper_r')
ctx = bpy.context


def pick(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    ctx.view_layer.objects.active = obs[0]


def save_jpg(name, rgb, quality=88):
    """rgb: linear floats, bottom row first. Stored as sRGB."""
    h, w, _ = rgb.shape
    im = bpy.data.images.new(name, w, h)
    x = np.clip(rgb, 0, 1)
    x = np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)
    im.pixels.foreach_set(np.concatenate([x, np.ones((h, w, 1))], axis=2).astype(np.float32).ravel())
    im.file_format = 'JPEG'
    im.filepath_raw = os.path.join(TEX, name + '.jpg')
    im.save(quality=quality)


def target(mats, size, name):
    im = bpy.data.images.new(name, size, size, float_buffer=True)
    im.colorspace_settings.name = 'Non-Color'
    for m in mats:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = im
        m.node_tree.nodes.active = n
    return im


def pixels(im):
    a = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], 4)[:, :, :3]


def tile(mat, name, size, res=512):
    """Bakes a flat sample with its relief lit from one side, then hides the seams."""
    s = kit.Shape('tile')
    w, h = size[0] * 1.125, size[1] * 1.125
    s.face([(0, 0, 900), (w, 0, 900), (w, h, 900), (0, h, 900)], mat, [(0, 0), (w, 0), (w, h), (0, h)])
    ob = s.build()
    out = ob.data.uv_layers.new(name='bake')
    for li, uv in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        out.data[li].uv = uv
    ob.data.uv_layers.active = out
    # the pattern reads the first UV set, the bake writes to the second
    ob.data.uv_layers[0].active_render = True
    full = res * 9 // 8
    pick([ob])
    res_ = {}
    for key, passes in (('lit', {'DIRECT', 'COLOR'}), ('col', {'COLOR'})):
        im = target([mat], full, name + key)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=0, use_clear=True)
        res_[key] = pixels(im)
    a = res_['lit'] / max(1e-6, res_['lit'].mean()) * res_['col'].mean()
    a = a * 0.75 + res_['col'] * 0.25
    b = full - res
    k = np.linspace(0, 1, b)
    a[:b, :, :] = a[:b] * k[:, None, None] + a[res:res + b] * (1 - k[:, None, None])
    a = a[:res]
    a[:, :b, :] = a[:, :b] * k[None, :, None] + a[:, res:res + b] * (1 - k[None, :, None])
    save_jpg('tile_' + name, a[:, :res], 86)
    bpy.data.objects.remove(ob)


def run(g):
    t0 = time.time()
    scene, apply_mood = g['scene'], g['apply_mood']
    os.makedirs(TEX, exist_ok=True)
    for obs in g['GROUPS'].values():
        for o in obs:
            o.hide_render = o.hide_viewport = False
            o.hide_set(False)
    for m in kit.MATS.values():
        for n in m.node_tree.nodes:
            if n.type == 'MAP_RANGE':
                n.inputs['To Max'].default_value = 0.0  # haze is added by the app

    chosen = [o for o in ctx.scene.objects if o.type in ('MESH', 'FONT') and (o.name.split('.')[0].split('_')[0] in WANT)]
    for k in BUILDINGS:
        chosen += [o for o in g['GROUPS'][k] if o not in chosen]
    main, small = [], []
    pick(chosen)
    for o in chosen:
        for md in o.modifiers:
            if md.type == 'BEVEL':
                md.segments = 1
        if o.type == 'FONT':
            o.data.resolution_u = 2
    bpy.ops.object.convert(target='MESH')
    for o in list(ctx.selected_objects):
        # the street bends, and the app has no need for its far end
        bm = bmesh.new()
        bm.from_mesh(o.data)
        limit = {'far': 999, 'hills': 999, 'land': 46}.get(o.name.split('.')[0], 27)
        far = [f for f in bm.faces if (o.matrix_world @ f.calc_center_median()).y > limit]
        bmesh.ops.delete(bm, geom=far, context='FACES')
        bm.to_mesh(o.data)
        bm.free()
        if not o.data.polygons:
            continue
        kinds = [m.name.split('_')[0] for m in o.data.materials]
        tiled = o.name.split('.')[0] in BUILDINGS + ('steps', 'street', 'walk')
        if not tiled:
            small.append(o)
            continue
        keep = [i for i, k in enumerate(kinds) if k in TILES]
        other = [p.index for p in o.data.polygons if p.material_index not in keep]
        if other:
            c = o.copy()
            c.data = o.data.copy()
            ctx.scene.collection.objects.link(c)
            for ob, drop in ((o, set(other)), (c, {p.index for p in o.data.polygons} - set(other))):
                bm = bmesh.new()
                bm.from_mesh(ob.data)
                bm.faces.ensure_lookup_table()
                bmesh.ops.delete(bm, geom=[bm.faces[i] for i in drop], context='FACES')
                bm.to_mesh(ob.data)
                bm.free()
            small.append(c)
        if o.data.polygons:
            main.append(o)
    for obs, name in ((main, 'walls'), (small, 'detail')):
        pick(obs)
        bpy.ops.object.join()
        obs[0].name = obs[0].data.name = name
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    walls, detail = main[0], small[0]
    tris = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('SLICE walls', tris(walls), 'detail', tris(detail), f'{time.time() - t0:.0f}s')

    # Corners buried inside another part would bake black, so each face is baked a little
    # smaller than it is and put back afterwards.
    bm = bmesh.new()
    bm.from_mesh(detail.data)
    bmesh.ops.split_edges(bm, edges=bm.edges)
    bm.to_mesh(detail.data)
    bm.free()
    n = len(detail.data.vertices)
    true = np.empty(n * 3, dtype=np.float32)
    detail.data.vertices.foreach_get('co', true)
    small_ = true.reshape(-1, 3).copy()
    for f in detail.data.polygons:
        vs = list(f.vertices)
        small_[vs] += (small_[vs].mean(axis=0) - small_[vs]) * 0.22

    # second UV set for light
    while len(walls.data.uv_layers) > 1:
        walls.data.uv_layers.remove(walls.data.uv_layers[1])
    walls.data.uv_layers[0].active_render = True
    lm = walls.data.uv_layers.new(name='light')
    walls.data.uv_layers.active = lm
    pick([walls])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0015, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    walls.data.uv_layers[0].active_render = True
    uv = np.empty(len(lm.data) * 2, dtype=np.float32)
    walls.data.uv_layers['light'].data.foreach_get('uv', uv)
    print('SLICE light uv range', uv.min(), uv.max())

    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 96
    scene.render.bake.use_selected_to_active = False
    mats = [m for m in walls.data.materials if m]
    used = {p.material_index for p in walls.data.polygons}
    for mood in ('golden', 'night'):
        apply_mood(mood)
        pick([walls])
        im = target(mats, 2048, 'light_' + mood)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
        a = pixels(im)
        print('SLICE', mood, 'light mean', a.mean(), 'p99', np.percentile(a, 99), f'{time.time() - t0:.0f}s')
        save_jpg('light_' + mood, a / LIGHT[mood], 90)
        ca = detail.data.color_attributes.new(mood, 'FLOAT_COLOR', 'CORNER')
        detail.data.color_attributes.active_color = ca
        pick([detail])
        detail.data.vertices.foreach_set('co', small_.ravel())
        detail.data.update()
        bpy.ops.object.bake(type='COMBINED', pass_filter={'DIRECT', 'INDIRECT', 'DIFFUSE', 'TRANSMISSION', 'EMIT'}, target='VERTEX_COLORS', use_clear=True)
        detail.data.vertices.foreach_set('co', true)
        detail.data.update()
        ca = detail.data.color_attributes[mood]
        c = np.empty(len(ca.data) * 4, dtype=np.float32)
        ca.data.foreach_get('color', c)
        c = c.reshape(-1, 4)
        print('SLICE', mood, 'detail mean', c[:, :3].mean(), 'p99', np.percentile(c[:, :3], 99), f'{time.time() - t0:.0f}s')
        c[:, :3] = np.clip(c[:, :3] / DETAIL, 0, 1)
        c[:, 3] = 1
        ca.data.foreach_set('color', c.ravel())

    apply_mood('day')
    scene.cycles.samples = 32
    short = {}
    for i in sorted(used):
        m = mats[i]
        kind = m.name.split('_')[0]
        short[i] = f'{kind}_{sum(v.startswith(kind) for v in short.values()) + 1}'
        tile(m, short[i], TILES[kind], TILE_RES.get(kind, 512))
    print('SLICE tiles', list(short.values()), f'{time.time() - t0:.0f}s')

    # plain materials for the export, named so that the app can find the textures
    for i, m in enumerate(mats):
        n = bpy.data.materials.new('tile_' + short.get(i, 'unused'))
        walls.data.materials[i] = n
    plain = bpy.data.materials.new('detail')
    detail.data.materials.clear()
    detail.data.materials.append(plain)
    detail.data.polygons.foreach_set('material_index', [0] * len(detail.data.polygons))
    while detail.data.uv_layers:
        detail.data.uv_layers.remove(detail.data.uv_layers[0])
    kit.export_glb(os.path.join(ROOT, 'assets/world/models/slice_test.glb'), [walls, detail], export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_active_vertex_color_when_no_material=True, export_normals=False, export_animations=False)
    print('SLICE done', f'{time.time() - t0:.0f}s')
