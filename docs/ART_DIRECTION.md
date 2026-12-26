# Art direction and quality bar

Status: pre-production draft, 2026-12-02. Proposal. Carries forward the principles in
`WORLD.md` section 4 and raises the bar.

## 1. Target

**Stylised realism you would want to live in.** Real materials and believable buildings,
with slightly generous shapes and a painter's control of colour and light. Not photoreal, not
toy-like, not a fantasy theme.

What we take from the references as principles (the images themselves are never copied,
shipped or committed):

| Reference | Principle |
|---|---|
| Street seen through an archway | Frame the view. Dark near, light far, landmark behind |
| Canal at dusk | Two light temperatures. Reflection doubles the warmth |
| Narrow lane at night | Overhanging fronts, signs and strings of bulbs make a ceiling |
| Misty canal town | Haze separates distance cheaply. Lit windows carry the picture |
| Sunny half-timbered street | Hard sun shapes. Bent roof lines. Flowers as accents, not filler |
| Character and wardrobe screens | Soft skin, sculpted hair clumps, clothes that read as cloth |
| Boutiques | Interiors lit like stages, with product as the brightest thing |

## 2. Rules

1. **Silhouette first.** Every landmark is recognisable as a black shape.
2. **No twins.** No two neighbours share width, roof, colour and ground floor. Parts may
   repeat, a whole front may not.
3. **Three sizes of detail** on each building: mass, features (windows, bays, signs), touches
   (hinges, pots, stains). A front with only one size looks cheap.
4. **Edges catch light.** Bevels on anything near the player.
5. **Weather lightly.** Damp at the base, worn steps, faded paint. Kept, not ruined.
6. **Plants look planted.** Species, beds, climbers, window boxes. No round balls on sticks.
7. **Light leads.** The brightest warm thing in view is something you can use.
8. **Quiet areas.** At least a third of any view is calm.
9. **Everything that can move, moves a little**: leaves, smoke, water, signs, curtains.

## 3. Light through the day

| State | Key light | Fill | Role |
|---|---|---|---|
| Day | Warm sun, clear shadows | Soft blue | Exploring, colour |
| Golden hour | Low orange, long shadows | Violet | The beautiful one |
| Evening | Windows and lamps | Deep blue | Signature look |
| Rain (later) | None | Grey | Cozy interiors |

Evening is the signature, but **no state may be a recolour**. Day must be designed as well.

Colour values: the palette in `WORLD.md` section 4 is still the working one and still not
approved (W2). Each district gets one leading material and one accent, set at the first art
pass in `TOWN_PLAN.md`.

## 4. What scripts can and cannot do

Honest assessment after three worlds made from scripts:

| Kind of asset | Scripts (me) | CC0 or bought packs | Blender with an artist |
|---|---|---|---|
| Terrain, streets, stairs, bridges, walls | Good | Weak fit | Better edges |
| Building shells and roofs | Fair, then repetitive | Fair, recognisable | Best |
| Shopfronts, landmarks | Weak | Weak | **Needed** |
| Trees, climbers, flowers | Weak | Good | Best |
| Furniture | Fair for boxes, weak for soft shapes | Good start | Best |
| Characters, hair, clothes, faces | **Not good enough** | Fair for testing | **Needed** |
| Animation | Not good enough | Fair for testing | **Needed** |
| Light baking, atlases, export checks, validation | Good | - | - |
| Shaders, water, haze, colour grading | Good | - | Shared |

More procedural geometry will not close the gap that remains. It is a gap in modelling, hand-made texture
and character art. The next quality jump comes from Blender, textures and an artist, inside a
pipeline I build and check.

## 5. Quality gates

Work goes forward only when the owner agrees at each gate.

| Gate | Shown | Question |
|---|---|---|
| G1 Greybox | Massing, routes, cameras | Is it a place worth walking? |
| G2 Block-in | Lighting, colour blocks, real proportions | Is the picture good without detail? |
| G3 **Beauty corner** | One finished 20 x 20 m corner, day and evening, on the phone | Would you pay for this? |
| G4 Kit | The parts that corner needed, reused once elsewhere | Can we afford a whole town like this? |
| G5 Production | One district at a time | Does each district have its own character? |

G3 is the important one. A whole town is never built to an unproven standard again.

## 6. Review checklist

Judged on a phone at gameplay distance, not on a desktop close-up:

- Can I tell where I am from one screenshot without the sign?
- Does my eye go to a place I can use?
- Would a stranger call it toy-like, or say it looks generated?
- Is any wall, roof or tree obviously a repeat?
- Do day and evening each look designed?
- Does the character belong in the light?
- Is it inside the budget in `PRODUCTION.md`, measured on the device?
