// Offline artwork. See docs/VISUAL_ASSETS.md for the rendering command.
// Coordinates use a 1440 × 660 surface. The dealer rests at (720, 120).
const { createCanvas, Path2D } = require('@napi-rs/canvas');
const sharp = require('sharp');
const { sin, cos, PI } = Math;
const W = 1440, H = 660, tau = 2 * PI;
let ctx, seed;
const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;

const designs = {
  maple:   ['classic', '#147c63', '#003730', '#d79249', '#652609', 'gold'],
  walnut:  ['hex', '#ab4150', '#470e26', '#b46839', '#471513', 'gold'],
  prism:   ['hex', '#28205f', '#0b102c', '#4b426e', '#151127', 'silver'],
  onyx:    ['oval', '#23252c', '#07080b', '#383a42', '#08080c', 'silver'],
  forest:  ['classic', '#146c75', '#052633', '#935338', '#3c1714', 'gold'],
  jazz:    ['oval', '#692982', '#210e41', '#4b255c', '#140924', 'gold'],
  summit:  ['hex', '#246cb0', '#111d4e', '#465886', '#14204a', 'silver'],
  lotus:   ['classic', '#2579a2', '#102850', '#c34d39', '#711738', 'gold'],
  palace:  ['oval', '#942249', '#35072b', '#ab2346', '#450e27', 'gold'],
};
function stops(g, colors) {
  colors.forEach((c,i) => g.addColorStop(i/(colors.length-1), c));
  return g;
}
const vertical = (...colors) => stops(ctx.createLinearGradient(0,10,0,625), colors);
const horizontal = (...colors) => stops(ctx.createLinearGradient(24,0,1416,0), colors);
const halo = (x,y,r,...colors) => stops(ctx.createRadialGradient(x,y,0,x,y,r), colors);
function paint(path, fill, stroke, width = 1) {
  if (typeof path === 'string') path = new Path2D(path);
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path); }
}
function disc(x,y,r,fill,stroke,width) {
  const p = new Path2D();
  p.arc(x,y,r,0,tau);
  paint(p,fill,stroke,width);
}
function place(x,y,angle,scale,draw) {
  ctx.save(); ctx.translate(x,y); ctx.rotate(angle); ctx.scale(scale,scale);
  draw(); ctx.restore();
}
function edge(shape, inset) {
  const t = 16 + inset, b = 616 - inset, x = 22 + inset;
  const p = new Path2D();
  p.moveTo(541,t);
  p.bezierCurveTo(582,t,571,t+63,615,t+63);
  p.lineTo(825,t+63);
  p.bezierCurveTo(869,t+63,858,t,899,t);
  if (shape === 'hex') {
    const corner = 271 + .48*inset, end = x + .31*inset;
    p.lineTo(W-corner-17,t);
    p.quadraticCurveTo(W-corner,t,W-corner+11,t+14);
    p.lineTo(W-end-9,302);
    p.quadraticCurveTo(W-end+2,316,W-end-9,330);
    p.lineTo(W-corner+11,b-14);
    p.quadraticCurveTo(W-corner,b,W-corner-17,b);
    p.lineTo(corner+17,b);
    p.quadraticCurveTo(corner,b,corner-11,b-14);
    p.lineTo(end+9,330);
    p.quadraticCurveTo(end-2,316,end+9,302);
    p.lineTo(corner-11,t+14);
    p.quadraticCurveTo(corner,t,corner+17,t);
  } else {
    const r = (shape === 'oval' ? 300 : 185) - inset;
    p.lineTo(W-x-r,t);
    p.arcTo(W-x,t,W-x,t+r,r);
    p.arcTo(W-x,b,W-x-r,b,r);
    p.lineTo(x+r,b);
    p.arcTo(x,b,x,b-r,r);
    p.arcTo(x,t,x+r,t,r);
  }
  p.closePath();
  return p;
}
function grain() {
  // Undulating, fine-grained veneer with long, tapered pores.
  for (let i=0; i<3300; i++) {
    const y = rand()*H, x = rand()*W-160, len = 40+rand()*460;
    const p = new Path2D();
    for(let j=0;j<len;j+=6) {
      const xx = x+j, yy = y+5*sin(xx*.021+y*.012)+3*sin(xx*.038-y*.04)+12*cos(xx*.009+y*.095)+rand();
      if (!j) p.moveTo(xx,yy); else p.lineTo(xx,yy);
    }
    paint(p,null,i%3 ? '#3c0d002e' : '#ffe8a535',.3 + rand()*1.9);
  }
}
function diamond(x,y,angle,metal) {
  place(x,y,angle,1,()=>{
    paint('M-24 0L0 -10L24 0L0 10Z','#351820','#ffdaa07a',2);
    paint('M-18 0L0 -7L18 0L0 7Z',metal);
    paint('M-12 0L0 -5L12 0Z','#fff6bf');
  });
}
function socket(x,y,metal) {
  disc(x,y+3,19,'#00000075','#ffffff50',2);
  disc(x,y,18,metal,'#130915',1);
  disc(x,y,14,stops(ctx.createLinearGradient(x-4,y-12,x+5,y+12),['#080407','#0b0914','#685045']), '#fff2cb',1.4);
  disc(x+2,y-2,10,'#090711');
}
function rail(name,shape,light,dark,metal) {
  const outer = edge(shape,0);
  ctx.save();
  ctx.translate(0,20);
  ctx.shadowColor = '#000000ce'; ctx.shadowBlur = 31; ctx.shadowOffsetY = 9;
  paint(outer,'#0b0615','#100914',6);
  ctx.restore();
  // Underside extrusion, a narrow metallic fillet, and rolled edges.
  const skirt = horizontal(dark,'#140715',dark,'#150915',dark,'#100813',dark);
  for(const [dy,fill] of [[19,skirt],[14,metal],[11,dark],[7,skirt]]) {
    ctx.save(); ctx.translate(0,dy); paint(outer,fill); ctx.restore();
  }
  paint(outer,vertical(light,dark,light,dark), '#160d18',3);
  paint(edge(shape,2),null,vertical('#fffffa91','#ffffff23','#23091caa'),3);
  paint(edge(shape,6),null,metal,4);
  paint(edge(shape,10),vertical(light,dark,light,dark,light), '#140519af',3);
  ctx.save();
  ctx.clip(edge(shape,10));
  if (['maple','walnut','forest','lotus'].includes(name)) grain();
  paint(edge(shape,13),null,vertical('#fffff0b0','#ffffff35','#ffecd86e'),4);
  paint(edge(shape,19),null,vertical('#fffed940','#ffffff0a','#ffffff21'),10);
  paint(edge(shape,43),null,vertical('#12051685','#1e08104a','#210c1d99'),13);
  paint(edge(shape,48),null,metal,5);
  paint(edge(shape,53),null,'#0d0616',5);
  if (shape==='hex') {
    for (const f of [1,-1]) for (const y of [1,-1]) {
      const xx=720+f*449;
      paint('M'+xx+' '+(316+y*300)+'l'+(-f*26)+' '+(-y*54),null,'#1805129a',4);
    }
  }
  if(name==='onyx' || name==='walnut') {
    const copper=horizontal('#b06024','#ffdaa2','#b6662c','#ffddad','#9d481e');
    for (const x of [380,1060]) for (const y of [45,587]) socket(x,y,copper);
    for (const x of [164,1276]) for (const y of [193,439]) {
      if(shape==='hex') socket(x,y,copper);
    }
    if(shape==='oval') for(const x of [51,1389])socket(x,316,copper);
  } else {
    for (const x of [343,482,958,1097]) for (const y of [45,587]) diamond(x,y,0,metal);
    if(shape!=='hex') for(const x of [51,1389]) diamond(x,316,PI/2,metal);
  }
  ctx.restore();
}
function led(shape,colors) {
  const glow = horizontal(...colors);
  for (const [width,alpha] of [[46,.07],[30,.15],[19,.3],[12,.55],[7,1]]) {
    ctx.globalAlpha=alpha; paint(edge(shape,56),null,glow,width);
  }
  ctx.globalAlpha=1;
  paint(edge(shape,56),null,'#faffff',2.7);
}
function stars(n, color) {
  for(let i=0;i<n;i++) {
    let x=rand()*W,y=rand()*H;
    if (Math.abs(x-720)<330 && y>175 && y<520) continue;
    const r=1+rand()*2;
    if(i%6===0) disc(x,y,20,halo(x,y,20,color+'77',color+'00'));
    disc(x,y,r,color+'bb');
  }
}
function pines() {
  for (let layer=0; layer<3; layer++) {
    const fill=['#0e5867','#0b414d','#062d39'][layer];
    for(let x=20;x<W;x+=18+rand()*38) {
      const height=45+rand()*100+260*(Math.abs(x-720)/720)**3-layer*45;
      const base=595, top=base-height;
      const tree=new Path2D();
      tree.moveTo(x,top);
      for (const dir of [1,-1]) {
        tree.moveTo(x,top);
        for (let j=1;j<=13;j++) {
          const y=top+height*j/13;
          const xx=dir*(5+j*height/72)*(1+rand()*.37);
          tree.lineTo(x+xx,y);
          tree.lineTo(x+xx*.56,y-height/55);
        }
        tree.lineTo(x,base);
      }
      paint(tree,fill);
    }
  }
  {
    const x = 294;
    disc(x,186,119,halo(x,186,119,'#65edd885','#23ceea00'));
    disc(x,186,36,'#b0eee7');
    disc(x+14,174,35,'#17616d');
  }
  stars(150,'#fff1a6');
}
function mountains() {
  stars(145,'#d6ffff');
  for (const flip of [false,true]) {
    ctx.save();
    if(flip){ctx.translate(W,0);ctx.scale(-1,1);}
    for(const [x,y,h] of [[340,282,298],[252,198,390],[131,326,256],[446,410,182],[602,500,133]]) {
      place(x,y,0,h/350,()=>{
        paint('M-245 350L-65 85L-42 77L0 0L60 91L87 116L129 187L260 350Z','#2c69a1');
        paint('M0 0L60 91L87 116L129 187L260 350H-18L40 280L-3 226L55 177L13 132L35 112Z','#113367');
        paint('M-147 207L-65 85L-42 77L0 0L60 91L87 116L129 187L57 124L43 129L0 48L-19 117L-43 110L-72 176L-70 131Z','#a2dafa');
        paint('M0 0L-42 77L-65 85L-147 207L-45 96L-25 88Z','#e3ffff');
      });
    }
    ctx.restore();
  }
  paint('M0 580L0 386L140 442L201 418L299 503L382 465L512 534L713 548L930 494L1020 501L1180 446L1220 460L1440 335V610H0Z','#0c2a52');
}

