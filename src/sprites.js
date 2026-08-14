// Every sprite is a list of equal-length strings; each character is a key into
// a palette, and `.` means transparent. Nothing is loaded from disk, so there
// are no third-party assets involved: the art is original and drawn by code.

export const SPRITE_WIDTH = 16;
export const SPRITE_HEIGHT = 20;

// --- Hero: an original moustachioed plumber, a nod to the platformer genre ---

export const HERO_PALETTE = {
  C: '#e23b2e', // cap
  S: '#f6bd94', // skin
  M: '#5a2c14', // hair and moustache
  E: '#241209', // eye
  B: '#e23b2e', // shirt
  O: '#2f5fd0', // overalls
  G: '#fbfbfb', // gloves
  H: '#4a2410', // boots
  W: '#f7d34a', // button
};

// Rows 0..15: head and torso. The legs are swapped per animation frame.
export const HERO_BODY = [
  '......CCCCC.....',
  '....CCCCCCCCCC..',
  '...CCCCCCCCCCCC.',
  '...MMMSSSSSSS...',
  '..MMSSSSEESSSS..',
  '..MMSSSSEESSSS..',
  '..MMSSSSSSSSSS..',
  '..MMMSSSSSSSS...',
  '....SMMMMMMS....',
  '.....SSSSSS.....',
  '...BBBBBBBBB....',
  '..BBBOOOOOBBB...',
  '.GGBBOOWOOBBGG..',
  '.GGBBOOOOOBBGG..',
  '..BBOOOOOOOBB...',
  '....OOOOOOO.....',
];

export const HERO_LEGS = {
  stand: [
    '....OOO.OOO.....',
    '....OOO.OOO.....',
    '...HHHH.HHHH....',
    '..HHHHH.HHHHH...',
  ],
  strideA: [
    '...OOO...OOO....',
    '..OOO.....OOO...',
    '.HHHH.....HHHH..',
    '.HHHH.....HHHH..',
  ],
  strideB: [
    '....OOO..OOO....',
    '....OOO...OOO...',
    '...HHHH...HHHH..',
    '...HHHH...HHHH..',
  ],
  jump: [
    '...OOOO.OOOO....',
    '..HHHH...HHHH...',
    '..HHHH...HHHH...',
    '................',
  ],
};

// Contact / passing / contact / passing, with a one pixel bob on the passing
// frames so the walk reads as a walk and not as a slide.
export const WALK_CYCLE = ['strideA', 'stand', 'strideB', 'stand'];
export const WALK_BOB = [0, -1, 0, -1];

// --- Rolling suitcase, dragged behind the hero --------------------------------

export const SUITCASE_PALETTE = {
  H: '#c9ccd6', // telescopic handle
  L: '#c9702c', // leather
  D: '#8a4718', // strap
  W: '#2a2a30', // wheels
};

export const SUITCASE = [
  '...HH...',
  '...HH...',
  '...HH...',
  'LLLLLLLL',
  'LLLLLLLL',
  'LLDDDDLL',
  'LLLLLLLL',
  'LLLLLLLL',
  '.WW..WW.',
  '.WW..WW.',
];

// --- NPCs: one body, several heads, one palette per style --------------------

// Rows 3..19. Faces left, towards the hero walking in from the left.
export const NPC_BODY = [
  '....SSSSSSS.....',
  '....SSEESSS.....',
  '....SSEESSS.....',
  '....SSSSSSS.....',
  '.....SSSSS......',
  '......SS........',
  '....2222222.....',
  '...222222222....',
  '..S22222222S....',
  '..S22222222S....',
  '...222222222....',
  '....2222222.....',
  '....3333333.....',
  '....333.333.....',
  '....333.333.....',
  '...KKKK.KKKK....',
  '...KKKK.KKKK....',
];

// Same head rows, fuller build from the shoulders down: narrow at the
// shoulders, widest at the waist, tapering back in at the hips.
export const NPC_BODY_ROUND = [
  '....SSSSSSS.....',
  '....SSEESSS.....',
  '....SSEESSS.....',
  '....SSSSSSS.....',
  '.....SSSSS......',
  '......SS........',
  '....2222222.....',
  '...222222222....',
  '..22222222222...',
  '.S22222222222S..',
  '.S22222222222S..',
  '..22222222222...',
  '...333333333....',
  '...3333.3333....',
  '...3333.3333....',
  '..KKKK...KKKK...',
  '..KKKK...KKKK...',
];

// Rows 0..2, stacked on top of NPC_BODY.
export const NPC_HEADS = {
  plain: [
    '.....11111......',
    '....1111111.....',
    '....1SSSSS1.....',
  ],
  cap: [
    '....11111.......',
    '..111111111.....',
    '..111SSSSS1.....',
  ],
  bun: [
    '.........11.....',
    '....11111111....',
    '....1SSSSS1.....',
  ],
  hood: [
    '....11111.......',
    '...1111111......',
    '...11SSSSS1.....',
  ],
  bald: [
    '................',
    '.....SSSSS......',
    '....1SSSSS1.....',
  ],
  loose: [
    '...1111111......',
    '..111111111.....',
    '..111SSSSS11....',
  ],
};

// Hair that hangs past the three head rows, drawn over the body at its own
// offset. Keeps the heads a fixed size while still allowing long hairstyles.
export const NPC_HAIR = {
  ponytail: {
    x: 10,
    y: 1,
    rows: [
      '.11..',
      '.111.',
      '.111.',
      '..11.',
      '..111',
      '..111',
      '..11.',
      '..11.',
      '...1.',
    ],
  },
  loose: {
    x: 2,
    y: 3,
    rows: [
      '.1.......11.',
      '.1.......11.',
      '.1.......11.',
      '.1.......11.',
      '.1.......11.',
      '.11.....111.',
      '..1.....11..',
    ],
  },
};

