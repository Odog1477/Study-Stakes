# Town plan and greybox

Status: greybox v2, 2026-12-02. The owner provisionally approved the direction (P1), open to refinement.
The street camera (P2) is being refined: see section 6. Gate G1 passes when the owner has walked v2. The app still runs the older town from
`827c63d`. **The greybox is separate and changes nothing in the app.**

## 1. See it

- `docs/greybox/town.html`: open in a browser and walk it (needs internet for three.js).
- `docs/greybox/plan.jpg`, `aerial-*.jpg`, `street-views.jpg`, `camera-comparison.jpg`.
- `tools/greybox/layout.mjs` is the plan as data. After changing it:
  `node --test tools/greybox/check.test.mjs` and `node tools/greybox/build.mjs`. The images are
  screenshots and have to be retaken by hand.

Colours mark districts, gold marks landmarks, orange is the player's first home. Grey
buildings are **placeholder massing placed by a program** to test density. They are not
designed buildings. Every one is replaced or approved in the block-in.

## 2. What was wrong before

The town at `827c63d` is a square with two straight terraces. Every street runs along one of
two axes, so one glance explains it. The camera looks one way, so every building had to face it. The
map is 39 m across.

## 3. Principles, from Central Yharnam without the horror

| Principle | In this plan |
|---|---|
| Show the goal before the way | Clock tower over Clock Arch from the square |
| Compress, then release | Clock Steps open on Hall Terrace. Lantern Lane opens on the quay |
| Loops, not branches | Every district joins two or more others |
| Cross above and below | Rooftop Walk passes over Tanner's Cut |
| Arrive somewhere you know from a new side | High Row looks down on the square |
| A quiet back way | Old Wall Walk, gardens to Hall Terrace |
| Height is orientation | River is down, town hall and stars are up |
| Nothing is a dead end | An alley ends in a yard, a view or another street |

What changes the mood: no enemies, no locked gates mid-route, wide landings, seats at
every view, lit windows, and stairs that always have a gentler alternative.

## 4. Layout

About 108 m east to west, 105 m from the Belvedere to the quay, plus the bridge. It climbs 17 m. It follows the owner's map, as an interpretation and not a trace.

| # on the map | District | Height | Character | Job |
|---|---|---|---|---|
| 1 | Lantern Square | 5 m | Irregular, tree off-centre, cafe, community house | Hub, market, events |
| 2 | Market Street | 5 to 12 m | S-bend, shopfronts, Baker's Yard, Crumb Alley | Clothes, furniture, food |
| 3 | Hall Terrace | 12 m | Formal, open, stone | Town Hall, Grand Library |
| 4 | Residential Hill | 13 to 18 m | Cottages, steps, gardens, Belvedere | Homes, view, observatory |
| 5 | Artisan Quarter | 6 m down to 0.6 m | Kiln Yard, chimney, workshops | Crafts, decor, later jobs |
| 6 | Hidden Gardens | 2 m | Sunken, green, glasshouse | Quiet study, reward for exploring |
| 7 | Riverside Quay | 0.6 m | Long, low, boats, Tea House | Rest, waterside study |
| 8 | Ferry Bridge | 2.6 m | Out of town, seen from the hill | Future districts |
| - | Lower Lanes | 2 to 4 m | Narrow, tall, lantern-lit | Connects everything in the middle |

**One thing to settle.** The map puts the Town Hall in the north-west. The notes list it in Lantern
Square. This plan follows the map and makes the tower visible from the square (decision P3).

## 5. Checked by the tests

| Check | Result |
|---|---|
| All 10 key places reachable from the square | Pass |
| A second, separate route for 10 key pairs | Pass. Detours are 8 to 57 m longer |
| Farthest from the square | Ferry Bridge, 89 m, about 28 s at 3.2 m/s |
| Your first home from the square | 72 m, about 22 s |
| Street slopes 19% or less, stairs 60% or less, bridges 26% or less | Pass |
| Headroom under the Rooftop Walk above 2.9 m | Pass |
| 9 designed views clear of buildings and land (trees are kept out when they are placed) | Pass |
| Street camera closer than 4.5 m | 8 of 1,106 positions |

A walk in a real browser from the square up Clock Steps to Hall Terrace worked, with the forward
key held and the camera following.

The tests do not say whether it is fun, whether you get lost, or how it feels in the hand. That is the
owner's walk-through. "Map moves you at once" stays, so distance is never a toll.

## 6. Camera