function jazz() {
  const neon=horizontal('#ff65e3','#fc777d','#56d0ff');
  for (let i=0;i<5;i++) {
    paint('M-25 '+(306+i*15)+'q200 -215 381 20t368 34t366 -10t378 -65',null,'#ffc3ff4a',2);
  }
  for (let x=40;x<1400;x+=14) {
    const band=(rand()*84+54)*(Math.abs(x-720)/640)**1.4;
    ctx.fillStyle=neon;
    for (let y=574;y>570-band;y-=10)ctx.fillRect(x,y,10,6);
  }
  for(const [x,y,a,s] of [[207,295,-.18,1.2],[365,376,.4,.64],[1150,346,.3,1],[1250,245,-.4,.67],[1040,190,.24,.55],[349,182,.32,.43]]) {
    const hue=x<720?'#fb7bec':'#6ddfff';
    disc(x,y,85,halo(x,y,85,hue+'57',hue+'00'));
    place(x,y,a,s,()=>{
      paint('M-26 31V-53L43 -66V17C43 42 3 44 3 26Q5 9 33 11V-38L-16 -29V30C-16 55 -57 59 -57 41Q-57 24 -26 26Z',hue,'#fff1ff',2);
    });
  }
  stars(70,'#ffcafe');
}
function lotus() {
  for(const x of [216,1232,404,1050]) {
    for(let r=35;r<=160;r+=26) {
      disc(x,x%3===0?397:212,r,null,'#8df6fb39',2);
    }
  }
  for (const [x,y,a] of [[266,267,.52],[1164,383,3.68]]) {
    place(x,y,a,.95,()=>{
      const body='M-9 81C-109 -12 -37 -120 10 -91C68 -57 -24 27 15 81Q47 119 46 157Q-4 125 -4 104Q-20 146 -67 157Q-53 98 -9 81Z';
      paint('M-35 -21Q-99 -50 -94 12L-40 8M24 -32Q79 -58 64 14L16 4Z','#fca683');
      paint(body,'#fff3d9','#f2a879',3);
      ctx.save();ctx.clip(new Path2D(body));
      for(const [u,v,r] of [[-9,-79,25],[-31,-32,21],[-3,-6,22],[-21,41,19],[6,104,16]])disc(u,v,r,'#f96540');
      ctx.restore();
      disc(-37,-62,4,'#212442'); disc(21,-64,4,'#212442');
    });
  }
  for (const [x,y,r] of [[151,402,38],[365,488,26],[1080,166,37],[1276,260,28],[1204,165,14],[252,467,19]]) {
    place(x,y,rand(),r/50,()=>{
      disc(0,0,53,'#2a8e96','#73cfc6',3);
      for(let j=0;j<9;j++){
        ctx.rotate(tau/9);
        paint('M0 0Q-25 -17 0 -49Q25 -17 0 0','#ff8dab','#ffe6f2',3);
      }
      disc(0,0,12,'#ffcb43','#fff2b3',4);
    });
  }
}
function palace() {
  for(const x of [65,1375]) {
    place(x,316,0,1,()=>{
      for(let i=0;i<32;i++) {
        ctx.rotate(tau/32);
        paint('M0 126Q-97 214 0 311Q97 214 0 126Z',null,'#ffa55d99',3);
        paint('M0 126Q-52 201 0 253Q52 201 0 126Z','#f2715a22','#fbc170cd',2);
        paint('M0 220Q-12 186 0 166Q12 186 0 220Z','#fcad579a');
        disc(0,287,6,'#ffca7d');
      }
      disc(0,0,132,'#42062a','#ffda75',4);
      for(let j=0;j<16;j++){
        ctx.rotate(tau/16);
        paint('M0 24Q-33 85 0 123Q33 85 0 24Z','#a42a3a','#fba341',3);
      }
    });
  }
  for(const y of [178,514]){
    place(720,y,y===178?0:PI,1,()=>{
      paint('M-172 6Q-110 -8 -50 6Q-74 -32 -26 -20L0 1L26 -20Q74 -32 50 6Q110 -8 172 6Q56 9 14 12L0 32L-14 12Q-56 9 -172 6Z','#f7bd70bc');
      disc(0,10,8,'#a61935');
    });
  }
}
function surface(name) {
  const [shape,center,outer,light,dark,trim] = designs[name];
  const gold=horizontal('#874015','#ffdc7c','#ac5a24','#fff2ab','#bd5a17','#ffdf80','#854212');
  const silver=horizontal('#626276','#edeaff','#65657e','#fff','#6f7185','#dfebff','#555770');
  const metal=trim==='gold'?gold:silver;
  rail(name,shape,light,dark,metal);
  const felt = edge(shape,55);
  ctx.save(); ctx.clip(felt);
  place(720,320,0,1,()=>{
    ctx.scale(1,.54);
    ctx.fillStyle=halo(0,0,725,center,outer);ctx.fillRect(-725,-630,1450,1260);
  });
  if(name==='forest') pines();
  if(name==='summit') mountains();
  if(name==='lotus') lotus();
  if(name==='jazz') jazz();
  if(name==='palace') palace();
  if(name==='onyx') {
    for(let i=-640;i<1440;i+=23){
      paint('M'+i+' 0l640 640M'+(i+640)+' 0l-640 640',null,'#ffffff0c',1.6);
    }
  }
  if(name==='prism') {
    for(let i=0;i<15;i++) paint(edge(shape,71+i*11),null,'#949cff15',1);
  }
  // A soft pocket of shadow under the rail.
  for (const [width,alpha] of [[74,.06],[47,.10],[26,.14],[13,.23],[6,.5]]) {
    ctx.globalAlpha=alpha;paint(felt,null,'#0d0313',width);
  }
  ctx.globalAlpha=1;
  if(['maple','walnut','palace'].includes(name)) {
    paint(edge(shape,78),null,'#fff2bd68',2);
    ctx.setLineDash([6,6]);
    paint(edge(shape,66),null,'#fff2bd8a',2);ctx.setLineDash([]);
  }
  ctx.restore();
  if (name==='prism') led(shape,['#fd274f','#ff4de3','#9150ff','#3281ff','#00ffde']);
  if (name==='onyx') led(shape,['#c9e3ff','#ffffff','#d4e7ff']);
  if (name==='jazz') led(shape,['#ff5ed2','#ce35fd','#57dfff']);
  if (name==='summit') led(shape,['#468fff','#92f3ff','#468fff']);
  if (name==='forest') led(shape,['#ffa655','#fff3a5','#ffa655']);
}

async function render(name) {
  seed=14258;
  const canvas=createCanvas(W*2,H*2);
  ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.lineJoin='round';
  surface(name);
  const {data,info} = await sharp(canvas.toBuffer('image/png')).resize(W,H).raw().toBuffer({resolveWithObject:true});
  // Restrained noise keeps the felt tactile without compromising card contrast.
  for (let i=0;i<data.length;i+=4) {
    if (data[i+3]<255)continue;
    const n=(rand()+rand()-1)*6;
    for(let j=i;j<i+3;j++)data[j]=Math.max(0,Math.min(255,Math.round(data[j]+n)));
  }
  const png=sharp(data,{raw:info});
  await png.clone().png({palette:true,effort:5,dither:.5}).toFile('assets/tables/'+name+'.png');
  await png.resize(360).png({palette:true,effort:5,dither:0}).toFile('assets/tables/'+name+'-preview.png');
}
(async()=>{
  for(const name of Object.keys(designs))await render(name);
})();
