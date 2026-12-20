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

// Local tournament panoramas. Keep the bottom strip clear of the playable floor.
canvas = createCanvas(1920, 768);
c = canvas.getContext('2d');
c.scale(0.8, 0.8);
function glow(x, y, r, tint) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tint);
  g.addColorStop(1, tint.slice(0, 7) + '00');
  ellipse(x, y, r, r, g);
}
function outdoors(top, mid, low, sx) {
  rect(0, 0, 2400, 960, gradient(0, 800, top, mid, low));
  glow(sx, 253, 482, '#fff5a577');
  ellipse(sx, 253, 88, 88, '#fff7ca');
  for (let i = 0; i < 16; i++) {
    const x = rand() * 2400,
      y = 60 + rand() * 362,
      w = rand() * 175 + 81;
    for (let j = -4; j < 5; j++) ellipse(x + j * w * 0.2, y, w * 0.32, 9 + rand() * w * 0.14, '#fffadd45');
  }
  for (let k = 0; k < 3; k++) {
    const pts = Array.from({ length: 121 }, (_, i) => [
      20 * i,
      480 + k * 80 + 66 * Math.sin(i * 0.09 + k) + 45 * Math.cos(i * 0.15) + rand() * 24,
    ]);
    path([[0, 960], ...pts, [2400, 960]], ['#64569066', '#47447966', '#47326066'][k]);
  }
}
function city(y, scale, colors) {
  for (let x = -50; x < 2400; ) {
    const w = (90 + rand() * 90) * scale,
      h = (80 + rand() * 180) * scale;
    rect(x, y - h, w, h, colors[Math.floor(rand() * colors.length)]);
    rect(x, y - h, w * 0.27, h, '#39245644');
    rect(x - 4, y - h, w + 8, 10 * scale, '#512e54');
    for (let j = y - h + 23 * scale; j < y - 30 * scale; j += 53 * scale)
      for (let i = x + w * 0.34; i < x + w * 0.84; i += 30 * scale) {
        rect(i, j, 17 * scale, 29 * scale, '#472d49');
        rect(i + 3, j + 3, 12 * scale, 21 * scale, rand() < 0.3 ? '#ffce7c' : '#82424b');
      }
    x += w - 2;
  }
}
function garland(x, y, x2, y2, n) {
  const pos = (i) => [x + ((x2 - x) * i) / n, y + ((y2 - y) * i) / n + Math.sin((Math.PI * i) / n) * 83];
  path(
    Array.from({ length: n + 1 }, (_, i) => pos(i)),
    '#432f55',
    3,
  );
  for (let i = 0; i < n; i++) {
    const [a, b] = pos(i),
      [u, v] = pos(i + 0.88);
    path(
      [
        [a, b],
        [u, v],
        [u - 5, v + 45],
        [a - 5, b + 41],
      ],
      flags[i % 5],
    );
    path(
      [
        [a, b],
        [u, v],
        [u, v + 9],
        [a, b + 9],
      ],
      '#ffffff77',
    );
  }
}
function finish(name, base, trim) {
  rect(0, 842, 2400, 118, base);
  rect(0, 843, 2400, 7, trim);
  for (let i = 0; i < 12; i++) {
    const x = i * 200;
    rect(x + 4, 861, 193, 84, '#ffffff12');
    for (let j = 0; j < 3; j++) {
      const a = x + 46 + j * 45;
      path(
        [
          [a, 903],
          [a + 12, 891],
          [a + 24, 903],
          [a + 12, 915],
        ],
        trim,
      );
    }
  }
  fs.writeFileSync('assets/arcade/venue-' + name + '.jpg', canvas.toBuffer('image/jpeg', 89));
}
outdoors('#247bd0', '#81daf9', '#fff0dc', 1560);
ridge(600, 112, 760, 580);
ridge(1140, 267, 530, 470);
ridge(2170, 154, 670, 540);
for (let i = 0; i < 37; i++) {
  const x = i * 71,
    y = 436 + 60 * Math.sin(i / 3) + rand() * 80;
  path(
    [
      [x - 130, 805],
      [x - 40, y + 8],
      [x + 30, y],
      [x + 120, 805],
    ],
    '#bd7052',
  );
  path(
    [
      [x - 130, 805],
      [x - 40, y + 8],
      [x + 30, y],
      [x + 2, y + 86],
    ],
    '#f4bd7e',
  );
}
city(864, 1, ['#f6c184', '#f8ebc5', '#ebd097']);
for (const x of [320, 1960]) {
  rect(x - 141, 484, 282, 373, '#fff5d4');
  rect(x - 151, 467, 302, 32, '#9f3c30');
  for (let i = -2; i < 3; i++) {
    rect(x + 51 * i - 16, 543, 32, 65, '#472e40');
    rect(x + 51 * i - 17, 619, 34, 7, '#bf5e39');
  }
  rect(x - 44, 670, 88, 171, '#3b748a');
  rect(x - 4, 345, 7, 140, '#522f39');
  path(
    [
      [x, 345],
      [x + 84, 375],
      [x, 394],
    ],
    '#e04937',
  );
}
garland(0, 60, 1020, 5, 21);
garland(1670, -20, 2400, 82, 15);
finish('mustang', '#90453a', '#ffe692');

