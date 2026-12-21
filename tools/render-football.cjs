// Original street arena and transparent catalog illustration. Run offline with @napi-rs/canvas.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('node:fs');
const pitch = require('../src/games/football/pitch.json');
const { halfLength: half, halfWidth: depth, width, height, lengthScale } = pitch;
const centre = width / 2;
let canvas = createCanvas(width, height),
  c = canvas.getContext('2d');
let seed = 2026;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function grad(a, b, ...colors) {
  const g = c.createLinearGradient(0, a, 0, b);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function rect(x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
function stroke(points, color, w = 3, close = false) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function shape(points, color) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function oval(x, y, w, h, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
}
function glow(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  oval(x, y, r, r, g);
}
const world = (x, z, y = 0) => [
  centre + x * lengthScale * (1 + (0.13 * z) / depth),
  pitch.midfieldY + pitch.depthScale * z - pitch.heightScale * y * (1 + (0.13 * z) / depth),
];
const proj = (pts) => pts.map((a) => world(...a));
const quad = (x, z, w, h, color) =>
  shape(
    proj([
      [x, z],
      [x + w, z],
      [x + w, z + h],
      [x, z + h],
    ]),
    color,
  );
const outline = (pts, col = '#e6fcff', w = 4) => stroke(proj(pts), col, w);
rect(0, 0, width, height, grad(0, 245, '#202479', '#734aaf', '#ff788e', '#ffb666'));
glow(centre + 110, 124, 346, '#ffdf8aaa');
oval(centre + 110, 129, 61, 61, '#fff6ba');
for (let i = 0; i < 55; i++) {
  let x = R() * width,
    y = R() * 153;
  oval(x, y, 24 + R() * 115, 2 + R() * 7, '#ffc6ca24');
}
for (let i = -150; i < width + 200; i += 170) {
  const y = R() * 76 + 34,
    w = 210 + R() * 175;
  shape(
    [
      [i - w, 219],
      [i - w * 0.44, y + 55],
      [i - 53, y + 24],
      [i, y],
      [i + 117, y + 51],
      [i + w, 202],
    ],
    '#8b6eaf',
  );
  shape(
    [
      [i - 53, y + 24],
      [i, y],
      [i + 117, y + 51],
      [i + 40, y + 27],
      [i + 29, y + 33],
      [i, y + 10],
      [i - 28, y + 28],
      [i - 17, y + 13],
    ],
    '#ffcab8',
  );
  shape(
    [
      [i, y],
      [i + 117, y + 51],
      [i + w, 202],
      [i + 64, y + 89],
    ],
    '#5e5492',
  );
}
for (let row = 0; row < 2; row++) {
  for (let i = 0; i < width; ) {
    let w = 30 + R() * 84,
      h = 30 + R() * 98,
      y = 201 - h + row * 43;
    const col = row ? '#20234c' : '#403c77';
    rect(i, y, w, h, col);
    rect(i + 12, y - 13, 18, 20, col);
    rect(i - 3, y, w + 5, 5, '#2e305f');
    for (let k = i + 6; k < i + w - 10; k += 14)
      for (let r = y + 10; r < 201 + row * 43; r += 18)
        rect(k, r, 7, 10, R() > 0.73 ? '#ffbc71' : '#746db232');
    i += w + 2;
  }
}
for (const x of [545, width - 545]) {
  for (let i = 0; i < 3; i++) {
    const y = 62 + i * 49,
      w = 80 + i * 33;
    rect(x - w * 0.49, y, w * 0.98, 71, '#391c4d');
    for (let j = x - w * 0.39; j < x + w * 0.43; j += 13) rect(j, y + 16, 6, 17, '#ff9254');
    shape(
      [
        [x - w, y + 9],
        [x - w * 0.48, y - 1],
        [x, y - 34],
        [x + w * 0.48, y - 1],
        [x + w, y + 9],
        [x + w * 0.85, y + 19],
        [x - w * 0.85, y + 19],
      ],
      '#251a45',
    );
    stroke(
      [
        [x - w, y + 9],
        [x - w * 0.48, y - 1],
        [x, y - 34],
        [x + w * 0.48, y - 1],
        [x + w, y + 9],
      ],
      '#f18a53',
      4,
    );
  }
  rect(x - 3, 6, 6, 27, '#37183e');
  oval(x, 12, 7, 7, '#ec9648');
}
for (let i = 0; i <= width; i += 800) {
  const pos = (t) => [i + 800 * t, -19 + 104 * Math.sin(t * Math.PI)];
  for (let k = 0; k < 32; k++) {
    const [x, y] = pos(k / 32),
      [u, v] = pos((k + 1) / 32);
    stroke(
      [
        [x, y],
        [u, v],
      ],
      '#232248',
      2,
    );
    shape(
      [
        [x, y],
        [u - 4, v],
        [x + 14, y + 28],
      ],
      ['#00b5e7', '#ffe45a', '#ff3941', '#f0f6fb', '#2cc673'][k % 5],
    );
  }
}
rect(0, 191, width, 200, '#141a44');
for (let j = 0; j < 4; j++)
  for (let i = R() * 21; i < width + 30; i += 18) {
    const y = 187 + 20 * j + R() * 14;
    const col = ['#de315e', '#356add', '#ffe280', '#7ba4da', '#4662af', '#ffd2a4', '#bd63de'][
      Math.floor(R() * 7)
    ];
    rect(i - 9, y + 4, 17, 24, col);
    oval(i, y, 7, 8, '#30203f');
    oval(i, y + 3, 6, 5, R() > 0.55 ? '#ae655a' : '#eaa16e');
    if (R() > 0.79)
      stroke(
        [
          [i - 6, y + 9],
          [i - 10, y + 2],
          [i - 14, y - 14],
        ],
        col,
        4,
      );
    if (R() > 0.94) glow(i, y, 20, '#ffffffee');
  }
for (const x of [140, 850, width - 850, width - 140]) {
  rect(x - 7, 90, 14, 181, '#20274f');
  rect(x - 73, 66, 146, 53, '#171e43');
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 2; j++) {
      rect(x - 67 + i * 20, 71 + j * 23, 15, 17, '#f4ffff');
    }
  glow(x, 90, 157, '#98e6ffff');
  glow(x, 90, 76, '#ffffffba');
}
const farLine = world(0, -depth)[1];
const nearLine = world(0, depth)[1];
rect(0, 257, width, height - 257, grad(257, nearLine, '#1c2551', '#284c81', '#15193b'));
// Recess the tunnel into the centre of the stand. Paving runs right to the chalk.
rect(0, 311, width, farLine - 311, grad(311, farLine, '#131b37', '#435877', '#536d87'));
for (let x = -160; x <= width + 160; x += 94)
  stroke(
    [
      [x, 311],
      [x + (x - centre) * 0.06, farLine],
    ],
    '#1c325b66',
    2,
  );
for (const y of [327, 356, 393]) rect(0, y, width, 2, '#26345288');
for (const d of [-1, 1]) {
  c.save();
  c.translate(centre, 0);
  c.scale(d, 1);
  rect(145, 256, centre - 145, 7, '#54eaf9');
  rect(145, 310, centre - 145, 6, '#ffce3b');
  c.restore();
}
// Concept boards only. Draw type directly so both sides read left to right.
function board(x, y, w, h, xtreme) {
  c.save();
  c.translate(x, y);
  rect(-w / 2, 0, w - 2, h, grad(0, h, '#ffffff', '#e2eaf6'));
  c.textAlign = 'left';
  c.font = 'italic 900 ' + Math.round(h * 0.78) + 'px Arial';
  const first = xtreme ? 'X' : 'CG',
    rest = xtreme ? 'treme' : '';
  const start = -(c.measureText(first).width + c.measureText(rest).width) / 2;
  c.fillStyle = xtreme ? '#e3182b' : '#103479';
  c.fillText(first, start, h * 0.79);
  if (xtreme) {
    c.fillStyle = '#101014';
    c.fillText(rest, start + c.measureText(first).width, h * 0.79);
  } else {
    rect(start, h * 0.85, -2 * start, h * 0.055, '#ed243b');
  }
  c.restore();
}
for (const d of [-1, 1]) {
  const edge = Math.abs(world(pitch.firstSeat + pitch.seatSpacing * 2.5, pitch.benchZ)[0] - centre) + 174;
  const span = (centre - edge) / 4;
  for (let i = 0; i < 4; i++)
    board(centre + d * (edge + span * (i + 0.5)), 239, span, 76, (i % 2 === 0) === (d === 1));
}
// Arched players' gate with receding steel ribs, strip lights and a two-lane ramp.
c.save();
c.translate(centre, farLine);
function arch(w, base, spring, rise, fill) {
  c.beginPath();
  c.moveTo(-w, base);
  c.ellipse(0, spring, w, rise, 0, Math.PI, 2 * Math.PI);
  c.lineTo(w, base);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
arch(156, -12, -110, 101, '#101637');
arch(150, -12, -110, 95, grad(-206, -12, '#e7fcff', '#5c80ae', '#334076'));
arch(136, -12, -110, 82, '#172954');
arch(129, -12, -110, 75, '#79e9fa');
arch(124, -12, -110, 70, '#080f24');
for (let i = 0; i < 3; i++) {
  const w = 106 - 18 * i;
  arch(w, -21 - i * 14, -108, w * 0.5, '#2e446b');
  arch(w - 5, -21 - i * 14, -108, w * 0.5 - 5, '#080f24');
}
shape(
  [
    [-64, -61],
    [64, -61],
    [126, 0],
    [-126, 0],
  ],
  grad(-61, 0, '#141e3b', '#647991'),
);
for (const d of [-1, 1]) {
  c.save();
  c.scale(d, 1);
  rect(135, -94, 15, 84, '#a7b8d2');
  rect(126, -22, 37, 20, '#253456');
  rect(126, -25, 37, 5, '#c2d6e8');
  stroke(
    [
      [62, -61],
      [121, -3],
    ],
    d < 0 ? '#498aff' : '#ff5269',
    7,
  );
  for (let i = 0; i < 3; i++) rect(111 - 19 * i, -110, 5, 74 - 14 * i, '#bbeaff');
  c.restore();
}
rect(-22, -201, 44, 18, '#ffbb37');
rect(-22, -201, 44, 4, '#fff3bb');
c.restore();
// Six reserved seats per side. Match seatX() and benchZ in the match engine.
for (const d of [-1, 1]) {
  const [cx, floor] = world(d * (pitch.firstSeat + pitch.seatSpacing * 2.5), pitch.benchZ);
  const paint = d < 0 ? '#ffff14' : '#ff6106';
  const shade = d < 0 ? '#b6a100' : '#b63509';
  c.save();
  c.translate(cx, floor);
  shape(
    [
      [-164, 17],
      [164, 17],
      [177, -3],
      [136, -72],
      [-136, -72],
      [-177, -3],
    ],
    '#0c123d77',
  );
  rect(-161, -120, 322, 136, '#101537');
  rect(-154, -105, 308, 105, grad(-105, 0, '#060e2a', '#334269'));
  rect(-156, -9, 312, 22, '#505d7b');
  rect(-162, 10, 324, 7, '#99a8b9');
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * pitch.seatSpacing * lengthScale * (1 + (0.13 * pitch.benchZ) / depth);
    c.save();
    c.translate(x, 0);
    c.scale(0.8, 1);
    c.translate(-x, 0);
    c.beginPath();
    c.roundRect(x - 26, -68, 52, 51, 9);
    c.fillStyle = grad(-68, -17, shade, '#171f46');
    c.fill();
    rect(x - 25, -60, 50, 5, paint);
    rect(x - 20, -23, 40, 16, '#0d1635');
    rect(x - 28, -32, 56, 11, shade);
    rect(x - 28, -33, 56, 4, paint);
    c.restore();
  }
  for (const side of [-1, 1]) rect(side * 154 - 4, -107, 8, 116, '#b8cde2');
  shape(
    [
      [-174, -130],
      [174, -130],
      [156, -110],
      [-156, -110],
    ],
    shade,
  );
  rect(-174, -142, 348, 16, paint);
  rect(-174, -143, 348, 4, '#f9ffff');
  board(0, -185, 346, 74, d < 0);
  rect(-151, -111, 302, 4, '#fff2ca');
  c.restore();
}
// Alternating mowing stripes and fine grass detail.

quad(-half, -depth, half * 2, depth * 2 + 2, grad(farLine, nearLine, '#237844', '#41a65b', '#23834b'));
for (let x = -half; x < half; x += 5) quad(x, -depth, Math.min(2.5, half - x), depth * 2 + 2, '#b5ee7024');
for (let i = 0; i < 201000; i++) {
  const x = R() * half * 2 - half,
    z = R() * depth * 2 - depth;
  rect(...world(x, z), 2, 1 + R() * 5, R() > 0.5 ? '#e5ff931a' : '#00381c1c');
}
function arc(x, z, r, a, b) {
  return Array.from({ length: 81 }, (_, i) => [
    x + r * Math.cos(a + ((b - a) * i) / 80),
    z + r * Math.sin(a + ((b - a) * i) / 80),
  ]);
}
shape(proj(arc(0, 0, 4, 0, Math.PI * 2)), '#17582b24');
outline(arc(0, 0, 4, 0, Math.PI * 2));
outline([
  [0, -depth],
  [0, depth],
]);
for (const d of [-1, 1]) {
  const a = d === 1 ? Math.PI / 2 : -Math.PI / 2;
  // Rectangles on the turf, projected with the same perspective as the touchlines.
  const box = (length, span) => [
    [d * half, -span],
    [d * (half - length), -span],
    [d * (half - length), span],
    [d * half, span],
  ];
  const penaltyArea = box(pitch.boxDepth, pitch.boxHalfWidth);
  shape(proj(penaltyArea), '#0d58261a');
  outline(penaltyArea);
  outline(box(4.2, pitch.goalHalfWidth + 3));
  oval(...world(d * (half - pitch.spotDistance), 0), 9, 7, '#edfaff');
  for (let i = 0; i < 3; i++) {
    const x = d * (2.53 - 0.55 * i);
    outline(
      [
        [x, -0.58],
        [x + d * 0.39, 0],
        [x, 0.58],
      ],
      '#e7ffcb55',
      10,
    );
  }
  for (const k of [-1, 1])
    outline(
      arc(
        d * half,
        k * depth,
        1.05,
        a + (k === d ? Math.PI / 2 : 0),
        a + (k === d ? Math.PI : 0.5 * Math.PI),
      ),
      '#d1f5ff',
    );
}
oval(...world(0, 0), 12, 9, '#e4faff');
outline(
  [
    [-half, -depth],
    [half, -depth],
    [half, depth],
    [-half, depth],
    [-half, -depth],
  ],
  '#e9ffff',
  6,
);
for (const d of [-1, 1]) {
  const line = (x, z, y) => world(x * d, z, y);
  const { goalHalfWidth: post, crossbar: bar } = pitch;
  const back = half + 2;
  for (const k of [-1, 1]) {
    const rail = [
      line(half, k * post, 0),
      line(half, k * depth, 0),
      line(half, k * depth, 1),
      line(half, k * post, 1),
    ];
    shape(rail, '#102553c0');
    stroke(rail.slice(2), '#57efff', 7);
    for (let i = depth; i > post; i -= 2) stroke([line(half, k * i, 0), line(half, k * i, 1)], '#547bab', 4);
  }
  // Wrap the end boards toward the camera so both brands remain visible near goal.
  for (const k of [-1, 1]) {
    const [x, y] = line(half, k * 11, 0);
    c.save();
    c.translate(x + d * 56, y);
    c.rotate(d * 1.25);
    board(0, -37, 270, 74, k === d);
    c.restore();
  }
  const mesh = '#cff5ffd0';
  shape([line(half, -post, 0), line(back, -post, 0), line(back, post, 0), line(half, post, 0)], '#0b183b99');
  for (let i = 0; i <= 20; i++) {
    const z = post * (i / 10 - 1);
    stroke([line(half, z, bar), line(back, z, bar), line(back, z, 0)], mesh, 2);
  }
  for (let i = 0; i <= 8; i++) {
    const y = (bar * i) / 8;
    stroke([line(half, -post, y), line(back, -post, y), line(back, post, y), line(half, post, y)], mesh, 2);
  }
  for (let x = half; x <= back; x += 0.4) stroke([line(x, -post, bar), line(x, post, bar)], mesh, 2);
  for (const k of [-1, 1])
    stroke([line(half, k * post, bar), line(back, k * post, bar), line(back, k * post, 0)], '#cbebff', 6);
  const frame = [line(half, -post, 0), line(half, -post, bar), line(half, post, bar), line(half, post, 0)];
  stroke(frame, '#152753', 15);
  stroke(frame, '#f9feff', 9);
}

fs.writeFileSync('assets/arcade/football-court.jpg', canvas.toBuffer('image/jpeg', 94));
// Catalog badge
canvas = createCanvas(512, 512);
c = canvas.getContext('2d');
c.translate(238, 271);
c.rotate(-0.58);
for (const [color, w] of [
  ['#152452', 128],
  ['#fe4412', 113],
  ['#ffaf0a', 96],
  ['#fff597', 70],
]) {
  shape(
    [
      [0, -w],
      [165, -w],
      [133, -w * 0.7],
      [334, -w * 0.55],
      [247, -w * 0.22],
      [350, 0],
      [189, w * 0.51],
      [235, w * 0.74],
      [0, w],
    ],
    color,
  );
}
c.rotate(0.34);
const sapphire = '#172246';
oval(-38, 0, 178, 178, sapphire);
const g = c.createRadialGradient(-98, -89, 7, -33, -7, 179);
g.addColorStop(0, '#ffffff');
g.addColorStop(0.53, '#eaf9ff');
g.addColorStop(0.87, '#93c8ef');
g.addColorStop(1, '#415dcb');
oval(-38, 0, 166, 166, g);
c.translate(-38, 0);
const pentagon = (x, y, r, rot) =>
  Array.from({ length: 5 }, (_, i) => [
    x + r * Math.cos(rot + i * Math.PI * 0.4),
    y + r * Math.sin(rot + i * Math.PI * 0.4),
  ]);
const middle = pentagon(0, 0, 57, -Math.PI / 2);
for (let i = 0; i < 5; i++) {
  c.save();
  c.rotate(i * Math.PI * 0.4);
  stroke(
    [
      [0, -53],
      [0, -110],
    ],
    sapphire,
    6,
  );
  shape(
    [
      [0, -103],
      [56, -134],
      [29, -165],
      [-29, -165],
      [-56, -134],
    ],
    sapphire,
  );
  stroke(
    [
      [51, -132],
      [86, -120],
    ],
    sapphire,
    6,
  );
  stroke(
    [
      [-51, -132],
      [-86, -120],
    ],
    sapphire,
    6,
  );
  c.restore();
}
shape(middle, sapphire);
oval(-73, -99, 18, 12, '#ffffffad');
fs.writeFileSync('assets/arcade/football.png', canvas.toBuffer('image/png'));
