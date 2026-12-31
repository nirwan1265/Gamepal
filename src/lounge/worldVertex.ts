import { focal } from './terrain';
import { steering } from '../vehicles/models/steering';

// Shared by Chautari and Nepville. Farm-only uniforms are compiled out for the village.
export const vertex = `
#ifdef GALLERY
uniform float mirror, lens;
attribute float finish;
varying vec4 cloth;
varying vec3 surfaceNormal;
#endif
attribute vec3 pos, normal, pigment;
attribute float joint;
uniform vec3 camera, origin;
#ifdef VILLAGE
uniform float grazing, rigidGrade;
#endif
#ifdef CITY
uniform float reach;
varying float luminous;
#endif
#ifdef SOLTINI
uniform float surface,showTime,frontage;
uniform vec4 skating;
uniform vec4 skateGrab, skateFeet;
uniform vec3 skateStunt;
varying float verticalFace, windowGlass;
#endif
#ifdef FARM
uniform float breeze, shadowPlane, tending, emerging;
#endif
// Drawing a rider: mode (1 cycle, 2 motor, 3 horse), how far the handlebar is turned, crank angle.
// Drawing a vehicle: how far the front wheel is turned, wheel angle, crank angle.
uniform vec3 riding;
uniform vec4 motion; // palms, wave, salute, leaning over
uniform float dive; // a vehicle's nose going down under braking
// A pose from character/moves.ts, left then right: thighs and knees; arms and elbows; legs and
// arms outward; lean, twist, roll and how much of the pose to use; toes, head and hip drop.
uniform vec4 body[5];
uniform vec3 sportPose; // football kick, forearm pass, paddle swing
uniform float orbit, tilt;
uniform vec2 grade;
uniform vec4 tablePose; // participating, seated, reaching, celebrating
uniform float aspect, sizing, yaw, stride, material;
varying vec3 world;
varying vec3 col;
varying float distanceFog;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float pick(vec2 pair,float side){return side>0.?pair.x:pair.y;}
#ifdef BAR_GUESTS
void barPose(inout vec3 p, inout vec3 n);
#endif
#ifdef ROSIE
void clubPose(inout vec3 p, inout vec3 n);
#endif
void main(){
 vec3 p=pos,n=normal;
 float posed=body[3].w;
#ifdef SOLTINI
 // Vary the shop bay width without stretching the floor height or street goods vertically.
 if(frontage>0.)p.x*=frontage;
 verticalFace=1.-abs(n.y);
 // Only the unshaded facade glass palette can switch on at night.
 vec3 rgb=pigment*255.;
 windowGlass=float(distance(rgb,vec3(67.,81.,96.))<.5 ||
                   distance(rgb,vec3(54.,69.,84.))<.5 ||
                   distance(rgb,vec3(52.,68.,80.))<.5 ||
                   distance(rgb,vec3(56.,80.,101.))<.5 ||
                   distance(rgb,vec3(85.,117.,134.))<.5 ||
                   distance(rgb,vec3(55.,72.,85.))<.5);
 if(surface< -3.5 && surface> -4.5 && max(max(pigment.r,pigment.g),pigment.b)>.48){
   p.z+=.082*sin(2.4*showTime+p.x*3.2+p.y*4.);
 }
 // Perched macaques turn their heads and flex the tip of the curled tail.
 if(surface< -5.5){
   float phase=showTime+origin.z;
   float nod=smoothstep(.48,.625,p.y)*(.14*sin(phase*2.)+.09*sin(phase*3.6));
   p.yz=vec2(.53,.11)+rotate(nod)*(p.yz-vec2(.53,.11));
   p.y+=smoothstep(.29,.64,p.x)*.11*sin(phase*2.3);
 }
#endif
#ifdef VILLAGE
 // Lower the muzzle about the shoulder, keeping the legs and hindquarters planted.
 if(grazing>0. && joint<20.){
   float bend=grazing*smoothstep(.28,.74,p.z);
   p.yz=vec2(1.04,.29)+rotate(1.18*bend)*(p.yz-vec2(1.04,.29));
   n.yz=rotate(1.18*bend)*n.yz;
 }
#endif
 if(joint==24. || joint==25.){
   float swing=stride*(joint==24.?1.:-1.);
   p.yz=rotate(swing)*(p.yz-vec2(.94,sign(p.z)*.48))+vec2(.94,sign(p.z)*.48);
   p.y+=.09*abs(swing);
 }else if(joint>=20.){
   bool wheel=joint<22.;
   vec2 pivot=wheel?vec2(.32,joint==20.?.61:-.49):vec2(.405,.06);
   mat2 spin=rotate(wheel?riding.y:riding.z);
   if(joint<30.){
     p.yz=pivot+spin*(p.yz-pivot);
     n.yz=spin*n.yz;
   }
   // The front wheel, fork and handlebar turn together about the sloping head tube.
   if(joint==20. || joint==30.){
     vec2 axis=vec2(${steering.y},${steering.z});
     mat2 slope=rotate(${steering.rake});
     p.yz=slope*(p.yz-axis); n.yz=slope*n.yz;
     p.xz=rotate(-riding.x)*p.xz; n.xz=rotate(-riding.x)*n.xz;
     slope=rotate(-${steering.rake});
     p.yz=slope*p.yz+axis; n.yz=slope*n.yz;
   }
 }else if(riding.x>.5){
   // The saddle is at .79 m. Match the hands to the grips and flex each
   // knee to follow its opposite crank, keeping the shoe sole level.
   float side=sign(joint);
   float bike=step(riding.x,2.5); // on a bike rather than a horse
   if(joint==0. || joint==10.){
     float lean=joint==10.?.075:.18;
     p.yz=rotate(lean)*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
     if(joint==10.)p.z+=.19;
     p.z-=.2*bike; // back onto the saddle
   }else if(abs(joint)>3.){
     float reach=clamp((2.96-pos.y)/1.47,0.,1.);
     p.y+=(1.-.42*bike)*reach-.24*sin(reach*3.14159);
     p.z+=.23+.68*reach-.2*bike*(1.-reach);
     p.x+=reach*(side*.76-(joint-side*3.));
     // The hands stay on the grips as the bar turns.
     p.xz=vec2(0.,1.)+rotate(-riding.y*reach)*(p.xz-vec2(0.,1.));
   }else{
     vec2 pedal=vec2(-1.21,.17);
     if(riding.x<1.5)pedal+=side*.264*vec2(cos(riding.z),sin(riding.z));
     vec2 ankle=pedal+vec2(.03,-.12);
     vec2 knee=.5*ankle+normalize(vec2(ankle.y,-ankle.x))*sqrt(max(.01,.59-.25*dot(ankle,ankle)));
     float upper=clamp((1.65-pos.y)/.70,0.,1.);
     float lower=clamp((.95-pos.y)/.9,0.,1.);
     p.yz+=upper*(knee+vec2(.70,0.))+lower*(ankle-knee+vec2(.9,0.));
     p.z-=.2*bike*(1.-upper);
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
   if(posed>0.){
     float fold=arm?-pick(body[1].zw,side):pick(body[0].zw,side);
     bend=mix(bend,fold*(1.-smoothstep(knee-.15,knee+.13,p.y)),posed);
     if(!arm){
       float toes=-posed*pick(body[4].xy,side)*(1.-smoothstep(.16,.42,p.y));
       p.yz=rotate(toes)*(p.yz-vec2(.24,0.))+vec2(.24,0.);
       n.yz=rotate(toes)*n.yz;
     }
   }
   p.yz=rotate(bend)*(p.yz-vec2(knee,0.))+vec2(knee,0.);
   float swing=(arm?.46:-.61)*side*stride;
   if(tablePose.x>.5 && (arm || tablePose.x<2.5)){
     swing=arm ? -.26-(side>0.?tablePose.z:.15)*.84 : -1.32*tablePose.y;
   }
   if(tablePose.x>1.5 && arm)swing=-.24-.16*tablePose.z;
   if(!arm && side>0.)swing-=.97*sportPose.x;
   if(arm)swing-=1.23*sportPose.y+(side>0.?.88*sportPose.z:0.);
   if(posed>0.)swing=mix(swing,-pick(arm?body[1].xy:body[0].xy,side),posed);
   p.yz=rotate(swing)*(p.yz-vec2(hip,0.))+vec2(hip,0.);
   n.yz=rotate(swing+bend)*n.yz;
   if(posed>0.){
     float spread=posed*side*pick(arm?body[2].zw:body[2].xy,side);
     vec2 root=vec2(joint-side*(arm?3.:1.),hip);
     p.xy=rotate(spread)*(p.xy-root)+root;
     n.xy=rotate(spread)*n.xy;
   }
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
#ifdef ROSIE
 if(tablePose.x<-.5 && tablePose.x> -5.5)clubPose(p,n);
#endif
#ifdef BAR_GUESTS
 if(tablePose.x< -5.5)barPose(p,n);
#endif
#ifdef SOLTINI
 if(skating.x>1.5){
   float stand=skateStunt.z;
   float h=skateFeet.w>0.?skateFeet.w:1.;
   float level=pos.y/h;
   float side=sign(joint);
   bool leg=abs(joint)>0. && abs(joint)<3.;
   bool arm=abs(joint)>3. && joint!=10.;
   float grip=skateGrab.y;
   float bend=(skating.z+.58*skating.w)*(1.-stand);
   float tuck=skateFeet.y;
   float drop=mix(.58*bend-.18*tuck,1.05,grip)*h;
   float kick=skateFeet.x;
   mat2 stance=rotate(1.35);
   if(joint==10.){
     p.xz=rotate(-1.14)*p.xz;
     n.xz=rotate(-1.14)*n.xz;
   }
   if(leg){
     // A planted sole, hinged knee and moving hip. Lead foot flicks,
     // rear knee tucks and the rear shoe catches the grip tape first.
     float ankle=1.-smoothstep(.34,.99,level);
     float hip=smoothstep(.88,1.64,level);
     float knee=1.-ankle-hip;
     float front=step(0.,side);
     float lift=.65*tuck;
     lift*=mix(smoothstep(.14,.91,tuck),1.,front);
     float toe=-.46*front*kick*ankle;
     p.yz=rotate(toe)*(p.yz-vec2(.16*h,.1))+vec2(.16*h,.1);
     n.yz=rotate(toe)*n.yz;
     p.x+=side*(.36*ankle+(.27+.28*grip)*knee);
     p.y+=lift*(ankle+.55*knee)-drop*(hip+.43*knee);
     p.z+=knee*(.36*bend+.31*tuck+.29*grip);
     p.z+=ankle*(front*(.88*kick)-(1.-front)*.16*kick-.13);
     p.x+=ankle*(front*.31*abs(kick)-(1.-front)*.1*tuck);
   }else{
     // Tip the chest towards the toes and fold down into a grab.
     float fold=.09*bend+.42*grip;
     p.yz=rotate(fold)*(p.yz-vec2(1.65*h,0.))+vec2(1.65*h,0.);
     n.yz=rotate(fold)*n.yz;
     p.y-=drop;
     if(arm){
       vec3 shoulder=vec3(joint-side*3.,1.65*h+1.31*h*cos(fold)-drop,1.31*h*sin(fold));
       // Hand 2 is one on the nose and one on the tail, 3 is both on the nose.
       bool holding=side==skateGrab.x || skateGrab.x>1.5;
       float spread=mix(.79+.34*skating.w+.46*abs(kick),holding?0.:1.61,grip);
       mat2 swing=rotate(side*spread);
       p.xy=shoulder.xy+swing*(p.xy-shoulder.xy);
       n.xy=swing*n.xy;
       // Counter the flick with the trailing arm so the feet remain visible.
       float counter=.53*kick*(1.-smoothstep(1.65,2.96,level));
       p.z+=side*counter;
       if((holding && grip>0.) || stand>0.){
         // Solve the elbow between the shoulder and a palm anchor on
         // the board. Keep the palm rigid while blending across the elbow.
         vec3 hold=vec3(skateGrab.z,.027+max(0.,abs(skateGrab.w)-.392)*.439,skateGrab.w);
         if(skateGrab.x>2.5)hold.x*=side; else if(skateGrab.x>1.5)hold.z*=side;
         vec3 target=hold/sizing;
         if(stand>0.)target=vec3(0.,5.59,side*.65);
         target.xz=rotate(-1.35)*target.xz;
         vec3 span=target-shoulder;
         vec3 dir=normalize(span);
         // Route side grabs outside the knee, then curl back to the edge.
         vec3 pole=vec3(side,.12,-.45);
         if(abs(skateGrab.z)>.1) pole=vec3(-side*.28,.12,-sign(skateGrab.z));
         vec3 elbow=shoulder+.49*span+normalize(pole-dir*dot(dir,pole))*sqrt(max(.085,.72*h*h-.25*dot(span,span)));
         float wrist=1.-smoothstep(1.7,2.31,level);
         float upper=smoothstep(2.31,2.96,level);
         float middle=1.-wrist-upper;
         vec3 anchor=shoulder*upper+elbow*middle+target*wrist;
         vec3 rest=vec3(side*(.252*wrist+.153*middle),h*(1.51*wrist+2.31*middle+2.96*upper),.15*wrist);
         rest.x+=joint-side*3.;
         p=mix(p,anchor+pos-rest,max(grip,stand));
       }
     }
   }
   p.xz=stance*p.xz;
   n.xz=stance*n.xz;
   if(stand>0.){
     p.xy=rotate(3.141593*stand)*(p.xy-vec2(0.,2.83))+vec2(0.,2.83);
     n.xy=rotate(3.141593*stand)*n.xy;
   }
   // The grip, soles and board share the same bank and pitch. Ease the
   // upper body towards vertical on steep transitions.
   float follow=1.-.57*smoothstep(.4,2.9,level)*(1.-grip)*(1.-stand);
   p.xy=rotate(skateFeet.z)*p.xy;
   n.xy=rotate(skateFeet.z)*n.xy;
   p.yz=rotate(-skating.y*follow)*p.yz;
   n.yz=rotate(-skating.y*follow)*n.yz;
 }else if(skating.x>.5){
   p.xy=rotate(skating.z)*p.xy;
   n.xy=rotate(skating.z)*n.xy;
   p.xz=rotate(skating.w)*p.xz;
   n.xz=rotate(skating.w)*n.xz;
   p.yz=rotate(-skating.y)*p.yz;
   n.yz=rotate(-skating.y)*n.yz;
 }
 // Rotate both meshes around the same hip pivot in metres.
 if(skating.x>.5 && (skateStunt.x!=0. || skateStunt.y!=0.)){
   float pivot=.72/sizing;
   p.y-=pivot;
   p.yz=rotate(skateStunt.x)*p.yz;
   n.yz=rotate(skateStunt.x)*n.yz;
   p.xy=rotate(skateStunt.y)*p.xy;
   n.xy=rotate(skateStunt.y)*n.xy;
   p.y+=pivot;
 }
#endif
 // The rest of a pose: nod, lean and twist above the hips, then lower and roll everyone.
 if(posed>0. && joint<20.){
   if(joint==0. || abs(joint)>3.){
     if(joint==10.){
       float nod=posed*body[4].z;
       p.yz=rotate(nod)*(p.yz-vec2(3.15,0.))+vec2(3.15,0.);
       n.yz=rotate(nod)*n.yz;
     }
     float lean=posed*body[3].x,twist=posed*body[3].y;
     if(joint==0. && p.y<1.65){
       // Skirts, coat tails and capes swing with the legs: the front follows the leading
       // thigh, the back opens for the trailing leg and its raised heel.
       float loose=1.-smoothstep(1.15,1.65,p.y);
       float front=max(body[0].x,body[0].y);
       float back=min(body[0].x-.36*body[0].z,body[0].y-.36*body[0].w);
       float swing=-posed*loose*mix(back,front,smoothstep(-.42,.42,p.z));
       p.yz=rotate(swing)*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
       n.yz=rotate(swing)*n.yz;
       lean*=1.-loose;twist*=1.-loose;
     }
     p.yz=rotate(lean)*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
     n.yz=rotate(lean)*n.yz;
     if(joint!=10.){
       p.xz=rotate(twist)*p.xz;
       n.xz=rotate(twist)*n.xz;
     }
   }
   float roll=posed*body[3].z;
   p.xy=rotate(-roll)*(p.xy-vec2(0.,1.65))+vec2(0.,1.65-posed*body[4].w);
   n.xy=rotate(-roll)*n.xy;
 }
 p.yz=rotate(dive)*p.yz;
 p.xy=rotate(motion.w)*p.xy; n.xy=rotate(motion.w)*n.xy;
 p.xz=rotate(-yaw)*p.xz; n.xz=rotate(-yaw)*n.xz;
 world=p*sizing+origin;
#ifdef GALLERY
 world.y*=mirror;
 cloth=vec4(pos,finish);
 surfaceNormal=n;
#endif
 // Match feet, wheels and their shadows to the local ground plane.
 float weight=1.-smoothstep(.4,1.55,p.y*sizing);
 #ifdef VILLAGE
 weight=max(weight,rigidGrade);
 #endif
 world.y+=dot(grade,world.xz-origin.xz)*weight;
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
#ifdef GALLERY
 gl_Position=vec4(q.x*lens/aspect,vy*lens,depth*1.00048-.20,depth);
#else
 gl_Position=vec4(q.x*1.34/aspect,vy*1.34,depth*1.00048-.20,depth);
#endif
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
