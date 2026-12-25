// Shared by the studio and the posed sports meshes. Vertex colors already
// include local contact shadows, so rotating the avatar keeps them attached.
export const characterLight = `
precision mediump float;
varying vec3 N,C;
varying float shine;
#ifdef STUDIO
varying vec2 flow;
uniform float detail;
uniform sampler2D fabric;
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
  lit += vec3(.55,.69,1.)*rim*rim*(.085+.86*edge*edge);
  lit += vec3(1.,.65,.39)*edge*edge*max(d,0.)*.52;
  float h = max(dot(n,normalize(key+vec3(0.,0.,1.))),0.);
  float gloss = clamp(shine,0.,1.);
  lit += vec3(1.,.94,.88)*gloss*(.48*pow(h,9.)+.78*pow(h,42.));
#ifdef STUDIO
  if(flow.x<=2. && detail>0. && dot(flow,flow)>.25){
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
  gl_FragColor = vec4(lit,1.);
}`;
