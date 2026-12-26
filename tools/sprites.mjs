// Pixel grids recovered from the 1.0 screenshots (one character = one original pixel).
// FROM SCREENSHOT: Freddy A and B, both scientists, apple. NEW: the legs of f3/f4 (mirrored) and the net's bag.

export const freddyHead = [
  '.###...######...####...',
  '#ROO#.#gggggg#.#gggg#..',
  '#RRRP################..',
  '.##P#PROOORORRRROROOO#.',
  '#RP####PPPRPRRRRPRPP##.',
  '#OR#PPRRRRRRRRRRRRRRR#.',
  '#OR###################.',
  '#O##GGGGDWWWWDGDWWWWDG#',
  '.##GggggGDDDDGgGDDDDGg#',
  '..#ggggggggggggggggggg#',
  '..#gggggDDDDDDDDDDDDgg#',
  '..#ggggGggggggggggggGg#',
  '..#gggggggggGGGGGggggg#',
  '...#GgggggggggggggggG#.',
];
const strideBody = [
  '....#GGgggggggggggGG#..',
  '.....##ggggggggggg##...',
  '......#gggBBBBBBBg#....',
  '.....#gggBBBBBBBBBg#...',
  '....#ggggBBBBBBBBBg##..',
  '...#GggggBBBBBBBBBg#G#.',
  '...#GgG#gBBBBBBBBBg#G#.',
  '...#GG#gggBBBBBBBggg##.',
  '....##Gggg#######ggg#..',
  '.....#Gggg#....#GggG#..',
  '.....#Ggg#.....#GGG#...',
  '.....#GgG#......###....',
  '.....#GG#..............',
  '......##...............',
];
const passBody = [
  '....#gggggggggggggGG#..',
  '....#GggG#gggggggg##...',
  '.....#gggg#BBBBBBgg#...',
  '.....#GGGG#BBBBBBBg#...',
  '.....#D###BBBBBBBBg#...',
  '....#GgggBBBBBBBBBgg#..',
  '....#GggggBBBBBBBgggg#.',
  '...#GgggG########Gggg#.',
  '...#GGGG#........#GGG#.',
  '....####..........###..',
];
const blank = '.'.repeat(23);
const mirror = (rows) =>
  rows.map((r) => [...r].map((_, c) => r[24 - c] ?? '.').join(''));

export const freddyPalette = {
  '#': '#1f1c30', R: '#cf3048', O: '#e84a48', P: '#9a1850', g: '#74a21c',
  G: '#268a10', D: '#04622c', B: '#a4d040', W: '#ffffff',
};
const lift = [blank, blank, blank];
export const freddy = {
  f1: [...freddyHead, ...strideBody, blank],
  f2: [...lift, ...freddyHead, ...passBody, blank, blank],
  f3: [...freddyHead, ...mirror(strideBody), blank],
  f4: [...lift, ...freddyHead, ...mirror(passBody), blank, blank],
};

export const applePalette = {
  '#': '#1a1226', R: '#ee4428', r: '#a84458', y: '#f8b878', G: '#28c020', g: '#c0f080',
};
export const apple = [
  '.....####..',
  '....#gGG#..',
  '...#Gg##...',
  '..##r####..',
  '.#RrrrrRR#.',
  '#RRyRRRRRR#',
  '#RyyyRRRRR#',
  '#RRyRRRRRr#',
  '#RRRRRRRRr#',
  '#RRRRRRRrr#',
  '.#RR#RRrr#.',
  '..##.####..',
];

export const evilPalette = {
  '#': '#281c28', H: '#dfe0e8', h: '#a3a7c4', m: '#697099', S: '#ffc4a2', s: '#ffb070',
  O: '#ff8a30', R: '#e64434', b: '#b05028', N: '#2a3450', k: '#dfe8e4',
  r: '#ff4a38', w: '#ffffff', n: '#8d7b76', u: '#b9aba6',
};
const evilBody = [
  '...........##...',
  '....#######HH#..',
  '...#HhhHHHHHH#..',
  '..#HHHHhHHHhh#..',
  '.#HHHHHHSHhhh#..',
  '.#HHHHHSSSSSS#..',
  '.#HHHHSSSSSSS#..',
  '.#HHHHSSSSSSS#..',
  '.#HHHHS###s###..',
  '.#SS###OOk#Ok#..',
  '.#SSkS#OOO#OO#..',
  '.#SSSSS###S####.',
  '..##SsssSSHRRHs#',
  '....##sssSHHHHs#',
  '...#HH#bbb#####.',
  '...#HHhHssm#....',
  '..#HHHHhNNh#....',
  '..#HHHHHNhN#....',
  '.#HHHNNHHNhh#...',
  '.#HHHHHHNhNh#...',
  '#SSShHHHNHNms#..',
  '#SSShHHHhhNms#..',
  '#SSShHHHHHhms#..',
  '.###hhhhmhhh#...',
  '...#hhhhmhhh#...',
  '..#hhmmmm#mmm#..',
  '..#hmmmmhm#mhm#.',
  '...############.',
];
// He faces left, towards Freddy, holding the net upright as in the gameplay screenshot.
function evilWithNet() {
  const W = 26, top = 18, H = top + evilBody.length;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  evilBody.forEach((r, y) => [...r].reverse().forEach((c, x) => (g[y + top][x] = c)));
  // bag: a tapering mesh trailing behind the hoop
  for (let y = 2; y < 17; y++) {
    const reach = Math.round(12 * Math.sqrt(Math.max(0, 1 - ((y - 9) / 8) ** 2)));
    for (let x = 10; x <= 10 + reach; x++) {
      const edge = x === 10 + reach;
      if (edge || (x + y) % 4 === 0 || (x - y + 40) % 4 === 0) g[y][x] = edge ? 'n' : 'u';
    }
  }
  // hoop, seen nearly edge-on
  for (let y = 0; y < 19; y++) {
    const half = y === 0 || y === 18 ? 0 : y < 3 || y > 15 ? 1 : 2;
    for (let x = 9 - half; x <= 9 + half; x++) g[y][x] = Math.abs(x - 9) === half ? 'r' : 'w';
  }
  // pole, from hoop to hand
  for (let y = 18; y <= 41; y++) g[y][Math.round(9 - ((y - 18) / 23) * 6)] = 'r';
  return g.map((r) => r.join(''));
}
export const evil = evilWithNet();

