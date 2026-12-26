# Visual target: Lantern Square to Market Street

Status: draft, 2026-12-03, for the owner's approval (gate G2). Detailed modelling has not started.
The running app still shows the older town. Everything here is separate from it.

## 1. See it

- `docs/slice/`: target pictures. They are Blender renders, **not** what a phone shows.
- `docs/slice/app-*.jpg`: the same corner running in the app's own renderer (desktop browser).
- Try it: development build or Expo Go, Profile, **Art lab**.

## 2. What the slice contains

About 40 m of street, at the greybox positions.

| Beat | Place | Feeling |
|---|---|---|
| 1 | Leaving Lantern Square, tree and lamps | Open |
| 2 | Connected brick townhouses on the left, The Copper Kettle cafe on the right | Street closes in, string lights |
| 3 | Steps and archway room beside the cafe | A secret to the side |
| 4 | Thistle & Thread boutique closes the view at the bend | The pull forward |
| 5 | Upper street, stone cottage with ivy, clock tower over the roofs | Reward and next goal |

**Modelled but not visible in the current pictures**: the steps and archway room (beat 3) and the clock tower.
**Detailed pass, 2026-12-03**: street setts and townhouse brick now come from the Poly Haven scans (section 5), at their
real size (stones about 22 cm, bricks about 21 x 7 cm) and tinted to keep the three brick colours. Pavement flags went
from 60 to 45 cm. The bend view turns 0.3 rad left, so the corner wall and the lamp no longer block it.
**Known weak points**: pavement flags still drawn in code and soft, hills plain, night foreground dark, some hems and
faces of the test person crude.
**Missing from the pictures so far**: the Market Arch at the square, interiors, signs on brackets, people,
water and rain, the view back down to the square.

**Identity**: warm brick, cream plaster and oak over dark painted shopfronts, slate and clay roofs,
brass lettering, lantern gold. One accent colour for each front, and flowers as punctuation.

| Light | Idea |
|---|---|
| Day | Sun along the street, so shopfronts are lit and one side stays cool |
| Golden hour | Low sun rakes over the setts, first lamps on |
| Night | Windows and string lights carry the picture, deep blue above |

## 3. From Blender to the app

```
kit.py           materials, real window openings, bevels, leaves
slice_target.py  the street, the cameras, three moods      -> pictures
bake_slice.py    one corner: tiling textures, light textures,
                 baked corner colours                      -> slice_test.glb, textures/slice/*.jpg
rig_test.py      skeleton, garments, clips                 -> rig_test.glb
ArtLabScene.tsx  draws both with three.js's built-in materials
```

| Old scripts (`tools/assets/*.mjs`) | Blender scripts |
|---|---|
| Light stored per vertex, so shadows need many triangles | Light in a texture. Crisp shadows on a wall of two triangles |
| Materials drawn by our own shader | Textures. No custom shader, so they also suit a WebGPU renderer |
| Faces turned away from the camera removed | Kept, as the new camera needs |
| No bevels, no leaves | Bevels and thousands of leaves, as baked colours |

The old scripts still build the live town and room. The plan data, tests, layouts and manifest carry over.

**Hand-made models fit the same pipeline.** A building or prop modelled by a person goes into the same Blender
scene, gets the same light bake, and is exported by the same step.

**Rebuild** (about 15 minutes on this PC, processor only):
`blender --background --factory-startup --python tools/blender/slice_target.py -- <folder> --bake=1`.

Blender 5.3.0 is at `%LOCALAPPDATA%\Programs\Blender-5.3`, from blender.org with the checksum verified. It is
a tool, not a project dependency.

## 4. Who makes what

| Asset | Me, by script | Source (CC0) | Professional |
|---|---|---|---|
| Street, steps, walls, kerbs, roofs | **Yes** | Textures | - |
| Background and middle buildings | **Yes**, from the kit | - | Review |
| Cafe, boutique, landmarks | Block-in and proportions | - | **Final model**, carved detail, signs |
| Lamps, tables, planters, railings | **Yes** for this level | - | Hero lamp design |
| Brick, stone, setts, slate, plaster | Present, a little regular | **Better** | Trim sheet later |
| Trees, ivy, flowers | Acceptable from a distance | Possible | **Hero tree** in the square |
| Shop interiors and goods | Simple shapes | Some props | **Pastries, garments on display** |
| Light baking, haze, export, checks | **Yes** | - | Art director's eye |
| People, faces, hair, clothes | Rig and tests only | Tests only | **Required** |
| Animation | Test clips | Test library | Core set |
| Sound | - | Later | Later |

## 5. Downloads

The owner approved 1 to 3 on 2026-12-03. They are in `tools/blender/cc0/` and recorded in `assets/world/LICENSES.md`.
None is used in a picture or the app yet. Item 4 was not downloaded.

Sizes are as shown by the sites on 2026-12-02.

| # | Asset | Source | Size | Licence | Use |
|---|---|---|---|---|---|
| 1 | Cobblestone Floor 08, 1K (colour, normal, roughness pack) | polyhaven.com | 1.8 MB | CC0 | Street surface, replacing the too regular one |
| 2 | Red Brick 03, 1K, same three maps | polyhaven.com | 1.8 MB | CC0 | Townhouses |
| 3 | Universal Animation Library, Standard (free edition) | quaternius.itch.io | 15 MB | CC0 | **Test only**: 45 clips to try retargeting on our rig |
| 4 | Universal Base Characters, Standard (free edition) | quaternius.itch.io | 122 MB | CC0 | **Test only**: compare a hand-made body with mine. Not needed yet |

Textures are reduced to tiling 512 or 1024 JPG files before they enter the app.
Each download is recorded in `assets/world/LICENSES.md`.

## 6. Next, after approval

1. Owner marks up the pictures (G2): buildings, colour, light, density.
2. Owner runs the Art lab on the iPhone and sends the readouts.
3. Detailed pass on the slice with approved textures. Market Arch, signs, interiors, water in gutters.
4. Elevated camera and walking inside the slice, with buildings that fade.
5. Beauty corner on the phone, day, golden hour and night (G3).
