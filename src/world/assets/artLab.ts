// Files for the developer-only Art lab. The `__DEV__` test is resolved at build time, so
// release builds do not include them.
/* eslint-disable @typescript-eslint/no-require-imports -- Metro asset imports */
type Source = number | string;

/** Size in metres of one repeat of each kind of texture. Same numbers as TILES in bake_slice.py. */
export const TILE_SIZE: Record<'brick' | 'stone' | 'plaster' | 'cobble' | 'slate', [number, number]> = {
  brick: [1, 1],
  stone: [2.1, 2.1],
  plaster: [2, 2],
  cobble: [2, 2],
  slate: [1.82, 2.04],
};

interface Files {
  corner: Source;
  person: Source;
  /** The same person with CC0 Quaternius clips retargeted by tools/blender/retarget_test.py. */
  library: Source;
  light: Record<'golden' | 'night', Source>;
  tiles: Record<string, Source>;
}

const NONE: Files = { corner: 0, person: 0, library: 0, light: { golden: 0, night: 0 }, tiles: {} };

export const ART_LAB: Files = __DEV__
  ? {
      corner: require('../../../assets/world/models/slice_test.glb'),
      person: require('../../../assets/world/models/rig_test.glb'),
      library: require('../../../assets/world/models/rig_ual_test.glb'),
      light: {
        golden: require('../../../assets/world/textures/slice/light_golden.jpg'),
        night: require('../../../assets/world/textures/slice/light_night.jpg'),
      },
      tiles: {
        tile_brick_1: require('../../../assets/world/textures/slice/tile_brick_1.jpg'),
        tile_brick_2: require('../../../assets/world/textures/slice/tile_brick_2.jpg'),
        tile_cobble_1: require('../../../assets/world/textures/slice/tile_cobble_1.jpg'),
        tile_plaster_1: require('../../../assets/world/textures/slice/tile_plaster_1.jpg'),
        tile_plaster_2: require('../../../assets/world/textures/slice/tile_plaster_2.jpg'),
        tile_plaster_3: require('../../../assets/world/textures/slice/tile_plaster_3.jpg'),
        tile_slate_1: require('../../../assets/world/textures/slice/tile_slate_1.jpg'),
        tile_slate_2: require('../../../assets/world/textures/slice/tile_slate_2.jpg'),
        tile_stone_1: require('../../../assets/world/textures/slice/tile_stone_1.jpg'),
        tile_stone_2: require('../../../assets/world/textures/slice/tile_stone_2.jpg'),
        tile_stone_3: require('../../../assets/world/textures/slice/tile_stone_3.jpg'),
      },
    }
  : NONE;
