# Production: feasibility, performance, assets, roadmap, risks, decisions

Status: pre-production draft, 2026-12-02. Proposal.

**Device testing so far.** Only the Phase 0 World lab has been measured on the owner's iPhone (60 fps, 252
draw calls, 109k triangles). The Home room, the current town and the greybox have **not** been measured on any
phone. No Android device has been tested.

## 1. Is the current stack still right?

**Yes for now. No engine migration is recommended, because there is no measurement yet that justifies one.**
What is known about the installed versions:

| Finding | Source | Meaning |
|---|---|---|
| No GPU-compressed textures (`compressedTexImage2D` not implemented) | `expo-gl` 58 source | Every texture costs full memory. **The main limit on rich art** |
| No multisampled render targets | same | Bloom, depth of field and grading passes lose edge smoothing |
| Calls used by three.js skinning appear to exist | same, and three.js source | Skinned people look possible. **Not proven on a device** |
| iOS has had bone-texture precision trouble in three.js | [three.js PR 16687](https://github.com/mrdoob/three.js/pull/16687) | Watch for jitter in the spike |
| iOS rendering uses OpenGL ES, deprecated by Apple | `expo-gl` source, [Apple forum](https://developer.apple.com/forums/thread/796543) | Still works, with no removal date found. Long-term risk |
| No Draco or KTX2 decoding on the phone (Hermes has no WebAssembly) | `BLUEPRINT.md` 9.3 | Larger downloads |

Alternatives, if a gate in section 3 fails:

| Option | Gains | Costs |
|---|---|---|
| **react-native-webgpu** with three.js | Modern Metal and Vulkan. Keeps React, three.js and scene code. Compressed textures possible | [Development build](https://www.npmjs.com/package/react-native-webgpu), not Expo Go. Our shader materials must be rewritten: three.js 0.187's WebGPU renderer has no support for GLSL `ShaderMaterial`. SDK 58 and skinned meshes not confirmed |
| react-native-filament | Native renderer, [skinned animation with cross-fades](https://margelo.github.io/react-native-filament/docs/guides/animator) | Development build. Render code is rewritten. KTX2 support not confirmed |
| Unity inside the app | Full tool set, artist-friendly | Two apps in one, larger download and memory, a [community bridge](https://npmjs.com/package/@azesmway/react-native-unity), no Expo Go, most world code lost |
| Separate Unity or Godot game | Best game tools | Rewrites sign-in, sessions, staking screens. Focus app becomes secondary |

Order to try: current stack, then WebGPU, then Filament, then Unity. Plans, layouts, checks, models, rigs and
rules carry over to all of them, because they are plain data, GLB files and TypeScript.

### Evidence from the Art lab (2026-12-03)

A Blender-made corner of the new street and the rig test, drawn by the app's own renderer.
**Measured in a desktop browser on integrated Intel graphics. Not measured on any phone.**

| | Town in the app today | New corner, 1 person | 10 people, no street |
|---|---|---|---|
| Draw calls | 21 | 18 | 51 |
| Triangles | 194k | 174k | 186k |
| Frames per second | 60 walking | 60 | 60 |

Calculated, not measured: ten 512 tiling textures (14 MB) and one 2048 light texture (21 MB) make about 35 MB
for one mood, against the 96 MB budget. Both moods loaded together would be about 57 MB. The corner is a 12 MB file, which needs more compact vertex data before release.

| Question | Answer so far |
|---|---|
| Can three.js show this quality of light? | **Yes.** Baked light textures and built-in materials are enough |
| Does skinning work in our stack? | Yes in the browser. **Unproven on `expo-gl`** |
| What does the phone version still risk? | Upload of 2048 textures, bone precision on iOS, heat. The Art lab is how we find out |
| What do we give up without a development build? | Compressed textures and antialiased effects such as bloom and depth of field. Real-time global light is out of reach either way |

So the gap between the old town and the target was mainly **how the art was made**, not the renderer. The
renderer will limit texture memory as the town grows, which is a reason to prepare, not yet to move.

**A native development build: the options**

| Option | What it would give | Cost |
|---|---|---|
| A. Stay on Expo Go | Fast testing. Enough for this slice if the phone test passes | Uncompressed textures |
| B. Development build, same renderer | Release-speed JavaScript, our own native modules later, purchases, push. **No graphics gain by itself** | Paid Apple account for iPhone, a build step |
| C. B plus react-native-webgpu | Compressed textures (about 6 to 8 times less memory), antialiased effects, Metal and Vulkan instead of deprecated OpenGL ES | B, plus a two-week spike, guessed. Old town shaders are rewritten. New slice uses no custom shader, so it should carry over |
| D. Native engine | See the table above | Large rewrite |

Recommendation: run the Art lab on the phone now (A). Plan B soon whatever the result, because quality on
the final product should not depend on Expo Go. Start C as a spike if textures, effects or heat are the limit.
No engine change is proposed.

## 2. Expo Go or a development build

| Works in Expo Go | Needs a development build |
|---|---|
| Current 3D, textures, baked light, GLB models | react-native-webgpu, Filament, Unity |
| Skinned people, if the spike passes | In-app purchases |
| Downloaded items kept with `expo-file-system` | Live Activities, app blocking, remote push on Android |
| Haptics and audio with Expo's own modules | Any native library Expo Go does not bundle |

A development build becomes necessary at the latest when anything is sold. An iPhone development build needs a
paid Apple developer account. Adding it earlier is safe, and Expo Go can stay for quick checks.

## 3. Performance strategy

**Budgets.** Targets for a mid-range phone, to be corrected by measurement.

| | Town | Interior | Wardrobe |
|---|---|---|---|
| Frames per second | 30 steady, 60 as a bonus | 60 | 60 |
| Triangles drawn | 180k | 100k | 60k |
| Draw calls | 80 | 80 | 40 |
| Texture memory | 96 MB | 64 MB | 64 MB |
| Download for a place, first visit | 15 MB | 8 MB | 2 MB |
| Entering a place | under 2 s | under 1.5 s | under 0.5 s |

Texture arithmetic: an uncompressed 1024 texture with mipmaps is 5.3 MB, so 96 MB is 18 of them for a whole view.
ASTC 6x6 would be about 0.6 MB each. This is why textures are planned as a few **shared tiling materials and
trim sheets**, coloured by vertex data, and not one unique texture for each building.

**Methods**
- Town in districts. Load the one you are in and its neighbours. Show a light far version of the rest.
- The winding plan helps: streets hide most of the town. Precompute which districts each street can see.
- Bake light once for day and once for evening. The avatar gets a live light and a simple shadow.
- Instance repeated things (lamps, pots, railings, leaves).
- Merge each other person into one or two draw calls.
- Draw only when something changes. Cap idle at 30 fps. 15 fps or a still image during a session, and nothing
  in the background. The current app already draws on demand and caps idle motion.
- Three quality levels with one art set. Lower means fewer pixels and people, never broken light.
- One GL canvas at a time, and free models and textures on leaving a place.

**Device gates** (owner's iPhone first, then one mid-range Android)

| Spike | Measures | Pass |
|---|---|---|
| S1 Current town | Frame rate idle and walking, after 10 minutes | 30 steady, no heat warning |
| S2 Skinned people (**ready: Art lab**) | 1, 5 and 10 animated people | 60, 45 and 30 fps. No visible jitter |
| S3 Textures | 100 MB of textures with a walk between two places | No crash, memory returns |
| S4 Battery | 25-minute session with the world showing | Owner and I set the limit after the first reading |

If S2 or S3 fails, we talk about section 1 before any art is bought.

## 4. Where assets come from

`ART_DIRECTION.md` section 4 says what scripts can do. Concretely:

| I can produce reliably | Needs a tool or a source | Needs a professional |
|---|---|---|
| Town plan, terrain, streets, walls, stairs | Blender for bevels, baking, trim sheets | Character, face, hair, rig |
| Light baking, atlases, export, validation, icons | CC0 materials and plants | Clothing |
| Shaders, water, haze, sky | CC0 characters for tests only | Core animations |
| Placement, wardrobe and shop systems and screens | Sound libraries | Hero buildings and one beauty corner |
| Simple furniture and props | | Concept art and music |

**Blender** 5.3.0 is installed for this user (approved 2026-12-02, from blender.org, checksum verified) and is
driven by script. Pipeline: `VISUAL_TARGET.md` section 3. It does not turn me into a character artist.

**Asset packs**
- CC0 (for example the [Quaternius village kit](https://quaternius.itch.io/medieval-village-megakit), 300+ pieces, CC0 stated on
  itch.io): good for blocking and tests. Other games use them, so they cannot be the final look.
- Synty: [commercial games allowed](https://syntystore.com/community/faq), with restrictions that include metaverse
  projects. A social world could be affected. Ask them in writing before buying.
- Any download is listed in `assets/world/LICENSES.md` and asked about first.

**Cost, very roughly.** Public guides disagree widely: a basic stylised mesh about
[$100 to $350](https://fiverr.com/resources/guides/costs/3d-artist), a rigged character about
[$800 to $5,000 or more](https://creativepool.com/magazine/workshop/how-much-should-i-charge-as-a-freelance-3d-artist), or
[$2,000 to $20,000 for a character project](https://www.jobbers.io/gaming-industry-freelancing-3d-artists-unity-developers-voice-actors-2026/).
These are not quotes. Get three quotes against the brief in `AVATAR.md`.

**Order of spending**, if money is limited: (1) character concept and base, (2) one beauty corner, (3) five
garments, (4) animation set, (5) furniture set, (6) hero buildings.

## 5. Roadmap

One track at a time. Each phase ends in something the owner can hold. Nothing below starts without a yes.

| Phase | Output | Ends when |
|---|---|---|
| **0 Pre-production** (now) | These documents, greybox v1, proportion study | Owner answers section 7 |
| **1 Prove** | Greybox v2, spikes S1 to S4, character brief | G1 passed, stack confirmed |
| **2 Beauty corner** | One finished corner of Lantern Square in the app, as a dev-only place. Character concept in parallel | G3 passed on the phone |
| **3 Person** | Base character, runtime, five awkward items | Fit test passes |
| **4 Home** | Decorating prototype, saved on the device | Owner enjoys it |
| **5 First slice** | Square, lanes, one shop, Grand Library. Session played in the Library. Creation and wardrobe | Replaces the old town |
| **6 Save and own** | Catalogue, inventory, avatar and layout on the server, with migration of current items. Economy decided first | Approved migrations, tests |
| **7 Grow** | Remaining districts, homes, study places, collections, shop | District by district |
| **8 Together** | Friends, presence, visits | Privacy and moderation ready |

Every phase keeps sign-in, sessions, stakes, progress, purchases and inventory working. Classic view stays until
the new world has covered every feature on a phone.

Smaller product work that does not depend on art and could be done at any time, with approval: password reset,
account deletion, the grace period for a locked phone, and a way for solo users to earn.

## 6. Risks and limits

| Risk | Likely | Effect | Response |
|---|---|---|---|
| Scope: this is a multi-year vision for a studio | High | Never ships | One slice at finished quality, then grow |
| Art quality without an artist | High | Third rejection | G3 before anything large |
| Texture memory on `expo-gl` | High | Flat look or crashes | Shared materials, S3, WebGPU next |
| Selling coins that can be staked | Medium | Store rejection, legal trouble | Legal advice before any sale |
| Skinned people too slow or jittery | Medium | No social study | S2 first. Merge, then fall back |
| Clothing fit problems multiply | High | Each item costs more | Freeze skeleton and bodies, awkward five |
| Movable furniture looks worse than baked | Medium | Home loses its charm | Housing light spike first |
| World distracts from studying | Medium | Product fails its purpose | Calm sessions, one-tap Focus |
| Heat and battery in long sessions | Medium | People stop using it | Low frame rate, S4 |
| Children and social features | Medium | Safety and law | Presence without chat first, age rules |
| References too close to other games | Low | Legal and reputation | Original design, brief says so |
| OpenGL ES removed from iOS | Low soon | Forced move | Keep data portable |

## 7. Decisions for the owner

Earlier lists (D1 to D10 in `BLUEPRINT.md`, W1 to W8 in `WORLD.md`) stay open unless named here.

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| P1 | Greybox direction | **Provisionally approved 2026-12-02, open to refinement** | - |
| P2 | Camera (replaces W3) | Street camera approved 2026-12-02, then found too low and close in places. **Elevated version made (`TOWN_PLAN.md` 6), waiting for the owner** | Slice framing |
| P3 | Town Hall on the upper terrace or in the square | Upper terrace, tower seen from the square | Greybox v2 |
| P4 | Movement | Thumb stick and tap-to-walk together | Phase 2 |
| P5 | Character proportions | Explore around 4.25. **Owner approves the actual design first** (`CHARACTER_BRIEF.md`) | Artist |
| P6 | Body shapes at launch | Two, with a height range | Artist brief |
| P7 | Blender, and CC0 tests (D2, W5) | **Blender approved and installed.** CC0 allowed, each download approved first (`VISUAL_TARGET.md` 5) | - |
| P8 | Budget for an artist (D1, W6) | Paid test first: one head, one jacket | Phase 3 quality |
| P9 | Stay on Expo Go until a spike or purchases require more (W7) | Yes | - |
| P10 | Order: person before home, or home before person | Person first, if there is an artist budget. Otherwise home | Phases 3 and 4 |
| P11 | Which iPhone, and is there an Android phone (D9) | - | All measurements |
| P12 | What is sold, and how coins relate to money | Looks only. Legal advice first | Phase 6 |

**P11 is needed for the device spikes in phase 1.** C1 to C4 are in `CHARACTER_BRIEF.md`.