outdoors('#5155bb', '#fe9581', '#ffc781', 1740);
city(772, 0.94, ['#90607c', '#ae6580', '#ce795c']);
city(863, 0.67, ['#f8ad70', '#e78364', '#ffd1a2']);
const center = 520;
ellipse(center, 749, 343, 271, gradient(470, 320, '#fffdf1', '#e8c8c5', '#aa82aa'));
rect(center - 93, 367, 186, 131, '#ffbd44');
rect(center - 103, 365, 206, 11, '#9f5939');
for (const side of [-1, 1]) {
  const x = center + side * 43;
  ellipse(x, 431, 30, 13, '#fff');
  ellipse(x, 431, 12, 12, '#211c51');
  path(
    [
      [x - side * 33, 423],
      [x, 407],
      [x + side * 39, 413],
    ],
    '#292255',
    7,
  );
}
path(
  [
    [center, 443],
    [center - 8, 460],
    [center + 8, 469],
    [center, 480],
  ],
  '#26419e',
  5,
);
for (let i = 0; i < 13; i++) {
  const w = 86 - i * 5;
  rect(center - w, 350 - i * 15, 2 * w, 15, '#e87924');
  rect(center - w - 3, 350 - i * 15, 2 * w + 6, 6, '#ffe772');
}
ellipse(center, 141, 26, 28, '#ffc133');
garland(520, 163, 0, 585, 16);
garland(520, 163, 1690, 663, 31);
pagoda(2185, 800, 1.53);
finish('rooftop', '#462e6a', '#ffb354');

outdoors('#19a7dd', '#8fe5ca', '#ffe284', 696);
for (let i = 0; i < 180; i++) {
  const x = rand() * 2400,
    y = 490 + rand() * 90,
    r = 55 + rand() * 54;
  ellipse(x, y, r, r, '#16625f');
  ellipse(x, y - 26, r * 0.8, r * 0.84, '#228964');
  ellipse(x - 15, y - 58, r * 0.53, r * 0.59, '#80b850');
}
rect(0, 573, 2400, 340, gradient(573, 290, '#14767f', '#49d8d2', '#aff5ce'));
for (let i = 0; i < 490; i++)
  rect(rand() * 2400, 580 + rand() * 250, 15 + rand() * 90, rand() * 6, '#edfecc77');
