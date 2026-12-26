@AGENTS.md

# Study Stake: project knowledge

Read this first. It records what the product is, where it is going, what has
been decided and what has not. Keep it current: when a decision is made or a
phase finishes, update it in the same change.

Last audited: 2026-12-02, at commit `c143bee`.

Where facts live: current behaviour is the code and `supabase/migrations/`.
The proposed direction starts at `docs/GAME_DESIGN.md`, which lists the other design
documents (visual target, art, town, character brief, avatar, housing, production). `docs/WORLD.md` describes the town in the
app today. `docs/BLUEPRINT.md` is older and partly superseded. The original prototype is
`docs/prototype/`. If they disagree, the code describes today.

## Product and vision

Today: a focus app. You stake Focus Coins on finishing a study session. Finish
and the stake returns plus a share of what others in your pool forfeited.

Long-term (owner's words, condensed): a beautiful, immersive, premium cozy
life-simulation where real-life studying and productivity contribute to a
virtual life. Priorities: outstanding visual quality, performance on real
phones, maintainable code, and preserving what already works.

## Rules from the owner

- Do not make major changes, remove features, modify the database, or change
  the economy without discussing it first.
- Preserve existing functionality, user data and working systems.
- Do not add a dependency just to use a tool. Check it against the installed
  Expo SDK first.
- The owner asked for a visual prototype of the home environment first
  (2026-12-02), then for a world-first direction with a first playable town,
  built in reversible steps. Decisions W1-W8 in `docs/WORLD.md` are still open.
- Since 2026-12-02 the project is in pre-production. No large visual rebuild, clothing batch,
  engine migration, reward, unlock or monetisation change without approval. Decisions P1-P12
  (P1 greybox direction provisionally approved, P2 camera being refined to an elevated one, P7 Blender approved)
  are in `docs/PRODUCTION.md` and the quality gates G1-G5 in `docs/ART_DIRECTION.md`.
- Do not claim physical-device testing that has not happened. Do not assume more procedural
  geometry is the answer to an art problem.

## Engineering rules

- The server is authoritative for time, outcomes and coins. The app and the 3D
  world only present them. Clients never write tables; they call RPCs.
- New database objects start locked (`20261202000000_lock_default_privileges`).
  Each migration must grant exactly what clients need, and
  `supabase/tests/database/permissions.test.sql` must list new client RPCs.
- Never edit an applied migration. Add a new one.
- `supabase/dev/*.sql` is development-only and never becomes a migration.
- Only the project URL and publishable/anon key may be in `EXPO_PUBLIC_*`.
- World code: `core/` imports no React or three.js, `render/` never imports
  Supabase, screens compose scenes. Refer to models by manifest id.
- Record every third-party world asset in `assets/world/LICENSES.md`.
- Screens use `src/theme/tokens.ts` and `src/components/ui.tsx`.

## Architecture

Expo SDK 58, React Native 0.88.1, React 19.3, Expo Router (`src/app/`),
TypeScript strict, Supabase JS 2. No `ios/` or `android/` (generated), no
`eas.json`. State is React context plus direct Supabase calls.

- `src/lib/auth.tsx`, `account.tsx`: session, then wallet, cosmetics, config
  and active session. Wallet and session updates arrive over Realtime.
- `src/app/index.tsx`: the town, at `/`. The app opens here, with no tab bar.
- `src/app/(tabs)/`: Home, Focus (`/focus`), Room, Progress, Profile. Reached only from
  Account, "Classic view"; Profile has "Back to town". Kept as a safety net. Pushed
  screens: `setup`, `session/[id]`, `shop`. Dev builds also have `world-lab`.
- `src/components/RoomScene.tsx`: the 2D SVG room used by the other tabs, and
  the fallback if Home cannot start 3D.
- `src/components/Phone.tsx`: the in-game phone. It hosts the existing tab screens
  unchanged. `usePhone()` tells a screen it is inside the phone, so its links open
  phone apps instead of leaving the world.
- `src/world/`: the 3D code. Home uses `HomeScene`; World lab keeps the Phase 0
  proof of concept.
- `supabase/migrations/`: schema, row-level security, all game rules.
  `pg_cron` runs `sweep_sessions` every minute.

Session rules: one active session per user. Hidden random check-ins, polled
every 3 s with a 20 s window. Ending early forfeits the stake. Leaving the app
or missing a check-in refunds it and adds a strike; three strikes pause staked
sessions. Practice has no stake, winnings or strikes. The house cut (5%) comes
from forfeits only. Tunables are in the single-row `app_config` table.

## Home prototype

- `tools/assets/bake.mjs` holds the shared modelling and light-baking code.
- `tools/assets/make-home-glb.mjs` models the room, ray-traces day, moon and lamp
  light per vertex, and writes `home_room.glb`. Run it with `node` after any
  change to the room (about 2 minutes; `RAYS=48` for a quick preview).
- `src/world/core/homeLayout.ts` is shared by that script and the app: furniture
  footprints, tap targets, lamps. After moving anything, rebake and run
  `node --test tools/tests/pathfinding.test.mjs`.
- The bake drops faces that point away from the camera, so the camera must not
  rotate. `roomLook.ts` blends the baked light; real lights affect only the avatar.
- The avatar (`WorldAvatar.tsx`, `avatarModel.ts`) is a placeholder built in code.
- It presents state only: no new tables, RPCs, coins or dependencies.
- Long-press the greeting in a dev build for a performance readout. Measured in a
  desktop browser: 15 draw calls. Not yet measured on a phone. The room is about
  93k triangles, over the 80k blueprint budget.

Assumptions, not approved decisions: the room is
5 x 5 m with all furniture fixed; the equipped room sets only the wall colour; the
equipped outfit sets avatar colours and hat; night runs 17:00 to 07:00 local time;
idle motion is capped near 30 fps; all models are made in code.

## Town

The second version. The first (a round island) was rejected as art direction and is
preserved at `bc90a57`. Design intent is in `docs/WORLD.md`.

- `places.ts` registers every place. A new place needs a layout file, a model
  script and an entry there. `director.ts` is the transition state machine.
- `townLayout.ts` (districts, heights, stairs, obstacles, lamps, spots) is shared by the
  app and `tools/assets/make-town-glb.mjs`. After moving anything, rebake
  (`RAYS=112`, several minutes; `RAYS=16` for a preview) and run the tests.
- The ground steps up away from the camera, so streets stay visible. Ledges are covered
  by obstacles, so pathfinding knows nothing about height.
- `TownCamera.tsx` is a perspective camera that moves but never turns. The bake drops
  faces pointing away from it, with a margin.
- `townLook.ts` draws materials (brick, setts, slate and so on) in the shader, with no
  textures. The material id is in `_DAY.a` and must match `M` in the model script.
- The `north`, `west` and `trees` meshes thin out in front of the player. They use
  `discard`, which costs phones hidden-surface removal, so do not extend it lightly.
- Keep every mesh under 65,535 vertices. Split `current.g` groups if needed.
- Only one GL canvas may be mounted. The town unmounts its own on `/home` and `/world-lab`.
- Long-press the district name in a dev build for a performance readout. Desktop browser
  at 393x852: 21 draw calls, 194k triangles, 31 fps idle (capped), 60 fps walking. **Not measured on a phone**, and about
  twice the triangles of the first town.
- No building has an interior except Home: cards open the existing features. No audio,
  haptics or other people.

## Premium slice and Art lab (developer-only, not the live town)

Goal: prove outstanding quality in one small area, Lantern Square to Market Street. Not the whole town.

- `tools/blender/`: `kit.py` (materials and modelling), `slice_target.py` (pictures), `bake_slice.py` (one corner for
  the app, about 15 minutes), `rig_test.py` (42-bone test person with swappable garments), `retarget_test.py`
  (CC0 library clips on that rig; the downloads in `tools/blender/cc0/` are listed in `assets/world/LICENSES.md`). Commands and
  pipeline: `docs/VISUAL_TARGET.md` section 3. Blender 5.3 is in `%LOCALAPPDATA%\Programs\Blender-5.3`.
- `src/app/art-lab.tsx`, `ArtLabScene.tsx`, `src/world/assets/artLab.ts`: view both, with a readout. Reached from the "Art lab" button by the coins in the town, or from Profile,
  in development builds. Release builds leave the files out through `__DEV__`.
- Walls use tiling textures plus a baked light texture. Small parts use baked corner colours. Only
  built-in three.js materials, so a WebGPU renderer stays possible. Do not add custom shaders here.
- Brightness limits (`LIGHT`, `DETAIL`) and `TILE_SIZE` must match between `bake_slice.py` and the app.
- The test person is not the character design. No character or clothing batch before the owner
  approves the design in `docs/CHARACTER_BRIEF.md`.
- CC0 downloads: show source, size, licence and use, then wait for approval.

## Greybox of the next town

A design study, not used by the app. `tools/greybox/layout.mjs` is the plan as data,
`check.test.mjs` tests routes, slopes, headroom, views and camera room, and `build.mjs` writes
`docs/greybox/town.html`. It loads three.js r128 from a CDN, separate from the app's version.
The preview images in `docs/greybox/` are screenshots taken by hand. `elevated()` and `hiding()` in `layout.mjs` are the candidate camera.

## 3D implementation (Phase 0)

three.js + React Three Fiber 9 on `expo-gl`; the web preview uses the DOM canvas.

- Import Fiber only through `src/world/render/fiber` (native/web split).
- `metro.config.js` forces `three` to its ES module build. Keep it: the
  CommonJS entry calls `process.emitWarning` and crashes on iOS/Android.
- `renderScale` renders a smaller GL view scaled up, because `expo-gl` uses
  the device pixel ratio.
- `CameraRig` is mutated directly so gestures do not re-render the scene.
- The room is built in code; `test_plant.glb` is the only model. The walker is
  a placeholder with no pathfinding or collision.
- `QUALITY.maxFps` is defined but nothing enforces it.

Measured on the owner's iPhone (screenshot, 2026-12-02; model not recorded),
Medium, night, continuous: 60 fps, worst frame 21-22 ms, 252 draw calls,
109.1k triangles, 786x1704 px, 588 ms load. The blueprint budget is 100 draw
calls and 80k triangles, so it is over budget. Low, High, sustained heat or
battery, and Android have no recorded measurement.

## History

1. 2026-11-30: Expo + Supabase app with server-run sessions and pools.
2. 2026-12-01: prototype ported on-device, then the backend was reconnected.
   Permissions locked down, local/hosted switching and smoke test added.
3. 2026-12-01: Evergreen Library redesign with four tabs.
4. 2026-12-01: blueprint and Phase 0 World lab, then the `three` crash fix.
5. 2026-12-02: Home tab with a light-baked 3D room and walking avatar.

6. 2026-12-02: island town prototype, in-game phone and blue-hour palette.
7. 2026-12-02: owner rejected the island's art direction. Terraced town, app opens in the
   world without tabs, new palette (not yet approved).
8. 2026-12-02: owner found the terraced town better but well below target, and asked for
   pre-production first. Design documents, greybox and avatar proportion study written.
9. 2026-12-03: Blender installed. Elevated camera study, slice pictures, Art lab with a baked corner and rig test.

## Decisions

Settled in code: coins only (real money waits on legal review), server
authority, pools as rolling cohorts, Fraunces and Inter.
The owner asked for a world-first app without bottom tabs (W4). The palette in `tokens.ts`
(twilight, cream, gold, walnut, sage, dusty blue) is not approved (W2).

Not recorded as approved: everything in `docs/BLUEPRINT.md` section 12
(D1-D10) and the economy in 6.4. Treat them as proposals. README "Open
questions" are also still open.

## Visual references

The owner keeps a local `images/` folder: Study Stake screenshots, screenshots
of Focustown (another company's app), and isometric room, avatar and village
art. Use it for mood and interaction ideas only. Do not copy or ship another
product's art, branding or characters. It is untracked and includes a personal
email address, so do not commit it without asking.

## Known issues

- On 2026-12-02 the project was inside OneDrive. OneDrive puts reparse tags on
  files in `node_modules`, Node lists them as symlinks, and Metro fails with
  `EINVAL: invalid argument, readlink`. The same lockfile builds outside
  OneDrive. Keep the working copy outside any OneDrive folder.
- `.env.supabase-local` has a placeholder anon key. Sign-in and queries work locally, but
  Realtime answers 401 until the key from `npx supabase status` is used.
- Shop purchases cannot be tested in a browser: React Native `Alert` does nothing on web.
- Solo users cannot gain coins: winnings only come from other users' forfeits.
- Any backgrounding, including locking the phone, flags the session at once.
- `npx expo lint` reports 18 errors and 1 warning (React hooks rules and a
  display name) in `setup`, `RoomScene`, `ui`, `account` and the tabs layout.
- `account.tsx` ignores query errors, so a failed refresh can blank the wallet
  display until the next refresh.
- "Practice" and "90 min" wrap badly in the setup choices.
- The README is out of date on routes, test paths and visual polish.
- No password reset, account deletion or admin UI for appeals.
- The hosted project had 1-minute sessions enabled on 2026-12-02. Run
  `supabase/dev/disable_one_minute_sessions.sql` before launch, with approval.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
node --test tools/tests/pathfinding.test.mjs tools/tests/world.test.mjs
node --test tools/greybox/check.test.mjs
npm run test:permissions   # local Supabase
npm run test:db            # needs a Postgres
npm run test:e2e           # creates an account; refuses hosted by default
```

`npm run env:local` / `env:hosted` overwrite `.env`. Check which one is active
before testing.
