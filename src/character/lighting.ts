// Shared by the studio and the posed sports meshes. Vertex colors already
// include local contact shadows, so rotating the avatar keeps them attached.
export const characterLight = `
#ifdef STUDIO
precision highp float; // fine glitter needs exact cells
#else
precision mediump float;
#endif
varying vec3 N,C;
varying float shine;
#ifdef STUDIO
varying vec2 flow;
uniform float detail;
uniform sampler2D fabric;
uniform float time;
uniform vec3 foil; // the glitter's own colour
vec3 random(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
// One layer of flakes. Each cell holds one flat flake that faces its own way, so it flashes only
// when the light catches it. Returns how much of the pixel it covers, and its flash.
vec2 flakes(vec2 at,float fill,vec3 n,vec3 toLight,out float tint){
  vec2 cell=floor(at);
  vec3 r=random(cell+7.);
  tint=r.z;
  if(r.x>fill)return vec2(0.);
  vec2 q=fract(at)-.5-(r.yz-.5)*.24;
  float a=r.y*6.28;
  q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
  float edge=max(abs(q.x)*.87+abs(q.y)*.5,abs(q.y));
  vec3 way=normalize(n+(random(cell+91.)-.5)*1.5+.16*vec3(sin(time*1.7+r.y*40.),cos(time*1.3+r.z*40.),0.));
  return vec2(1.-smoothstep(.36,.43,edge),pow(max(dot(way,toLight),0.),26.));
}
#endif
void main(){
  vec3 n = normalize(N);
  vec3 key = normalize(vec3(-.58,.79,.72));
  float d = dot(n,key);
  float wrap = smoothstep(-.48,.64,d);
  vec3 sky = mix(vec3(.43,.32,.40),vec3(.52,.50,.64),.5+.5*n.y);
  vec3 light = sky + vec3(.33,.30,.27)*wrap + vec3(.38,.39,.37)*max(d,0.);
  // Warm bounce under the jaw and a cool strip of light along the far contour.
  light += vec3(.23,.13,.09)*max(-n.y,0.);
  float edge = 1.-clamp(n.z,0.,1.);
  float rim = max(dot(n,normalize(vec3(.78,.53,-.32))),0.);
  vec3 albedo = C;
#ifdef STUDIO
  if(flow.x>2.) albedo*=texture2D(fabric,flow).rgb;
#endif
  vec3 lit = albedo*light;
  // Fine strands each have an edge of their own, so they catch far less of the blue back light.
  float strandy = 1.;
#ifdef STUDIO
  if(flow.x<=2. && flow.x>-2. && dot(flow,flow)>.25) strandy = .3;
#endif
  lit += vec3(.55,.69,1.)*rim*rim*(.085+.86*edge*edge*strandy);
  lit += vec3(1.,.65,.39)*edge*edge*max(d,0.)*.52;
  float h = max(dot(n,normalize(key+vec3(0.,0.,1.))),0.);
  float gloss = clamp(shine,0.,1.);
  lit += vec3(1.,.94,.88)*gloss*(.48*pow(h,9.)+.78*pow(h,42.));
#ifdef STUDIO
  if(flow.x<=2. && flow.x>-2. && detail>0. && dot(flow,flow)>.25){
    // Layer broad channels and finer hairs down the length of a lock.
    float a=atan(flow.y,flow.x);
    float u=12.*a+1.55*sin(3.*a)+.53*sin(7.*a);
    float ridge=cos(u);
    float grain=cos(31.*a+1.25*sin(6.*a));
    float valley=pow(max(0.,-ridge),3.);
    lit*=1.+detail*(.045*ridge-.155*valley+.029*grain);
    lit+=vec3(1.,.84,.68)*detail*(.55+.45*grain)*(.5+.5*ridge)*(.012+.079*pow(h,5.));
  }
#endif
#ifdef STUDIO
  vec3 toLight=normalize(key+vec3(0.,0.,1.));
  if(flow.x<-9.5){
    // Eye glitter: big flakes over fine ones, thinning out away from the lashes.
    vec2 at=vec2(-flow.x-10.,flow.y);
    float t1,t2,near=1.-at.y;
    vec2 big=flakes(at*vec2(25.,6.)+3.,.16+.62*near,n,toLight,t1);
    vec2 small=flakes(at*vec2(54.,13.)+50.,.14+.9*near,n,toLight,t2);
    float ends=smoothstep(0.,.05,at.x)*smoothstep(1.,.96,at.x);
    float film=smoothstep(.5,.92,near+.2*(t2-.5))*ends;
    if(big.x*ends<.5 && small.x*ends<.5 && film<.5) discard;
    vec3 pure=foil, glow=.42+.62*light;
    vec3 c=pure*glow*.68;
    if(small.x>.5) c=mix(pure,vec3(1.),.12*t2)*glow*(.58+.5*t2)+vec3(1.,.97,.9)*small.y*1.7;
    if(big.x>.5) c=mix(pure,vec3(1.),.35*t1)*glow*(.72+.5*t1)+vec3(1.,.98,.94)*big.y*2.4;
    lit=c;
  }else if(flow.x<-3.5){
    // Shimmer lipstick: a pearly sheen with very fine sparkle in it, no dots on top.
    vec2 at=vec2(-flow.x-4.,flow.y);
    float t1;
    vec2 fine=flakes(at*vec2(78.,46.),.5,n,toLight,t1);
    vec3 pearl=mix(albedo,vec3(1.,.80,.72),.5);
    lit=mix(lit,pearl*light*1.12,.22+.5*pow(h,3.));
    lit+=vec3(1.,.90,.82)*fine.x*(.07+1.1*fine.y)*(.35+.65*t1);
  }
#endif
  gl_FragColor = vec4(lit,1.);
}`;
