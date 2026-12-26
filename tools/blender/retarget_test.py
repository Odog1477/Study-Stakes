"""Animation retargeting test: CC0 Quaternius clips on the rig test. NOT the character design.

blender --background --factory-startup --python tools/blender/retarget_test.py -- <out.glb> [preview folder]

Reads assets/world/models/rig_test.glb (made by rig_test.py) and the Universal Animation Library
(tools/blender/cc0/, see assets/world/LICENSES.md). The two skeletons differ in names, rest pose
(T-pose against A-pose) and proportions (hips at 0.92 m against 0.70 m). Each of our bones is first
turned to point the way its library bone points at rest, then follows the library bone's rotation.
Hip movement is scaled by the hip heights. Writes the rig and garments with the library clips only.
"""
import math
import os
import sys

import bpy
from mathutils import Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '../..'))
RIG = os.path.join(ROOT, 'assets/world/models/rig_test.glb')
UAL = os.path.join(HERE, 'cc0/quaternius-ual-standard/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb')
args = sys.argv[sys.argv.index('--') + 1:]

# our clip name: library clip name. The first three replace the hand-made ones in the Art lab.
CLIPS = {'idle': 'Idle_Loop', 'walk': 'Walk_Formal_Loop', 'sit': 'Sitting_Idle_Loop',
         'talk': 'Idle_Talking_Loop', 'sit_talk': 'Sitting_Talking_Loop', 'interact': 'Interact'}

# degrees the head is lifted, half at the neck and half at the head. The library walk looks at the ground,
# which reads as sad on a big-headed character.
HEAD_UP = {'walk': 14.0}

MAP = {'pelvis': 'pelvis', 'spine1': 'spine_01', 'spine2': 'spine_02', 'spine3': 'spine_03', 'neck': 'neck_01', 'head': 'Head'}
for s, u in (('L', 'l'), ('R', 'r')):
    MAP.update({f'clavicle{s}': f'clavicle_{u}', f'upperarm{s}': f'upperarm_{u}', f'forearm{s}': f'lowerarm_{u}', f'hand{s}': f'hand_{u}',
                f'thigh{s}': f'thigh_{u}', f'shin{s}': f'calf_{u}', f'foot{s}': f'foot_{u}', f'toe{s}': f'ball_{u}'})
    for ours, theirs in (('thumb', 'thumb'), ('index', 'index'), ('middle', 'middle'), ('ring', 'ring'), ('little', 'pinky')):
        MAP[f'{ours}1{s}'] = f'{theirs}_01_{u}'
        MAP[f'{ours}2{s}'] = f'{theirs}_02_{u}'

kit.reset()
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=RIG)
tgt = bpy.data.objects['rig']
parts = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
for tr in list(tgt.animation_data.nla_tracks):
    tgt.animation_data.nla_tracks.remove(tr)
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)

bpy.ops.import_scene.gltf(filepath=UAL)
src = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and o is not tgt)
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in parts]:
    bpy.data.objects.remove(o)
for tr in src.animation_data.nla_tracks:
    tr.mute = True
assert src.matrix_world.to_euler().z == 0 and tgt.matrix_world.to_euler().z == 0

rest_s = {b.name: b.matrix_local.to_quaternion() for b in src.data.bones}
rest_t = {b.name: b.matrix_local.to_quaternion() for b in tgt.data.bones}
missing = [t for t, s in MAP.items() if t not in rest_t or s not in rest_s]
assert not missing, missing


def direction(b):
    return (b.tail_local - b.head_local).normalized()


# Only the arms rest differently (T-pose against A-pose). Each arm bone is turned from its rest direction
# to its library bone's. The rest stand alike, and Blender only guesses the library's head and toe directions.
ARMS = ('clavicle', 'upperarm', 'forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little')
swing = {t: direction(tgt.data.bones[t]).rotation_difference(direction(src.data.bones[s])) if t.startswith(ARMS) else Quaternion()
         for t, s in MAP.items()}