A winding town and a camera that never turns do not fit together. In the greybox today's camera
hides the player in all four compared places (`camera-comparison.jpg`). The comparison is
slightly harsh: the live app also thins out buildings in front of the player, and its town was
planned around that camera.

| Option | Feel | Cost |
|---|---|---|
| A. Keep fixed direction | Calm, diorama | Streets must all face one way. This is the layout the owner rejected |
| **B. Street camera (approved 2026-12-02)** | Stands on the street behind you and follows bends. Turns to the view at chosen spots. A thumb drag glances 40 degrees | Back faces must stay in the model |
| C. Free third person | Most freedom | Two thumbs, constant camera work, every angle must look good. Worst for relaxing |

B in detail: in streets the direction comes from the street itself. In squares it comes from hand-placed
anchors. Walking back for about a second turns it round. If space behind is short it rises over the
obstacle before it moves in. Reduced motion should cut between directions rather than turn.

What B costs. The current bake removes faces that point away from the camera. That trick goes, so
a building needs roughly up to twice its triangles, and less of the town is in view at once. The
rendering plan in `PRODUCTION.md` (districts loaded and dropped) is how that is paid for.

### Elevated camera (candidate, 2026-12-03)

The owner found the street camera too low and close in places. The greybox now has an **Elevated camera**
button. `camera-elevated.jpg` compares the two (street camera above, elevated below) and `camera-zoom.jpg` shows the range.

| Part | How it works |
|---|---|
| Height | 15 m away at 29 degrees in lanes, 19 m at 22 degrees in squares, blended by how open the place is |
| Following | Still follows the street, but turns and moves more softly |
| Zoom | One pinch from the avatar filling the frame, through play, to the neighbourhood |
| Walls | The camera never moves in. A building that hides the player fades to its footprint |
| Views | Stand still near a designed viewpoint and it sinks to a low cinematic view. Move and it returns |

Tested at 1,106 positions: never closer than 14.9 m at play zoom, something fades at 301, more than two buildings
at 8. Not yet judged: comfort on a small phone, motion sickness, and how fading feels with detailed buildings.
Reduced motion should skip the automatic views.

Still open: walking by tapping, by a thumb stick, or both. The greybox uses a drag stick, the
app uses taps. Taps alone are awkward when the camera turns (decision P4).

## 7. Changes in v2, and what is still weak

| v1 weakness | v2 |
|---|---|
| Few alleys off Market Street | Thimble Alley to Clock Steps, Pinmaker's Passage to the Old Wall Walk |
| Quay one flat strip | Boat Landing below it, Boathouse on the water |
| Belvedere view mostly roofs | One more protected view to open water. **Still weak**: the river is small at gameplay height |
| Blank walls at Hall Terrace | Town Hall and Library set back, space kept open in front |
| Houses float on slopes | Plinths |
| Visible edge of the land | Woods and land continue past the view. Far hills are still placeholders |
| Gaps in street walls | Smaller infill houses. Fronts are still not continuous everywhere |

Also still weak: the camera is tight (1.8 m) where the Old Wall Walk meets Hall Terrace, and at the Thimble
Alley junction. The quay itself is still plain, with no slipway.

## 8. Owner's refinements (2026-12-02), for the block-in

Keep: density, linked streets, levels, rooftop walk, hidden gardens, observatory, waterfront.

- Footprints, heights, roofs and identities vary. No rows of similar detached houses.
- Mix connected brick townhouses, shops, flats over shops, cottages and landmarks into real neighbourhoods.
- Alternate narrow, open and quiet. Keep adding shortcuts, arches and small discoveries.
- Make the waterfront a destination. Natural planting, not uniform trees.
- Leave room for properties, shops, study places and districts.

## 9. After approval

1. Owner walks v2 and marks what to change. Revise, G1.
2. First slice: **Lantern Square to Market Street** (owner's choice, replaces the earlier corner). See `VISUAL_TARGET.md`.
   It moves a cafe to the mouth of Market Street and a boutique to its bend. The greybox is not updated yet.
3. Beauty corner, G3, on the owner's phone.
4. Then districts, in order: square and lanes, Market Street, Hall Terrace, Hill, quay, gardens,
   Artisan Quarter. The old town stays playable until the new one replaces it.

Obstacles for the app: `pathfinding.ts` is flat and treats height as a function of position. The
Rooftop Walk needs layered ground, as in `ground()` and `walkGraph()` in the greybox.
