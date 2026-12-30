import { court } from '../games/skate/park';
import { pond,pier } from './lakesidePath';
import { annapurna,smallTemple } from './asonPath';
import { janbahalPagoda } from './janbahalPath';
import { junction,terrace } from './gangaPath';
import { northBounds, shrineFootprints } from './northCourt';
import { bull, cabs, shades, templeFootprints } from './maruCourt';
import { squareX,squareZ,plaza } from './oldTown';
import { margX,margStart,hotelZ,gateZ } from './avenue';
// Fragment shader for the Kathmandu city scene; see render.ts.
export const fragment = `
precision highp float;
varying vec3 world, col;
varying float distanceFog;
uniform float surface,night,showTime;
varying float luminous, verticalFace, windowGlass;
uniform vec3 camera, origin, walker;
uniform vec4 bowlRiders,streetRiders;
float noise(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float mottling(vec2 p){
  vec2 a=floor(p), b=smoothstep(vec2(0.),vec2(1.),fract(p));
  return mix(mix(noise(a),noise(a+vec2(1.,0.)),b.x),
             mix(noise(a+vec2(0.,1.)),noise(a+1.),b.x),b.y);
}
void main(){
  vec3 c=col;
  if(surface==12.){gl_FragColor=vec4(col*1.28,1.);return;}
  const float gate=${gateZ.toFixed(1)};
  float mx=world.x-${margX.toFixed(1)};
  bool boulevard=abs(mx)<52.&&world.z>=${margStart.toFixed(1)}&&world.z<gate+82.;
  bool hotel=mx>14.&&world.z>${(hotelZ - 20).toFixed(1)}&&world.z<${(hotelZ + 20).toFixed(1)};
  float dist=length(world-camera);
  vec3 eye=normalize(camera-world);
  if(surface==10.){
    vec2 grid=abs(fract(world.xz/3.)-.5);
    float seam=1.-.21*smoothstep(.494,.5,max(grid.x,grid.y));
    c*=seam*(.94+.07*noise(floor(world.xz*71.))+.045*mottling(world.xz*1.5));
    c*=.68+.32*smoothstep(-2.9,0.,world.y);
    c*=1.-.15*(1.-smoothstep(0.,1.7,min(min(world.x-${court.left.toFixed(1)},${court.right.toFixed(1)}-world.x),min(${court.front.toFixed(1)}-world.z,world.z-(${court.back.toFixed(1)})))));
    if(world.y<-.06&&world.y>-.27)c=mix(c,vec3(.07,.23,.33),.55);
    c*=1.-.43*(1.-smoothstep(.15,.69,length((world.xz-walker.xz)*vec2(1.,.86))));
    float d=min(min(distance(world.xz,bowlRiders.xy),distance(world.xz,bowlRiders.zw)),
                min(distance(world.xz,streetRiders.xy),distance(world.xz,streetRiders.zw)));
    c*=.68+.32*smoothstep(.1,.7,d);
    c*=mix(vec3(1.),vec3(.53,.61,.74),night);
    gl_FragColor=vec4(c,1.);return;
  }
  if(surface==11. && dist<5.1 && world.y>1.1 && walker.x>${court.left.toFixed(1)} && walker.z<${(court.front+.5).toFixed(1)} && walker.z>${(court.back-.5).toFixed(1)})discard;
  if(surface==11.){gl_FragColor=vec4(col*(1.08-.23*night),1.);return;}
  if((surface==-3.||surface==2.)&&world.x>=${court.left.toFixed(1)}&&world.x<=${court.right.toFixed(1)}&&world.z>=${court.back.toFixed(1)}&&world.z<=${court.front.toFixed(1)}&&origin.x==0.&&origin.z==0.)discard;
  if(surface>3.5){
    float wave=.5+.5*sin(17.*world.y+12.*showTime+world.z*21.);
    vec3 water=mix(vec3(.55,.75,.8),vec3(.88,.64,.38),night);
    gl_FragColor=vec4(mix(water,vec3(1.,.98,.88),.58*wave),1.);
    return;
  }
  if(surface>2.5){
    float flare=sin(world.z*1.4-world.y*1.1+eye.z*3.);
    float highlight=smoothstep(.91,.99,flare);
    vec3 reflection=mix(vec3(.6,.8,.94),vec3(.92,.72,.57),night);
    gl_FragColor=vec4(reflection,.067+highlight*.083+.15*abs(eye.z));
    return;
  }
  // East stair materials use world coordinates so the stone joints and
  // canopy shadows continue across flights, plinths and flat landings.
  if(surface< -4.5 && surface> -5.5 && dist<38.){
    // Keep avenue trees rooted. Thin only fragments directly between camera and avatar.
    if(boulevard){
      vec3 ray=walker+vec3(0.,1.,0.)-camera;
      float u=dot(world-camera,ray)/max(.01,dot(ray,ray));
      if(u>0. && u<1.){
        float mask=length((world-camera-u*ray)*vec3(1.,.55,1.));
        if(noise(floor(gl_FragCoord.xy))>.12+.88*smoothstep(.25,.75,mask))discard;
      }
    }
    vec2 bark=vec2(world.x+world.z,world.y);
    if(col.g>col.r){
      vec2 foliage=world.xz+vec2(.44,.78)*world.y;
      float bush=mottling(foliage*3.);
      float leaf=mottling(foliage*14.);
      float fade=1.-smoothstep(22.,38.,dist);
      if(bush+.53*leaf<.325*fade)discard;
      c*=1.+fade*(.47*bush+.37*leaf-.42);
    }else{
      c*=.69+.33*mottling(bark*vec2(19.,2.5))+.3*mottling(bark*vec2(56.,17.));
    }
  }
  if(surface<-.5 && surface> -3.5){
    vec2 uv=world.xz+world.y*vec2(.34,.2);
    float grain=noise(floor(uv*103.));
    float patch=mottling(uv*2.)*.68+mottling(uv*9.)*.32;
    if(surface< -2.5){
      c=mix(vec3(.58,.445,.31),vec3(.43,.49,.24),smoothstep(.25,.74,mottling(uv*.28)));
      c*=.74+.39*patch+.14*grain;
    }else{
      bool brick=surface< -1.5;
      vec2 joint=verticalFace>.6 ? vec2(world.x+world.z,world.y) : world.xz;
      joint*=brick?vec2(2.94,8.35):vec2(.93,verticalFace>.6?3.03:1.93);
      joint.x+=.5*mod(floor(joint.y),2.);
      float tint=noise(floor(joint));
      c*=.76+.185*tint+.196*patch+.103*grain;
      vec2 edge=abs(fract(joint)-.5);
      float seam=step(brick?.478:.493,edge.x);
      if(brick||verticalFace>.6||abs(world.y/.165-floor(world.y/.165+.5))<.002)
        seam=max(seam,step(brick?.45:.487,edge.y));
      c*=1.-.27*seam*(1.-smoothstep(9.,28.,dist));
      if(!brick)c=mix(c,c*vec3(.81,.9,.64),smoothstep(.52,.78,patch)*.68);
    }
    if(dist<52.){
      vec2 shadow=world.xz+vec2(-.45,.35)*world.y;
      float leaves=.5*mottling(.48*shadow)+.32*mottling(2.8*shadow)+.18*mottling(9.*shadow);
      c*=1.-.34*smoothstep(.475,.62,leaves)*(1.-smoothstep(22.,52.,dist))*(1.-night);
    }
    c*=.55+.45*smoothstep(.08,.49,length((world-walker)*vec3(1.,.6,1.)));
  }
  if(surface>0.5){
    vec2 uv=world.xz+world.y*vec2(.94,.51);
    c*=.965+.065*noise(floor(uv*54.));
    if(surface<1.5){
      // Polished black marble on the shopping pavements and planter faces.
      if(world.z>=204. && world.z<gate && abs(mx)>9.08 && abs(mx)<14.01 && world.y>.06 && world.y<.77 && col.b>col.r*1.46){
        vec2 slab=world.xz+vec2(.47,1.36)*world.y;
        vec2 tile=slab*vec2(.8,1.18);
        vec2 seam=abs(fract(tile)-.5);
        float vein=sin(slab.y*4.7+slab.x*6.+.74*sin(slab.x*9.+slab.y*3.)+.28*sin(slab.y*21.));
        float gloss=pow(1.-abs(eye.y),3.);
        float fleck=noise(floor(slab*65.));
        c=vec3(.082,.094,.122)+noise(floor(tile))*.042;
        c+=.085*smoothstep(.965,1.,vein);
        c+=vec3(.24,.31,.4)*gloss*(.6+.4*sin(slab.x*3.+eye.z*5.));
        c+=smoothstep(.973,1.,fleck)*(.28+.44*abs(sin(eye.x*6.+fleck*500.)))*(1.-smoothstep(4.,17.,dist));
        if(max(seam.x,seam.y)>.491)c*=.36;
      }
      vec3 foot=world-walker;
      if(abs(foot.y)<.21)c*=.57+.43*smoothstep(.1,.5,length(foot.xz));
      vec3 p=world-origin;
      if(origin.y>1. && abs(p.y)<.01 && world.z<0.){
        vec2 stone=p.xz*vec2(1.16,2.26);
        stone.x+=.5*mod(floor(stone.y),2.);
        vec2 edge=abs(fract(stone)-.5);
        float shade=noise(floor(stone));
        bool stairLip=p.z>24.1 && abs(p.x)<10.;
        c=stairLip?vec3(.79,.75,.676):vec3(.535,.525,.477);
        if(p.z < -27.+.37*sin(p.x*1.25) && p.x > -3. && p.x<31.){
          float path=smoothstep(1.15,2.7,abs(p.x-6.2+.35*(p.z+28.)));
          c=mix(vec3(.76,.608,.451),vec3(.52,.52,.287),path*mottling(.64*p.xz));
          edge=vec2(0.);
        }
        c*=.71+.18*shade+.18*mottling(p.xz*3.)+.11*noise(floor(p.xz*96.));
        c*=1.-.28*max(step(.491,edge.x),step(.484,edge.y))*(1.-smoothstep(10.,30.,dist));
        float leaves=.7*mottling(.42*p.xz)+.3*mottling(2.5*p.xz);
        c*=1.-.28*smoothstep(.46,.68,leaves)*smoothstep(18.,28.,length(p.xz));
        if(p.y>.002)c*=mix(vec3(.58,.63,.705),vec3(.89),night);
        vec2 shadowRay=vec2(.92,-.78);
        float t=clamp(dot(foot.xz,shadowRay)/dot(shadowRay,shadowRay),0.,1.);
        float silhouette=length(foot.xz-t*shadowRay);
        c*=1.-.39*(1.-smoothstep(.115,.24,silhouette))*(1.-night);
        c*=.63+.37*smoothstep(.15,.54,length(foot.xz));
        c*=.72+.28*smoothstep(10.4,13.,length(p.xz-vec2(1.,-.6)));
      }else if(abs(p.y)<.001 && (world.z<14. || (world.x>=6. && world.x<=14. && world.z<=32.))){
        vec2 tile=p.xz*vec2(.83,1.55);
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 seam=abs(fract(tile)-.5);
        c*=.935+.125*noise(floor(tile));
        if(max(seam.x,seam.y)>.487)c*=.78;
      }
    }
  }
  if(surface>1.5 && world.z<0. && origin.y>50. && dist<30.){
    vec2 grain=vec2(world.x+world.z,world.y+world.x*.23);
    c*=.89+.13*mottling(grain*4.)+.107*noise(floor(grain*83.));
  }
  // Limewash flows along meridians. Saffron collects in scalloped bands
  // with a few longer runs on the lower edge of each arc.
  if(surface>2.1 && surface<2.4){
    vec3 p=world-origin;
    float r=length(p.xz);
    if(p.y>1.825 && r>3.51 && col.b>col.r*.83){
      float a=atan(p.x,p.z);
      float streak=mottling(vec2(489.*a,p.y*.83));
      float wear=mottling(vec2(116.*a,p.y*.54));
      float scallop=3.78+4.21*abs(cos(5.*a));
      float run=.103*(wear-.5)+.34*pow(streak,5.);
      float width=r-scallop-run;
      float ochre=(1.-smoothstep(.096,.451,abs(width)))*(.81+.19*streak);
      ochre+=.4*pow(streak,7.)*smoothstep(0.,.13,width)*(1.-smoothstep(.13,1.8,width));
      c*=.84+.131*streak+.13*wear;
      c*=mix(vec3(1.),vec3(1.,.675,.139),min(1.,ochre));
    }
  }
  if(surface>2.39 && surface<2.5){
    vec2 uv=world.xz;
    float wear=mottling(uv*.81)+.53*mottling(uv*5.);
    if(surface>2.45){
      vec2 joint=uv*vec2(1.69,2.74)+.039*mottling(uv*9.);
      joint.x+=.5*mod(floor(joint.y),2.);
      vec2 lip=abs(fract(joint)-.5);
      float edge=max(lip.x,lip.y);
      c*=.66+.22*noise(floor(joint))+.28*wear;
      c*=1.+(.16*smoothstep(.41,.48,edge)-.54*smoothstep(.47,.496,edge))*(1.-smoothstep(10.,31.,dist));
    }else{
      c*=.83+.187*wear+.115*noise(floor(uv*112.));
      c*=.83+.17*smoothstep(.32,.36,mottling(uv*.36));
    }
    float shade=mottling(uv*.14)+.014*wear;
    c*=mix(vec3(.74,.77,.85),vec3(1.23,1.16,1.04),smoothstep(.447,.476,shade));
    vec2 foot=world.xz-walker.xz;
    vec2 ray=vec2(.78,-.59);
    c*=1.-.42*(1.-smoothstep(.126,.29,length(foot-ray*clamp(dot(foot,ray),0.,1.))))*(1.-night);
    c*=.62+.38*smoothstep(.08,.55,length(foot));
  }
  // In the deep overhang the white plaster and terracotta paving
  // are shaded, except for a strip of sunlight at the gallery edge.
  if(surface>1.5 && surface<2.1 && world.y>5.28 && world.y<8.52 && origin.x==${(squareX + 74).toFixed(1)} && origin.z==${(squareZ + 168).toFixed(1)}){
    vec2 local=world.xz-origin.xz;
    float radius=max(abs(local.x),abs(local.y));
    c*=.76+.24*smoothstep(3.,4.5,radius);
    if(world.y<5.31){
      vec2 joint=world.xz*vec2(3.25,5.9);
      joint.x+=.5*mod(floor(joint.y),2.);
      c*=.85+.24*noise(floor(joint));
      if(fract(joint.x)<.037||fract(joint.y)<.055)c*=.76;
      vec2 shadow=local-vec2(.7,-.48);
      if(abs(shadow.y+3.92)<.32&&abs(mod(shadow.x,1.568)-.784)<.174)c*=.65;
    }
  }
  bool janbahal=world.x>${(squareX - 630).toFixed(1)}&&world.x<${(squareX - 101).toFixed(1)}&&world.z>${(squareZ - 136).toFixed(1)}&&world.z<${(squareZ - 48).toFixed(1)};
  // New Road, Kanti Path and its bend into Jamal, outside the other blocks' ranges.
  bool south=world.x>300.&&world.z<14.&&!janbahal;
  if(south&&surface>1.5&&surface<2.1){
    vec2 wall=vec2(world.x+world.z,world.y);
    vec2 road=world.xz-vec2(${squareX.toFixed(1)},${squareZ.toFixed(1)});
    bool flatTop=verticalFace<.1;
    if(flatTop&&world.y<.09){
      // Worn asphalt with patches and a darker, oily strip in each wheel track.
      c=col*(.82+.2*mottling(road*1.1)+.1*noise(floor(road*42.)));
      c*=.95+.05*smoothstep(.3,.36,mottling(road*.31));
      c*=.64+.36*smoothstep(.17,.62,distance(world.xz,walker.xz));
    }else if(flatTop&&world.y<.24){
      bool loose=col.r>.785&&col.b<.61;
      if(loose)c=col*(.7+.34*noise(floor(road*17.))+.2*noise(floor(road*39.)))*(.9+.16*mottling(road*.7));
      else c=col*(.83+.17*mottling(road*1.3)+.09*noise(floor(road*48.)));
      c*=.64+.36*smoothstep(.17,.62,distance(world.xz,walker.xz));
    }else if(flatTop&&col.g>col.r&&col.g>col.b*1.3){
      c=mix(col*vec3(1.13,.98,.82),col*vec3(.8,.97,.74),smoothstep(.3,.7,mottling(road*.22)));
      c*=.72+.3*mottling(road*2.6)+.12*noise(floor(road*31.));
    }else if(dist<70.){
      c*=.93+.08*mottling(wall*1.7)+.05*noise(floor(wall*70.));
      if(col.r>.51&&col.r>1.5*col.g&&col.g>.2&&col.g<.36&&verticalFace>.9){
        vec2 course=wall*vec2(3.6,10.);
        course.x+=.5*mod(floor(course.y),2.);
        float near=1.-smoothstep(16.,42.,dist);
        c*=1.+near*(.16*noise(floor(course))-.08);
        if(fract(course.y)<.07||fract(course.x)<.03)c*=1.-.24*near;
      }else if(verticalFace>.9&&col.r>.6&&abs(col.r-col.g)<.2){
        c*=.96+.09*mottling(wall*vec2(3.1,.5))+.02*noise(floor(wall*15.));
        c*=.88+.12*smoothstep(.1,.9,world.y);
      }
    }
  }
  if(!boulevard&&(world.z>14.||janbahal)&&surface>1.5&&surface<2.1){
    vec2 wall=vec2(world.x+world.z,world.y);
    if(dist<45.&&world.y>.1)c*=.83+.17*mottling(wall*2.4)+.098*noise(floor(wall*95.));

    vec2 road=world.xz-vec2(${squareX.toFixed(1)},${squareZ.toFixed(1)});
    bool paving=abs(world.y-.075)<.001;
    bool newRoad=paving && road.y<38. && road.x>=96. && road.x<=124.;
    bool sukra=paving && road.x>= -40. && road.x<96. && abs(road.y+63.)<=5.01;
    if(abs(world.y+.375)<.002 && road.x< -405. && road.x> -475. && abs(road.y+24.)<41.1){
      // Approximate the reflected plinth, sanctuary and dome without a second scene pass.
      vec2 q=road-vec2(${pond.x.toFixed(1)},${pond.z.toFixed(1)});
      float ripple=mottling(q*vec2(1.7,6.4)+vec2(showTime*.41,0.));
      vec2 ray=eye.xz/max(.04,eye.y);
      float h=clamp(dot(q,ray)/max(.01,dot(ray,ray)),.4,12.);
      float width=mix(6.,3.2,smoothstep(1.6,2.4,h))-1.2*smoothstep(6.,10.,h);
      float shine=1.-smoothstep(width-.55,width+.9,length(q-ray*h)+2.7*(ripple-.5));
      c=mix(vec3(.22,.39,.36),vec3(.56,.7,.74),.31*ripple+.58*(1.-eye.y));
      c+=shine*(.11+.24*ripple)+.087*pow(ripple,4.);
    }else if(paving && road.x< -185. && road.x> -385. && road.y< -52.){
      vec2 tile=road*vec2(1.52,2.42);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 seam=abs(fract(tile)-.5);
      float edge=max(seam.x,seam.y);
      c=vec3(.91,.9,.865)*(.91+.08*noise(floor(tile))+.07*mottling(road*2.));
      c*=1.-.23*smoothstep(.469,.5,edge)*(1.-smoothstep(12.,37.,dist));
      c*=.66+.34*smoothstep(.17,.69,distance(world.xz,walker.xz));
    }else if(paving && road.x< -291.){
      c=col*(.84+.19*mottling(road*1.4)+.083*noise(floor(road*54.)));
      if(road.y> -66.){
        vec2 q=abs(road-vec2(${pier.x.toFixed(1)},${pier.z.toFixed(1)}));
        c*=.7+.3*smoothstep(1.6,2.1,min(max(q.x-8.,q.y),max(q.y-7.,q.x)));
        c*=.69+.31*smoothstep(.17,.69,distance(world.xz,walker.xz));
      }else if(road.x> -385. && road.y< -68.){
        float street=road.x< -333.?81.5:79.8;
        float shade=abs(road.y+street+.38*sin(.6*road.x));
        c*=1.-.29*smoothstep(1.3,1.58,shade)*(1.-night);
        c*=.69+.31*smoothstep(.17,.69,distance(world.xz,walker.xz));
      }else if(road.x> -401.)c*=.56+.44*smoothstep(1.6,2.,abs(road.y+75.));
    }else if(sukra || (newRoad && road.y< -52.39)){
      c=vec3(.337,.335,.354)*(.83+.19*mottling(road*1.8)+.15*noise(floor(road*49.)));
      c*=.62+.38*smoothstep(4.8,5.65,length(road-vec2(${junction.x.toFixed(1)},${junction.z.toFixed(1)})));
      if(sukra){
        float edge=abs(road.y+63.);
        // Leave the taxi entrance open and align crossings with the railing gaps.
        float crossDist=min(abs(road.x+8.75),abs(road.x-51.25));
        float feather=clamp(dist*.0018,.012,.085);
        float paint=1.-smoothstep(.073-feather,.073+feather,edge);
        paint*=step(mod(road.x+1.,5.),2.6)*smoothstep(1.8,2.,crossDist);
        if(crossDist<1.3 && edge<4.55)
          paint=1.-smoothstep(.21-feather,.21+feather,abs(mod(road.y+63.4,.8)-.4));
        float kerb=1.-smoothstep(.068-feather,.068+feather,abs(edge-4.71));
        if(road.y< -63. && abs(road.x-22.5)<2.55) kerb=0.;
        float wear=(.86+.13*noise(floor(road*31.)))*(1.-smoothstep(43.,91.,dist));
        c=mix(c,vec3(.99,.95,.83),paint*wear);
        c=mix(c,vec3(1.,.78,.34),kerb*wear);
        c*=1.-.21*smoothstep(4.47,5.,edge);
        float shadow=road.y+63.-1.64-.31*floor(2.*sin(road.x*.47));
        c*=1.-.23*smoothstep(-.1,.07,shadow)*(1.-night);
        c*=.62+.38*smoothstep(.12,.52,distance(world.xz,walker.xz));
      }
    }else if(paving && !newRoad){
      bool ganga=world.x>=${(squareX + 104).toFixed(1)} && world.z>=${(squareZ + 38).toFixed(1)} && world.z<=${(squareZ + 154).toFixed(1)};
      bool square=ganga||(road.x< -39.99 && road.y< -50.)||(world.x>=${(squareX + plaza[0]).toFixed(1)}&&world.z>=${(squareZ + plaza[1]).toFixed(1)})||
        (world.x>=${(squareX + northBounds[0]).toFixed(1)}&&world.x<=${(squareX + northBounds[2]).toFixed(1)}&&world.z>=${(squareZ + northBounds[1]).toFixed(1)}&&world.z<=${(squareZ + northBounds[3]).toFixed(1)});
      vec2 t=world.xz*(square?vec2(1.23,1.91):vec2(2.,3.65));
      if(square){
        c=vec3(.71,.67,.61)*(.84+.17*mottling(world.xz*1.4)+.09*noise(floor(world.xz*64.)));
        vec2 p=world.xz-vec2(${squareX.toFixed(1)},${squareZ.toFixed(1)});
        if(ganga){
          c*=vec3(1.17,1.19,1.2);
          c*=.75+.25*smoothstep(104.,107.,p.x);
          c*=.8+.2*smoothstep(0.,2.5,114.-p.x+max(0.,116.-p.y));
        }
        if(janbahal){
          // Warmer brick pavers, the broken shade of the awnings and the square pagoda roof.
          t=world.xz*vec2(1.84,2.67);
          c*=vec3(1.09,.963,.9);
          float overhang=p.y+70.3+.32*floor(2.*sin(p.x*.37));
          float sun=1.-.215*smoothstep(-.05,.05,overhang)*max(smoothstep(-131.,-129.,p.x),step(-253.,p.x)*(1.-step(-185.,p.x)));
          vec2 roof=abs(p-vec2(${(janbahalPagoda.x + 1.27).toFixed(2)},${(janbahalPagoda.z - 0.8).toFixed(2)}));
          sun*=.69+.31*smoothstep(4.24,4.39,max(roof.x,roof.y));
          if(p.x< -253.){
            roof=abs(p-vec2(${(annapurna.x + 1.25).toFixed(2)},${(annapurna.z - 0.81).toFixed(2)}));
            sun*=.64+.36*smoothstep(3.95,4.21,max(roof.x,roof.y));
            roof=abs(p-vec2(${(smallTemple.x + 0.86).toFixed(2)},${(smallTemple.z - 0.51).toFixed(2)}));
            sun*=.68+.32*smoothstep(2.56,2.74,max(roof.x,roof.y));
          }
          c*=mix(sun,1.,night);
        }
        float shade=1.;
        ${[...templeFootprints, ...shrineFootprints].map(([x, z, w, d]) => `shade=min(shade,smoothstep(-.3,1.0,max(abs(p.x- ${(x + 1.5).toFixed(2)})-${(w * 0.55).toFixed(2)},abs(p.y-${(z - 1.2).toFixed(2)})-${(d * 0.55).toFixed(2)})));`).join('\n')}
        c*=.65+.35*shade;
        if(dist<40.){
          float contact=1.;
          ${[...cabs.map(([x, z]) => [x + 0.42, z - 0.64, 1.08, 1.45]), ...shades.map(([x, z]) => [x + 0.62, z - 0.68, 1.58, 1.49]), [bull[0] + 0.42, bull[1] - 0.33, 1.15, 1.4], [53.35, 135.4, 1.33, 2.04], [57.45, 145.2, 0.59, 0.36], [63.85, 156.6, 2.61, 2.96]].map(([x, z, w, d]) => `contact=min(contact,length((p-vec2(${x.toFixed(2)},${z.toFixed(2)}))/vec2(${w.toFixed(2)},${d.toFixed(2)})));`).join('\n')}
          c*=.66+.34*smoothstep(.57,1.,contact);
        }
        vec2 foot=world.xz-walker.xz;
        vec2 ray=vec2(.96,-.64);
        float line=clamp(dot(foot,ray)/dot(ray,ray),0.,1.);
        c*=1.-.38*(1.-smoothstep(.13,.25,length(foot-line*ray)))*(1.-night)*(1.-step(.28,walker.y));

      }
      t.x+=.5*mod(floor(t.y),2.);
      c*=.85+.17*noise(floor(t));
      if(fract(t.y)<(square?.041:.067)||fract(t.x)<(square?.026:.05))c*=.72;
      if(dist<25.)c+=.05*noise(floor(world.xz*62.));
      c*=.59+.41*smoothstep(.13,.53,distance(world.xz,walker.xz));
    }else if(newRoad || (abs(world.y-${(0.075 + terrace.height).toFixed(3)})<.001 && world.x>=${(squareX + terrace.left).toFixed(1)} && world.z<=${(squareZ + terrace.end).toFixed(1)})){
      // One 2:1 herringbone pair per four cells on the diagonal.
      vec2 p=world.xz-vec2(${squareX.toFixed(1)},${squareZ.toFixed(1)});
      vec2 grid=p*(newRoad?6.:5.);
      vec2 cell=floor(grid);
      float t=mod(cell.x-cell.y,4.);
      vec2 id=cell-(t==1.?vec2(1.,0.):t==2.?vec2(0.,1.):vec2(0.));
      vec2 size=t<2.?vec2(2.,1.):vec2(1.,2.);
      vec2 seam=min(grid-id,size-grid+id);
      c=vec3(.74,.355,.225)*(.75+.29*noise(id)+.12*mottling(p*3.)+.09*noise(floor(p*68.)));
      if(min(seam.x,seam.y)<.035)c*=.68;
      if(newRoad){
        float strip=abs(abs(p.x-110.)-3.87);
        c=mix(c,vec3(.78,.618,.47),strip<.19?.74:.32);
        if(strip<.19){
          if(fract(p.y*1.65)<.04)c*=.63;
          if(mod(p.y,6.)<.4)c*=.37+.17*step(.5,fract(road.y*22.));
        }
        c*=.68+.32*smoothstep(104.,106.7,p.x);
        float shadeEdge=113.7+.37*sin(p.y*.29)+.23*floor(2.*sin(p.y*.77));
        c*=1.-.24*smoothstep(shadeEdge,shadeEdge+.12,p.x)*(1.-night);
        float pole=length(vec2(p.x-105.7,mod(p.y-1.,12.)-6.));
        if(p.y<7.5 && p.y> -47.)c*=.61+.39*smoothstep(.23,.65,pole);
      }else{
        float row=clamp(floor((p.x-122.)/7.+.5),0.,2.);
        vec2 aisle=vec2(p.x-122.-7.*row,p.y-94.+(row==1.?1.3:0.));
        aisle.y+=6.*clamp(floor(-aisle.y/6.+.5),0.,7.);
        c*=.62+.38*smoothstep(.0,.65,length(max(abs(aisle-vec2(.22,-.18))-vec2(.65,1.65),vec2(0.))));
      }
      c*=.59+.41*smoothstep(.13,.53,distance(world.xz,walker.xz));
    }else if(road.y< -40. && road.x<96. && dist<50.){
      if(col.r>.51 && col.r>1.53*col.g && col.g>.23 && world.y>3.){
        vec2 brick=wall*vec2(3.6,10.);
        brick.x+=.5*mod(floor(brick.y),2.);
        c*=.89+.19*noise(floor(brick));
        if(fract(brick.y)<.059||fract(brick.x)<.025)c*=.73;
      }else if(col.r>.58 && abs(col.r-col.g)<.19){
        c*=.81+.19*mottling(wall*vec2(5.,.45))+.063*noise(floor(wall*17.));
      }
      if(janbahal&&world.y<5.1&&col.r>.76&&col.g>.39&&col.g>col.b*1.53){
        float polish=pow(abs(sin(eye.x*5.6+eye.z*3.5+world.y*9.)),12.);
        c+=vec3(.16,.127,.083)*polish;
      }
      if(road.y< -70. && road.x>25. && road.x<80. && world.y<3.94)c*=.78;
    }else if(road.y<38. && ((road.x>90. && road.x<105.) || (road.x>115. && road.x<125.)) && world.y>2.4 && col.r>.48 && abs(col.r-col.g)<.21){
      c*=.8+.18*mottling(wall*vec2(6.,.44))+.09*noise(floor(wall*vec2(26.,.65)));
    }else if(world.x>${(squareX + northBounds[0]).toFixed(1)} && world.z>${(squareZ + northBounds[1]).toFixed(1)} && col.r<.52 && col.g<.32 && col.r>1.5*col.g){
      float grain=mottling(wall*vec2(42.,2.7));
      c*=.82+.32*grain;
      if(world.y>5.24&&world.y<8.36&&abs(world.x-${(squareX + 74).toFixed(1)})<4.5&&abs(world.z-${(squareZ + 168).toFixed(1)})<4.5){
        float v=world.y-5.295;
        if(v<.39 || v>2.31 || abs(v-1.43)<.095){
          vec2 petal=fract(wall*vec2(14.,8.))-.5;
          c*=.76+.38*smoothstep(.05,.13,abs(length(petal)-.28));
        }
      }
    }else if(col.r>col.g*1.78&&col.g>col.b*1.22){
      vec2 t=vec2((world.z+world.x)*3.4,world.y*7.3);
      t.x+=.5*mod(floor(t.y),2.);
      c*=.91+.18*noise(floor(t));
      if(fract(t.y)<.072||fract(t.x)<.04)c*=.8;
    }
  }
  if(surface>2.08 && surface<2.12){
    vec2 grain=vec2(world.z+world.x*.67,world.y);
    if(world.x>=origin.x-.78&&abs(world.z-origin.z)<3.17&&world.y<5.99){
      vec2 joints=vec2((world.z+world.x)*2.26,world.y*4.43);
      joints.x+=.5*mod(floor(joints.y),2.);
      c*=.93+.16*noise(floor(joints));
      if(fract(joints.x)<.026||fract(joints.y)<.052)c*=.58;
    }
    c*=.93+.14*mottling(grain*13.)+.09*noise(floor(grain*97.));
    if(col.r>col.g*1.21 && col.g>col.b*1.9)c+=vec3(.21,.16,.07)*pow(abs(sin(world.y*6.+eye.x*3.+world.z*1.2)),9.);
    if(luminous>.5)c=vec3(1.,.81,.31)*(.94+.22*sin(9.*showTime+world.z*27.+world.y*5.));
  }
  float fog=min(.93,distanceFog*.59+.24*smoothstep(100.,260.,dist));
  // Match the Dallu asphalt to the forecourt. Keep the raised road paint.
  if((surface==1. && abs(world.y-.02)<.002 && abs(world.x)<43.51 && world.z>=7.99 && world.z<=14.01)
     || (surface>2.39 && surface<2.45))
    c=vec3(.35,.335,.38)*(.92+.1*mottling(world.xz*1.7)+.075*noise(floor(world.xz*64.)));
  if(south) fog*=.65;
  if(world.z>14.) {
    fog*=.65;
    if(boulevard && world.y<.09 && world.z<gate){
      float edge=abs(mx);
      if(edge>9.&&edge<14.&&world.z<196.){
        vec2 joint=abs(fract(world.xz*vec2(1.,1.4))-.5);
        c*=1.-.13*step(.478,max(joint.x,joint.y));
        c*=.67+.33*smoothstep(1.,4.,length(vec2(edge-9.4,mod(world.z+5.,10.)-5.)));
      }
    }
  }
  if(boulevard&&world.z<gate&&abs(mx)>13.2){
    if(abs(col.b-2.449*col.r)<.002&&abs(col.g-1.796*col.r)<.002){
      float streak=.5+.5*sin(eye.z*8.+world.z*.42-world.y*.22);
      c=mix(c,vec3(.57,.78,.89),(.2+streak*.13)*smoothstep(-.3,.6,-eye.y));
      c+=vec3(.074,.084,.088)*smoothstep(.92,.97,streak);
    }
    if(hotel){
      if(col.r>col.g*1.95&&col.g>col.b*1.4){
        vec2 t=vec2((world.x+world.z)*2.4,world.y*5.1);
        t.x+=.5*mod(floor(t.y),2.);
        if(fract(t.y)<.07||fract(t.x)<.05)c=mix(c,vec3(.89,.72,.56),.32);
      }
      vec2 basin=vec2(mx-24.,world.z-${(hotelZ-.5).toFixed(1)});
      float radius=length(basin);
      if(radius<4.33&&abs(world.y-.56)<.005){
        float angle=atan(basin.y,basin.x);
        float waves=sin(32.*radius-3.*showTime+sin(angle*24.));
        float splash=exp(-5.*abs(radius-3.22));
        c*=.58+.36*smoothstep(1.3,2.7,radius);
        c+=vec3(.19,.24,.22)*(.45+.55*waves)*(.3+splash);
        c+=vec3(1.,.68,.31)*night*splash*(.65+.33*sin(24.*angle));
      }
    }
  }
  if(night>0.){
    vec3 light=surface<.5?vec3(.66,.69,.84):vec3(.24,.32,.52);
    if(world.z<0. && surface<0.)light=vec3(.49,.54,.71);
    if(boulevard && world.z<gate){
      float dz=world.z>204.?mod(world.z+10.,20.)-10.:mod(world.z-4.,20.)-10.;
      float lamp=length(vec2(abs(mx)-3.46,dz*.84));
      if(abs(world.z-200.)>8.)light+=vec3(.72,.67,.53)*(1.-smoothstep(0.,6.8,lamp));
      float island=length(vec2(mx,world.z-200.));
      light+=vec3(1.13,.83,.47)*(1.-smoothstep(3.,9.,island));
      if(world.z>142.)light+=vec3(.76,.57,.42)*smoothstep(8.,14.,abs(mx))*(1.-smoothstep(3.,9.,world.y));
    }
    if(!boulevard&&(world.z>14.||janbahal||south))light+=vec3(.63,.48,.32);
    if(janbahal){
      vec2 a=abs(world.xz-vec2(${(squareX + annapurna.x).toFixed(2)},${(squareZ + annapurna.z).toFixed(2)}));
      float reach=max(a.x,a.y);
      float bulbs=min(abs(world.y-3.02),min(abs(world.y-5.59),abs(world.y-7.7)));
      light+=vec3(1.31,1.04,.64)*(1.-smoothstep(2.5,5.9,reach))*(.38+.62*(1.-smoothstep(.08,1.26,bulbs)));
    }
    vec2 shalik=world.xz-vec2(${(squareX + junction.x).toFixed(1)},${(squareZ + junction.z).toFixed(1)});
    if(shalik.x< -14. && shalik.x> -150. && abs(shalik.y)<12.){
      float lamp=length(vec3(mod(shalik.x+5.,20.)-10.,world.y-4.8,abs(shalik.y)-5.57));
      light+=vec3(.78,.64,.42)*(1.-smoothstep(0.,7.,lamp));
      light+=vec3(.62,.42,.21)*smoothstep(4.,7.7,abs(shalik.y))*(1.-smoothstep(2.9,4.4,world.y));
    }
    if(dot(shalik,shalik)<121.){
      float lamp=length(vec3(abs(shalik.x)-5.26,world.y-2.8,shalik.y));
      light+=vec3(.96,.74,.47)*(1.-smoothstep(0.,6.,lamp));
      light+=vec3(.69,.54,.42)*smoothstep(5.,6.4,world.y)*(1.-smoothstep(.4,2.5,length(shalik)));
    }
    if(boulevard&&world.z>=gate)light+=vec3(.71,.48,.26)*smoothstep(gate+31.,gate+52.,world.z);
    if(boulevard&&world.z<gate&&abs(mx)>13.){
      if(hotel)light+=vec3(.44,.36,.26);
      else if(world.y<3.58)light+=vec3(.42,.39,.32);
    }
    if(boulevard&&world.z>gate&&world.z<gate+43.){
      float path=length(vec2(abs(mx)-3.64,mod(world.z+2.5,5.)-2.5));
      light+=vec3(.81,.61,.23)*(1.-smoothstep(.2,3.7,path));
    }
    if(boulevard&&abs(mx)>12.&&world.z>334.&&world.z<374.&&mx>0.){
      light+=vec3(.54,.72,.85);
      if(col.b>.59&&col.r>.37&&col.b>col.g*1.45)light+=vec3(.71,.45,.86);
    }
    c=mix(c,c*light,night);
    if(!boulevard&&(south||(world.z>14.&&world.z<510.))&&world.y>.7&&windowGlass>.99&&verticalFace>.9){
      // Choose a whole bay at once. The school has a separate mesh per bay.
      float window=step(.52,noise(vec2(floor(origin.z+origin.x),floor((world.y-origin.y)/3.68))));
      c=mix(c,vec3(1.,.74,.39),night*window*.92);
    }
    c=mix(c,col*1.48,night*luminous);
    if(surface>2.08&&surface<2.12){
      float wick=.83+.17*sin(showTime*9.+world.z*29.+world.y*7.);
      c+=night*vec3(.23,.119,.042)*col*(1.-smoothstep(.4,5.,world.y));
      c+=night*luminous*vec3(.7,.33,.11)*wick;
    }
  }
  gl_FragColor=vec4(mix(c,mix(vec3(.79,.88,.96),vec3(.052,.079,.165),night),fog),1.);
}`;
