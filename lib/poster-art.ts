/*
 * The picture an event wears when its organizer hasn't added one: flat shapes
 * cut from Vera's arch, laid out like a printed poster. It's drawn from the
 * event's id, so the same event has the same one everywhere, on the web and
 * in the app (this file is kept identical in both).
 */

export type ArtTone = "green" | "pink" | "yellow" | "blue" | "cream" | "ink";

const INK = "#16150F";
/* Warmer than the page, so a shape at the edge doesn't look like a bite out of it. */
const PAPER = "#FBEFD5";
const GREEN = "#15C67C";
const PINK = "#F0B9C7";
const YELLOW = "#E6C56B";
const BLUE = "#8DC7EF";
const FOREST = "#0B3D2A";
const PLUM = "#5A2636";
const NAVY = "#12405C";
const RUST = "#C9573A";

/** The ground, then what's laid on it, strongest first. */
const PALETTES: Record<ArtTone, [string, ...string[]]> = {
  green: [GREEN, FOREST, PAPER, YELLOW],
  pink: [PINK, PLUM, RUST, PAPER],
  yellow: [YELLOW, INK, RUST, PAPER],
  blue: [BLUE, NAVY, PAPER, YELLOW],
  cream: ["#E9DFC8", INK, GREEN, RUST],
  ink: ["#26251C", GREEN, PAPER, PINK],
};

export const ART_WIDTH = 600;
export const ART_HEIGHT = 400;

export interface ArtShape {
  d: string;
  fill: string;
  transform: string;
}

/* Shapes on a 100 by 100 tile. "a" is the tile's colour for the shape, "b" a second one, "g" what's under it. */
type Part = [d: string, fill: "a" | "b" | "g"];

const circle = (radius: number, x = 50, y = 50) =>
  `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;
const arch = (inset: number) => `M${inset} 100V50A${50 - inset} ${50 - inset} 0 0 1 ${100 - inset} 50V100Z`;
const quarter = (radius: number) => `M0 0H${radius}A${radius} ${radius} 0 0 1 0 ${radius}Z`;

const TILES: Part[][] = [
  [[quarter(100), "a"]],
  [[quarter(100), "a"], [quarter(50), "b"]],
  [["M0 0H100A50 50 0 0 1 0 0Z", "a"], ["M0 50H100A50 50 0 0 1 0 50Z", "b"]],
  [[circle(50), "a"], [circle(20), "b"]],
  [[arch(0), "a"], [arch(26), "g"]],
  [["M0 0H50A50 50 0 0 1 100 50V100H50A50 50 0 0 1 0 50Z", "a"]],
  [["M0 0H100V20H0ZM0 40H100V60H0ZM0 80H100V100H0Z", "a"]],
  [["M0 0H100L0 100Z", "a"]],
  [["M0 100L50 50L100 100ZM0 50L50 0L100 50Z", "a"]],
];

/* The big one in the middle, which every crop keeps. */
const CENTRES: Part[][] = [
  /* Vera's own arch and chevron. */
  [[arch(0), "a"], [arch(17), "g"], ["M50 40L80 78L68 88L50 65L32 88L20 78Z", "a"]],
  [[arch(0), "a"], [arch(13), "b"], [arch(26), "a"], [arch(39), "g"]],
  [[circle(50), "a"], [circle(34), "g"], [circle(18), "b"]],
  [[quarter(100), "a"], [quarter(75), "g"], [quarter(50), "b"], [quarter(25), "g"]],
  [[circle(50), "a"], ["M0 50H100V100H0Z", "g"], ["M0 58H100V66H0ZM0 74H100V82H0ZM0 90H100V98H0Z", "b"]],
  [["M50 0A50 50 0 0 1 50 100Z", "a"], ["M50 0A50 50 0 0 0 50 100Z", "b"]],
  [[arch(0), "a"], [circle(24, 50, 50), "b"]],
  [[quarter(100), "a"], ["M100 100H0A100 100 0 0 1 100 0Z", "b"]],
];

/** A steady stream of picks for one event: the same id always gives the same ones. */
const picker = (seed: string) => {
  let state = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    state = Math.imul(state ^ seed.charCodeAt(index), 16777619);
  }
  return (below: number) => {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    state ^= state >>> 16;
    return (state >>> 0) % below;
  };
};

export interface PosterArt {
  ground: string;
  /** Everything around the big shape. */
  around: ArtShape[];
  centre: ArtShape[];
}

/* What to show of it: all of it, cut to whatever frame it's in, or the big
   shape alone, which is all that reads on a small tile. */
export const ART_FULL = `0 0 ${ART_WIDTH} ${ART_HEIGHT}`;
export const ART_CLOSE = "172 72 256 256";

const TILE = "M0 0H100V100H0Z";
/* A hair over a tile, so two of one colour side by side don't show a seam. */
const BLOCK = "M-0.4 -0.4H100.4V100.4H-0.4Z";

export const posterArt = (seed: string, tone: ArtTone): PosterArt => {
  const pick = picker(seed);
  const [ground, ...colours] = PALETTES[tone];
  /* Whole blocks of paper leave holes in the poster. */
  const blocks = colours.filter((colour) => colour !== PAPER);
  const around: ArtShape[] = [];
  const centre: ArtShape[] = [];

  const lay = (into: ArtShape[], parts: Part[], x: number, y: number, size: number, under: string, turn: number) => {
    const on = colours.filter((colour) => colour !== under);
    const a = on[pick(on.length)];
    const rest = on.filter((colour) => colour !== a);
    const b = rest[pick(rest.length)];
    const transform = `translate(${x} ${y}) scale(${size / 100}) rotate(${turn} 50 50)`;
    if (under !== ground) into.push({ d: TILE, fill: under, transform });
    parts.forEach(([d, fill]) => into.push({ d, fill: fill === "a" ? a : fill === "b" ? b : under, transform }));
  };

  /* Three kinds of tile to a poster, so its parts belong together. */
  const kinds = [pick(TILES.length), pick(TILES.length), pick(TILES.length)].map((kind) => TILES[kind]);
  const turn = pick(4) * 90;

  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 6; x += 1) {
      if (x >= 2 && x <= 3 && y >= 1 && y <= 2) continue;
      const chance = pick(100);
      /* Under half are left as plain ground: the shapes need the room. */
      if (chance < 42) continue;
      if (chance < 54) {
        around.push({ d: BLOCK, fill: blocks[pick(blocks.length)], transform: `translate(${x * 100} ${y * 100})` });
        continue;
      }
      const under = pick(100) < 24 ? blocks[pick(blocks.length)] : ground;
      lay(around, kinds[pick(kinds.length)], x * 100, y * 100, 100, under, (turn + pick(2) * 180) % 360);
    }
  }
  lay(centre, CENTRES[pick(CENTRES.length)], 200, 100, 200, ground, 0);
  return { ground, around, centre };
};