for (const x of [110, 315, 2120, 2320]) {
  const dir = x < 1000 ? 1 : -1;
  path(
    [
      [x, 863],
      [x + dir * 21, 440],
      [x + dir * 66, 250],
    ],
    '#633d3d',
    37,
  );
  for (let i = 0; i < 14; i++) {
    const a = i * 0.45,
      dx = Math.cos(a) * 283,
      dy = Math.sin(a) * 195;
    c.save();
    c.translate(x + dir * 66, 250);
    path(
      [
        [0, 0],
        [dx * 0.5, dy * 0.45 - 70],
        [dx, dy],
        [dx * 0.5, dy * 0.55 + 15],
      ],
      i % 2 ? '#145359' : '#298757',
    );
    c.restore();
  }
}
for (const x of [790, 1760]) {
  path(
    [
      [x - 135, 665],
      [x + 118, 665],
      [x + 87, 690],
      [x - 83, 690],
    ],
    '#713b37',
  );
  rect(x - 52, 633, 123, 32, '#c9423b');
  rect(x - 56, 626, 132, 8, '#ffb640');
}
finish('river', '#246268', '#ffefa4');

for (const night of [true, false]) {
  const accent = night ? '#63fbff' : '#ffc350';
  rect(
    0,
    0,
    2400,
    960,
    gradient(0, 940, ...(night ? ['#0c1042', '#523aa9', '#fc58ad'] : ['#14264a', '#477393', '#152c55'])),
  );
  if (night) {
    for (let i = 0; i < 250; i++) ellipse(rand() * 2400, rand() * 510, 2, 2, '#ffffffe0');
    city(625, 0.8, ['#292254', '#373474']);
    ellipse(1830, 164, 73, 73, '#fffcdd');
    pagoda(360, 613, 1.37);
  } else {
    for (let x = -1200; x <= 3600; x += 300)
      path(
        [
          [x, 0],
          [1200 + (x - 1200) * 0.39, 352],
        ],
        '#172541',
        18,
      );
    for (let y = 0; y < 360; y += 71) rect(0, y, 2400, 16, '#152039');
    for (let x = 30; x < 2400; x += 156)
      path(
        [
          [x, 169],
          [x + 90, 169],
          [x + 90, 301],
          [x + 45, 340],
          [x, 301],
        ],
        flags[((x - 30) / 156) % 5],
      );
  }
  for (let tier = 0; tier < 2; tier++) {
    const h = (night ? 515 : 370) + tier * (night ? 156 : 232);
    rect(0, h, 2400, 245, '#141d46');
    rect(0, h, 2400, 14, accent);
    for (let i = 0; i < 2200; i++) {
      const x = rand() * 2400,
        y = h + 29 + rand() * (night ? 124 : 194);
      ellipse(x, y, 9, 12, ['#6668ac', '#9982b5', '#2b3261', '#b34a70', '#3175a3'][i % 5]);
      if (i % 23 === 0) glow(x, y, 14, '#fffde8ee');
    }
  }
  for (const x of [220, 2180]) {
    rect(x - 15, 160, 30, 420, '#292354');
    rect(x - 151, 105, 302, 142, '#181735');
    for (let i = -3; i <= 3; i++)
      for (let j = 0; j < 3; j++) ellipse(x + i * 40, 132 + j * 43, 16, 17, '#ffffff');
    glow(x, 170, 365, '#8addffbb');
    glow(x, 170, 200, '#ffffffac');
    path(
      [
        [x - 90, 217],
        [x + 90, 217],
        [x + 420, 850],
        [x - 420, 850],
      ],
      '#adf7ff19',
    );
  }
  finish(night ? 'night' : 'arena', night ? '#311273' : '#153469', accent);
}
outdoors('#f47957', '#ffc45f', '#ffe7a4', 912);
city(859, 1.38, ['#d87b51', '#c16146', '#ad5546']);
for (const [x, s] of [
  [80, 1.43],
  [819, 1.45],
  [1480, 1.12],
  [1860, 2.37],
  [2220, 1.4],
  [425, 2.74],
]) {
  pagoda(x, 771, s);
  rect(x - 120 * s, 754, 240 * s, 93, '#732e39');
  for (let j = 0; j < 4; j++) rect(x - (113 + 5 * j) * s, 768 + j * 21, (226 + j * 10) * s, 7, '#df7542');
}
garland(2, 89, 930, -36, 21);
garland(1630, -60, 2400, 84, 18);
finish('square', '#792e3a', '#ffa853');
