import { bodyOf, sculpt } from './body';
import { faceProfile } from './face';
import type { Look } from './catalog';
import { Model, smooth, tone, tau, type Ring } from './geometry';
import { details, wrist } from './wardrobe';
import { jewel } from './jewels';
import { head } from './head';
import { headwear } from './hats';
import { special, dress, crown, shoe, cuff as cuffTrim, ankle, dense, sleeveRows, type Ranges } from './special';

export type Bib = { color: string; shorts: string };

export type CastLook = Look & { mannequin?: boolean; evening?: 'cocktail' | 'ruffles' | 'dinner'; police?: { stick: boolean }; scrubs?: boolean; signature?: 'sari' | 'shawl' | 'guide' | 'waistcoat' | 'plume' | 'rosette' | 'satchel' | 'dhaka' | 'brocade' | 'wrap' | 'turban' | 'saffron' };
export function buildModel(l: CastLook, compact = false, bib?: Bib, dealerProp?: 'idle' | 'drink' | 'card', teamBand?: string, foldedLegs = false): Model {
  const m = new Model();
  m.compact = compact;
  // A Pahiran special garment replaces the studio outfit and its colours.
  const sp = special(l);
  const { skin, build } = l;
  const c = sp ? sp.top : l.fabric,
    t = sp ? sp.trim : l.trim;
  const o: string = sp ? '' : l.outfit;
  const ranges: Ranges = { suit: [0, 0], sleeves: [], legs: [] };
  const fine = (rows: Ring[]) => (sp ? dense(rows, 2) : rows);
  const male = l.frame === 'Male',
    jersey = !l.police && o === 'Jersey',
    hood = o === 'Hoodie',
    track = o === 'Track suit',
    daura = o === 'Daura',
    patasi = o === 'Haku Patasi',
    robe = o === 'Chuba',
    armor = o === 'Knight' || o === 'Sun knight',
    gala = !dealerProp && o === 'Gala';
  const gown = o === 'Crystal gown' || o === 'Rose gown';
  const coat = o === 'Lab coat';
  const cloth = coat ? '#fff7ed' : o === 'Vampire' ? '#38172e' : o === 'Ripped denim' ? '#285799' : c;
  const shortDress = l.evening === 'ruffles' || l.evening === 'cocktail';
  const dinner = l.evening === 'dinner';
  const skirt = patasi || robe || (gala && !male) || !!sp?.skirt;
  const body = bodyOf(l.frame, build),
    { bulk } = body;
  m.height = l.height / 170;
  const chest = (male ? 0.563 : 0.5) * body.shoulders + (hood ? 0.056 : 0);
  const hip = (male ? 0.432 : 0.495) * body.hips,
    mid = (male ? 0.43 : 0.365) * body.waist + (hood ? 0.066 : 0);
  const depth = 0.335 * (0.35 + 0.65 * bulk) + (hood ? 0.046 : 0);
  const pants =
      (l.police ? '#142242' : bib?.shorts) ??
      (sp?.pants === 'skin' ? skin : sp?.pants ?? (o === 'Ripped denim'
        ? '#294a77'
        : o === 'Ogre'
          ? '#493235'
          : daura
            ? '#f4eadc'
            : track
              ? c
              : '#242342')),
    metal = o === 'Sun knight' ? '#efad38' : '#9badc8',
    white = '#fff8ed',
    gold = '#ffbc38';
  const bottom = sp?.men ? sp.hem : daura ? 1.337 : 1.777;
  // Hem, hips, waist, ribs, chest, then shoulders sloping up to the neck.
  const collar = 0.2 * body.neck;
  const suit: Ring[] = smooth(
    [
      [bottom, 0.001, 0.001],
      [bottom, hip + 0.04, 0.35 * bulk],
      [bottom + 0.012, hip + 0.05, 0.358 * bulk],
      [1.93, hip + 0.036, 0.355 * bulk],
      [2.12, mid + (hip - mid) * 0.46 + 0.012, depth + 0.012],
      [2.3, mid + 0.004, depth + 0.004, 0.003],
      [2.46, mid + (chest - mid) * 0.25, depth + 0.028, 0.011],
      [2.64, mid + (chest - mid) * 0.64, depth + 0.052, 0.018],
      [2.84, chest * 0.985, depth + 0.064, 0.022],
      [2.98, chest + 0.008, depth + 0.026, 0.01],
      [3.07, chest * 0.93, depth * 0.94],
      [3.15, chest * 0.68 + 0.03, depth * 0.8],
      [3.235, collar + 0.03, collar + 0.03],
      [3.262, collar, collar],
      [3.259, 0.01, 0.01],
    ],
    m.compact || sp ? 1 : 3,
  );
  // A loose sleeveless bib replaces the covered jersey panel in the sports mesh.
  // Keep the kit visible at the collar, sleeves, socks and boots.
  if (bib) {
    for (const row of suit) {
      if (row[0] >= 3.2 || row[1] < 0.01) continue;
      row[1] += row[0] < 2.6 ? 0.085 : 0.045;
      row[2] += 0.055;
    }
  }
  if (dealerProp) {
    // Tailor horizontal bands to a continuous neckline around the shoulders.
    const front = (a: number) => Math.max(0, Math.cos(a));
    const neckline = (a: number) => 3.245 - (male ? .60 : .66) * front(a) ** (male ? 10 : 3.5);
    const inner = (a: number) => male ? 3.265 : neckline(a) + .055 + .025 * front(a);
    const band = (color: string, low: (a: number) => number, high: (a: number) => number, gloss: number) => {
      m.surface(color, 16, (a, row) => {
        const y = low(a) + (high(a) - low(a)) * row / 16;
        const upper = suit.findIndex((r, index) => index > 1 && r[0] >= y);
        const hi = suit[upper < 0 ? suit.length - 2 : upper];
        const lo = suit[upper < 0 ? suit.length - 3 : upper - 1];
        const t = Math.min(1, Math.max(0, (y - lo[0]) / (hi[0] - lo[0])));
        const radius = (k: 1 | 2) => lo[k] + (hi[k] - lo[k]) * t;
        return [radius(1) * Math.sin(a), y, radius(2) * Math.cos(a) + (lo[3] ?? 0) * (1-t) + (hi[3] ?? 0) * t];
      }, 64, gloss);
    };
    const edge = (a: number) => neckline(a) - .035;
    band(c, () => bottom, edge, .24);
    band(t, edge, neckline, .46);
    band(white, neckline, inner, .12);
    if (!male) band(skin, inner, () => 3.38, .10);
  } else {
    ranges.suit[0] = m.vertices.length / 11;
    m.rings(bib?.color ?? (armor ? metal : cloth), sp ? dense(suit, m.compact ? 2 : sp.men ? 7 : 5) : suit,
      sp ? (m.compact ? 56 : 112) : 48, armor ? 0.4 : 0.09);
    ranges.suit[1] = m.vertices.length / 11;
  }
  const bibEnd = bib ? m.vertices.length : 0;
  if (bib) {
    m.rings(c, [
      [1.76, hip + 0.12, 0.364 * bulk + 0.04],
      [1.82, hip + 0.15, 0.364 * bulk + 0.065],
    ]);
  }
  m.rings(skin, [
    [3.18, 0.19 * body.neck, 0.187 * body.neck],
    [3.256, 0.192 * body.neck, 0.188 * body.neck],
    [3.32, 0.18 * body.neck, 0.18 * body.neck],
    [3.39, 0.187 * body.neck, 0.19 * body.neck],
    [3.5, 0.235, 0.22],
    [3.794, 0.256, 0.253],
  ]);
  if (!dealerProp) m.rings(sp?.collar ?? t, [
    [3.196, collar + 0.082, collar + 0.075],
    [3.262, collar + 0.045, collar + 0.042],
    [3.278, collar + 0.022, collar + 0.02],
    [3.268, collar - 0.03, collar - 0.03],
  ]);
  m.rings(pants, [
    [1.44, 0.05, 0.05],
    [1.49, hip * 0.45, 0.13],
    [1.6, hip * 0.8, 0.21 * bulk],
    [1.74, hip + 0.01, 0.315 * bulk],
    [1.86, hip, 0.316 * bulk],
  ]);
  let skirtRows: Ring[] = [];
  if (shortDress) {
    // Fitted knee-length skirt or three overlapping flared tiers.
    const tiers = l.evening === 'ruffles' ? 3 : 1;
    for (let i = 0; i < tiers; i++) {
      const low = .94 + i * .34, high = tiers === 1 ? 2.02 : low + .41;
      const hem = tiers === 1 ? .6 : .82 - i * .08;
      const top = tiers === 1 ? .53 : hem - .14;
      m.rings(c, [[low,.02,.02],[low,hem,hem*.75],[low+.05,hem+.008,hem*.75],
        [high,top,top*.76]], 36,.22);
      m.rings(t,[[low,hem+.005,hem*.75+.005],[low+.026,hem+.012,hem*.75+.005]]);
    }
  } else if (skirt && !foldedLegs && !sp) {
    const w = (gala ? 0.99 : 0.728) * bulk;
    skirtRows = [
      [0.33, 0.001, 0.001],
      [0.33, w, 0.55 * bulk],
      [0.61, w * 0.943, 0.512 * bulk],
      [1.77, hip + 0.091, 0.4 * bulk],
      [2.019, hip + 0.035, 0.37 * bulk],
    ];
    m.rings(c, dense(skirtRows, 4)); // rows in between, so the cloth follows the seat
    for (const y of [0.362, 0.478])
      m.rings(t, [
        [y, w + 0.004, 0.555 * bulk],
        [y + 0.066, w, 0.549 * bulk],
      ]);
  }
  if (patasi || daura || robe || armor || gala) {
    m.rings(armor ? '#492e35' : t, [
      [1.919, hip + 0.069, 0.394 * bulk],
      [2.064, Math.max(mid + 0.044, hip + 0.035), Math.max(depth + 0.054, 0.39 * bulk)],
    ]);
    m.ball(gold, 0, 1.986, 0.398 * bulk, 0.12, 0.099, 0.047, 0, 12, 0.5);
  }
  if ((patasi || robe) && !foldedLegs && skirtRows.length) {
    // Woven bands that lie on the skirt whatever its shape.
    const [, , low, high] = skirtRows,
      on = (y: number, k: 1 | 2) => low[k] + ((high[k] - low[k]) * (y - low[0])) / (high[0] - low[0]) + 0.006;
    for (let i = 0; i < 5; i++) {
      const y = 0.65 + i * 0.133;
      m.rings(i % 2 ? t : gold, [
        [y, on(y, 1), on(y, 2)],
        [y + 0.033, on(y + 0.033, 1), on(y + 0.033, 2)],
      ]);
    }
  }
  if (l.signature === 'sari' || l.signature === 'shawl') {
    // A continuous wrap extends over the shoulder and diagonally across the back.
    const shawl = l.signature === 'shawl';
    const edge = (a: number) => 2.68 + .43 * Math.sin(a);
    const layer = (color: string, from: number, to: number, offset: number) =>
      m.surface(color, 5, (a, row) => {
        const across = from + (to - from) * row / 5;
        return [(chest + .035 + offset) * Math.sin(a),
          edge(a) + across, (depth + .125 + offset) * Math.cos(a)];
      }, 44, .13);
    layer(c, -.29, .12, 0);
    layer(t, -.29, -.24, .009);
    layer(shawl ? '#c9a36c' : t, .074, .12, .009);
    if (shawl) layer('#ad635b', -.09, -.055, .009);
  }
  if(l.scrubs){
    // Piped V neck, contrasting ID tag and pen pocket on the scrub top.
    for(const side of [-1,1])m.stroke(white,[[side*.24,3.14,.27,.03],[side*.15,3,.406,.028],[0,2.81,.46,.024]]);
    m.ball(white,-.26,2.65,.409,.122,.084,.018);
    m.ball('#208490',-.26,2.68,.428,.095,.017,.012);
    m.stroke('#243a62',[[.22,2.57,.411,.023],[.22,2.78,.427,.023]]);
    m.ball(c,.25,2.49,.393,.14,.14,.025);
  }
  if (l.police) {
    m.rings('#171f32', [[1.78,hip+.08,.39],[1.97,hip+.08,.39]]);
    m.ball(gold,0,1.87,.396,.12,.079,.025);
    for(const side of [-1,1]){
      m.ball('#162950',side*.51,3.12,0,.24,.055,.17);
      m.ball(gold,side*.53,3.16,.065,.046,.03,.04);
      m.ball('#203b69',side*.27,2.77,.393,.19,.065,.039);
      m.ball(gold,side*.27,2.77,.43,.13,.017,.012);
      m.ball('#3975ba',side*.27,2.54,.373,.17,.13,.042);
    }
    for(let i=0;i<4;i++)m.ball('#183865',0,2.14+i*.21,.415,.024,.024,.022);
    if(l.hat==='Captain')m.stroke('#172746',[[0,3.16,.29,.08],[0,2.95,.43,.046],[0,2.42,.45,.1],[0,2.35,.45,.01]]);
  }
  const style = l.signature;
  if (style === 'brocade' || style === 'dhaka') {
    // Woven diamond panels with contrasting centres.
    for (const side of [-1, 1]) for (let row = 0; row < 7; row++) {
      const x = side * (style === 'dhaka' && row % 2 ? .26 : .115);
      const y = 2.14 + row * .143, z = depth + .04 - x*x*.54;
      m.stroke(t, [[x,y+.077,z,.014],[x+.075,y,z,.015],[x,y-.077,z,.014],[x-.075,y,z,.015],[x,y+.077,z,.014]]);
      m.ball(gold,x,y,z,.032,.037,.022,0,8);
    }
  }
  if (style === 'plume' || style === 'rosette' || style === 'satchel' || style === 'dhaka' || style === 'wrap') {
    const side = style === 'rosette' || style === 'satchel' ? -1 : 1;
    const sash = style === 'satchel' ? '#107961' : style === 'wrap' ? '#ecd6b9' : '#fff6ef';
    for (const back of [-1,1]) {
      m.stroke(sash, [[side*.42,3.18,0,.115],[side*.37,3.04,back*.32,.12],
        [side*.08,2.61,back*(depth+.065),.116],[-side*.35,2.04,back*.29,.115]]);
    }
    if (style === 'satchel') {
      m.ball('#17609a',.51,1.76,.24,.25,.3,.155);
      for (const x of [.39,.52,.65]) m.ball('#ffd339',x,1.78,.394,.059,.11,.025);
    }
    if (style === 'plume' || style === 'rosette') {
      m.ball('#dedbdd',0,2.33,.49,.157,.157,.045);
      m.ball(gold,0,2.33,.535,.09,.09,.028);
    }
  }
  if (style === 'turban' || style === 'saffron') {
    for (const side of [-1,1]) m.stroke(t, [[side*.31,1.42,.52,.1],[side*.28,2.1,.38,.095],
      [side*.31,2.75,.36,.11],[side*.34,3.13,.18,.12],[side*.29,3.06,-.29,.11]]);
  }
  if (l.signature === 'guide') {
    m.ball('#343e49', 0, 2.47, -.42, .43, .57, .21);
    for (const side of [-1, 1]) m.stroke('#45414b', [
      [side*.31,2.04,.28,.048],[side*.39,2.79,.32,.056],[side*.34,3.15,.08,.06],
      [side*.33,3.06,-.25,.056],[side*.30,2.57,-.44,.052],
    ]);
    for (const y of [2.15,2.38,2.61,2.84]) m.rings(tone(c,.82), [
      [y,mid+.06,depth+.055],[y+.025,mid+.064,depth+.055],
    ]);
  }
  if (hood) m.ball(tone(c, 0.77), 0, 3.083, -0.241, chest * 0.923, 0.34, 0.372);
  if (patasi || robe || daura) {
    m.stroke(
      t,
      [
        [-chest * 0.667, 3.17, 0.172, 0.071],
        [-chest * 0.427, 2.903, depth + 0.052, 0.084],
        [0.045, 2.515, depth + 0.063, 0.078],
        [mid * 0.716, 2.016, 0.277, 0.067],
      ],
      12,
    );
  }
  if (armor) {
    m.rings(c, dense([
      [0.91, 0.015, 0.015, -0.4],
      [0.923, hip * 1.39, 0.094, -0.43],
      [2.39, chest, 0.12, -0.38],
      [3.06, chest * 0.92, 0.13, -0.29],
    ], 6));
    for (let i = 0; i < 3; i++) {
      const y = 2.09 + i * 0.119;
      m.rings(
        tone(metal, 0.735 + i * 0.051),
        [
          [y, mid + 0.061, depth + 0.065],
          [y + 0.097, mid + 0.028, depth + 0.049],
        ],
        32,
        0.4,
      );
    }
  }
  for (const s of [-1, 1]) {
    if (foldedLegs) {
      // Build the seated silhouette directly. Each ankle rests on the opposite
      // thigh, with a lower and upper shin crossing in front of the robe.
      const lift = s > 0 ? .22 : 0;
      const cloth = tone(c, s > 0 ? .98 : .79);
      m.ball(c, s*.34, 1.49, .14, .54, .33, .55);
      m.stroke(cloth, [
        [s*.16,1.65,.02,.31], [s*.66,1.5,.24,.31],
        [s*.96,1.41,.49,.25], [s*.94,1.4,.72,.23],
        [s*.58,1.43+lift*.36,.88,.20], [0,1.51+lift,.91,.17],
        [-s*.52,1.77+lift*.5,.73,.13],
      ], 14);
      m.stroke(t, [[-s*.32,1.66+lift*.68,.81,.157],[-s*.43,1.73+lift*.56,.77,.15]],12);
      m.stroke(skin, [[-s*.42,1.73+lift*.56,.77,.116],[-s*.68,1.84+lift*.4,.62,.12],
        [-s*.87,1.86+lift*.33,.49,.093],[-s*.97,1.84+lift*.33,.43,.012]],12);
      // Bent elbows and overlapping palms above the ankles.
      m.stroke(c, [[s*.48,3.04,0,.14],[s*.65,2.8,.04,.21],[s*.74,2.32,.16,.17]],12);
      m.stroke(skin, [[s*.74,2.36,.16,.14],[s*.73,2.21,.21,.15],
        [s*.52,2.05,.48,.14],[s*.18,1.99+lift*.35,.66,.09]],12);
      m.ball(skin,s*.075,1.99+lift*.35,.67,.24,.066,.123);
      continue;
    }
    const legStart = m.vertices.length / 11;
    // Under a long tunic or coat the thighs stay inside the cloth.
    const tucked = bottom < 1.7 || coat || o === 'Hip hop';
    const leg = Math.min(0.222 * body.thigh, tucked ? (hip * 0.43 + 0.01) / 1.14 : 1),
      calf = 0.222 * body.calf,
      x = s * Math.max(hip * 0.57, leg * 1.04),
      boot = 0.205 * (0.5 + 0.5 * body.calf),
      // Round legs: as deep as they are wide, a little more at the calf and the front of the thigh.
      strong = 0.03 * body.muscle;
    if ((!skirt || shortDress) && !gown) {
      const legFirst = m.vertices.length / 11;
      m.rings(jersey || shortDress ? skin : dinner ? c : pants, fine([
        [0.145, 0.115, 0.13, 0, x],
        [0.37, 0.135 * body.calf, 0.146, 0, x],
        [0.5, calf * 0.68, calf * 0.74, -0.018, x],
        [0.62, calf * (0.79 + strong), calf * (0.9 + strong), -0.04, x + s * 0.004],
        [0.73, calf * (0.84 + strong * 2), calf * (0.96 + strong * 3), -0.05, x + s * 0.01],
        [0.84, calf * 0.79, calf * 0.86, -0.03, x + s * 0.005],
        [0.92, calf * 0.74, calf * 0.79, 0.006, x],
        [0.98, calf * 0.76, calf * 0.82, 0.022, x],
        [1.05, (calf + leg) * 0.39, (calf + leg) * 0.42, 0.016, x],
        [1.13, leg * (0.86 + strong), leg * (0.93 + strong * 2), 0.012, x],
        // End bare legs inside the hem so bent hips cannot pierce the garment.
        [1.203, leg * 0.92, leg * 0.98, 0.006, x],
        ...(jersey || shortDress ? [] : [
          [1.42, leg * 1.02, leg * 1.08, 0.004, x],
          [1.62, leg * 1.05, leg * 1.12, 0, x],
          [1.806, leg, leg * 1.06, 0, x],
        ] as Ring[]),
      ]), sp ? (m.compact ? 40 : 64) : 32);
      ranges.legs.push([legFirst, m.vertices.length / 11]);
      if (sp) ankle(m, l, x, leg);
      if (jersey) {
        m.rings(pants, [
          [1.137, leg * 1.08, leg * 1.16, 0.004, x],
          [1.4, leg * 1.1, leg * 1.2, 0.002, x],
          [1.6, leg * 1.07, leg * 1.2, 0, x * 0.98],
          [1.76, leg * 0.92, leg * 1.14, 0, x * 0.92],
          [1.85, leg * 0.68, leg * 0.8, 0, x * 0.85],
        ]);
        m.rings(t, [
          [1.139, leg * 1.1, leg * 1.18, 0.004, x],
          [1.2, leg * 1.106, leg * 1.19, 0.004, x],
        ]);
        m.rings(white, [
          [0.211, 0.158 * body.calf, 0.172, 0, x],
          [0.42, calf * 0.71, calf * 0.77, -0.006, x],
          [0.603, calf * 0.84 + 0.005, calf * 0.95 + 0.008, -0.036, x],
        ]);
        m.rings(c, [
          [0.5, calf * 0.77 + 0.008, calf * 0.86 + 0.012, -0.02, x],
          [0.562, calf * 0.82 + 0.008, calf * 0.92 + 0.012, -0.03, x],
        ]);
      }
      if (o === 'Ripped denim') {
        for (let i = 0; i < 3; i++) {
          const y = 0.725 + i * 0.148;
          m.ball(i === 1 ? skin : '#172042', x, y, 0.176 + i * 0.012, 0.138, 0.039, 0.021, s * 0.15, 12);
          m.ball('#b6d7ea', x, y - 0.023, 0.19 + i * 0.012, 0.151, 0.012, 0.018, s * 0.15, 10);
        }
      }
      if (o === 'Hip hop')
        m.rings(pants, [
          [0.358, leg * 0.88, 0.178, 0, x],
          [0.494, leg * 1.14, 0.234, 0, x],
          [1.61, leg * 1.23, 0.307, 0, x],
        ]);
      if (track)
        m.stroke(t, [
          [x + s * leg, 0.42, 0, 0.005],
          [x + s * leg * 0.82, 0.806, -0.04, 0.021],
          [x + s * leg * 0.765, 1.07, 0, 0.022],
          [x + s * leg, 1.65, 0, 0.024],
        ]);
    }
    if (l.shoes && l.shoes !== 'Default') shoe(m, l.shoes, x, boot, skin, s);
    else {
    const defaultShoe = armor ? metal : sp ? '#2e2426' : daura || skirt ? '#462738' : c;
    const shoe = l.police ? '#151e2b' : l.shoeColor && l.shoeColor !== 'Original' ? l.shoeColor : defaultShoe;
    m.rings(
      shoe,
      [
        [0.064, boot, 0.35, 0.117, x],
        [0.151, boot, 0.355, 0.125, x],
        [0.211, boot * 0.95, 0.33, 0.108, x],
        [0.269, boot * 0.79, 0.237, 0.04, x],
        [0.358, boot * 0.756, 0.178, 0, x],
        [0.359, 0.005, 0.005, 0, x],
      ],
      22,
    );
    m.rings(
      white,
      [
        [0.018, 0.01, 0.01, 0.119, x],
        [0.026, boot, 0.377, 0.119, x],
        [0.102, boot * 1.044, 0.38, 0.12, x],
      ],
      24,
    );
    for (let i = 0; i < 3; i++)
      m.ball(t, x, 0.256 - i * 0.022, 0.296 + i * 0.052, 0.105, 0.019, 0.022, 0, 10);
    }
    const armStart = m.vertices.length / 11;
    m.limbs.push({ first: legStart, end: armStart, side: s, arm: false, pivot: x });
    // Arms taper from the shoulder and turn forward at the wrist. `u` is the upper arm, `r` the
    // forearm; muscle rounds the shoulder, biceps and forearm and tightens the elbow.
    const u = 0.172 * body.arm,
      r = 0.172 * body.forearm,
      k = body.muscle,
      palm = body.hand;
    // Wide hips and big thighs push the hands out so they hang beside the body.
    const arm = Math.max(chest + 0.12 + u * 0.12, hip + (skirt ? 0.1 : 0.045) + 0.17 * palm);
    const sx = s * (chest - 0.01),
      ax = s * arm,
      hand = s * (arm + 0.075),
      along = (y: number) => sx + (ax - sx) * Math.min(1, Math.max(0, (2.93 - y) / 0.63)) ** 0.85;
    const armRows: Ring[] = [
      [1.657, 0.1 * (0.5 + 0.5 * body.forearm), 0.1 * (0.5 + 0.5 * body.forearm), 0.138, hand],
      [1.76, r * 0.68, r * 0.66, 0.112, hand],
      [1.87, r * 0.76, r * 0.77, 0.086, hand - s * 0.004],
      [1.99, r * (0.89 + 0.05 * k), r * (0.91 + 0.05 * k), 0.056, ax + s * 0.055],
      [2.1, r * (0.95 + 0.09 * k), r * (0.96 + 0.09 * k), 0.028, ax + s * 0.036],
      [2.2, r * (0.92 + 0.06 * k), r * (0.93 + 0.04 * k), 0.006, ax + s * 0.018],
      [2.3, (u + r) * 0.41, (u + r) * 0.43, -0.004, ax],
      [2.39, u * (0.86 - 0.02 * k), u * (0.9 - 0.02 * k), 0.006, along(2.39)],
      [2.5, u * (0.92 + 0.09 * k), u * (0.95 + 0.13 * k), 0.014 + 0.012 * k, along(2.5)],
      [2.61, u * (0.95 + 0.13 * k), u * (0.98 + 0.17 * k), 0.014 + 0.012 * k, along(2.61)],
      [2.72, u * (0.97 + 0.04 * k), u * (0.99 + 0.07 * k), 0.006, along(2.72)],
      [2.86, u * (1 + 0.13 * k), u * (1 + 0.1 * k), 0, along(2.86)],
      [2.97, u * (0.93 + 0.1 * k), u * (0.94 + 0.08 * k), 0, sx],
      [3.05, u * 0.55, u * 0.6, 0, sx - s * 0.02],
    ];
    m.rings(skin, smooth(armRows, m.compact || sp ? 1 : 2));
    const sleeve = sp ? sp.sleeve : dinner ? 1.77 : l.police ? 2.49 : dealerProp ? 2.23 : coat
      ? 1.93
      : gown || o === 'Ogre' || o === 'Ripped denim' || jersey || patasi || (gala && !male) || armor
        ? 2.67
        : 2.219;
    const cuff = along(sleeve),
      cuffR = u * (1 + 0.12 * k);
    const sleeveFirst = m.vertices.length / 11;
    // Long sleeves follow the bent arm so it cannot show through.
    const fitted = sleeve < 2.4 ? sleeveRows(armRows, sleeve, u * (1 + 0.08 * k), sx, s) : undefined;
    m.rings(
      sp?.sleeveColor ?? (dinner ? c : shortDress ? skin : dealerProp || l.signature === 'waistcoat' ? white : armor ? metal : cloth),
      fitted ?? fine(smooth([
        [sleeve, 0.06, 0.06, 0, cuff],
        [sleeve, cuffR * 1.13, cuffR * 1.16, 0.004, cuff],
        [(sleeve + 2.9) / 2, u * (1.17 + 0.1 * k), u * (1.2 + 0.1 * k), 0.004, along((sleeve + 2.9) / 2)],
        [2.9, u * (1.17 + 0.12 * k), u * (1.2 + 0.08 * k), 0, along(2.9)],
        [3.0, u * (1.06 + 0.12 * k), u * (1.12 + 0.06 * k), 0, sx - s * 0.012],
        [3.075, u * (0.84 + 0.12 * k), u * (0.93 + 0.05 * k), 0, sx - s * 0.04],
        [3.128, u * 0.5, u * 0.62, 0, sx - s * 0.085],
        [3.142, 0.02, 0.03, 0, sx - s * 0.13],
      ], m.compact || sp ? 1 : 2)),
      sp ? (m.compact ? 32 : 56) : 30,
      armor ? 0.4 : 0.09,
    );
    ranges.sleeves.push([sleeveFirst, m.vertices.length / 11]);
    // Where the sleeve ends: [height, width, depth, z, x].
    const [, endW, endD, endZ = 0, endX = 0]: Ring = fitted ? fitted[1] : [sleeve, cuffR * 1.14, cuffR * 1.17, 0.004, cuff];
    if (sp) cuffTrim(m, l, [sleeve, endW * 1.02, endD * 1.02, endZ, endX]);
    else m.rings(t, [
      [sleeve - 0.012, endW * 1.02, endD * 1.02, endZ, endX],
      [sleeve + 0.05, endW * 1.035, endD * 1.035, endZ, endX],
    ]);
    m.rings(sp ? (sp.sleeve < 2 ? cloth : skin) : armor ? metal : t, [
      [1.682, r * 0.816, r * 0.841, 0.123, hand],
      [1.785, r * 0.834, r * 0.831, 0.107, hand],
    ]);
    // A relaxed fist. Taper the palm at the wrist and curl each finger
    // independently around it, keeping the thumb on the inside of the grip.
    m.rings(
      skin,
      [
        [1.362, 0.061 * palm, 0.089 * palm, 0.147, hand],
        [1.423, 0.15 * palm, 0.19 * palm, 0.155, hand],
        [1.521, 0.178 * palm, 0.2 * palm, 0.152, hand + s * 0.006],
        [1.616, 0.152 * palm, 0.164 * palm, 0.147, hand],
        [1.698, 0.121 * palm, 0.124 * palm, 0.128, hand],
      ],
      20,
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.153 + (i - 1.5) * 0.097 * palm;
      const y = 1.387 + [0.064, 0.021, 0, 0.004][i];
      const r = (i === 0 ? 0.057 : 0.065) * palm;
      m.stroke(
        skin,
        [
          [hand + s * 0.094 * palm, y + 0.137, z, r * 0.8],
          [hand + s * 0.114 * palm, y + 0.038, z, r * 1.08],
          [hand + s * 0.075 * palm, y - 0.038, z, r],
          [hand - s * 0.033 * palm, y - 0.057, z, r * 0.94],
          [hand - s * 0.107 * palm, y - 0.012, z, r * 0.9],
          [hand - s * 0.112 * palm, y + 0.042, z, r * 0.34],
        ],
        m.compact ? 10 : 14,
        0.066,
      );
    }
    m.stroke(
      skin,
      [
        [hand - s * 0.044, 1.621, 0.222, 0.086 * palm],
        [hand - s * 0.108, 1.566, 0.286, 0.095 * palm],
        [hand - s * 0.174, 1.498, 0.27, 0.078 * palm],
        [hand - s * 0.179, 1.461, 0.22, 0.061 * palm],
        [hand - s * 0.162, 1.454, 0.174, 0.019 * palm],
      ],
      16,
    );
    if (s === 1 && dealerProp === 'drink') {
      m.rings('#edb659', [[1.35,.115,.115,.30,hand],[1.66,.16,.16,.30,hand]], 20, .36);
      m.ball('#fff1bb',hand,1.66,.30,.16,.025,.16);
      m.stroke('#df5268', [[hand,1.67,.30,.019],[hand+.06,1.87,.30,.019]]);
    } else if (s === 1 && dealerProp === 'card') {
      m.rings('#fff4db', [[1.39,.24,.028,.32,hand],[1.87,.24,.028,.32,hand]], 4);
      m.ball('#b52546', hand,1.64,.35,.065,.099,.014,0,4);
    }
    if (teamBand) m.rings(teamBand, [
      [sleeve + .06, endW * 1.1, endD * 1.1, endZ, endX],
      [sleeve + .18, endW * 1.14, endD * 1.14, endZ, endX],
    ]);
    if(l.police?.stick && s===1){
      m.stroke('#83532d',[[hand+.21,.05,.54,.046],[hand,1.51,.24,.05],[hand-.04,1.85,.17,.049]],12);
      m.stroke('#35251e',[[hand+.03,1.31,.28,.058],[hand-.04,1.85,.17,.058]],12);
    }
    wrist(m, l, hand - s * 0.016, r, s);
    if (s === 1) tattoo(m, l, arm, r);
    m.limbs.push({ first: armStart, end: m.vertices.length / 11, side: s, arm: true, pivot: sx });
    if ((jersey && !bib) || track) {
      m.stroke(t, [
        [0, 2.71, depth + 0.101, 0.039],
        [s * chest * 0.51, 2.85, depth * 0.94 + 0.038, 0.047],
        [s * chest * 0.933, 3.043, depth * 0.395, 0.041],
      ]);
      m.stroke(t, [
        [0, 2.596, depth + 0.077, 0.012],
        [s * chest * 0.48, 2.703, depth + 0.013, 0.013],
        [s * chest * 0.881, 2.879, depth * 0.673, 0.014],
      ]);
    }
    if (hood) {
      m.stroke(tone(c, 0.77), [
        [s * 0.309, 2.014, depth * 0.754, 0.02],
        [s * 0.28, 2.084, depth * 0.849, 0.022],
        [s * 0.166, 2.189, depth, 0.018],
        [0, 2.188, depth + 0.012, 0.013],
      ]);
      m.stroke(white, [
        [s * 0.12, 3.188, 0.269, 0.019],
        [s * 0.15, 3.043, depth + 0.015, 0.018],
        [s * 0.138, 2.698, depth + 0.135, 0.017],
      ]);
      m.ball(gold, s * 0.138, 2.698, depth + 0.135, 0.026, 0.046, 0.024);
    }
    if (armor) {
      m.rings(
        metal,
        [
          [2.776, 0.269 * bulk, 0.295, 0, sx],
          [2.96, 0.27 * bulk, 0.286, 0, sx],
          [3.135, 0.209, 0.21, 0, sx],
          [3.207, 0.025, 0.021, 0, sx],
        ],
        18,
        0.55,
      );
      m.rings(
        gold,
        [
          [2.769, 0.277 * bulk, 0.301, 0, sx],
          [2.821, 0.278 * bulk, 0.3, 0, sx],
        ],
        24,
        0.5,
      );
    }
    if (gala || patasi || armor) {
      for (let i = 0; i < 9; i++)
        m.ball(
          gold,
          s * i * 0.04,
          2.738 + i * i * 0.005,
          depth + 0.103 - 0.00199 * i * i,
          0.033,
          0.037,
          0.033,
          0,
          10,
          0.42,
        );
    }
  }
  if (track)
    m.stroke(white, [
      [0, 1.803, 0.368 * bulk, 0.021],
      [0, 2.243, depth + 0.008, 0.021],
      [0, 2.873, depth + 0.094, 0.02],
      [0, 3.224, 0.293, 0.018],
    ]);
  if (!bib && (jersey || armor) && l.necklace === 'None' && (!l.jewel || l.jewel === 'None'))
    m.ball(gold, 0, 2.406, depth + 0.047, 0.083, 0.106, 0.043, 0, 10, 0.4);
  if (dealerProp) {
    const doubleBreasted = male && build === 'Full';
    if (dinner) {
      m.stroke(t, [[0,3.15,.335,.056],[0,2.93,.438,.076],[0,2.66,.42,.026]]);
      for (const side of [-1, 1]) {
        m.stroke(tone(c,.68),[[side*.25,3.17,.268,.075],[side*.19,2.94,.402,.067],[0,2.56,.402,.016]]);
      }
    } else if (male) {
      for (const side of [-1, 1]) {
        m.ball(doubleBreasted ? '#381c32' : '#182335', side*.083,3.12,depth+.045,.10,.064,.045,side*.20);
      }
    }
    for (const y of [2.57, 2.40, 2.23]) {
      for (const x of doubleBreasted ? [-.15,.15] : [0])
        m.ball(t,x,y,depth + .018 + (y-2.23)*.16,.034,.035,.023,0,12,.55);
    }
    if (!doubleBreasted && male)
      m.stroke(white, [[.24,2.81,depth+.034,.024],[.30,2.86,depth+.014,.034],[.34,2.83,depth-.006,.021]]);
  } else if (sp) dress(m, l, sp, { bulk, hip, mid, depth, chest, male, skin, suit }, ranges);
  else details(m, l, { bulk, hip, mid, depth, chest });
  // Gamepal Jewellery pieces go over any outfit, before the chest is shaped so they follow it.
  jewel(m, l, { depth });
  // Curve the finished torso, clothes included. The dealer's fitted bodice has its own cups.
  const violetBodice = !!dealerProp && !male;
  sculpt(m, body, { chest, mid, hip, depth }, male, armor || violetBodice);
  if (violetBodice) shapeBodice(m, chest, depth);
  const v = m.vertices;
  for (let i = 0; i < v.length; i += 11) {
    const x = Math.abs(v[i]) / chest;
    const y = v[i + 1] / m.height;
    // Fluorescent fabric stays legible on the shaded side at midfield zoom.
    if (i < bibEnd) {
      v[i + 6] *= 1.5;
      v[i + 7] *= 1.35;
      v[i + 8] *= 1.25;
    }
    // Bake broad contact shadows once, without extra passes on the phone.
    const neck = Math.max(0, Math.min(1, (y - 2.82) / 0.59)) * Math.max(0, 1 - x * x * 0.67);
    const underArm = Math.max(0, 1 - Math.abs(1 - x) * 3) * Math.max(0, 1 - Math.abs(y - 2.55) * 2.45);
    const shortHem = jersey && y < 1.137 ? Math.max(0, 1 - (1.137 - y) * 7) : 0;
    const sleeve = x > 0.91 && y < 2.649 && y > 2.4 ? (y - 2.4) * 4 : 0;
    const shadow = 0.42 * neck + 0.18 * underArm + 0.28 * shortHem + 0.16 * sleeve;
    v[i + 6] *= 1 - shadow * 0.87;
    v[i + 7] *= 1 - shadow;
    v[i + 8] *= 1 - shadow * 0.92;
  }
  const profile = faceProfile(l);
  m.scale = l.headSize / 100;
  m.offset = 3.345 * m.height + (0.84 + Math.max(0, profile.chin - 0.84) * 0.82) * m.scale;
  m.headStart = m.vertices.length / 11;
  if (l.mannequin) {
    // A smooth display head, without features or hair.
    const w = profile.temple * 0.86;
    m.ball(skin, 0, -0.06, 0.02, w * 0.92, 0.8, w * 0.92 + 0.08, 0, m.compact ? 16 : 32, 0.35);
    m.rings(skin, [[-0.95, 0.2, 0.2], [-0.62, 0.24, 0.24]], 24, 0.35);
    if (l.hat !== 'None') headwear(m, l, w * 0.92 + 0.04);
  } else {
    // Meshes use 16-bit indices. Under a heavily embroidered outfit, build the head again
    // with fewer hair strands until everything fits.
    const undo = m.mark();
    for (;;) {
      head(m, l, profile);
      if (sp) crown(m, l, profile.temple, false);
      if (compact || m.hairSaving === 2 || m.vertices.length / 11 <= 65535) break;
      m.hairSaving++;
      undo();
    }
  }
  if (sp && l.mannequin) crown(m, l, profile.temple, true);
  // The last resort is the lighter mesh, rather than a corrupt one.
  if (!compact && m.vertices.length / 11 > 65535)
    return buildModel(l, true, bib, dealerProp, teamBand, foldedLegs);
  if(l.police && l.hat==='Beret'){
    m.ball('#16274a',0,.555,.884,.116,.141,.026);
    m.ball(gold,0,.555,.91,.067,.09,.018);
  }
  if (style === 'rosette' || style === 'plume') {
    if (style === 'plume') {
      m.ball('#175457',.2,1.05,.55,.107,.335,.06,-.5);
      m.ball('#26a2a3',.29,1.22,.601,.076,.104,.028,-.5);
      m.ball('#21254f',.29,1.22,.63,.042,.061,.02);
    }
    for (let i=0;i<12;i++) {
      const a = i*tau/12;
      m.ball(gold,.186*Math.sin(a),.74+.186*Math.cos(a),.79,.06,.06,.035,0,8);
    }
    m.ball('#e99b26',0,.74,.805,.19,.19,.07);
    m.ball('#a51d39',0,.74,.875,.066,.066,.033);
    m.ball(gold,0,.47,.853,.045,.075,.03);
    if (style === 'rosette') for (let i=0;i<6;i++)
      m.ball('#ce1631',-.65+.12*Math.sin(tau*i/6),.51+.12*Math.cos(tau*i/6),.54,.099,.1,.066);
  }
  if (style === 'turban' || style === 'saffron') {
    for (let i=0;i<4;i++) m.ball(i%2 ? c : t,0,.47+i*.119,0,.92-i*.047,.24,.92-i*.047,i%2 ? .14 : -.14);
    m.ball('#b92a25',0,.23,.818,.04,.115,.025);
  }
  return m;
}
/** The casino dealer's bodice: a rounded cup on each side. */
function shapeBodice(m: Model, chest: number, depth: number) {
  const v = m.vertices,
    fullness = 0.32;
  for (let i = 0; i < v.length; i += 11) {
    const x = Math.abs(v[i]) / chest,
      y = v[i + 1] / m.height,
      z = v[i + 2];
    if (x >= 1 || y <= 2.32 || y >= 3.2 || z <= 0) continue;
    const a = (Math.PI * (y - 2.32)) / 0.88,
      rise = Math.sin(a) ** 2,
      cup = (x - 0.49) / 0.43,
      width = 0.18 + Math.exp(-cup * cup),
      slope = (-2 * cup * Math.exp(-cup * cup)) / 0.43,
      contour = (1 - x * x) * width,
      d = Math.min(1, z / depth),
      dx = (((1 - x * x) * slope - 2 * x * width) * Math.sign(v[i])) / chest,
      dy = (Math.PI * Math.sin(2 * a)) / (0.88 * m.height),
      nz = v[i + 5] / (1 + (z < depth ? (fullness * rise * contour) / depth : 0)),
      crease = 0.16 * rise * Math.exp(-40 * x * x) * d;
    v[i] += Math.sign(v[i]) * 0.11 * rise * x * d;
    for (let channel = 6; channel <= 8; channel++) v[i + channel] *= 1 - crease;
    v[i + 2] += fullness * rise * contour * d;
    v[i + 3] -= nz * fullness * rise * dx * d;
    v[i + 4] -= nz * fullness * dy * contour * d;
    v[i + 5] = nz;
  }
}

