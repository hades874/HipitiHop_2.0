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

export const SPEED = { start: 260, max: 620, rampTime: 120 };

export const COURSE = {
  firstPatternX: 1000,
  /** Free travel time between patterns, from the start of a run to full speed. */
  breather: { start: 1.6, end: 1.2 },
  /** Height of the opening Freddy must pass through, likewise. */
  opening: { start: 230, end: 190 },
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
export const HELPER = { first: 16, every: 35 }; // he takes about 4 s to scroll into reach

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
  fire: { every: 1.8, length: 0.6, x: 75, w: 165, h: 76 },
  /** Seconds without harm after getting on and after losing the dragon. */
  safe: 1.5,
};

export const MISSILE = {
  first: 27, // seconds into a run
  severalFrom: 80, // from here on, up to three in a row
  track: 1.2, // the sign follows Freddy
  lock: 0.5, // the sign flashes and stays put
  stagger: 0.8, // between missiles in a row
  extraSpeed: 430, // faster than the lab scrolls
  x: VIEW.w + 50, // where the nose starts
  w: 85, // body without the flame
  hit: { x: 4, y: -17, w: 76, h: 34 },
};