export const goodPalette = {
  '#': '#5a5856', d: '#706e6a', a: '#b4b2b0', A: '#908e8c', W: '#f6f4f6', l: '#dcdad8',
  S: '#facda6', s: '#fab47c', o: '#ec9a5a', b: '#aa4e24', K: '#000000', X: '#15131a',
};
const goodBody = [
  '......####.###.###....',
  '...####aaa#aaa##aaa#..',
  '..#aaaa#aaa#aaa#aaa##.',
  '..##aaa#aaa#aaa#aa#aa#',
  '.#aa#aaaaaaaaaaaaaaaa#',
  '#aaaaaAAAAAAaaAAAAAaa#',
  '#aaaaa######AA######a#',
  '#a#aa#oooooo##ooooob#.',
  '.#aa#oSSSSSSSSSSSSSb..',
  '.#aa#oSS###SSSS###Sb..',
  '.#aa#oSSSSSSSSSSSSSb..',
  '.####oSSKKSSSSSSKKSb..',
  '.booooSSKKSSSSSSKKSob.',
  '.bobooSssssssssssssob.',
  '.booooSSSS###A##SSSob.',
  '.bbbooSS##WWW#WW##Sb..',
  '..boooSS#aW##S#Wa#Sb..',
  '..bbooSSS##SSSS##Sb...',
  '...booSSSSSSSSSSSSb...',
  '....booSSSSSSSSSSb....',
  '.....bboooooooobb.....',
  '.......bbbbbbbb.......',
  '.....dddooSSSSSdd.....',
  '...ddldWdaaaaadWWdd...',
  '..dllddWWdaaaddWWWWd..',
  '..dlldWddWdadWWWWWWd..',
  '.dllldWWWWWdWWWWWWWWd.',
  '.dllldWWWWdWWWWWWdWWd.',
  'dlllddlWWWdWWWWWWdlWWd',
  'dlllddlWWWdWdWWWWdlWWd',
  'dlllddlWWWdWWWWWWdlWWd',
  'dlllddlWWWdWWWWWWdlWWd',
  'dlllddlWWWdWWWWWWdlWWd',
  'dlllddlWWWdWdWWWWdlWWd',
  'dlllddlWWWdWWWWWWdlWWd',
  'ddddddlWWWdWWWWWWddddd',
  'booSSblWWWdWWWWWWd....',
  'booSSblWWWdWdWWWWd....',
  '.booSblWWWdWWWWWWd....',
  '..bbbdlWWWdWWWWWWd....',
  '....dllWWWdWWWWWWd....',
  '....dllWWWdWdWWWWd....',
  '....dllWWWdWWWWWld....',
  '....dlllWWdlWWWlld....',
  '....dddddddddddddd....',
  '....dlllld..dlllld....',
  '....dlllad..dlllad....',
  '....dlllad..dlllad....',
  '....dlllad..dlllad....',
  '....dadddd..dadddd....',
  '....ddaaaad.ddaaaad...',
  '....daaaaad.daaaaad...',
  '....ddddddd.ddddddd...',
];
// The in-game sprite is mirrored and has a heavy black outline.
function outlined(rows, ch) {
  const w = rows[0].length + 2, h = rows.length + 1; // no outline below the feet
  const at = (x, y) => rows[y - 1]?.[x - 1] ?? '.';
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
    if (at(x, y) !== '.') return at(x, y);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (at(x + i, y + j) !== '.') return ch;
    return '.';
  }).join(''));
}
export const good = outlined(goodBody.map((r) => [...r].reverse().join('')), 'X');

// Spike barriers, redrawn as pixel art to match the characters. One spike is 7 pixels wide.
export const pinPalette = {
  '#': '#281c28', W: '#ffffff', l: '#d3d6e0', a: '#9a9db4', T: '#a09a9c', M: '#767170', B: '#544e54',
};
const spike = [
  '...#...',
  '...#...',
  '..#W#..',
  '..#W#..',
  '..#W#..',
  '.#Wla#.',
  '.#Wla#.',
  '.#Wla#.',
  '#WWlaa#',
  '#WWlaa#',
];
const bar = ['#######', 'TTTTTTT', 'MMW#MMM', 'BBBBBBB', '#######'];
const SPIKES = 10;
function barrier(up, down) {
  const rows = [...(up ? spike : []), ...bar, ...(down ? [...spike].reverse() : [])].map((r) => r.repeat(SPIKES));
  const from = up ? spike.length : 0; // close the two ends of the bar
  return rows.map((r, y) => (y >= from && y < from + bar.length ? `#${r.slice(1, -1)}#` : r));
}
export const pins = { pinUp: barrier(true, false), pinDown: barrier(false, true), pinS: barrier(true, true) };

for (const [name, rows] of Object.entries({ ...freddy, ...pins, apple, evilBody, evil, good, goodBody })) {
  const bad = rows.findIndex((r) => r.length !== rows[0].length);
  if (bad >= 0) throw new Error(`${name} row ${bad} is ${rows[bad].length} wide, expected ${rows[0].length}`);
}
