# Study Stake: the town in the app today (second prototype)

**Describes `827c63d`.** The owner found it better but still well below the target. The next town is
planned in `TOWN_PLAN.md`, and the overall direction in `GAME_DESIGN.md`.

Status: 2026-12-02, after the owner rejected the island prototype (`bc90a57`) as art
direction. That commit is the checkpoint for it. Nothing here changes the economy or
the database. It replaces sections 1, 2 and 8 of `BLUEPRINT.md` where they differ.

## 1. What the first prototype got wrong

| Problem | Cause | Fix |
|---|---|---|
| Toy-like | Every surface is one flat colour; shapes are spheres and soft boxes | Real materials: brick, setts, ashlar, slate, boards, stucco. Crisp joinery |
| Sparse | Two buildings on a lawn | About 20 buildings, with streets formed by their fronts |
| Not intentional | Objects placed around a circle | A plan: hub, shopping row, upper lane, hill, river |
| Not atmospheric | Tabletop view with no horizon | Lower perspective camera, skyline, haze, pools of lamplight |
| A feature in an app | Tabs outside, back button, full-width button | The app opens in the town; phone and one corner chip |

Home: the room's lighting and detail are good and stay. Its flat backdrop, and the
placeholder avatar, are the weakest parts.

## 2. The place

**A terraced lantern town on a river bend.** People come here to study. Every lit
window is someone working. The town climbs a hill, so from the square you see lane above
lane of windows, and a chapel with a
lantern tower, the Beacon, closing the view.

Mood: a small main street an hour after sunset, on a mild evening. Busy in the middle,
quiet at the edges. Not a holiday theme, not a fantasy village, not a farm.

It differs from Animal Crossing (flat, round, open fields) and FocusTown (a large snowy
map) by being dense, vertical, architectural and lamp-lit.

## 3. Plan

The camera looks from the south-east. North is up and to the right on screen, west is
up and to the left. Each tier rises away from the camera, so streets are not hidden by
the buildings in front of them.

```
                 hill: more houses, pines, the Beacon (view only)
        +--------------------------------------------------+
  +3.4  | quiet    |  LIBRARY HILL   library, two houses   |
        | garden   +-----------------------[stairs]--------+
        | LAMPLIGHT| cafe   TOWN HALL    | up |  bakery    |
        | LANE     +------------------------------+--------+
        | your     | furniture                    |        |
        | house    |[stairs]   LANTERN SQUARE     | MARKET |  0
        | town-    | tailor        tree        [steps] QUAY| -1.2
        | houses   | bookbinder                   | stalls |
        |          | courtyard                    |        |
        +----------+--------[steps]---------------+        |
                   |        WILLOW QUAY   benches, boats   | -1.2
                   +------------------- river -------------+
```

| District | Character | Job |
|---|---|---|
| Lantern Square | Hub. Setts in rings, old tree, strings of bulbs | Streak (tree), progress (town hall) |
| Shopping row | Painted shopfronts, awnings, signs | Furniture: rooms. Tailor: outfits |
| Cafe | Corner, tables outside | A second place to start a session |
| Library Hill | Stone, formal, up the long stairs | Start a session |
| Lamplight Lane | Townhouses, flower boxes, cats | Your home |
| Quiet garden, courtyard | Hidden, one bench, one lamp | Rest |
| Market Quay, Willow Quay | Stalls, boats, water | Seasonal events later |

A door opens only when it does something. Other buildings are neighbours: lit, but with
no prompt. This relaxes the old rule, because a town needs more houses than features.

## 4. Art direction: stylised realism

- **Shape.** Believable proportions: two storeys, plinth, string course, eaves, chimney.
  Slight charm in the pitch and the width, never balloon shapes.
- **Material.** Every surface says what it is made of. Patterns are drawn by the shader
  in metres, so they stay sharp and need no texture downloads.
- **Foliage.** Leaves, not balls. Planted in beds, boxes and courtyards, not scattered.
- **Light.** Cool twilight fill; warm windows and lamps lead the eye to what can be used.
  Haze separates each tier.
