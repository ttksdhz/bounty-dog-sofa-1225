// generate.js — pure Node (no dependencies, no network).
// Draws a flat-color illustration of a golden retriever sitting proudly
// amidst exploded sofa cushion fluff, and writes a deterministic
// 1024x1024 PNG. Seeded RNG only: repeated runs are byte-identical.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 4);
for (let i = 3; i < img.length; i += 4) img[i] = 255;

// ---- seeded RNG (mulberry32) ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261225);

// ---- color helpers ----
const C = {
  wall: [248, 233, 206],
  wallBand: [242, 222, 188],
  floor: [201, 138, 75],
  floorLine: [176, 112, 54],
  rug: [224, 112, 58],
  rugInner: [238, 150, 92],
  sofa: [47, 125, 123],
  sofaDark: [35, 98, 96],
  sofaLight: [58, 144, 140],
  sofaOutline: [28, 80, 78],
  cushionTear: [30, 84, 82],
  gold: [233, 169, 75],
  goldDark: [201, 130, 46],
  goldDeep: [176, 106, 32],
  cream: [247, 231, 200],
  creamDark: [232, 210, 170],
  ear: [209, 138, 46],
  nose: [51, 36, 28],
  eyeDark: [46, 30, 22],
  white: [255, 255, 255],
  fluffShade: [226, 218, 205],
  fluffLine: [205, 193, 176],
  blush: [244, 164, 150],
  frame: [146, 96, 58],
  picture: [134, 178, 140],
};

function px(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}

function rect(x0, y0, x1, y1, c) {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) px(x, y, c);
}

function ellipse(cx, cy, rx, ry, c, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const x0 = Math.floor(cx - rx - 2), x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2), y1 = Math.ceil(cy + ry + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) px(x, y, c);
    }
  }
}

function circle(cx, cy, r, c) { ellipse(cx, cy, r, r, c); }

// Scanline polygon fill (even-odd).
function poly(points, c) {
  let minY = H, maxY = 0;
  for (const [, y] of points) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(W - 1, Math.floor(xs[k + 1])); x++) px(x, y, c);
    }
  }
}

function thickLine(x0, y0, x1, y1, w, c) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.ceil(d));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    circle(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), w / 2, c);
  }
}

function arc(cx, cy, r, a0, a1, w, c) {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    circle(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), w / 2, c);
  }
}

function quadCurve(x0, y0, cx, cy, x1, y1, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]);
  }
  return pts;
}

// Rounded rectangle via rect + corner circles.
function roundRect(x0, y0, x1, y1, r, c) {
  rect(x0 + r, y0, x1 - r, y1, c);
  rect(x0, y0 + r, x1, y1 - r, c);
  circle(x0 + r, y0 + r, r, c);
  circle(x1 - r, y0 + r, r, c);
  circle(x0 + r, y1 - r, r, c);
  circle(x1 - r, y1 - r, r, c);
}

// One fluffy cushion-fluff puff: cluster of overlapping white circles
// with a soft grey underside, drawn at (cx, cy) with size s.
function puff(cx, cy, s, jitterSeed) {
  const r2 = mulberry32(jitterSeed);
  const blobs = [
    [0, 0, 1.0], [-0.62, 0.22, 0.68], [0.62, 0.2, 0.7],
    [-0.3, -0.5, 0.66], [0.32, -0.48, 0.64], [0, 0.55, 0.62],
    [-0.85, -0.18, 0.5], [0.88, -0.15, 0.5],
  ];
  for (const [dx, dy, k] of blobs) {
    const jx = (r2() - 0.5) * s * 0.12, jy = (r2() - 0.5) * s * 0.12;
    circle(Math.round(cx + dx * s + jx), Math.round(cy + dy * s + jy + s * 0.08), Math.round(s * k * 0.98), C.fluffShade);
  }
  for (const [dx, dy, k] of blobs) {
    const jx = (r2() - 0.5) * s * 0.12, jy = (r2() - 0.5) * s * 0.12;
    circle(Math.round(cx + dx * s + jx), Math.round(cy + dy * s + jy), Math.round(s * k), C.white);
  }
}

