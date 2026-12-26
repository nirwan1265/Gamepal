import { focal } from './terrain';

// Shared by Chautari and Nepville. Farm-only uniforms are compiled out for the village.
export const vertex = `
attribute vec3 pos, normal, pigment;
attribute float joint;
uniform vec3 camera, origin;
#ifdef CITY
uniform float reach;
varying float luminous;
#endif
#ifdef FARM
uniform float breeze, shadowPlane, tending, emerging;
#endif
uniform vec3 riding; // rider mode (1 cycle, 2 motor), wheel angle and crank angle
uniform vec4 motion; // palms, wave, salute, dance
uniform vec3 sportPose; // football kick, forearm pass, paddle swing
uniform float orbit, tilt;
uniform vec2 grade;
uniform vec4 tablePose; // participating, seated, reaching, celebrating
uniform float aspect, sizing, yaw, stride, material;
varying vec3 world;
varying vec3 col;
varying float distanceFog;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 p=pos,n=normal;
 if(joint>=24.){
   float swing=stride*(joint==24.?1.:-1.);
   p.yz=rotate(swing)*(p.yz-vec2(.94,sign(p.z)*.48))+vec2(.94,sign(p.z)*.48);
   p.y+=.09*abs(swing);
 }else if(joint>=20.){
   bool wheel=joint<22.;
   vec2 pivot=wheel?vec2(.32,joint==20.?.61:-.49):vec2(.405,.06);
   mat2 spin=rotate(wheel?riding.y:riding.z);
   p.yz=pivot+spin*(p.yz-pivot);
   n.yz=spin*n.yz;
 }else if(riding.x>.5){
   // The saddle is at .79 m. Match the hands to the grips and flex each
   // knee to follow its opposite crank, keeping the shoe sole level.
   float side=sign(joint);
   if(joint==0. || joint==10.){
     float lean=joint==10.?.075:.18;
     p.yz=rotate(lean)*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
     if(joint==10.)p.z+=.19;
   }else if(abs(joint)>3.){
     float reach=clamp((2.96-pos.y)/1.47,0.,1.);
     p.y+=1.0*reach-.24*sin(reach*3.14159);
     p.z+=.23+.68*reach;
     p.x+=reach*(side*.76-(joint-side*3.));
   }else{
     vec2 pedal=vec2(-1.21,.17);
     if(riding.x<1.5)pedal+=side*.264*vec2(cos(riding.z),sin(riding.z));
     vec2 ankle=pedal+vec2(.03,-.12);
     vec2 knee=.5*ankle+normalize(vec2(ankle.y,-ankle.x))*sqrt(max(.01,.59-.25*dot(ankle,ankle)));
     float upper=clamp((1.65-pos.y)/.70,0.,1.);
     float lower=clamp((.95-pos.y)/.9,0.,1.);
     p.yz+=upper*(knee+vec2(.70,0.))+lower*(ankle-knee+vec2(.9,0.));
     p.x+=upper*(side*(riding.x>2.5?1.22:.45)-(joint-side));
   }
 }else if(joint!=0. && joint!=10.){
   float side=sign(joint);
   bool arm=abs(joint)>3.;
   float hip=arm?2.96:1.65;
   float knee=arm?2.31:.95;
   float bend=(arm?-.38:.83)*max(0.,side*stride)*(1.-smoothstep(knee-.15,knee+.13,p.y));
   if(tablePose.x>.5 && (arm || tablePose.x<2.5)){
     bend=arm ? -.58-tablePose.z*.26 : 1.32*tablePose.y;
   }
   if(tablePose.x>1.5 && arm)bend=-.19;
   if(arm && sportPose.y>0.)bend-=.32*sportPose.y;
   if(arm && side>0. && sportPose.z>0.)bend-=.72*sportPose.z;
   p.yz=rotate(bend)*(p.yz-vec2(knee,0.))+vec2(knee,0.);
   float swing=(arm?.46:-.61)*side*stride;
   if(tablePose.x>.5 && (arm || tablePose.x<2.5)){
     swing=arm ? -.26-(side>0.?tablePose.z:.15)*.84 : -1.32*tablePose.y;
   }
   if(tablePose.x>1.5 && arm)swing=-.24-.16*tablePose.z;
   if(!arm && side>0.)swing-=.97*sportPose.x;
   if(arm)swing-=1.23*sportPose.y+(side>0.?.88*sportPose.z:0.);
   p.yz=rotate(swing)*(p.yz-vec2(hip,0.))+vec2(hip,0.);
   n.yz=rotate(swing+bend)*n.yz;
   if(arm){
     float grip=clamp((hip-pos.y)/1.48,0.,1.);
     if(motion.x>0.){
       p.x=mix(p.x,side*.095,motion.x*grip);
       p.z+=grip*.59;
       p.y+=grip*grip*1.19;
     }
     if(side>0. && motion.y!=0.){
       vec2 pivot=vec2(joint-3.,hip);
       p.xy=rotate(motion.y)*(p.xy-pivot)+pivot;
     }
     if(side>0. && motion.z>0.){
       float wrist=clamp((2.35-pos.y)/.82,0.,1.);
       p.x+=.4*grip-.62*wrist;
       p.y+=2.14*wrist;
       p.z+=.68*grip;
     }
   }
   if(arm)p.x-=side*.39*sportPose.y*clamp((hip-pos.y)/1.35,0.,1.);
#ifdef CITY
   if(arm && side*reach>.5){
     vec2 shoulder=vec2(joint-side*3.,hip);
     p.xy=rotate(side*1.24)*(p.xy-shoulder)+shoulder;
     n.xy=rotate(side*1.24)*n.xy;
   }
#endif
   if(arm && tablePose.w>0.){
     vec2 shoulder=vec2(joint-side*3.,hip);
     float lift=side*tablePose.w*2.23;
     p.xy=rotate(lift)*(p.xy-shoulder)+shoulder;n.xy=rotate(lift)*n.xy;
   }
 }
 if(tablePose.x>.5 && (joint==0. || joint==10. || abs(joint)>3.)){
   float lean=.11+.2*tablePose.z-.14*tablePose.w;
   p.yz=rotate(lean)*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
   n.yz=rotate(lean)*n.yz;
 }
#ifdef FARM
 if(emerging>0.)p.y*=emerging;
 if(tending>0.){
   float bend=tending*smoothstep(.16,1.78,p.y);
   p.yz=vec2(1.5,0.)+rotate(.75*bend)*(p.yz-vec2(1.5,0.));
   p.y-=.55*bend;
 }
#endif
 p.xy=rotate(motion.w)*p.xy;
 p.xz=rotate(-yaw)*p.xz; n.xz=rotate(-yaw)*n.xz;
 world=p*sizing+origin;
 // Match feet, wheels and their shadows to the local ground plane.
 world.y+=dot(grade,world.xz-origin.xz)*(1.-smoothstep(.4,1.55,p.y*sizing));
#ifdef FARM
 if(breeze>0.)world.x+=.026*min(1.,max(0.,p.y))*sin(world.x*2.+world.z+breeze*2.);
 if(shadowPlane>0.){
   world.xz+=vec2(.46,-.29)*world.y;
   world.y=shadowPlane;
 }
#endif
 vec3 q=world-camera; q.xz=rotate(orbit)*q.xz;
 float depth=-q.z*cos(tilt)-q.y*sin(tilt);
 float vy=q.y*cos(tilt)-q.z*sin(tilt);
#ifdef CITY
 gl_Position=vec4(q.x*1.34/aspect,vy*1.34,depth*1.00048-.20,depth);
#else
 gl_Position=vec4(q.x*${focal}/aspect,vy*${focal},depth*1.00072-.20,depth);
#endif
 float sun=max(dot(normalize(n),normalize(vec3(-.48,.88,.44))),0.);
 col=pigment*(.75+.31*sun);
 if(material>0.5)col=material>1.5?vec3(.98,.79,.30):vec3(.50,.43,.32);
 if(material>2.5)col=pigment;
#ifdef CITY
 // Three palette entries are reserved for luminous surfaces in Kathmandu.
 luminous=1.-step(.5,min(distance(pigment*255.,vec3(255.,244.,191.)),distance(pigment*255.,vec3(255.,190.,84.))));
 luminous=max(luminous,1.-step(.5,distance(pigment*255.,vec3(255.,195.,219.))));
#endif
 distanceFog=smoothstep(21.,105.,depth)*.39+.61*smoothstep(106.,220.,depth);
}`;
