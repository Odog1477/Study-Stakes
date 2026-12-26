# Homes, furniture and decorating

Status: pre-production draft, 2026-12-02. Proposal. Interaction detail for decorate mode is in
`BLUEPRINT.md` 3.4 and still applies, except where this differs. No schema or price is set here.

## 1. Goal

Your home is the long project. It should look good after five minutes of effort and still be
interesting after five months. The current room's warmth is the standard to keep.

## 2. Properties

Different homes differ in **shape, light and view**, not just size.

| Property | Where | Plan | What makes it special |
|---|---|---|---|
| Hillside cottage | Hill Crescent | L-shaped room, sleeping nook | First home. Small garden, morning sun |
| Flat above a shop | Market Street | Long and narrow, bay over the street | Street sound, shop sign light at night |
| Attic loft | High Row | Wide, sloping ceilings, dormers, a beam | Skylight over the bed, rooftop view |
| Brick townhouse | High Row | Three floors, stair on one side, offset landings | Rooms with different jobs, small yard |
| Riverside house | Quay | Split level, two steps down to a water room | Reflections on the ceiling, a mooring |
| Upper hill house | Above the Belvedere | Wings around a courtyard | Garden, terrace, the whole town below |

Plan rules: no plain square rooms. Every room has one built-in character piece (nook, bay, beam, hearth,
step), one main window, and at least two sensible places for a desk.

How homes are obtained (coins, focus time, story, money) and whether people own one or several: **undecided**.
Whatever is chosen, moving must never destroy a layout or an item.

## 3. Long-term architecture

Four separate things, so that each can grow on its own:

1. **Property template** (made by us): floors, rooms as polygons on a 0.5 m grid, walls, openings, ceiling
   height at each place, fixed pieces, expansion slots, camera positions, light set.
2. **Item catalogue**: what exists.
3. **Inventory**: what you own, with quantities.
4. **Layout** (yours): versioned list of placed items, finishes and settings for one property.

```jsonc
// Proposed layout record. Not a schema change.
{ "v": 1, "property": "cottage_01", "expansions": ["garden_room"],
  "finishes": { "main": { "wall": "plaster_sage", "floor": "oak_wide" } },
  "items": [{ "item": "desk_writing", "room": "main", "cell": [7, 3], "turn": 1, "on": "floor", "dye": ["#6a4a33"] },
            { "item": "lamp_banker", "parent": 0, "slot": "top", "cell": [1, 0], "state": { "lit": true } }] }
```

| Need | Handled by |
|---|---|
| Different shapes, sloping ceilings | Room polygon and height map, not a width and depth |
| Several rooms and floors | Each placement names its room. One floor is drawn at a time |
| Balcony, garden | A room with `outdoor: true` and its own allowed items |
| Expansions | Slots in the template. An expansion adds rooms and never moves existing cells |
| Things on things | Surfaces with slots, one level deep |
| Walls, ceilings, rugs, windows | Placement surfaces, each with its own rules |
| Lighting choice | Lamps are items with state. The room also has a mood setting |
| Themed collections | A tag on items and finishes, plus a preview arrangement |
| Hundreds of items | Files downloaded on demand from a versioned manifest, kept on the device |
| Visits | The same layout, loaded read-only, with a privacy setting |

Placement rules run twice: on the phone for instant feedback, and on the server, which is the authority. Both
read the same test cases, so they cannot drift apart.

## 4. The rendering problem to solve early

The current room looks good because its light is **baked for that exact arrangement**. Furniture that moves
breaks that. Options:

| Option | Look | Cost |
|---|---|---|
| Bake the shell, light furniture live with a few lamps and contact shadows | Good if tuned | Works now, shader work |
| Bake each item alone (soft shading), shell by lamp-slot, add the lights together | Close to today | More data, limits where lamps have effect |
| Bake again on the phone after each edit | Best | Slow, unproven |
| Full real-time shadows from every lamp | Best | Too heavy for phones |

Recommendation: the first, with item-only soft shading from the second. This is **the first housing spike**,
because if the decorated room looks worse than today's room, the feature fails.

## 5. Decorating, in the hand

- Enter from the home itself. The camera rises, the walls nearest to it drop away, the avatar sits down.
- Tap to lift, drag to move, tap again to turn. Fits or not is clear before letting go.
- Snap to 0.5 m, with a finer 0.25 m step for small things. Free placement is a later option.
- Undo and redo. Cancel returns everything. Save is explicit.
- "Arrange for me" makes a decent start in any room, for people who do not enjoy this.
- Preview an unowned item in your own room before buying.

The camera for homes can keep a small set of fixed corners (two or four) rather than a free camera. Then
the walls, light and composition stay under control. Today's room supports one corner only.

## 6. First playable prototype

Deliberately small. It answers "is this fun, and does it still look good?"

| In | Out |
|---|---|
| The current room, with one L-shaped alcove added | Other properties |
| About 12 pieces: the existing furniture split into separate models | New furniture |
| Move, turn, store, put back, undo, cancel, save | Buying |
| Floor, wall and tabletop surfaces | Ceiling, outdoor |
| 3 wall and 2 floor finishes | Custom patterns |
| Saved on the device only | Server tables |
| Template, item and layout formats from section 3 | Everything else that uses them |

Accepted when: it looks as good as today's room from the default view on the owner's phone, no arrangement
can trap the avatar or break a save, and the owner spends ten minutes arranging it by choice.

It needs no database change. Server storage comes after, as its own approved step, and must include
how current `room` cosmetics carry over.

## 7. Furniture production

Furniture is the best first use of Blender by someone who is not a character artist: hard surfaces, clear
references, easy to check. Every item: pivot at floor centre, 1 unit = 1 m, footprint in cells, up to 2.5k
triangles (hero pieces 5k), shared material atlas, dye areas, one interaction at most, script-rendered icon.

Scripts can make shelves, tables, frames and rugs. Sofas, beds, curtains and plants should be modelled.
