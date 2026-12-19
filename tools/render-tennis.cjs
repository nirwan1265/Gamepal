// Original offline artwork for the table tennis venue and catalog tile.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('node:fs');
let seed = 77;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let surface = createCanvas(1920, 960),
  c = surface.getContext('2d');
function fade(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
function rect(x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function oval(x, y, w, h, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
}
function path(color, ...pts) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function glow(x, y, r, col) {
  const g = c.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + '00');
  oval(x, y, r, r, g);
}
rect(0, 0, 1920, 960, fade(0, 960, '#100c39', '#461e85', '#161342', '#150b33'));
for (let i = 0; i < 13; i++) {
  const x = i * 158;
  rect(x, 0, 4, 531, '#120f44');
  for (let j = 0; j < 10; j++) rect(x + 18, 45 + j * 27, 116, 4, '#181841');
}
for (let i = 0; i < 7; i++) {
  const y = 174 + i * 43;
  rect(0, y, 1920, 40, fade(y, 40, '#110f3c', '#40186f'));
  for (let k = 0; k < 84; k++) {
    const x = k * 24 + rand() * 16;
    const shade = ['#4460ba', '#482999', '#9440ba', '#343480', '#201c64', '#3081bc'][Math.floor(rand() * 6)];
    oval(x, y + 31, 16, 15, shade);
    oval(x, y + 12, 9, 11, '#101342');
    oval(x, y + 14, 8, 9, shade);
    if (rand() < 0.065) glow(x, y, 12, '#bef9ffff');
  }
}
for (const d of [-1, 1]) {
  const x = 960 + d * 690;
  path(
    fade(46, 490, '#769dff85', '#7fcfff00'),
    [x - 132, 45],
    [x + 132, 45],
    [x - d * 230 + 405, 540],
    [x - d * 230 - 405, 540],
  );
  c.save();
  c.translate(x, 54);
  c.rotate(d * -0.084);
  rect(-169, -46, 338, 94, '#160f40', 18);
  for (let i = -4; i <= 4; i++)
    for (let j = 0; j < 2; j++) rect(i * 35 - 13, -32 + j * 36, 26, 28, '#c7faff', 6);
  glow(0, 0, 262, '#54cbffb3');
  c.restore();
}
rect(0, 448, 1920, 120, fade(448, 120, '#21185d', '#101543'));
rect(0, 444, 1920, 7, '#65faff');
rect(0, 553, 1920, 6, '#f049df');
for (let x = 12; x < 1920; x += 44)
  path(x % 88 === 12 ? '#ed429e' : '#5c67dd', [x, 474], [x + 24, 474], [x + 50, 521], [x + 24, 521]);
rect(0, 559, 1920, 401, fade(559, 401, '#522494', '#201553', '#0d1031'));
for (let x = -3000; x < 5000; x += 152)
  path('#100e363e', [x, 559], [x + 5, 559], [960 + 2.6 * (x - 951), 960], [960 + 2.6 * (x - 960), 960]);
for (let i = 0; i < 8; i++) rect(0, 560 + 7 * i * i, 1920, 2, '#22145561');
glow(172, 604, 430, '#6e62fa55');
glow(1602, 604, 430, '#ed69ed55');
oval(960, 860, 647, 89, '#0c06276e');
fs.writeFileSync('assets/arcade/night-court.jpg', surface.toBuffer('image/jpeg', 90));
function paddle(red) {
  rect(-33, 16, 66, 206, '#1e1033', 14);
  rect(-28, 16, 56, 199, '#efbc70', 11);
  rect(-20, 16, 40, 198, '#8f4332', 9);
  rect(-11, 16, 22, 198, '#ed8941', 7);
  rect(-26, 184, 52, 18, '#312345', 4);
  oval(0, 0, 119, 133, '#1a1032');
  oval(0, -3, 113, 128, '#deb16b');
  oval(0, -11, 110, 122, '#fff3cc');
  oval(
    0,
    -15,
    109,
    120,
    red ? fade(-125, 240, '#ff8275', '#f82347', '#8a0436') : fade(-125, 240, '#61dcff', '#1977ed', '#15348d'),
  );
  for (let i = -9; i <= 9; i++)
    for (let j = -9; j <= 9; j++) if (i * i + j * j < 89) oval(i * 10, j * 11 - 14, 2.05, 2.05, '#19003327');
  oval(-46, -85, 28, 11, '#ffffff4a');
  path('#fbd88b', [-45, 98], [45, 98], [25, 133], [-25, 133]);
  rect(-20, 104, 40, 13, '#322154', 6);
}
for (const red of [true, false]) {
  surface = createCanvas(256, 384);
  c = surface.getContext('2d');
  c.translate(128, 146);
  paddle(red);
  fs.writeFileSync('assets/arcade/bat-' + (red ? 'red' : 'blue') + '.png', surface.toBuffer('image/png'));
}
surface = createCanvas(512, 512);
c = surface.getContext('2d');
for (const d of [1, -1]) {
  c.save();
  c.translate(256 + d * 87, 212);
  c.rotate(d * -0.67);
  c.scale(1.19, 1.19);
  paddle(d === -1);
  c.restore();
}
oval(266, 125, 68, 68, '#29143e');
oval(266, 122, 62, 62, fade(59, 124, '#ffffff', '#fffbcc', '#ffae54'));
oval(244, 90, 19, 11, 'white');
for (const [x, y] of [
  [50, 72],
  [458, 301],
  [72, 349],
  [372, 34],
])
  path(
    '#ffec78',
    [x, y - 35],
    [x + 8, y - 7],
    [x + 28, y],
    [x + 7, y + 7],
    [x, y + 35],
    [x - 7, y + 6],
    [x - 28, y],
    [x - 7, y - 6],
  );
fs.writeFileSync('assets/arcade/table-tennis.png', surface.toBuffer('image/png'));