# our body is rounder than the library's mannequin, so the upper arms are held a little further out
OUT = 9.0
for side, k in (('L', 1), ('R', -1)):
    swing['upperarm' + side] = Quaternion((0, 1, 0), -k * math.radians(OUT)) @ swing['upperarm' + side]
order = sorted(tgt.data.bones, key=lambda b: len(b.parent_recursive))
ratio = tgt.data.bones['pelvis'].head_local.z / src.data.bones['pelvis'].head_local.z
pelvis_rest = src.data.bones['pelvis'].head_local.copy()
for pb in tgt.pose.bones:
    pb.rotation_mode = 'QUATERNION'
tgt.animation_data_create()


def bake(ours, theirs):
    up = HEAD_UP.get(ours, 0.0)
    act_s = bpy.data.actions[theirs]
    src.animation_data.action = act_s
    if hasattr(src.animation_data, 'action_slot') and src.animation_data.action_slot is None and act_s.slots:
        src.animation_data.action_slot = act_s.slots[0]
    f0, f1 = (int(round(v)) for v in act_s.frame_range)
    act = bpy.data.actions.new(ours)
    tgt.animation_data.action = act
    last = {}
    for f in range(f0, f1 + 1):
        scene.frame_set(f)
        world = {}
        for b in order:
            p = b.parent
            if b.name in MAP:
                s = MAP[b.name]
                delta = src.pose.bones[s].matrix.to_quaternion() @ rest_s[s].inverted()
                world[b.name] = delta @ swing[b.name] @ rest_t[b.name]
                if b.name in ('neck', 'head') and up:
                    world[b.name] = Quaternion((1, 0, 0), -math.radians(up / 2)) @ world[b.name]
            else:
                world[b.name] = world[p.name] @ rest_t[p.name].inverted() @ rest_t[b.name]
            base = world[p.name] @ rest_t[p.name].inverted() @ rest_t[b.name] if p else rest_t[b.name]
            q = base.inverted() @ world[b.name]
            if b.name in last and last[b.name].dot(q) < 0:
                q.negate()
            last[b.name] = q
            pb = tgt.pose.bones[b.name]
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=f - f0)
        moved = (src.pose.bones['pelvis'].head - pelvis_rest) * ratio
        pb = tgt.pose.bones['pelvis']
        pb.location = rest_t['pelvis'].inverted() @ moved
        pb.keyframe_insert('location', frame=f - f0)
    tr = tgt.animation_data.nla_tracks.new()
    tr.name = ours
    tr.strips.new(ours, 0, act)
    tgt.animation_data.action = None
    return f1 - f0


lengths = {ours: bake(ours, theirs) for ours, theirs in CLIPS.items()}
src.animation_data.action = None
bpy.data.objects.remove(src)
for pb in tgt.pose.bones:
    pb.rotation_quaternion, pb.location = Quaternion(), Vector()
print('RETARGET clips', lengths, 'fps', scene.render.fps, 'hip ratio', round(ratio, 3))
os.makedirs(os.path.dirname(os.path.abspath(args[0])), exist_ok=True)
kit.export_glb(os.path.abspath(args[0]), [tgt, *parts.values()], export_animation_mode='NLA_TRACKS', export_vertex_color='ACTIVE', export_materials='EXPORT',
               export_texcoords=False, export_force_sampling=True, export_def_bones=False)

if len(args) > 1:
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
    shots = [('a-idle', 'idle', 0.3, 25), ('b-walk', 'walk', 0.25, 70), ('c-walk', 'walk', 0.75, 60), ('d-sit', 'sit', 0.3, 55), ('e-talk', 'talk', 0.4, 25), ('f-interact', 'interact', 0.5, 40)]
    for nm, clip, at, az in shots:
        for tr in tgt.animation_data.nla_tracks:
            tr.mute = tr.name != clip
        if 'coat' in parts:
            parts['coat'].hide_render = True
        scene.frame_set(int(lengths[clip] * at))
        a = math.radians(az)
        cam.location = (math.sin(a) * 2.9, -math.cos(a) * 2.9, 0.92)
        cam.rotation_euler = (Vector((0, 0, 0.8)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(args[1], nm + '.png')
        bpy.ops.render.render(write_still=True)
