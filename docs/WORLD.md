# Study Stake: world direction

Status: proposal, 2026-12-02. Written against commit `d9eef59`. The square, the
phone and the walk to and from home are built as a prototype; the library has no
interior yet, and its door opens session setup. It replaces the
navigation (1), visual system (2) and world (8) sections of `BLUEPRINT.md` if
approved. Nothing here changes the economy or database. Section 9 lists what
needs the owner's decision.

## 1. The idea

**Every lit window is someone studying.**

Study Stake is a small island town at blue hour. When you focus, the lantern in
your window is lit. The town has a lantern tree at its centre, and your streak
hangs in it. Later, friends' houses glow while they study. Productivity is what
turns the lights on.

This gives us a look, a reason for the world to exist, and a social signal that
needs no chat. It also keeps us clear of FocusTown, whose identity is brown
leather panels, blue buttons, coffee beans and a large snowy map.

## 2. Principles

1. The world is the menu, and the phone is the shortcut. Every feature can be
   reached by walking, and by at most two taps without walking.
2. Focus is always one tap away, in every place.
3. A building opens only when it does something. No decorative doors.
4. The server decides time, outcomes and coins. The world presents them.
5. One excellent place before the next one starts.
6. Every cinematic can be skipped with a tap, and is off with Reduce Motion.

## 3. Art direction

**Shape.** Rounded, slightly oversized, hand-made. Bevels on everything. Big
readable silhouettes first, small details near doors and lamps.

**Light.** Cool ambient, warm sources. Windows, lanterns and doorways are the
only saturated warm areas, so the eye goes to what can be used.

**Colour.**

| Role | Name | Value |
|---|---|---|
| Night and panels | Dusk | `#1E2138` to `#3C4270` |
| Action and currency | Lantern | `#FFC27A` |
| World controls | Paper, with Ink text | `#FFF7EA`, `#2F2C4A` |
| Secondary | Mist, Lavender | `#9DB8D9`, `#B9A9DC` |
| World materials | oak, plaster, slate-lavender roofs, moss, rose | see the model scripts |

**Type.** Fraunces and Inter stay for now. A rounder display face is worth a
test once the town look is settled.

**Times of day.** Night and day exist. Morning and golden hour are tints of the
baked day light (cheap). Rain is a particle layer plus a wet-ground tint (cheap).
Seasons swap foliage colours and one ground mesh (moderate). Snow cover needs a
separate bake (expensive).

## 4. Camera

Fixed isometric angle, following the avatar. The baked models drop every face
that points away from the camera, which roughly halves triangle counts. A
third-person camera like FocusTown's would need full models, real-time lighting
and much more art. Recommendation: stay isometric, and use scripted moves
(aerial arrival, push-in at doors) for the cinematic feel.

## 5. Architecture

```
core/places.ts       place registry: size, obstacles, spots, doors, camera
core/director.ts     pure state machine: loading, intro, exploring, leaving
core/pathfinding.ts  shared by every place
render/              one component per reusable thing (avatar, camera, look)
scenes/              one scene per place (TownScene, HomeScene)
src/app/world.tsx    the screen: one canvas with the current place, plus interface
src/components/Phone the in-game phone
tools/assets/bake.mjs  shared modelling and light baking
```

- Adding a place means a layout file, a model script and a registry entry.
- A spot is a tappable thing: where to stand, which way to face, what it offers.
  A door is a spot that also names a destination.
- Only one place is mounted. The fade covers loading, so places never share
  memory budget. Only one GL canvas may be mounted at a time.
- Place state is in the app only. Nothing is stored on the server.

## 6. First playable town

| Place | Purpose | Connects to |
|---|---|---|
| Square | Hub, with the lantern tree | streak and totals |
| Notice board (square) | What you have done | Progress |
| Library | Study | session setup |
| Home | Yours | desk, dresser, bookcase |

In this order: square and home, then the library interior with visible reading
seats and a session that plays in the room, then a tailor and a furniture shop
(the existing shop, split in two), then a cafe. Other players come last.

## 7. The phone and existing features

The phone is an overlay above the paused world. Its apps host the **existing
screens**, so features are moved, not rewritten.

| Feature | Today | In the world |
|---|---|---|
| Start a session | Focus tab | Focus button, desk, library, phone |
| Session, check-ins, appeals | session screen | same screen first, in-scene later |
| Progress and history | Progress tab | notice board, bookcase, phone |
| Rooms and outfits | Room tab | dresser, phone |
| Shop | pushed screen | shop buildings later, phone now |
| Account, strikes, sign out | Profile tab | phone |

Migration, each step reversible: (1) the world beside the tabs, (2) the app opens
in the world while the tabs stay as a "classic" option, (3) sessions play inside
the scene, (4) the tabs go once every row above works in the world on a phone.

## 8. Characters and art production

The current avatar is built from spheres. It cannot become a character people
love, and should not be refined much further.

| Work | Scripts (now) | Blender, CC0 packs | Commissioned artist |
|---|---|---|---|
| Buildings, paths, furniture | Good, proven by Home | Better detail | Best for hero buildings |
| Plants, terrain | Acceptable | Good | Good |
| Character, face, hair, hands | No | Fair, generic look | **Needed** |
| Animation | Simple walk and sit | Good clip libraries | Best |
| Lighting | Good, baked by our tool | Equal | Equal |

**Character system to commission against:** one skeleton of about 40 bones; body,
hair and each garment as separate skinned meshes on it; body regions hidden under
clothes; eyes, brows and mouth as a small face atlas; up to three recolourable
zones per item; at most 12k triangles dressed. Clips: idle (3), walk, sit, study,
stand, wave, celebrate, sleep. Start with concept sheets, then one base body, two
hairstyles and one outfit, tested on the phone before ordering more.

**Test first:** skinned meshes on `expo-gl`. three.js stores bones in a float
texture, and I have not confirmed that works on iPhone. A free rigged model is
enough to find out. Do this before paying anyone.

## 9. Platform limits

**Works in Expo Go:** three.js on `expo-gl`, haptics, audio, gestures, Supabase
Realtime presence.

**Needs a development build:** a native renderer (`react-native-filament` or
WebGPU), remote push notifications, Live Activities, and Screen Time app blocking
(which also needs Apple's approval).

Budgets per place, on the owner's iPhone: 60 draw calls, 110k triangles, every
mesh under 65k vertices, 30 fps idle, 60 fps while moving, no rendering behind a
session or in the background. Measured values belong in `CLAUDE.md`.

## 10. Decisions for the owner

| # | Decision | Recommendation |
|---|---|---|
| W1 | "Every lit window is someone studying" as the identity | Yes |
| W2 | Blue-hour palette across the app | Yes; it is one file |
| W3 | Fixed isometric camera, not third person | Yes |
| W4 | App opens in the world (migration step 2) | After a phone test |
| W5 | Allow Blender and CC0 packs to be downloaded | Yes, each one listed |
| W6 | Budget for a character artist | Yes, after the skinning test |
| W7 | Remain on Expo Go for now | Yes, until a feature needs more |
| W8 | Friends, presence and visits (database work) | Later, designed separately |
