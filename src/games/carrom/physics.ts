import { World, Vec2, Circle, Edge, Settings, type Body } from 'planck';
import { POCKETS, radius, type Disc } from './engine';

// Board coordinates are converted to metres for Box2D's numerical scale.
// These values tune game feel; they are not measurements of a real board.
export const PHYSICS = { scale: 1000, dt: 1/240, deceleration: .17, pieceRestitution: .85, wallRestitution: .8, strikerMass: 2.8, pocketRadius: .031 } as const;
export type CarromImpact = { x: number; y: number; strength: number; cushion: boolean };
// Planck defaults to suppressing bounce below 1 m/s, too high for a metre-wide
// tabletop. This process-wide setting is shared by all Carrom worlds.
Settings.velocityThreshold=.01;
export class CarromSimulation {
  private world = new World(Vec2(0,0));
  private bodies = new Map<string, Body>();
  private discs: Disc[];
  private previousPositions?: { x: number; y: number }[];
  private accumulator = 0;
  constructor(input: Disc[], visuals?: { onImpact?: (impact: CarromImpact) => void }) {
    this.discs = input.map(d=>({...d}));
    if (visuals) this.previousPositions = input.map(({ x, y }) => ({ x, y }));
    const wall=this.world.createBody();
    for(const [a,b] of [[[.02,.02],[.98,.02]],[[.98,.02],[.98,.98]],[[.98,.98],[.02,.98]],[[.02,.98],[.02,.02]]])
      wall.createFixture(new Edge(Vec2(a[0],a[1]),Vec2(b[0],b[1])),{friction:0,restitution:PHYSICS.wallRestitution});
    for(const d of input) {
      if(d.pocketed)continue;
      const r=radius(d)/PHYSICS.scale,m=d.kind==='striker'?PHYSICS.strikerMass:1;
      const body=this.world.createDynamicBody({position:Vec2(d.x/1000,d.y/1000),bullet:true,fixedRotation:true});
      body.createFixture(new Circle(r),{density:m/(Math.PI*r*r),friction:0,restitution:PHYSICS.pieceRestitution});
      body.setLinearVelocity(Vec2(d.vx/1000,d.vy/1000));this.bodies.set(d.id,body);
    }
    // Preserve distinct cushion and piece restitution instead of Box2D's max mixing.
    this.world.on('pre-solve',contact=>{
      const a=contact.getFixtureA().getBody(),b=contact.getFixtureB().getBody();
      contact.setRestitution(a.isStatic()||b.isStatic()?PHYSICS.wallRestitution:PHYSICS.pieceRestitution);
    });
    const onImpact = visuals?.onImpact;
    if (onImpact) this.world.on('post-solve', (contact, impulse) => {
      const strength = Math.max(...impulse.normalImpulses);
      if (strength < 0.06) return;
      const point = contact.getWorldManifold(null)?.points[0];
      if (!point) return;
      onImpact({
        x: point.x * PHYSICS.scale, y: point.y * PHYSICS.scale, strength,
        cushion: contact.getFixtureA().getBody().isStatic() || contact.getFixtureB().getBody().isStatic(),
      });
    });
  }
  tick() {
    for(const body of this.bodies.values()) {
      const v=body.getLinearVelocity(),speed=v.length(),next=Math.max(0,speed-PHYSICS.deceleration*PHYSICS.dt);
      body.setLinearVelocity(speed ? Vec2(v.x*next/speed,v.y*next/speed):Vec2());
    }
    this.world.step(PHYSICS.dt,8,3);
    for(const [index, d] of this.discs.entries()) {
      const body=this.bodies.get(d.id);if(!body)continue;
      const previous = this.previousPositions?.[index];
      if (previous) { previous.x = d.x; previous.y = d.y; }
      const p=body.getPosition(),v=body.getLinearVelocity();
      Object.assign(d,{x:p.x*1000,y:p.y*1000,vx:v.x*1000,vy:v.y*1000});
      if(POCKETS.some(([x,y])=>Math.hypot(p.x-x/1000,p.y-y/1000)<PHYSICS.pocketRadius)) {
        d.pocketed=true;d.vx=d.vy=0;this.world.destroyBody(body);this.bodies.delete(d.id);
      }
    }
  }
  advance(seconds: number) {
    // Clamp background-tab gaps; normal 30/60/120-Hz frames simulate equal time.
    this.accumulator+=Math.max(0,Math.min(.1,seconds));
    while(this.accumulator+1e-10>=PHYSICS.dt){this.tick();this.accumulator-=PHYSICS.dt;}
    return this.snapshot();
  }
  snapshot(){return this.discs.map(d=>({...d}));}

  // Interpolate only the drawing. Settlement and the computer use exact fixed steps.
  visualSnapshot(discs: Disc[]): Disc[] {
    const previous = this.previousPositions;
    if (!previous) return discs;
    const lag = 1 - Math.max(0, Math.min(1, this.accumulator / PHYSICS.dt));
    return discs.map((disc, index) => {
      if (disc.pocketed) return disc;
      const last = previous[index];
      return { ...disc, x: disc.x + (last.x - disc.x) * lag, y: disc.y + (last.y - disc.y) * lag };
    });
  }
}