- **Colour.** Taken from the materials, and shared by the interface.

| Name | Value | In the world | In the interface |
|---|---|---|---|
| Twilight | `#232A3B` | sky, slate | phone screens |
| Warm cream | `#F6EAD3` | stucco, trim | text, floating controls |
| Soft gold | `#EBB772` | windows, lamps | the one action colour |
| Walnut | `#4A3328` | doors, shop timber | phone case, ink |
| Terracotta | `#C97B5F` | brick, tiles | warnings |
| Sage, dusty blue, lavender | `#A3B094` `#8FA6B8` `#A99DB8` | paint, planting | app icons |

## 5. Interface

- **The app opens in the town.** No tab bar anywhere in the main flow.
- **Phone** (bottom right): Focus, Map, Wardrobe, Shop, Progress, Account. Inventory,
  Friends and Settings arrive with the features they need. No empty apps.
- **Profile chip** (top right): coins and account, opens Account on the phone.
- **Focus** is a compact gold button beside the phone, one tap from anywhere.
- **Map**: every useful place. Going there moves you at once. Walking is a pleasure,
  never a toll.
- **The old tabs still exist** as "Classic view" in Account. They are the safety net
  until every feature has been used in the world on a phone, then they go.

## 6. Changed now, kept for now

| Changed now | Temporary scaffolding |
|---|---|
| Town, plan, materials, camera, light, haze | The avatar (needs a real character artist) |
| Palette, phone, controls | Phone apps are the old screens in a new case |
| Opening screen and navigation | Classic tabs |
| Map moves you directly | Library, cafe, shops have no interiors: they open the feature |
| | Sessions still use the existing screen |

## 7. Technical plan

- `core/townLayout.ts`: districts, heights, obstacles, spots. `tools/assets/make-town-glb.mjs`
  models it. `core/places.ts`, `director.ts` and `pathfinding.ts` carry over.
- Heights are a pure function of position. Stairs are ramps to the code.
- The town camera is a real perspective camera that moves but never turns, so hidden
  faces can still be dropped from the model, with a margin.
- Baked lighting stays. `render/townLook.ts` adds materials, haze and water.
- Meshes are split by district, each under 65k vertices, so off-screen ones are skipped.
- Anything standing in front of the player thins out, so upper streets stay usable.
- Budget: 60 draw calls, 200k triangles in memory. Built: 185k triangles, 6.9 MB. Desktop browser:
  21 draw calls, 194k triangles, 31 fps idle (capped), 60 fps walking. This is above the old 110k budget and **must be
  confirmed on the owner's iPhone.**
- No new dependencies. Works in Expo Go by design. A development build is needed only for
  native renderers, remote push, Live Activities and app blocking.

## 8. Characters and art production

Scripts can carry buildings, streets and light. They cannot make a character people
love. Test skinned meshes on `expo-gl` with a free rigged model first, then commission:
one skeleton (about 40 bones), separate body, hair and garments, a face atlas, 12k
triangles dressed, and clips for idle, walk, sit, study, wave, celebrate, sleep. Hero
buildings and props are the next best use of an artist or Blender.

## 9. Next

1. Phone test of this town. 2. Library interior, with sessions played inside it.
3. Character test. 4. Shop and cafe interiors. 5. Golden hour, rain, seasons, sound.
6. Friends and presence (database work, designed separately).

## 10. Decisions for the owner

| # | Decision | Status |
|---|---|---|
| W1 | "Every lit window is someone studying" | Open |
| W2 | Palette in section 4 | Open; replaces the blue-hour pastels |
| W3 | Fixed-direction perspective camera, not free third person | Replaced for the next town by the street camera (P2) |
| W4 | App opens in the world, no tabs | Asked for by the owner 2026-12-02 |
| W5 | Allow Blender and CC0 packs | Open |
| W6 | Budget for a character artist, after the skinning test | Open |
| W7 | Remain on Expo Go for now | Open |
| W8 | Friends, presence and visits | Later |
