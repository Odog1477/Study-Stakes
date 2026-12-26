# Character design brief

Status: draft, 2026-12-03, for the owner's approval and then for an artist. It sets the design goal.
`AVATAR.md` holds the systems (slots, garments, budgets). **No proportion, face or style is approved yet.**
The figure in the Art lab is a rig test made by a script. It is not a proposal for this design.

## 1. Who they are

You, living a good year in a small lantern town. A young adult who reads on window seats, walks home in the
rain and owns one excellent coat. Cute, and slightly more mature than a mascot: the charm is in the
expression and the posture, not in a giant head.

Any gender, skin, age from late teens up, and body. Nothing in the creator is tied to a gender.

## 2. Design goals

| Goal | What it means | How we check |
|---|---|---|
| Attractive, expressive face | Eyes with depth and lids, soft cheeks, a real jaw and nose in profile. Reads as a person at any angle | Six expressions recognised without labels. Profile and three-quarter view as good as the front |
| Cute but more mature | Explore 4.0, 4.25 and 4.75 heads. Visible neck and shoulders, real hands and feet | Owner picks from drawings of the same person |
| Hair worth choosing | Sculpted clumps with a clear silhouette, parting and volume, two tones, moves a little | Each style recognisable as a black shape |
| Clothes you want | Cut, seams, collars, cuffs, buttons, thickness. Wool, denim, knit and leather look different | Looks desirable in the shop, readable at 100 points tall |
| Believable silhouette | Weight, hips and shoulders. Coats hang, trousers break on shoes | Black shape test against the street |
| Smooth movement | Weight shift in the walk, settling into a chair, small idle habits | No sliding feet, no pops between clips |
| One modular rig | Every garment fits every approved body | Five awkward items pass the fit test (`AVATAR.md` 5) |

Two distances, both required: **in the street** (about 100 points tall on a phone) and **in the creator**
(head fills half the screen). A design that only works at one is rejected.

## 3. Style rules

- Stylised realism, in the same light and materials as the street in `VISUAL_TARGET.md`.
- Face: large eyes, not anime. Painted skin warmth on nose, cheeks, ears and fingertips. No outlines.
- At least 12 skin tones and 8 hair textures, designed with equal care from the start.
- Palette for the default outfit: one muted main colour, one warm accent, cream near the face.
- Original. References set the level of finish only. No existing game's faces, bodies or outfits.

## 4. What to draw first (concept stage)

1. **Proportion sheet**: one person at 4.0, 4.25 and 4.75 heads, standing beside the cafe door (2.05 m).
2. **Face sheet**: two faces, front, three-quarter, profile, six expressions.
3. **Three people** who look unalike, full body, in their own clothes.
4. **Hair**: eight styles as silhouettes, two finished.
5. **Outfits**: everyday, rainy evening, dressed up. Front and back with seams.
6. **One painting** of a person in the golden-hour street.

The owner approves 1 and 2 before anyone models.

## 5. Technical frame for the artist

| | Requirement |
|---|---|
| Height | 1.60 m reference, range 1.45 to 1.80 by bone scale |
| Skeleton | About 45 bones, plus spare chains for hair, skirt and bag. Frozen after approval |
| Triangles | Body and head 6k, dressed 12k in the world, 25k close up |
| Skinning | Four influences, weights normalised |
| Face | Blinks and mouths by atlas or a few morphs. Morphs are not yet tested in our stack |
| Textures | 1024 in the world, 2048 close up. Dye masks instead of coloured copies |
| Files | Blender sources, GLB export, garment template, fitting guide |
| Rights | Full commercial rights, including derivatives and garments by other artists |

**Paid test before any larger order**: one head with hair and expressions, and one jacket on a given body,
seen in our app in our light.

## 6. What the rig test showed

`tools/blender/rig_test.py` builds a 42-bone person with separate body, hair, shoes, trousers, jacket and
coat on one skeleton, with idle, walk and sit clips. In the Art lab the jacket and coat swap on the same
skeleton and ten people animate at once. Results and limits are in `PRODUCTION.md` section 1.

### Library clips (2026-12-03)

`tools/blender/retarget_test.py` puts six CC0 clips from the Quaternius Universal Animation Library on the same
rig: idle, walk (their formal walk), sit, talk, sitting talk, reach. The skeletons differ in names, rest pose
(T against A) and size (hips 0.92 against 0.70 m). Only the arm bones are aligned to the library's rest pose, the
upper arms are held 9 degrees further out for our rounder body, hip movement is scaled, and the walk's head is
lifted 14 degrees because the library walks looking at the ground. Picture: `docs/avatar/retarget-test.jpg`.
The Art lab's Motion switch compares made and library clips.

What it shows: a bought or shared animation set can drive our own character, so clips need not be keyed by hand.
What it does not show: feet sliding at our walking speed, hands touching a real chair or cup, and cross-fades
between clips. Each needs per-clip care or an animator.

It also showed the limit of scripts. Rigging, weights, clips and swapping work. The face, hair and cut of
the clothes are stiff, and more scripting will not fix that. **This is where an artist is worth paying for.**

## 7. Decisions needed

C1 proportions, C2 how stylised the eyes are, C3 who draws (freelancer, or a bought base that we adapt),
C4 budget for the paid test. Nothing is modelled for production before C1 and C2.
