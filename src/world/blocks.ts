// Block palette. Colours are tuned for the soft isometric diorama look:
// bright flat tops, warmer/darker sides, near-black undersides.

export const enum B {
  Air = 0,
  Grass,
  Dirt,
  Stone,
  Sand,
  Water,
  Plank,
  Log,
  Leaves,
  Brick,
  Plaster,
  Roof,
  Window,
  Cobble,
  Autumn,
  Path,
  Bedrock,
  Count,
}

export interface BlockDef {
  name: string;
  top: number;
  side: number;
  bottom: number;
  /** Colour jitter amount per block (0..1). Gives the subtle checker look. */
  jitter: number;
  solid: boolean;
  placeable: boolean;
  breakable: boolean;
}

const def = (
  name: string,
  top: number,
  side = top,
  bottom = side,
  jitter = 0.035,
  extra: Partial<BlockDef> = {},
): BlockDef => ({ name, top, side, bottom, jitter, solid: true, placeable: true, breakable: true, ...extra });

export const BLOCKS: BlockDef[] = [];
BLOCKS[B.Air] = def('Air', 0, 0, 0, 0, { solid: false, placeable: false, breakable: false });
BLOCKS[B.Grass] = def('Grass', 0x7fcf5c, 0xa47652, 0x7a5539, 0.045);
BLOCKS[B.Dirt] = def('Dirt', 0xa47652, 0x9a6c49, 0x7a5539);
BLOCKS[B.Stone] = def('Stone', 0x9aa1a8, 0x8b9299, 0x6f757b);
BLOCKS[B.Sand] = def('Sand', 0xeed9a2, 0xdcc48c, 0xc4ad78, 0.03);
BLOCKS[B.Water] = def('Water', 0x4fb0ea, 0x3d9bd6, 0x3d9bd6, 0.02, { solid: false, placeable: false, breakable: false });
BLOCKS[B.Plank] = def('Plank', 0xc99a62, 0xb98a55, 0xa47a4a);
BLOCKS[B.Log] = def('Log', 0xb08458, 0x8a5f3c, 0x8a5f3c);
BLOCKS[B.Leaves] = def('Leaves', 0x5dbb4f, 0x4ea443, 0x3f8c37, 0.05);
BLOCKS[B.Brick] = def('Brick', 0xd9614c, 0xc8503d, 0xa94332);
BLOCKS[B.Plaster] = def('Plaster', 0xf6f1e7, 0xebe4d6, 0xd3cbbb, 0.02);
BLOCKS[B.Roof] = def('Roof', 0xe0533f, 0xc94634, 0xa63a2b);
BLOCKS[B.Window] = def('Window', 0x9fdcf5, 0x86c9e8, 0x6fb3d4, 0.01);
BLOCKS[B.Cobble] = def('Cobble', 0xc9c4b8, 0xb5b0a4, 0x9b968b);
BLOCKS[B.Autumn] = def('Autumn', 0xf2a03a, 0xe08a2a, 0xc97722, 0.05);
BLOCKS[B.Path] = def('Path', 0xe3cf9c, 0xc9a978, 0xa47652, 0.03);
BLOCKS[B.Bedrock] = def('Bedrock', 0x6b4a33, 0x6b4a33, 0x3b2a20, 0.03, { placeable: false, breakable: false });

/** Blocks the player can choose in the hotbar, in display order. */
export const HOTBAR: B[] = [B.Grass, B.Dirt, B.Stone, B.Sand, B.Plank, B.Brick, B.Plaster, B.Roof, B.Window, B.Leaves, B.Autumn, B.Cobble];

export const isSolid = (id: number) => id !== B.Air && BLOCKS[id].solid;
export const isOpaque = isSolid;
