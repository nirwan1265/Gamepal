// Offline court panorama and catalog badge. Run from the project root with @napi-rs/canvas.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('node:fs');
let canvas = createCanvas(2400, 960),
  c = canvas.getContext('2d');
let seed = 271;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function gradient(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function ellipse(x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}
function path(points, color, width) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.closePath();
    c.fill();
  }
}
rect(0, 0, 2400, 960, gradient(0, 820, '#1483ec', '#50d6ff', '#ffeab6'));
const sun = c.createRadialGradient(1760, 280, 8, 1760, 280, 510);
sun.addColorStop(0, '#fffde9');
sun.addColorStop(0.13, '#fff7c7ae');
sun.addColorStop(1, '#ffeb9a00');
rect(0, 0, 2400, 950, sun);
ellipse(1760, 280, 60, 60, '#fffdea');
for (const [x, y, w] of [
  [10, 266, 420],
  [630, 360, 320],
  [2100, 233, 370],
  [1460, 431, 350],
  [250, 470, 330],
  [2100, 502, 310],
]) {
  const g = gradient(y - w * 0.36, w * 0.38, '#fff', '#fff9ea92');
  for (let i = 0; i < 11; i++) {
    const u = i / 10,
      r = w * (0.04 + 0.26 * Math.sin(u * Math.PI)) * (0.48 + rand() * 0.58);
    ellipse(x + w * (u - 0.5) * 1.6, y - r * 0.4, r * 1.22, r * 0.8, g);
  }
  ellipse(x, y, w, w * 0.026, '#fffbee96');
}
function ridge(x, y, width, h) {
  c.save();
  c.translate(x, y);
  c.scale(width / 500, h / 400);
  const silhouette = [
    [-500, 400],
    [-345, 258],
    [-273, 227],
    [-200, 128],
    [-174, 140],
    [-102, 79],
    [-82, 73],
    [-30, 13],
    [0, 0],
    [24, 32],
    [53, 41],
    [109, 115],
    [140, 121],
    [192, 172],
    [222, 156],
    [365, 303],
    [500, 400],
  ];
  path(silhouette, gradient(0, 400, '#68addd', '#5d96d2', '#8dcfef'));
  path(
    [[0, 0], [26, 145], [115, 265], [33, 218], [90, 400], [490, 400], ...silhouette.slice(8).reverse()],
    '#487cc0',
  );
  path(
    [
      ...silhouette.slice(2, 15),
      [189, 211],
      [135, 144],
      [125, 157],
      [89, 122],
      [119, 194],
      [52, 100],
      [37, 94],
      [69, 187],
      [11, 93],
      [-7, 120],
      [-3, 188],
      [-36, 137],
      [-28, 89],
      [-108, 180],
      [-82, 125],
      [-159, 177],
      [-184, 161],
    ],
    '#f9fdff',
  );
  path(
    [
      [0, 0],
      [24, 32],
      [53, 41],
      [109, 115],
      [140, 121],
      [192, 172],
      [152, 149],
      [127, 136],
      [116, 144],
      [83, 100],
      [97, 142],
      [35, 68],
      [60, 139],
      [15, 75],
    ],
    '#c1e5ff',
  );
  for (let i = 0; i < 20; i++) {
    const x = rand() * 520 - 260,
      y = 125 + Math.abs(x) * 0.66 + rand() * 74;
    path(
      [
        [x, y],
        [x + Math.sign(x) * (rand() * 58 + 8), y + 85],
        [x + Math.sign(x) * 9, y + 16],
      ],
      '#c1eeff82',
    );
  }
  c.restore();
}
ridge(1030, 326, 630, 450);
ridge(1630, 340, 630, 460);
ridge(2090, 250, 660, 550);
ridge(490, 204, 730, 570);
ridge(1340, 397, 520, 390);
for (let i = 0; i < 3; i++) {
  const y = 555 + 76 * i;
  const pts = Array.from({ length: 161 }, (_, n) => [
    n * 15,
    y + 65 * Math.sin(n * 0.081 + 4 * i) + rand() * 22,
  ]);
  path(
    [[0, 950], ...pts, [2400, 950]],
    gradient(
      y - 40,
      270,
      ...[
        ['#467db4', '#81ceed'],
        ['#377c9f', '#6cded7'],
        ['#277584', '#52ba94'],
      ][i],
    ),
  );
}
function pagoda(x, y, scale) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  rect(-5, -290, 10, 128, '#8e5542');
  for (let i = 0; i < 3; i++) ellipse(0, -260 + i * 13, 6 + i * 2, 9, '#ffc664');
  for (let i = 0; i < 3; i++) {
    const w = 75 + i * 33,
      a = -236 + i * 78;
    rect(-w * 0.52, a + 38, w * 1.04, 73, '#a4453c');
    for (let j = -2; j <= 2; j++) rect(w * 0.207 * j - 6, a + 49, 12, 50, '#572a41');
    rect(-w * 0.59, a + 72, w * 1.18, 6, '#ef9854');
    path(
      [
        [-w, a + 26],
        [-w * 0.64, a + 23],
        [-w * 0.25, a],
        [w * 0.25, a],
        [w * 0.64, a + 23],
        [w, a + 26],
        [w * 0.87, a + 44],
        [0, a + 54],
        [-w * 0.87, a + 44],
      ],
      '#352e53',
    );
    path(
      [
        [-w, a + 23],
        [-w * 0.64, a + 20],
        [-w * 0.25, a],
        [w * 0.25, a],
        [w * 0.64, a + 20],
        [w, a + 23],
        [w * 0.85, a + 35],
        [0, a + 41],
        [-w * 0.85, a + 35],
      ],
      '#684455',
    );
    path(
      [
        [-w, a + 22],
        [-w * 0.85, a + 35],
        [0, a + 41],
        [w * 0.85, a + 35],
        [w, a + 22],
      ],
      '#ffbe52',
      5,
    );
  }
  c.restore();
}
pagoda(260, 759, 1.16);
pagoda(2190, 762, 1.4);
pagoda(1964, 768, 0.72);
for (let i = 0; i < 110; i++) {
  const x = rand() * 2400,
    y = 733 - 76 * rand(),
    w = 45 + rand() * 54;
  ellipse(x, y + 54, w, 67, '#176071');
  ellipse(x, y + 32, w * 0.82, 58, '#238779');
  ellipse(x + 13, y + 10, w * 0.51, 36, '#5cba73');
}
const flags = ['#2982ff', '#fff6cd', '#ff3e54', '#00ce85', '#ffbf00'];
for (let side = 0; side < 2; side++) {
  c.save();
  if (side) {
    c.translate(2400, 0);
    c.scale(-1, 1);
  }
  const f = (x) => 96 + 145 * Math.sin((x / 800) * Math.PI * 0.82 + 0.1) - x * 0.24;
  path(
    Array.from({ length: 95 }, (_, i) => [i * 10, f(i * 10)]),
    '#364677',
    4,
  );
  for (let x = 14, i = 0; x < 892; x += 51, i++) {
    const y = f(x),
      r = f(x + 44),
      k = 46 + rand() * 20;
    path(
      [
        [x, y],
        [x + 43, r],
        [x + 12, k + y],
      ],
      flags[(i + side) % 5],
    );
    path(
      [
        [x, y],
        [x + 43, r],
        [x + 38, r + 9],
        [x + 2, y + 9],
      ],
      '#fff5',
    );
  }
  c.restore();
}
for (let i = 0; i < 4; i++) {
  const y = 772 + i * 43;
  rect(0, y - 9, 2400, 48, '#314775');
  for (let j = 0; j < 92; j++) {
    const x = (j + rand() * 0.65) * 27,
      h = y - rand() * 14;
    ellipse(x, h + 21, 15, 21, ['#61c4ed', '#fcb34d', '#f2f3ff', '#795ccb', '#df5276'][Math.floor(rand() * 5)]);
    ellipse(x, h - 3, 12, 13, '#333052');
    ellipse(x, h, 10, 11, ['#ea9867', '#f9c18c', '#bd7359'][Math.floor(rand() * 3)]);
  }
  rect(0, y + 24, 2400, 9, '#514588');
}
rect(0, 741, 2400, 219, gradient(741, 200, '#1e318b30', '#1a2966b5'));
rect(0, 876, 2400, 84, '#172865');
rect(0, 877, 2400, 7, '#c8ecff');
for (let i = 0; i < 10; i++) {
  const x = 240 * i;
  rect(x + 4, 890, 232, 66, i % 2 ? '#3656bc' : '#2650a4');
  c.fillStyle = i % 2 ? '#ffe379' : '#e5fbff';
  c.font = 'italic 900 35px Arial';
  c.textAlign = 'center';
  if (i % 2) c.fillText('GAMEPAL', x + 120, 936);
  else
    for (const a of [x + 76, x + 120, x + 164])
      path(
        [
          [a - 15, 924],
          [a - 5, 919],
          [a, 904],
          [a + 5, 919],
          [a + 15, 924],
          [a + 5, 929],
          [a, 944],
          [a - 5, 929],
        ],
        '#a4fbff',
      );
}
fs.writeFileSync('assets/arcade/valley.jpg', canvas.toBuffer('image/jpeg', 92));
canvas = createCanvas(512, 512);
c = canvas.getContext('2d');
c.lineJoin = 'round';
path(
  [
    [486, 28],
    [391, 243],
    [449, 210],
    [282, 443],
    [59, 250],
    [315, 68],
    [284, 131],
  ],
  '#32145c',
  22,
);
path(
  [
    [486, 28],
    [391, 243],
    [449, 210],
    [282, 443],
    [59, 250],
    [315, 68],
    [284, 131],
  ],
  gradient(0, 360, '#fff365', '#ff7800', '#dc2568'),
);
path(
  [
    [421, 110],
    [283, 338],
    [123, 246],
  ],
  '#fff9a5',
);
c.translate(212, 294);
ellipse(0, 0, 199, 199, '#28134f');
ellipse(0, 0, 188, 188, '#fff');
c.rotate(-0.43);
for (let i = 0; i < 3; i++) {
  c.rotate((2 * Math.PI) / 3);

  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-66, -63, -67, -140, 0, -175);
  c.arc(0, 0, 175, -Math.PI / 2, Math.PI / 6);
  c.bezierCurveTo(88, 147, 22, 89, 0, 0);
  c.fillStyle = ['#ffcf12', '#1e7cf6', '#fffefa'][i];
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = '#262170';
  c.stroke();
  c.beginPath();
  c.moveTo(-33, -103);
  c.quadraticCurveTo(68, -103, 124, 123);
  c.stroke();
}
const gloss = c.createRadialGradient(-60, 61, 10, 0, 0, 190);
gloss.addColorStop(0, '#ffffffb5');
gloss.addColorStop(0.52, '#ffffff00');
gloss.addColorStop(1, '#24137499');
ellipse(0, 0, 178, 178, gloss);
fs.writeFileSync('assets/arcade/volleyball.png', canvas.toBuffer('image/png'));
