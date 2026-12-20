// Original street arena and transparent catalog illustration. Run offline with @napi-rs/canvas.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('node:fs');
let canvas = createCanvas(2400, 1200),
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
  1200 + x * 48 * (1 + (0.13 * z) / 11),
  690 + 34 * z - 45 * y * (1 + (0.13 * z) / 11),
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
rect(0, 0, 2400, 1200, grad(0, 245, '#202479', '#734aaf', '#ff788e', '#ffb666'));
glow(1710, 124, 346, '#ffdf8aaa');
oval(1710, 129, 61, 61, '#fff6ba');
for (let i = 0; i < 55; i++) {
  let x = R() * 2400,
    y = R() * 153;
  oval(x, y, 24 + R() * 115, 2 + R() * 7, '#ffc6ca24');
}
for (let i = -150; i < 2600; i += 170) {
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
  for (let i = 0; i < 2400; ) {
    let w = 30 + R() * 84,
      h = 30 + R() * 98,
      y = 201 - h + row * 43;
    const col = row ? '#20234c' : '#403c77';
    rect(i, y, w, h, col);
    rect(i + 12, y - 13, 18, 20, col);
    rect(i - 3, y, w + 5, 5, '#2e305f');
    for (let k = i + 6; k < i + w - 10; k += 14)
      for (let r = y + 10; r < 201 + row * 43; r += 18) rect(k, r, 7, 10, R() > 0.73 ? '#ffbc71' : '#746db232');
    i += w + 2;
  }
}
for (const x of [313, 2010]) {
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
for (let i = 0; i <= 2400; i += 800) {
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
rect(0, 191, 2400, 200, '#141a44');
for (let j = 0; j < 4; j++)
  for (let i = R() * 21; i < 2430; i += 18) {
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
for (const x of [140, 590, 1810, 2260]) {
  rect(x - 7, 90, 14, 181, '#20274f');
  rect(x - 73, 66, 146, 53, '#171e43');
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 2; j++) {
      rect(x - 67 + i * 20, 71 + j * 23, 15, 17, '#f4ffff');
    }
  glow(x, 90, 157, '#98e6ffff');
  glow(x, 90, 76, '#ffffffba');
}
rect(0, 257, 2400, 943, grad(257, 1190, '#1c2551', '#284c81', '#15193b'));
rect(0, 256, 2400, 7, '#54eaf9');
rect(0, 310, 2400, 6, '#ffce3b');
for (let i = 0; i < 12; i++) {
  rect(i * 200, 265, 198, 43, i % 2 ? '#213873' : '#0f1947');
  c.font = 'italic 900 26px Arial';
  c.textAlign = 'center';
  c.fillStyle = i % 2 ? '#3ae4ff' : '#ffcf45';
  c.fillText(i % 2 ? '7  ★  7' : 'GAMEPAL', i * 200 + 100, 296);
}
// Alternating surface panels, inlays, centre star and court paint.
quad(-20, -11, 40, 22, grad(316, 1064, '#0863bd', '#078ed2', '#0064ae'));
for (let x = -20; x < 20; x += 4) quad(x, -11, 2, 22, '#2fcfff18');
for (let i = 0; i < 32000; i++) {
  const x = R() * 40 - 20,
    z = R() * 22 - 11;
  rect(...world(x, z), 2, 2, R() > 0.5 ? '#ffffff0e' : '#050d4111');
}
function arc(x, z, r, a, b) {
  return Array.from({ length: 81 }, (_, i) => [
    x + r * Math.cos(a + ((b - a) * i) / 80),
    z + r * Math.sin(a + ((b - a) * i) / 80),
  ]);
}
shape(proj(arc(0, 0, 4, 0, Math.PI * 2)), '#0437793a');
outline(arc(0, 0, 4, 0, Math.PI * 2));
outline([
  [0, -11],
  [0, 11],
]);
for (const d of [-1, 1]) {
  const a = d === 1 ? Math.PI / 2 : -Math.PI / 2;
  const box = arc(d * 20, 0, 7.35, a, a + Math.PI);
  shape(proj(box), d === 1 ? '#501e8633' : '#0fffee26');
  outline(box);
  outline(arc(d * 20, 0, 4.05, a, a + Math.PI), '#d9f5ff9a', 3);
  oval(...world(d * 15, 0), 9, 7, '#edfaff');
  for (let i = 0; i < 3; i++) {
    const x = d * (2.53 - 0.55 * i);
    outline(
      [
        [x, -0.58],
        [x + d * 0.39, 0],
        [x, 0.58],
      ],
      '#86dbff66',
      10,
    );
  }
  for (const k of [-1, 1])
    outline(
      arc(d * 20, k * 11, 1.05, a + (k === d ? Math.PI / 2 : 0), a + (k === d ? Math.PI : 0.5 * Math.PI)),
      '#d1f5ff',
    );
}
oval(...world(0, 0), 12, 9, '#e4faff');
outline(
  [
    [-20, -11],
    [20, -11],
    [20, 11],
    [-20, 11],
    [-20, -11],
  ],
  '#e9ffff',
  6,
);
for (const d of [-1, 1]) {
  const line = (x, z, y) => world(x * d, z, y);
  const rail = [line(20, -11, 0), line(20, 11, 0), line(20, 11, 1), line(20, -11, 1)];
  shape(rail, '#102553c0');
  stroke(rail.slice(2), '#57efff', 7);
  for (let i = -11; i < 11; i += 2) stroke([line(20, i, 0), line(20, i, 1)], '#547bab', 4);
  const mesh = '#cff5ffd0';
  for (let z = -3.65; z <= 3.66; z += 0.45) {
    stroke([line(20, z, 2.6), line(21.66, z, 2.6), line(21.66, z, 0)], mesh, 2);
  }
  for (let y = 0; y <= 2.62; y += 0.37) {
    stroke([line(20, -3.65, y), line(21.66, -3.65, y), line(21.66, 3.65, y), line(20, 3.65, y)], mesh, 2);
  }
  for (let x = 20; x < 21.66; x += 0.38) stroke([line(x, -3.65, 2.6), line(x, 3.65, 2.6)], mesh, 2);
  const frame = [line(20, -3.65, 0), line(20, -3.65, 2.6), line(20, 3.65, 2.6), line(20, 3.65, 0)];
  stroke(frame, '#152753', 15);
  stroke(frame, '#f9feff', 9);
  for (const k of [-1, 1])
    stroke([line(20, k * 3.65, 2.6), line(21.66, k * 3.65, 2.6), line(21.66, k * 3.65, 0)], '#cbebff', 6);
}
rect(0, 1074, 2400, 126, grad(1074, 1200, '#151e43', '#0d1531'));
rect(0, 1069, 2400, 6, '#27dfed');
for (let i = 0; i < 2400; i += 40)
  shape(
    [
      [i, 1092],
      [i + 20, 1092],
      [i - 25, 1164],
      [i - 45, 1164],
    ],
    '#172553',
  );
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
