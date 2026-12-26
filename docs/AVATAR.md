# Avatar, wardrobe and clothing pipeline

Status: pre-production draft, 2026-12-02. Proposal. Replaces `BLUEPRINT.md` section 4. The
placeholder in `avatarModel.ts` sets no requirement except that owned outfits stay owned.

## 1. Visual target

**A person, not a mascot.** Warm, a little stylised, believable enough that a good coat is
desirable. Any age from teen to old, any body, not gendered by the system.

Proportions (`docs/avatar/proportions.jpg` is a construction study, not character art):

| Candidate | Verdict |
|---|---|
| A. 3.25 heads | Cute, but clothes have no length to read. Nearest to other games |
| **B. 4.25 heads** | Recommended. Expressive face, long enough coats and trousers, fits real doorways |
| C. 5.5 heads | Best fashion, but the face is tiny in the world and weak animation shows |

In the world a 1.6 m person is about 103 points tall on a 393 x 852 phone at the greybox
camera. Seams and buttons are invisible there, so **shape and colour blocking sell clothes in the
world, and fabric and detail sell them in the wardrobe**. Each item must pass both views.

| Part | Target |
|---|---|
| Head | Soft planes, real jaw and ears, small nose. Not a sphere |
| Eyes | Large but not anime. Iris with depth, highlight, lids that close |
| Hair | Sculpted clumps with a clear silhouette. No strands, no flat cards except wisps |
| Skin | Warm shading in the shadows, light blush. At least 12 tones with equal care |
| Hands | Four fingers and a thumb, simplified. Able to hold a cup and a pen |
| Cloth | Thickness at hems and cuffs, few large folds, visible weave only close up |

Original design. The references set the level of finish, not the character.

## 2. Structure

One skeleton, one body, many garments.

- **Skeleton**: about 45 bones. Spine, limbs, simple fingers, jaw, eyes, plus spare chains for hair,
  skirt and bag. Frozen after approval. Adding a bone later means checking every garment.
- **Bodies**: two base shapes with the same mesh layout and a height range. More shapes multiply the
  fitting work for every garment, so decide before the first garment (decision P6).
- **Garments**: separate skinned meshes on the same skeleton.
- **Hidden body zones**: the body is cut in about 16 zones. An item lists the zones it covers, so skin
  never pokes through.
- **Layers**: base, mid, outer. Each has a minimum offset from the body. An item names its layer, and
  clashes are a data rule ("outer hides mid sleeves"), not a special case in code.
- **Face**: a small set of head shapes, with eyes, brows, mouth and marks from a texture atlas. Blinks and
  expressions are atlas tiles or a few morphs. Morphs are to be tested, not assumed.
- **Colour**: each garment has a mask with up to three dye areas. One texture gives every colour.

| Slot | Notes |
|---|---|
| Skin, head shape, eyes, brows, mouth, marks | Creation choices. Free, always changeable |
| Hair, facial hair, colour and second colour | Has a "under a hat" variant |
| Top, bottom, or full body | Full body fills both |
| Outerwear | Open or closed |
| Socks and tights, shoes | |
| Hat, glasses, earrings, necklace, hands | Attached to bones, not skinned where possible |
| Bag | Back, shoulder or hand |
| Emotes, idle pose, walk style | Animations are items too |

**Adding an item is data, not code**: model file, icon, catalogue row. If one needs new code, the system
is wrong.

```jsonc
// Proposed item record. Not a schema change.
{ "id": "coat_duffle", "slot": "outer", "layer": 3, "fits": ["body_a", "body_b"],
  "mesh": "coat_duffle.glb", "hides": ["torso", "arm_upper", "arm_lower"],
  "dyes": [{ "name": "wool", "default": "#8a4b3a" }, { "name": "toggles", "default": "#e9dcc5" }],
  "hood": "down", "collection": "first_frost" }
```

## 3. Budgets

Targets to be proven by the spike, not measurements.

| | In the world | Wardrobe |
|---|---|---|
| Your avatar, dressed | 12k triangles, up to 8 draw calls | 25k triangles |
| Another person | 3k to 4k, merged to 1 or 2 draw calls | - |
| Textures, dressed | 2 atlases of 1024 | 2048 for the item in focus |
| Bones per vertex | 4 | 4 |

