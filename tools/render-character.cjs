// Offline thumbnail renderer. See docs/VISUAL_ASSETS.md for setup.
const { chromium } = require('playwright');
const fs = require('node:fs');
const esbuild = require('esbuild');

const code = esbuild.buildSync({
  stdin: {
    contents: `
      import { presets, choices } from './src/character/catalog';
      import { renderer } from './src/character/render';
      import { buildModel } from './src/character/model';
      import { Model } from './src/character/geometry';
      import { headwear } from './src/character/hats';
      import { wrist } from './src/character/wardrobe';
      import { earring, eyewear, necklace } from './src/character/accessories';
      function accessory(look, key) {
        const model = new Model();
        if (key === 'glasses') eyewear(model, look, 0.29, 0.71, () => 0.9);
        if (key === 'earrings') {
          earring(model, look, -0.15);
          earring(model, look, 0.15);
        }
        if (key === 'necklace') necklace(model, look, 0.34);
        if(key==='hat')headwear(model,look,.74);
        if(key==='bangles')wrist(model,look,0,.181,1);
        const data = model.vertices;
        // Tilt the isolated accessory to show the crown or inner band.
        if(key==='hat'||key==='bangles'){
          const a=key==='hat'?.18:.40;
          for(let i=0;i<data.length;i+=11)for(const j of [i+1,i+4]){
            const y=data[j],z=data[j+1];
            data[j]=y*Math.cos(a)-z*Math.sin(a);
            data[j+1]=z*Math.cos(a)+y*Math.sin(a);
          }
        }
        const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < data.length; i += 11) for (let k = 0; k < 3; k++) {
          low[k] = Math.min(low[k],data[i+k]);
          high[k] = Math.max(high[k],data[i+k]);
        }
        const zoom = 2.42/Math.max(high[0]-low[0],high[1]-low[1]);
        for (let i = 0; i < data.length; i += 11) {
          for (let k = 0; k < 3; k++) data[i+k] = (data[i+k]-(high[k]+low[k])/2)*zoom;
          data[i+1] += 0.11;
        }
        return model;
      }
      const canvas = document.querySelector('canvas');
      const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
      const scene = renderer(gl);
      window.catalog = { presets, choices };
      // Body tiles are larger than the full view, so the shape is easy to read.
      function body(look) {
        const model = buildModel(look);
        const v = model.vertices;
        for (let i = 0; i < v.length; i += 11) {
          v[i] *= 1.42; v[i+1] = (v[i+1] - 1.75*model.height) * 1.42 + 1.9; v[i+2] *= 1.42;
        }
        return model;
      }
      window.renderPreview = ({ look, focus, angle, gear }) => {
        scene.upload(gear === 'body' ? body(look) : gear ? accessory(look, gear) : buildModel(look));
        scene.draw(angle, focus, 0);
        return canvas.toDataURL();
      };
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
}).outputFiles[0].text;

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas width="160" height="160"></canvas>');
    await page.addScriptTag({ content: code });
    const { presets, choices } = await page.evaluate(() => window.catalog);
    const female = presets.find((p) => p.look.frame === 'Female').look;
    const male = presets.find((p) => p.look.frame === 'Male').look;
    const map = [
      "import type { ImageSourcePropType } from 'react-native';",
      '// Still renders of the starter models. Keep a single live GL context in the editor.',
      'export const previews: Record<string, ImageSourcePropType> = {',
    ];
    const files = new Set();
    fs.mkdirSync('assets/character', { recursive: true });
    async function render(key, look, focus = 'Face', angle = -0.209, gear) {
      const data = await page.evaluate((args) => window.renderPreview(args), { look, focus, angle, gear });
      const file = key.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png';
      if (files.has(file)) throw Error('Duplicate preview ' + file);
      files.add(file);
      fs.writeFileSync('assets/character/' + file, Buffer.from(data.split(',')[1], 'base64'));
      const prop = /^[a-zA-Z]+$/.test(key) ? key : "'" + key.replaceAll("'", "\\'") + "'";
      map.push('  ' + prop + ": require('../../assets/character/" + file + "'),");
    }
    for (const p of presets) await render(p.name, p.look);
    for (const hair of choices.hair) {
      const angle = ['Braid', 'Ponytail'].includes(hair) ? -1.34 : hair === 'Mullet' ? -1.06 : -0.32;
      const model = [
        'Mullet',
        'Two block',
        'Curtains',
        'Comma',
        'French crop',
        'Wolf cut',
        'Slick back',
      ].includes(hair)
        ? male
        : female;
      await render(hair, { ...model, hair, hairColor: '#643435' }, 'Face', angle);
    }
    for (const outfit of choices.outfit) {
      const look = presets.find((p) => p.look.outfit === outfit)?.look ?? { ...female, outfit };
      await render(outfit, look, 'Full');
    }
    for (const face of choices.face) {
      for (const look of [male, female]) {
        await render(look.frame + face, { ...look, face, hair: 'Buzz' }, 'Face', -0.1);
      }
    }
    for (const look of [female, male]) {
      for (const build of choices.build) {
        if (build === (look.frame === 'Female' ? 'Powerhouse' : 'Hourglass')) continue;
        const plain = { ...look, build, outfit: 'Track suit', hair: 'Buzz', hat: 'None', beard: 'None', height: 170 };
        await render('build' + look.frame + build, plain, 'Full', -0.55, 'body');
      }
    }
    for (const key of ['nose', 'eyes', 'lips']) {
      for (const value of choices[key]) {
        const look = { ...female, hair: 'Buzz', beard: 'None', lashes: 'Natural', [key]: value };
        await render(key + value, look, 'Face', key === 'nose' ? -0.94 : -0.06);
      }
    }
    for (const key of ['glasses', 'earrings', 'necklace', 'bangles', 'hat']) {
      for (const value of choices[key].slice(1)) {
        // The Dhaka topis keep their larger close-ups on a head.
        if (value.startsWith('Dhaka ')) {
          map.push("  'hat" + value + "': require('../../assets/character/" + value.toLowerCase().replace(' ', '-') + ".png'),");
          continue;
        }
        const look = {
          ...female,
          [key]: value,
          lenses: 'Shades',
          frameMetal: 'Gold',
          earStone: 'Turquoise',
          neckStone: 'Turquoise',
        };
        await render(
          key + value,
          look,
          'Face',
          key === 'hat' ? -0.36 : key === 'glasses' ? -0.15 : -0.05,
          key,
        );
      }
    }
    for (const beard of choices.beard) await render('beard' + beard, { ...male, beard }, 'Face', -0.1);
    fs.writeFileSync('src/character/previews.ts', map.join('\n') + '\n};\n');
    console.log('Rendered', files.size, 'character thumbnails');
  } finally {
    await browser.close();
  }
})();