function tattoo(m: Model, l: Look, x: number, r: number) {
  const ink = '#252038';
  if (l.tattoo === 'None') return;
  if (l.tattoo === 'Bands') {
    for (const y of [1.91, 2.014])
      m.rings(ink, [
        [y, r * 0.921, r * 0.949, 0.073, x + 0.071],
        [y + 0.057, r * 0.951, r * 0.969, 0.058, x + 0.062],
      ]);
    return;
  }
  const mark = (a: number, b: number): [number, number, number, number] => [
    x + 0.067 + a,
    2 + b,
    0.059 + r * 0.88 - (a * a) / (2 * r) - b * 0.157,
    0.012,
  ];
  if (l.tattoo === 'Sun') {
    m.ball(ink, x + 0.067, 2, 0.061 + r * 0.88, 0.05, 0.049, 0.016);
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      m.stroke(ink, [
        mark(0.066 * Math.sin(a), 0.066 * Math.cos(a)),
        mark(0.098 * Math.sin(a), 0.098 * Math.cos(a)),
      ]);
    }
  } else if (l.tattoo === 'Bolt')
    m.stroke(ink, [mark(0.057, 0.113), mark(-0.034, 0.002), mark(0.034, 0.002), mark(-0.057, -0.119)]);
  else
    m.stroke(ink, [
      mark(-0.105, -0.048),
      mark(-0.032, 0.09),
      mark(0.013, 0.01),
      mark(0.053, 0.057),
      mark(0.11, -0.048),
    ]);
}
