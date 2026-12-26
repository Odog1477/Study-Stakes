# Visual benchmark review, 2026-12-03

The owner asked for a review against the intended final product, not against earlier prototypes. This
document is that review. Nothing here has been tested on a phone. Every picture says whether it is a
**Blender render** (offline, minutes per frame) or the **app** (real time, the code that would ship).

## 1. Verdict

We have proved the pipeline, not the standard. Blender plus scanned CC0 textures plus light baking gives
the app believable streets at golden hour at 60 fps on a laptop. It does not yet give the app a world people
wish they lived in. Four things hold it back:

1. **Night and atmosphere.** Lamps and bulbs do not glow, light does not pool, there is no haze in depth. Night reads as dusk.
2. **Set dressing.** The corner is clean and sparse. Little says that people live and work here.
3. **The character.** It is a working rig wearing placeholder art. It is nowhere near something people would pay to dress.
4. **Proof on a phone.** Every frame rate in this document is from a laptop.

None of the four needs an engine change to fix next. Items 1 and 4 need engineering, items 2 and 3 need art.
The rendering stack has one real ceiling (memory for the whole town), covered in section 6.

## 2. Environment pictures

| File | What it is |
|---|---|
| `blender-day.jpg`, `blender-golden.jpg`, `blender-night.jpg` | **Blender**, gameplay camera, 1170 x 2532 (iPhone resolution), 128 samples |
| `blender-hero.jpg`, `blender-hero-night.jpg`, `blender-cafe-night.jpg` | **Blender**, low views close to the shopfronts, golden hour and night, 1170 x 2532 |
| `blender-closeups.jpg` | **Blender**, 520 px crops at full resolution: roof, shopfront, window box, cafe, setts (day), lamp (night) |
| `blender-views.jpg` | **Blender**, cafe at golden hour, the bend in daylight, the square at night (702 px wide) |
| `app-street.jpg` | **App**, Art lab at 393 x 852: golden, night, 10 people, 10 people with library clips |
| `compare-previous-town.jpg` | Left: **app**, the live town today. Middle: **app**, the new corner. Right: **Blender**, the same corner |

What changed in this pass: street setts and brick are now Poly Haven scans (CC0) baked into the tiles, pavement
flags are smaller, the bend view no longer has a wall and a lamp across it, and the Art lab now uses a tile
texture (`tile_stone_3`) it had silently been drawing flat. A new test checks the Art lab lists every baked tile.

### What the full-resolution close-ups show

Holds up: the scanned setts (the best surface in the scene), slate, plaster, stone quoins, sash windows and
the awnings. Falls apart up close:

- **Shop interiors** are flat orange boxes with crude mannequins and blobs on shelves. Windows are where a cozy
  town lives, so these matter more than any wall.
- **Festoon bulbs** are faceted gems, not glass. The lamp lantern is a hard-edged shell around one.
- **Plants** are scattered flat leaf cards. They read as confetti, not foliage, and look worst in planters and the lamp base.
- **Glass** reads as dark paint. No reflections, no curtains, nothing behind it.

These are exactly the items a bought or commissioned prop and plant kit fixes. More procedural modelling will not.

### Night at play distance

The low night views (`blender-hero-night.jpg`, `blender-cafe-night.jpg`) work: dark sky, warm windows, festoons.
At the gameplay camera (`blender-night.jpg`) night reads as **dim brown dusk**. The sky is out of frame, the
street is lit evenly, and the windows barely outshine the walls. The night pass in section 9 is needed even in Blender.

### Blender against the app

At golden hour the app is close to Blender: same materials, same baked light, same framing. The gaps:

| Blender has | The app has |
|---|---|
| Glowing bulbs and lamp glass, light spilling round them | White dots. No bloom pass |
| Soft contact shadows under people | People without shadows, unlit by the street's light |
| Per-pixel sun on every surface | Light baked into a 2048 texture: soft, and blurry on large walls |
| Sharp setts into the distance | Setts blur into grey grain past about 15 m, even with 4x anisotropic filtering. Try 8x or 16x where the phone allows, and a sharper mip chain |
| Haze tied to depth | A simple fog colour |

### Against the previous town

The comparison is humbling and useful. The **old town reads better at play distance**: a lit tree as the focal
point, glowing strings, blue-hour haze, and much more of the town in frame. The new corner has far better
surfaces and buildings, but the frame is flatter, shows one street, and has no single warm focus.
**Better materials did not make a better picture on their own.** The next pass must bring back the old town's
staging: a focal light in every view, warm against cool, and more depth.

## 3. Walking, camera, height and occlusion

The new corner is **not walkable yet** in the app. The walk demo is in the greybox, which has the elevated camera:

- `docs/greybox/walk-elevated.mp4`: about 50 s at phone size, from Lantern Square up Clock Steps to Hall Terrace,
  steering and zooming. Recorded as screenshots at about 4 per second, so it is jerky. The camera itself runs smoothly.
