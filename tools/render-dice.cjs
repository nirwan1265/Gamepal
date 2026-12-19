// Offline glossy face textures and transparent shaker. Run from repository root.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('node:fs');
const canvas = createCanvas(240,240);
const ctx = canvas.getContext('2d');
function gradient(x,y,colors){
  const g = ctx.createLinearGradient(0,0,x,y);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function box(x,y,w,h,r,fill,stroke){
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle=fill; ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke()}
}
function save(name){
  fs.writeFileSync('assets/dice/'+name+'.png',canvas.toBuffer('image/png'));
  ctx.clearRect(0,0,240,240);
}
const pips = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
pips.forEach((spots,i)=>{
  box(0,0,240,240,34,'#780626');
  box(2,2,236,232,32,gradient(95,190,['#ffa887','#fb4350','#de0936','#b90628']));
  box(9,9,222,213,26,gradient(50,215,['#ff5963','#f51435','#c20326']),'#ff909066');
  box(20,14,125,7,4,'#ffffff55');
  for(const j of spots){
    const x=54+j%3*66,y=54+Math.floor(j/3)*66;
    box(x-24,y-24,48,49,24,'#960122','#ff7c80');
    box(x-21,y-18,42,40,20,'#fffcee');
  }
  save('face'+(i+1));
});
const glass=gradient(240,0,['#175e80aa','#ceffffcc','#ffffff14','#83d8ff22','#ffffff11','#ffffff66','#126093bb']);
box(19,29,202,205,24,glass,'#c4f8ff');
box(27,38,186,188,19,'#78caff11','#ffffff99');
box(23,217,194,14,7,'#ceffff77');
box(34,51,9,116,5,'#ffffffbb');
box(192,81,10,83,5,'#ffffff66');
box(10,8,220,34,10,'#10584b');
box(10,5,220,30,10,gradient(0,35,['#dcff9a','#9cea37','#43b82a']),'#1b7053');
for(let i=21;i<225;i+=11) box(i,16,4,17,2,'#15834a66');
box(24,8,185,5,3,'#efffc4');
save('cup');
