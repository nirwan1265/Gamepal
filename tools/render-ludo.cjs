// Offline Ludo artwork. Run with @napi-rs/canvas available.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs');
const colors=['#f32940','#05b880','#ffbe13','#247efa','#a551ea','#ff7217'];
const metal=['#61310d','#ffca54','#fff9bb','#c68222','#71401d','#ffdc74'];
let canvas,c;
function start(w,h){
  canvas=createCanvas(w,h);
  c=canvas.getContext('2d');
}
function save(name){fs.writeFileSync('assets/ludo/'+name+'.png',canvas.toBuffer('image/png'))}
function gradient(stops,x=12,end=108,y=0){
  const g=c.createLinearGradient(x,0,end,y);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
  return g;
}
function draw(d,fill,line='#1b1122',width=4){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  c.lineWidth=width;c.strokeStyle=line;c.stroke(p);
}
function orb(x,y,r,color){
  const g=c.createRadialGradient(x-r*.34,y-r*.5,1,x,y,r);
  ['#fff',color,color,'#160e28'].forEach((v,i)=>g.addColorStop(i/3,v));
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=g;c.fill();c.strokeStyle='#28162a';c.lineWidth=3;c.stroke();
}
colors.forEach((color,i)=>{
  start(320,320);
  c.fillStyle=gradient(['#080817',color,'#111120',color,'#100b17'],0,130,320);
  c.fillRect(0,0,320,320);
  let seed=16;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let j=0;j<1900;j++){
    const x=rand()*400-40,y=rand()*380-30;
    draw('M'+x+' '+y+' l-22 22 9 -3 -19 33 41 -45 Z',j%2?'#00000016':'#ffffff12','#fff3',.3);
  }
  c.fillStyle='#0003';c.fillRect(0,0,320,320);
  const trim=gradient(metal,0,300,200);
  for(let j=0;j<4;j++){
    draw('M9 9H311V311H9Z M18 18H302V302H18Z M160 18L302 160 160 302 18 160Z M82 82H238V238H82Z',null,trim,3);
    draw('M24 24H101L24 101Z M36 36V62L62 36Z', '#120f1eca',trim,4);
    draw('M160 29L173 46 160 63 147 46Z',trim,trim,1);
    c.translate(320,0);c.rotate(Math.PI/2);
  }
  save('inlay'+i);
  for(const kind of ['crown','pawn','tower']){
    start(120,150);
    const gold=gradient(metal), enamel=gradient(['#180d26',color,'#fff',color,color,'#33182b']);
    c.lineJoin='round';
    if(kind==='crown'){
      draw('M19 115L7 43 39 72 60 26 81 72 113 43 101 115Z',gold);
      draw('M28 104L21 68 43 87 60 48 77 87 99 68 92 104Z',color);
      orb(60,88,12,color);orb(60,22,10,color);orb(10,44,8,color);orb(110,44,8,color);
    }else if(kind==='pawn'){
      draw('M26 117Q56 76 42 55H78Q64 76 94 117Z',gold);
      draw('M33 56H87V68H33Z',gold);
      orb(60,35,32,color);
    }else{
      draw('M31 115L42 44H78L89 115Z',gradient(['#42192c',color,'#fffbe7',color,'#311122'],31,89));
      for(let y=63;y<112;y+=18)draw('M54 '+y+'v-6q6-10 12 0v6Z','#312034','#fff1ba',2);
      draw('M32 43H88L83 55H37Z M38 41V28H82V41Z',gold);
      draw('M29 29Q53 21 60 3Q67 21 91 29Z',color);
    }
    draw('M20 110Q60 102 100 110L111 136Q60 152 9 136Z',gold);
    draw('M17 115Q60 122 103 115L106 130Q60 139 14 130Z',enamel,'#342039',2);
    save(kind+i);
  }
});
