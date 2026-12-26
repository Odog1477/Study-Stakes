# Study Stake: game design

Status: pre-production draft, 2026-12-02. **Proposal.** Nothing here is approved until the
owner says so (decisions: `PRODUCTION.md` section 7). Current behaviour is the code.

| Document | Covers |
|---|---|
| This file | Vision, loop, pillars, study places and their progression |
| `ART_DIRECTION.md` | Look, quality bar, review gates |
| `TOWN_PLAN.md` | Level design, districts, greybox, camera |
| `VISUAL_TARGET.md` | The premium slice: pictures, pipeline, who makes what, downloads to approve |
| `CHARACTER_BRIEF.md` | Character design brief for approval and for an artist |
| `AVATAR.md` | Character, modular wardrobe, clothing pipeline |
| `HOUSING.md` | Homes, furniture, decorating |
| `PRODUCTION.md` | Feasibility, performance, asset sources, roadmap, risks, decisions |
| `WORLD.md` | The town that is in the app today (second prototype) |
| `BLUEPRINT.md` | Older detail. Its interaction and data notes are still useful |

## 1. Vision

**Real-life progress builds your virtual life.** You focus in the real world. In return you
get a person who is yours, a home that is yours, and a town worth coming back to.

The audience is students and people with self-directed work who already like cozy games.
The promise has two halves, and each must hold alone:

- As a tool: starting a session takes one tap from anywhere, and the timer is fair.
- As a place: someone who is not studying today still enjoys a five-minute visit.

## 2. Loop

The owner's loop: **Study, Earn, Customize, Explore, Connect, Study.**

| Scale | What happens |
|---|---|
| A session (25 to 90 min) | Choose where to sit, focus, finish, see the result in the world |
| A visit (2 to 5 min) | Change an outfit, move a lamp, walk a street, see what is new |
| A week | Save for something, meet a goal, notice a change in town |
| A season | New collection, town dressing, event in the square |
| Months | A larger home, a district opened, a recognisable personal style |

The world is the reward for focus and must never compete with it. During a session the
world is calm, gives nothing to collect, and asks for nothing except the existing check-ins.

## 3. Pillars

1. **Focus comes first.** Focus button and phone stay one tap away. No bottom tabs.
2. **Your person.** Identity, self-expression, and the main thing people would pay for.
3. **Your home.** The long project.
4. **A town to live in.** Places with reasons to go, not a menu with streets.
5. **Gentle company.** Seeing that others are working too. Never pressure or comparison of
   coins, strikes or losses.

Not the game: combat, energy meters, mystery boxes, paid randomness, loss of belongings,
or anything that punishes a person for a bad week.

## 4. Systems and what exists

| System | Today | Direction | Needs approval first |
|---|---|---|---|
| Sessions, stakes, pools, strikes | Working, server-run | Keep. Show them in the world | Any rule change |
| Coins | Working. Solo users cannot gain any | Unresolved, see 6 | Every number |
| Cosmetics | 4 rooms, 4 outfits, one of each equipped | Item catalogue and slots | Schema, prices |
| Town | Terraced prototype, fixed camera | Rebuild from the greybox | The plan |
| Home | One baked room, nothing movable | Placement, then properties | Schema |
| Avatar | Placeholder built in code | Rigged modular character | Artist budget |
| Other people | None | Presence, friends, visits | Privacy design |

Owned items are a promise. Today's 4 rooms and 4 outfits must become owned items in any new
catalogue, with no loss and no repurchase.

## 5. Places to study

Every place is the **same session with a different setting**. Location must not change the
stake, the payout or the check-ins unless the owner decides otherwise. Otherwise people pick
the best-paying chair, not the place they like.

| Place | District | Feeling | Seats and furniture | Light | Sound |
|---|---|---|---|---|---|
| Your desk | Home | Private | Your own furniture | Your lamps | Yours |
| Grand Library | Hall Terrace | Serious, hushed | Long oak tables, alcoves, a gallery | Green lamps, tall windows | Pages, a clock, steps on wood |
| Corner Cafe | Square | Sociable, loose | Window bar, small round tables | Warm pendants, street light | Cups, low talk, steam |
| Glasshouse | Hidden Gardens | Green, humid, slow | Iron chairs among plants | Filtered sun, string lights | Water, birds, rain on glass |
| Tea House | Riverside Quay | Still, low | Floor cushions, low tables, roof terrace | Paper lanterns, river light | River, kettle |
| Observatory | Belvedere | Night work, alone | Curved desk under the dome | Dim red and starlight | Wind, slow gears |
| Garden benches | Gardens and quay | Short sessions outdoors | Benches, lap desk | The weather | Leaves, distant town |
| Mountain retreat | Beyond the town | Long sessions, far away | Hearth, one long table | Fire and snow light | Wind, fire |

**Order to build** (an art order, not an unlock order): Library, Cafe, Glasshouse, Tea House,
Observatory, then the retreat. The Library is first because it proves an interior, seating
for many people and the session in the world.

**Opening places over time.** The owner wants some available and some unlocked. Options,
none chosen:

| Option | For | Against |
|---|---|---|
| Total focus time | Directly rewards the real habit | Slow for new people |
| Story of the town ("the glasshouse is being repaired") | Feels like a world | Needs writing |
| Coins | Simple | Coins can be lost, so a place could feel lost |
| Paid | Income | Puts a wall in front of studying |

Recommendation: Library, Cafe, benches and your desk are open from the first minute. The rest
open by focus time with a small town story. Never sell a place to study.

**Seeing others.** Step 1: quiet neighbours (animated, honestly not real people). Step 2: a
count of people focusing now. Step 3: real avatars in seats, opt-in, showing outfit and chosen
name only. Never email, coins, stakes or strikes. Step 3 needs database, moderation and
privacy work and is not designed yet.

## 6. Economy and money: open questions, no changes proposed here

- Solo users can only stay level or lose coins, because winnings come from other people's
  forfeits. A world built on earning cannot work until this is settled.
- "Coins from focus" and "cosmetics for money" need separate thinking: whether bought and
  earned coins are the same, what is never sold, and refunds.
- If coins can be bought **and** staked, a stake starts to look like gambling to app stores and
  regulators. Get legal advice before selling any coin that can be staked. This is the largest
  business risk in the project.
- Selling digital goods in the app means using Apple's and Google's purchase systems.

Recommended principle: sell **looks**, not coins that can be staked, not study places, and not
an advantage in pools.

## 7. Screens the world needs

Phone apps stay (Focus, Map, Wardrobe, Shop, Progress, Account). Two become full scenes
later, and the phone opens the same scene from anywhere:

- **Wardrobe**: character large and live, categories, colours, saved outfits.
- **Clothing shop**: a real boutique on Market Street. Try on anything without buying.

Both are specified in `AVATAR.md`.