export const DEFAULT_NPC_STYLE = 'plain';

// 1 = hair or headwear, 2 = top, 3 = trousers, S = skin, E = eye, K = shoes.
export const NPC_STYLES = {
  tie: {
    head: 'plain',
    accessory: 'tie',
    palette: { 1: '#3a3a44', 2: '#f2f2f4', 3: '#2b2b33', S: '#f6bd94', E: '#241209', K: '#20202a' },
  },
  hoodie: {
    head: 'hood',
    accessory: 'headphones',
    palette: { 1: '#5b4bd0', 2: '#6b5bdc', 3: '#33384a', S: '#e8a878', E: '#241209', K: '#2a2a34' },
  },
  bun: {
    head: 'bun',
    palette: { 1: '#8a4b22', 2: '#e0608e', 3: '#2f3550', S: '#f8c9a4', E: '#241209', K: '#2a2a34' },
  },
  cap: {
    head: 'cap',
    palette: { 1: '#2fa84f', 2: '#f7d34a', 3: '#3a4a6a', S: '#c98a5e', E: '#241209', K: '#2a2a34' },
  },
  bald: {
    head: 'bald',
    palette: { 1: '#9a9aa4', 2: '#4aa0b0', 3: '#3f3f4c', S: '#f0b487', E: '#241209', K: '#2a2a34' },
  },
  plain: {
    head: 'plain',
    palette: { 1: '#6b4423', 2: '#d4713a', 3: '#3a4258', S: '#f6bd94', E: '#241209', K: '#2a2a34' },
  },
  ponytail_blonde: {
    head: 'plain',
    hair: 'ponytail',
    palette: { 1: '#e8c65a', 2: '#52b788', 3: '#3a4258', S: '#f8c9a4', E: '#241209', K: '#2a2a34' },
  },
  ponytail_dark: {
    head: 'plain',
    hair: 'ponytail',
    palette: { 1: '#4a3226', 2: '#3d6fd4', 3: '#2f3550', S: '#e8a878', E: '#241209', K: '#2a2a34' },
  },
  loose_blonde: {
    head: 'loose',
    hair: 'loose',
    body: 'round',
    palette: { 1: '#f0d070', 2: '#a05ecf', 3: '#4a3f5c', S: '#f6bd94', E: '#241209', K: '#2a2a34' },
  },
};

// --- Scenery ------------------------------------------------------------------

export const CLOUD_PALETTE = { W: '#ffffff', S: '#d8ecff' };

export const CLOUD = [
  '.....WWWW.......',
  '..WWWWWWWWWW....',
  '.WWWWWWWWWWWWW..',
  'WWWWWWWWWWWWWWW.',
  '.SSSSSSSSSSSSS..',
];

export const PALM_PALETTE = { G: '#2f9c58', T: '#8a5a2b', C: '#6b3f18' };

export const PALM = [
  '..GG.....GG..',
  '.GGGG...GGGG.',
  'GGGGGGGGGGGGG',
  '.GGGGGTGGGGG.',
  '...GG.T.GG...',
  '......T......',
  '......TT.....',
  '......TT.....',
  '.....TT......',
  '.....TT......',
  '......T......',
  '......TT.....',
  '......TT.....',
  '.....TT......',
  '.....TT......',
  '......T......',
  '......TT.....',
  '.....CCC.....',
];

// --- Drawing ------------------------------------------------------------------

// Draws at 1 canvas unit per sprite pixel; the canvas itself is scaled up by CSS.
export function drawSprite(ctx, rows, palette, x, y) {
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row];
    for (let col = 0; col < line.length; col++) {
      const color = palette[line[col]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + col, y + row, 1, 1);
    }
  }
}

export function drawHero(ctx, x, y, pose) {
  drawSprite(ctx, HERO_BODY, HERO_PALETTE, x, y);
  drawSprite(ctx, HERO_LEGS[pose] || HERO_LEGS.stand, HERO_PALETTE, x, y + HERO_BODY.length);
}

export function drawSuitcase(ctx, heroX, heroY) {
  const x = heroX - 12;
  const y = heroY + SPRITE_HEIGHT - SUITCASE.length;
  drawSprite(ctx, SUITCASE, SUITCASE_PALETTE, x, y);
  // Telescopic handle reaching the hero's glove.
  ctx.fillStyle = SUITCASE_PALETTE.H;
  ctx.fillRect(x + 3, y + 1, 11, 1);
}

const NPC_BODIES = { standard: NPC_BODY, round: NPC_BODY_ROUND };

export function drawNpc(ctx, x, y, styleName) {
  const style = NPC_STYLES[styleName] || NPC_STYLES[DEFAULT_NPC_STYLE];
  const head = NPC_HEADS[style.head];

  drawSprite(ctx, head, style.palette, x, y);
  drawSprite(ctx, NPC_BODIES[style.body] || NPC_BODY, style.palette, x, y + head.length);

  if (style.hair) {
    const hair = NPC_HAIR[style.hair];
    drawSprite(ctx, hair.rows, style.palette, x + hair.x, y + hair.y);
  }

  if (style.accessory === 'tie') {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(x + 7, y + 9, 2, 1);
    ctx.fillRect(x + 7, y + 10, 2, 5);
  }

  if (style.accessory === 'headphones') {
    ctx.fillStyle = '#1f1f26';
    ctx.fillRect(x + 4, y + 1, 8, 1);
    ctx.fillRect(x + 3, y + 3, 2, 3);
    ctx.fillRect(x + 11, y + 3, 2, 3);
  }
}