- `docs/greybox/walk-clock-steps.jpg`: the climb, frame by frame.

**Recording the walk found three faults in the elevated camera, all fixed in this pass:**

1. Trees and round towers could never fade: they were drawn before their fade number was set. A tree crown filled the screen.
2. The fade check used where the camera was going, not where it was. On bends it lags behind, so a building blocked the view for over a second.
3. Only four buildings could fade at once. On Clock Steps more than four were in the way. Now eight, and archways fade above their opening.

The cost: something now fades at 609 of 1,106 tested points (was 301), more than two buildings at 97. In a dense
town seen from above, fading is the normal state, not the exception. Whether that feels good in the hand is
the owner's call on a phone. The greybox tests still pass.

## 4. Avatar

| File | What it is |
|---|---|
| `avatar-angles.jpg` | **Blender**, front, three-quarter, side, back, in the library idle pose |
| `avatar-outfits-motion.jpg` | **Blender**, coat front and back, walking in jacket and coat |
| `avatar-sit-talk-face.jpg` | **Blender**, sitting, talking, face front and side |
| `avatar-library-clips.jpg` | **Blender**, the six library clips on our rig |
| `app-people.jpg` | **App**, library walk and sit, hand-made sit, 10 people in mixed outfits |

### Technically working

- One 42-bone skeleton drives body, hair, shoes, trousers, jacket and coat. Garments swap at runtime.
- Animation libraries work on our own rig: six CC0 clips retargeted by script (`retarget_test.py`), including our different rest pose and proportions.
- Ten animated people with the street: 63 draw calls, 342k triangles, 60 fps on a laptop.
- One outfit is about 19k triangles and the model file is about 1 MB.

### Needs significant artistic work (most of it)

- **Face:** the nose is a point, the ears stick out, and there is no expression or blinking.
- **Hair:** a faceted helmet with a dark notch on the crown and a gap at the nape. It doesn't read as hair.
- **Garments:** the jacket reads as a leotard and the coat as a dress. No hems, seams, folds or thickness.
- **Hands:** mittens.
- **Shading in the app:** flat Lambert colour, no shadow, not lit by the street.
- **Walk:** the library walk has bent knees and a heavy stride. It is fine for a test but has no personality.

This is the limit of building characters in code. More scripting will not make it desirable.

### Recommendations for a premium, customisable character

Customisation is the product's identity and its income, so the character is the one place to spend on
professional art early. In order:

1. **Concept first, by a character artist.** Three directions at the approved proportions, each with a
   turnaround, face sheet and six outfits. The owner picks one. This is decision C3/C4 in `CHARACTER_BRIEF.md`.
2. **A 3D base built for a wardrobe**, by a 3D character artist, to our technical standard:
   - one shared skeleton with standard humanoid names (now proven to accept library animation)
   - two or three body shapes as shape keys on one mesh, so every garment fits every body
   - face shape keys for blinks and expressions, and swappable eye and brow textures
   - the body split into regions (torso, arms, legs, feet) that a garment hides, so nothing pokes through and hidden skin costs nothing
   - slots: hair, head, top, outer, bottom, shoes, hands, back, held item, each with a triangle and texture budget
3. **Colourways, not new meshes.** Each garment has a mask texture so one model sells in many colours.
   Hundreds of items come from tens of meshes times palettes.
4. **Tools we build:** a wardrobe check script in Blender (budgets, weights, slot, hidden regions), the turntable
   renderer used for these pictures, and a Wardrobe lab screen like the Art lab to try items on in the app.
5. **Shading that flatters:** soft skin with a little colour in the shadows, a light probe from the baked
   street so people match the mood, and a soft shadow under the feet. All of these fit the current renderer.
6. **Animation:** a library for locomotion, plus a small set of signature clips (sit to study, page turn,
   stretch, wave) from an animator. These are what make the character feel like ours.

## 5. Technical numbers

All frame rates: desktop browser, integrated Intel graphics, 393 x 852 view rendered at 524 x 1136. **Not a phone.**

| Scene | Draw calls | Triangles | Frame rate |
|---|---|---|---|
| Street corner, 1 person | 18 | 174k | 60 fps, worst frame 22 ms |
| Street corner, 10 people, hand-made clips | 63 | 342k | 60 fps, worst 19 ms |
| Same with library clips, night | 63 | 342k | 60 fps, worst 21 ms |
| 10 people, no street | 51 | 186k | 60 fps |
| Live town today (`827c63d`) | 21 | 194k | 31 idle (capped), 60 walking |

Load time: 1.1 s warm, 7.5 s the first time after new assets (dev server bundling them).