`expo-gl` has no compressed textures, so a 1024 texture with mipmaps costs about 5.3 MB and a 2048 one
about 21 MB. Ten people in a library need a shared atlas baked per person. That is why
merging is planned from the start.

## 4. Animation

One clip library for everyone. First set: idle, idle variation, walk, turn, sit down, sit idle, write, read,
type, stretch, stand up, wave, celebrate, drink, lie down. Cross-fades of about 0.25 s, stride matched to
speed, blink and breathing always on. Hair and skirts use short spring chains, not cloth simulation.

## 5. Garment pipeline

1. **Concept**: front, back, dye areas, both bodies. Owner approves.
2. **Model** in Blender over the approved body template, which has the offsets for each layer.
3. **Weights** transferred from the body, then corrected at shoulder, hip and knee.
4. **Export** by script: names, scale, skeleton version, triangle and texture limits.
5. **Validate** by script: same bones, weights normalised, four influences, limits, all dyes valid.
6. **Fit test**: pose sheet of 12 hard poses on both bodies with every item it can be worn with in
   neighbouring layers. Clipping is found by pictures, then checked by a person.
7. **Icon** rendered by script with fixed light.
8. **Catalogue** row with collection, then a check on a real phone.

I can write steps 4, 5, 7, the picture generator in 6, the runtime and the screens. Steps 1 to 3 need an artist.

**Stop rule from the owner**: no wardrobe batch until the character is approved and the pipeline is
reliable. Reliable means **five deliberately awkward items** (hoodie, long coat, pleated skirt, wide
trousers, boots) pass the fit test on both bodies, and a sixth goes from concept to phone with no code.

## 6. Screens

**Creation** (first launch, and free to revisit)
- Opens on a finished, likeable random person, never a grey dummy. "Surprise me" and undo.
- Character takes the top 55% of the screen. Camera moves to the part being edited.
- Order: presence (body, skin), face, hair, first outfit. Under two minutes, skippable.
- Preview in day and evening light, and "see me in town".

**Wardrobe**
- Categories, owned items, dye swatches, saved outfits, search and collections once there are many.
- Turn the character by dragging. New clothing triggers a small reaction. Compare with the previous outfit.
- Save is explicit. Closing with changes asks.

**Clothing shop**
- A boutique on Market Street, with the same screen on the phone.
- Try on anything, mixed with what you own, in any dye. Price and balance always in view.
- Buy one piece or the outfit's missing pieces. Confirm with item, total and balance after.
- Things you cannot have yet say why. No countdown pressure, no random boxes.

Prices, currency and what is sold for money are **not** set here (`GAME_DESIGN.md` section 6).

## 7. Data, for later approval

Today `cosmetics_catalog.item_type` allows only `room` and `outfit`, and `cosmetics_equipped` holds one of
each. Modular clothing needs an item catalogue, an inventory with quantities, and a versioned avatar
record checked by the server against what the user owns. `BLUEPRINT.md` 10.3 has a starting point. Each
current outfit becomes an owned outfit set. **No migration is written.**

## 8. Development plan

| Step | Who | Output | Gate |
|---|---|---|---|
| 1. Skinning spike (built: Art lab, own test rig, phone run pending) | Me | Rigged model on the owner's iPhone: 1, 5 and 10 people, jitter, frame rate, memory | Does `expo-gl` carry this? |
| 2. Character brief and concept art | Artist, owner | Turnaround, face sheet, 3 people, 3 outfits | Owner loves it |
| 3. Base body, head, rig | Artist | Both bodies, skeleton v1, 6 clips | Phone test in real light |
| 4. Runtime | Me | Slots, zones, dyes, face atlas, merging, clip blending | 60 fps alone, 30 with ten |
| 5. Five awkward items | Artist, me | Fit test passes | Stop rule above |
| 6. Creation and wardrobe | Me | Screens in section 6 | First-time use by 5 people |
| 7. First collection | Artist | About 30 items | After approval only |

### Brief for the artist (step 2 and 3)

Replaced by `CHARACTER_BRIEF.md`. Kept for the technical summary.

Stylised human, 4.25 heads (pending), two body shapes sharing one topology, 6k triangles body and head,
45-bone skeleton with the chains above, A-pose, glTF export, four influences, no custom shader needed.
Deliver Blender sources, full commercial rights including derivatives and future items by other artists,
a garment template file, and a written fitting guide. Ask for a **paid test**: one head and one jacket.
