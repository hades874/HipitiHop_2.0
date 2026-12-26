// Every number that affects how the game feels lives here.
// Distances are in game units (the screen is 1280 x 720), times in seconds, y grows downwards.

export const VIEW = { w: 1280, h: 720 };
export const FLOOR = 670;
export const CEILING = 36;
export const STEP = 1 / 120;

export const PLAYER = {
  x: 80,
  w: 63.25,
  h: 79.75,
  gravity: 1500,
  hop: 520, // upward speed set by each hop: about 90 units high
  maxFall: 900,
  /** Hitbox margins inside the sprite. */
  inset: { left: 12, right: 10, top: 10, bottom: 6 },
};

/** The lab starts slowly and keeps getting faster, evenly, for the whole ramp. Each win over the boss adds a bit more. */
export const SPEED = { start: 260, max: 700, rampTime: 160, perWin: 30, wins: 2 };

export const COURSE = {
  firstPatternX: 1000,
  /** Free travel time between patterns, from the start of a run to full speed. */
  breather: { start: 1.6, end: 1 },
  /** Height of the opening Freddy must pass through, likewise. */
  opening: { start: 230, end: 180 },
};

export const SIZE = {
  apple: { w: 30.25, h: 33 },
  appleGap: 36,
  pinUp: { w: 192.5, h: 41.25 },
  pinDown: { w: 192.5, h: 41.25 },
  pinS: { w: 192.5, h: 68.75 },
  evil: { w: 93.6, h: 165.6 },
  helper: { w: 70, h: 108 },
};

export const CRASH_PAUSE = 0.9; // seconds between the crash and the game-over screen

/** The Good Scientist, who hands over the dragon flask. Times count only while Freddy has no dragon. */
export const HELPER = { first: 16, every: 35, afterBoss: 15 }; // he takes about 4 s to scroll into reach

export const DRAGON = {
  x: 345, // where the neck sits; Freddy slides here from PLAYER.x
  slide: 0.9,
  rise: 1900, // acceleration while hopping is held
  sink: 1700,
  maxSpeed: 430,
  top: CEILING + 48, // highest and lowest height of the head's middle
  bottom: FLOOR - 40,
  /** Only the head can be hit. Measured from x and the middle of the head. */
  head: { x: -55, y: -32, w: 130, h: 64 },
  /** Regular bursts, plus one whenever an evil scientist comes within `notice` of the flame's tip. */
  fire: { every: 1.8, length: 0.6, x: 75, w: 165, h: 76, notice: 60 },
  /** How much more often evil scientists come while Freddy has the dragon. The first is certain. */
  evil: 2.5,
  /** Seconds without harm after getting on and after losing the dragon. */
  safe: 1.5,
};

export const SLIME = {
  first: 22, // seconds into a run
  severalFrom: 55, // from here on, up to three in a row
  stagger: 0.7, // between slimes in a row
  extraSpeed: 150, // faster than the lab scrolls
  gravity: 1300,
  heights: { low: 130, high: 470 }, // how high one bounces
  x: VIEW.w + 50, // where it appears
  r: 38, // from its middle to the floor
  hit: 50, // size of the part that hurts, smaller than what is drawn
};

/** Dr. Rotten, the boss. */
export const BOSS = {
  first: 90, // seconds into a run
  every: 75, // after a fight ends
  hits: 3, // red flasks needed to beat him
  attacks: 8, // after this many he leaves with the apples
  x: 940, // top left corner of his machine, clear of the right edge
  y: 206,
  enter: 2,
  broken: 3, // the machine shakes, then falls out of view
  escape: 1.5,
  // Each attack grows with every hit he has taken and every time he was beaten before
  slimes: { least: 3, most: 6 },
  gates: { least: 2, most: 5 },
  cannon: { x: 940, y: 353 },
  slimeStagger: 0.55,
  flask: { w: 44, h: 52, top: 230, bottom: 500, sway: 60, swayTime: 1.5 }, // incoming red flask, the heights it can come at, and how it bobs
  throwTime: 0.55,
  target: { x: 1000, y: 336 }, // where a thrown flask lands
  apples: 40, // spilled when he is beaten
};
