// Rebuild the small shop sprites with the offline canvas setup in docs/VISUAL_ASSETS.md.
const { createCanvas } = require('@napi-rs/canvas');
const { writeFileSync } = require('node:fs');
let c;
function sprite(id, w, h, draw) {
  const canvas = createCanvas(w * 2, h * 2);
  c = canvas.getContext('2d');
  c.scale(2, 2);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  draw();
  writeFileSync('assets/shop/' + id + '.png', canvas.toBuffer('image/png'));
}
function at(x, y, scale, angle, draw) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale, scale); draw(); c.restore();
}
function grad(y, bottom, ...colors) {
  const g = c.createLinearGradient(0,y,0,bottom);
  colors.forEach((color,i) => g.addColorStop(i/(colors.length-1), color));
  return g;
}
function fill(color, edge, w) {
  c.fillStyle = color; c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(); }
}
function oval(x,y,rx,ry,...style) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,2*Math.PI); fill(...style);
}
function rect(x,y,w,h,r,...style) {
  c.beginPath(); c.roundRect(x,y,w,h,r); fill(...style);
}
function star(x,y,r,color='#ffffd7',n=4) {
  c.beginPath();
  for(let i=0;i<2*n;i++) {
    const a=i*Math.PI/n, d=i%2?r*(n===4?.26:.58):r;
    c.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d);
  }
  c.closePath(); fill(color);
}
const ink='#542036', gold='#ffae12';
function coin() {
  oval(0,4,43,43,'#df6205',ink,5);
  oval(0,0,43,43,grad(-43,43,'#fffdd0','#fff144',gold,'#ffed70'),ink,3);
  oval(0,0,33,33,grad(-34,32,'#ef7104','#ffc018','#ff9b00'),'#fffeb2',3);
  oval(0,0,32,32,'transparent','#c75202',3);
  for(const [y,color] of [[4,'#ad3e02'],[0,'#fff995'],[-2,'#fffbd1']]) {
    c.beginPath(); c.arc(2,y,17,.24*Math.PI,1.76*Math.PI);
    c.strokeStyle=color;c.lineWidth=10;c.stroke();
  }
  star(-28,-27,11);
}
function cash() {
  rect(-50,-24,100,59,7,'#007a75','#161641',5);
  rect(-49,-22,98,50,6,'#8afec6','#172356',3);
  rect(-50,-33,100,53,6,grad(-33,20,'#99ffb3','#09cc86'),'#191948',4);
  rect(-43,-26,86,39,7,'#0d9974','#cdffac',2);
  for(const x of [-32,32]) oval(x,-6,4,4,'#8dffb7', '#02645e',1);
  oval(0,-6,18,18,'#54e999','#c8ffbc',2);
  rect(-12,-34,24,70,2,grad(-34,36,'#fffab4','#ffbd1c','#ffea59','#cd6000'),'#923828',2);
  rect(-11,20,22,6,1,'#f19807');
  star(-40,-26,10);
}
sprite('coins',100,100,()=>at(50,48,1,-.12,coin));
sprite('cash',112,100,()=>at(56,50,.94,-.24,cash));
sprite('shop',112,104,()=>at(56,52,1,-.08,()=>{
  rect(-40,-22,80,66,8,grad(-20,44,'#f68900','#ffed88','#ffb51b'),'#291453',5);
  rect(-29,-4,58,36,5,'#342174','#ac4419',3);
  at(0,13,.43,0,coin);
  rect(-45,31,90,10,4,'#ffde37','#8d3530',3);
  rect(-39,-44,78,13,6,'#ffdd46','#291453',4);
  for(let i=-2;i<=2;i++){
    c.beginPath(); c.moveTo(i*15-7.5,-37);c.lineTo(i*15+7.5,-37);c.lineTo(i*20+10,-12);
    c.arc(i*20,-12,10,0,Math.PI);c.closePath();
    fill(i%2?grad(-37,0,'#fff','#fde3bc','#e59bb6'):grad(-37,0,'#ff916e','#ff2245','#cc1145'),'#401350',2.5);
  }
  star(-35,-34,11);
}));
function tower(x,y,count) {
  for(let i=0;i<count;i++)at(x,y-i*5,1,0,()=>{
    oval(0,3,24,9,'#df6705',ink,2);
    oval(0,0,24,9,grad(-9,9,'#fff692','#ffad00','#ffef60'),'#993901',1.6);
    oval(0,0,18,6,gold,'#fff692',1);
  });
}
for(let i=0;i<6;i++){
  sprite('coins-'+i,180,116,()=>{
    if(i>0)tower(88,78,2+i*2);
    if(i>1)tower(49,87,i*2-1);
    if(i>2)tower(130,87,i*2-2);
    if(i>3)tower(91,94,i-1);
    if(i===5){tower(28,89,3);tower(152,93,4);}
    at([87,70,104,76,71,87][i],i===0?60:78,i===0?.93:.69,-.28,coin);
    if(i>2)at(125,91,.46,.33,coin);
    star(124,27,10);star(45,42,6);if(i>2)star(151,61,7);
  });
  sprite('cash-'+i,180,116,()=>{
    if(i===0)at(90,58,1.12,-.22,cash);
    else {
      for(let j=0;j<i+1;j++) {
        const pair=i>2;
        at(pair?(j%2?119:61):90,82-(pair?Math.floor(j/2)*25:j*22),.81,j%2?.14:-.19,cash);
      }
      if(i===5)at(89,80,.8,-.07,cash);
    }
    star(145,29,10);star(32,48,6);
  });
}
for(const [id,colors,accent] of [
  ['nova',['#291784','#9d53ff','#271578'],'#ffe897'],
  ['frost',['#003583','#00b7de','#022269'],'#bcffff'],
])sprite(id,96,132,()=>{
  rect(0,0,96,132,9,grad(0,132,...colors));
  rect(5,5,86,122,6,'transparent',accent,3);
  rect(10,10,76,112,4,'transparent',accent,1);
  for (const x of [18,78])for (const y of [18,114])star(x,y,5,accent);
  at(48,66,1,0,()=>{
    for(let i=0;i<16;i++)at(0,0,1,i*Math.PI/8,()=>rect(-1,25,2,i%2?5:10,1,accent));
    star(0,0,27,accent,id==='nova'?5:8);
    star(0,0,15,colors[0],id==='nova'?5:8);
    star(0,0,9,'white');
  });
});