// Small 4-point sparkle / "poof" star.
function sparkle(cx, cy, s, c) {
  poly([[cx, cy - s], [cx + s * 0.28, cy - s * 0.28], [cx + s, cy], [cx + s * 0.28, cy + s * 0.28],
        [cx, cy + s], [cx - s * 0.28, cy + s * 0.28], [cx - s, cy], [cx - s * 0.28, cy - s * 0.28]], c);
}

// ===================== SCENE =====================
// Wall
rect(0, 0, W, 660, C.wall);
rect(0, 640, W, 660, C.wallBand);
// Framed picture on the wall (a tiny landscape: sky, hill, sun).
roundRect(96, 96, 300, 236, 10, C.frame);
rect(108, 108, 288, 224, C.picture);
circle(150, 140, 18, [250, 214, 110]);
poly([[108, 224], [160, 168], [205, 224]], [104, 138, 96]);
poly([[170, 224], [235, 158], [288, 224]], [86, 118, 82]);
roundRect(724, 96, 928, 236, 10, C.frame);
rect(736, 108, 916, 224, [214, 164, 120]);
circle(826, 166, 52, [250, 226, 170]);
circle(800, 150, 10, C.eyeDark); circle(852, 150, 10, C.eyeDark);
arc(826, 168, 22, 0.15 * Math.PI, 0.85 * Math.PI, 5, C.eyeDark);

// Floor
rect(0, 660, W, H, C.floor);
for (let y = 700; y < H; y += 56) rect(0, y, W, y + 4, C.floorLine);
for (let x = 128; x < W; x += 256) rect(x, 660, x + 4, H, C.floorLine);

// Rug
ellipse(512, 905, 400, 105, C.rug);
ellipse(512, 905, 360, 86, C.rugInner);

// ---- Sofa (behind the dog) ----
roundRect(84, 300, 940, 600, 34, C.sofaOutline);
roundRect(92, 308, 932, 592, 28, C.sofa);
// Back cushions
roundRect(150, 330, 470, 520, 24, C.sofaLight);
roundRect(554, 330, 874, 520, 24, C.sofaLight);
rect(150, 500, 470, 520, C.sofaDark);
rect(554, 500, 874, 520, C.sofaDark);
// Armrests
roundRect(92, 470, 170, 592, 22, C.sofaDark);
roundRect(854, 470, 932, 592, 22, C.sofaDark);
// Seat base
roundRect(170, 520, 854, 592, 18, C.sofaDark);
// Sofa legs
rect(140, 592, 170, 622, C.frame);
rect(854, 592, 884, 622, C.frame);

// ---- Torn right cushion: jagged rip with fluff bursting out ----
poly([[600, 360], [640, 348], [668, 372], [700, 352], [736, 372], [760, 352],
      [800, 368], [830, 352], [852, 380], [830, 420], [852, 452], [820, 480],
      [840, 505], [800, 512], [770, 490], [730, 512], [700, 488], [660, 508],
      [640, 478], [600, 492], [586, 450], [600, 410]], C.cushionTear);
// Fluff exploding from the rip
puff(716, 420, 74, 101);
puff(640, 380, 46, 102);
puff(800, 470, 52, 103);
puff(716, 300, 40, 104);
sparkle(600, 320, 16, C.cream);
sparkle(852, 330, 13, C.cream);
sparkle(880, 430, 15, C.white);

// ---- Airborne fluff (explosion in progress) ----
const airPuffs = [
  [250, 250, 42], [180, 380, 34], [330, 180, 30], [470, 150, 26],
  [620, 140, 30], [760, 200, 26], [880, 300, 34], [920, 470, 30],
  [120, 520, 30], [300, 300, 22], [700, 250, 22], [850, 150, 20],
];
airPuffs.forEach(([x, y, s], i) => puff(x, y, s, 200 + i));

// ---- Dog: tail (behind body, wagging to the right) ----
thickLine(690, 800, 790, 740, 34, C.goldDark);
thickLine(790, 740, 850, 660, 30, C.gold);
puff(856, 648, 30, 301);

