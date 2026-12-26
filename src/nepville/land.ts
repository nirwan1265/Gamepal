export type Site={x:number;z:number};
export const sites:Site[]=[];
function row(z:number,columns:number[]){for(const column of columns)sites.push({x:column*1.095,z:z*.5175});}
for(const z of [-1,1,-3])row(z,[-1,0,1]);
for(const z of [-3,-1,1])row(z,[2]);
row(3,[-1,0,1,2]);
for(const z of [-3,-1,1,3])row(z,[-2]);
row(-5,[-2,-1,0,1,2]);
for(let z=5;z<=33;z+=2)for(let x=-6;x<=6;x++)row(z,[x]);
export const bedPrice=25;
export const requiredLevel=(p:Site)=>p.z>=27*.5175?30:p.z>=19*.5175?15:p.z>=11*.5175?5:1;
export const level=(xp:number)=>1+Math.floor(xp/100);
export function layout(f:{locations?:number[];beds:unknown[]}){return f.locations??f.beds.map((_,i)=>i);}