| Asset | File | In GPU memory (calculated, not measured) |
|---|---|---|
| Light texture, one per mood, 2048 x 2048 | 0.65 MB | 21 MB each, uncompressed with mipmaps |
| 11 tiles, 512 (street 1024) | 0.6 MB | 19 MB |
| Street model, 363k vertices, 155k triangles | 11.5 MB | roughly 25 to 40 MB of vertex data |
| Person, 12k vertices, 22k triangles, 6 clips | 1.0 MB | under 2 MB |

So one small corner is about 60 to 80 MB on the GPU. That is the warning sign in section 6.

**Known rendering limits** (from `PRODUCTION.md`, with evidence there): `expo-gl` offers no compressed textures
and no multisampled render targets; the R3F native loader needs textures as separate files; the people have no
shadows; skinning, 2048 textures, heat and battery are unproven on a phone.

## 6. Can this architecture reach the goal?

**For one district: yes.** What the app lacks next to Blender (glow, light pools, contact shadows, light probes for
people, sharper distant textures) can all be built with three.js on `expo-gl`. Bloom works without multisampled targets
if it is followed by a cheap anti-aliasing pass.

**For the whole town, as it stands: no.** Uncompressed textures make each district cost tens of megabytes. Nine
districts in two moods do not fit in a phone's memory budget, even with loading and dropping districts. Compressed GPU textures
(KTX2/ASTC) cut that by about four to eight times, and they need a development build.

**Recommendation, in order, each step measured on the owner's iPhone before the next:**

1. Now, in Expo Go: run the Art lab on the phone (section 7).
2. A development build, adding nothing to the app yet. Needed for compressed textures anyway.
3. A one-week spike, in a branch, of three.js's WebGPU renderer through `react-native-wgpu` on this same corner, with KTX2
   textures and bloom. Our scene code mostly carries over.
4. Only if the spike fails on the phone: compare `react-native-filament` and an embedded engine. No engine change without that evidence and the owner's approval.

## 7. Testing on the iPhone

The Art lab is in development builds only, and only reads files. It does not touch the database, coins or sessions.

1. On the computer, in the project folder, stop Expo if it is running (Ctrl+C), then start it again so it picks up the new files:
   `npx expo start`. Keep `.env` as it is.
2. On the iPhone, open Expo Go and scan the QR code. Sign in as usual.
3. In the town, tap **Art lab** at the top, next to the coins. (Also at the bottom of Profile.) The town itself is unchanged on purpose. The first load takes 5 to 10 seconds (about 13 MB).
4. Wait for the readout at the top right. Screenshot it after 10 seconds for each of:
   - Street, Golden, 1 person, Walk, Made
   - Street, Night, 1 person
   - Street, Golden, 10 people, Made, then Library
   - People, 10, Mixed
   - Quality Low, then High, on the street
5. Then leave Street, Golden, 10 people running for 5 minutes and screenshot again. Note whether the phone gets warm.
6. Send the screenshots and the iPhone model (Settings, General, About).
7. While there, judge by eye: does the street look like the Blender pictures? Do the stones blur in the distance? Do the people look out of place?

The walk demo runs in any browser: open `docs/greybox/town.html` (needs internet), choose **Elevated camera**,
and walk with W A S D or by dragging the left half of the screen. On the phone, open the private greybox page.

## 8. Against the target

| Target | Where we are | Main gap |
|---|---|---|
| Premium stylised realism | Blender: close for buildings and paving. App: close at golden hour | Props, signage, plants, interiors |
| Exceptional atmospheric lighting | Golden hour good. Night weak | Glow, light pools, haze, cool shadows against warm light |
| Rich, handcrafted environments | Clean but sparse | A set-dressing pass and bought or commissioned props |
| Interesting, connected town | Strong on paper (greybox, tests) | Only one corner exists in final art |
| Beautiful, desirable avatars | Not started as art | Concept and a professional base, section 4 |
| A world people wish they lived in | Not yet. The old town is more inviting | Staging, life, small stories |
| Smooth mobile play | 60 fps on a laptop | Unmeasured on a phone; the corner is not walkable |

## 9. What I would do next to raise quality

1. **Night pass**: emissive bulbs and lamp glass with bloom, stronger baked light pools, darker and cooler
   ambient, lit interiors as the brightest thing (`ART_DIRECTION.md` rule 7). Then compare with the Blender night.
2. **Staging pass**: one warm focal point per view, as the old town's tree did.
3. **Set dressing**: hanging signs, chalkboard, crates, bicycle, drainpipes, shutters, curtains, climbers.
   Use CC0 where it fits and buy one consistent stylised prop kit for the rest. Each item listed for approval first.
4. **People in the light**: a soft shadow under each person and a light probe from the bake.
5. **Smaller downloads**: compress the street model (11.5 MB). `meshopt` is the candidate; it needs checking on `expo-gl`.
6. **Commission**: character concept first. Then one hero building, to set the bar the kit must reach.

Decisions for the owner are listed in the report that accompanies this document.