// ---- Dog body (sitting) ----
ellipse(512, 715, 195, 175, C.goldDeep);            // outline/shadow layer
ellipse(512, 710, 188, 168, C.gold);                // body
ellipse(360, 815, 100, 82, C.goldDark);             // left haunch
ellipse(664, 815, 100, 82, C.goldDark);             // right haunch
ellipse(356, 810, 88, 70, C.gold);                  // left haunch top
ellipse(668, 810, 88, 70, C.gold);                  // right haunch top
ellipse(512, 725, 122, 135, C.cream);               // chest
ellipse(512, 760, 96, 100, C.creamDark);            // chest shade

// Front legs + paws
roundRect(428, 660, 500, 858, 30, C.goldDeep);
roundRect(524, 660, 596, 858, 30, C.goldDeep);
roundRect(434, 666, 494, 852, 26, C.gold);
roundRect(530, 666, 590, 852, 26, C.gold);
ellipse(464, 852, 52, 30, C.cream);                 // left paw
ellipse(560, 852, 52, 30, C.cream);                 // right paw
arc(464, 852, 12, Math.PI * 1.15, Math.PI * 1.85, 4, C.goldDeep);
arc(560, 852, 12, Math.PI * 1.15, Math.PI * 1.85, 4, C.goldDeep);

// ---- Head ----
ellipse(512, 400, 168, 152, C.goldDeep);            // outline layer
ellipse(512, 396, 160, 144, C.gold);                // head
// Floppy ears
ellipse(352, 430, 56, 98, C.ear, 0.35);
ellipse(672, 430, 56, 98, C.ear, -0.35);
ellipse(352, 436, 44, 82, C.goldDeep, 0.35);
ellipse(672, 436, 44, 82, C.goldDeep, -0.35);
// Muzzle
ellipse(512, 470, 98, 62, C.cream);
ellipse(512, 478, 82, 48, C.creamDark);
// Nose
ellipse(512, 444, 36, 25, C.nose);
circle(500, 436, 7, C.white);
// Mouth: tiny innocent smile
arc(512, 470, 26, 0.15 * Math.PI, 0.85 * Math.PI, 6, C.nose);
// Cheek blush
ellipse(420, 470, 26, 15, C.blush);
ellipse(604, 470, 26, 15, C.blush);
// Eyes: big, wide, looking slightly up — the "who, me?" look
circle(444, 378, 30, C.white);
circle(580, 378, 30, C.white);
circle(444, 380, 21, C.eyeDark);
circle(580, 380, 21, C.eyeDark);
circle(437, 371, 8, C.white);
circle(573, 371, 8, C.white);
// Raised innocent eyebrows
arc(444, 348, 34, Math.PI * 1.15, Math.PI * 1.85, 7, C.goldDeep);
arc(580, 348, 34, Math.PI * 1.15, Math.PI * 1.85, 7, C.goldDeep);
// Forehead tuft
poly([[492, 268], [512, 238], [532, 268], [512, 262]], C.goldDark);

// Fluff stuck on the dog: on the head, on the nose, on the chest
puff(612, 276, 30, 401);
puff(548, 452, 12, 402);
puff(430, 640, 24, 403);
puff(600, 690, 20, 404);

// ---- Floor fluff piles around the dog ----
puff(220, 900, 78, 501);
puff(150, 940, 58, 502);
puff(300, 940, 52, 503);
puff(800, 905, 80, 504);
puff(880, 945, 56, 505);
puff(720, 950, 50, 506);
puff(120, 830, 34, 507);
puff(910, 830, 32, 508);
puff(390, 950, 30, 509);
puff(640, 960, 28, 510);
sparkle(250, 800, 14, C.white);
sparkle(790, 780, 14, C.white);

// ===================== PNG ENCODE =====================
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter: none
  Buffer.from(img.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const outPath = process.argv[2] || "entry.png";
writeFileSync(outPath, png);
console.log(`wrote ${outPath} (${png.length} bytes)`);
