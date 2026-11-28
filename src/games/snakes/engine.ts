export const FINISHES = [100,250,500,1000] as const;
export type Finish = typeof FINISHES[number];
export type Jump = { from: number; to: number };
export type Board = { finish: Finish; jumps: Jump[] };
export type Game = { board: Board; names: string[]; positions: number[]; current: number; winner?: number; die?: number; message: string; exact: boolean; lastPlayer?: number };
// Disjoint endpoints prevent cycles and ambiguous chained moves. Local spans keep
// a long board readable; try one random connection per 12-square band.
export function generateBoard(finish: Finish, random = Math.random): Board {
  if(!FINISHES.includes(finish)) throw new Error('Choose 100, 250, 500, or 1000.');
  const used=new Set<number>();const jumps: Jump[]=[];
  for(let band=0;band<Math.floor(finish/12);band++) {
    const low=band*12+2, high=Math.min(finish-1,low+48);
    const candidates=Array.from({length:high-low+1},(_,i)=>low+i).filter(n=>!used.has(n));
    const a=candidates[Math.floor(random()*candidates.length)];
    const targets=candidates.filter(n=>Math.abs(n-a)>=10 && Math.abs(n-a)<=45);
    if(!targets.length) continue;
    const b=targets[Math.floor(random()*targets.length)];
    used.add(a);used.add(b);
    const bottom=Math.min(a,b),top=Math.max(a,b);
    jumps.push(band%2===0 ? {from:bottom,to:top} : {from:top,to:bottom});
  }
  return {finish,jumps};
}
export function createGame(names: string[], board: Board, exact=true): Game {
  if(names.length<2 || names.length>4) throw new Error('Choose 2–4 players.');
  return {board,names:names.map((n,i)=>n.trim() || `Player ${i+1}`),positions:names.map(()=>0),current:0,exact,message:'Everyone starts before square 1. Player 1 rolls first.'};
}
export function takeTurn(game: Game, die: number): Game {
  if(game.winner!==undefined || !Number.isInteger(die) || die<1 || die>6) throw new Error('Invalid roll or completed game.');
  const player=game.current,old=game.positions[player],rolled=old+die;
  let destination=game.exact && rolled>game.board.finish ? old : Math.min(rolled,game.board.finish);
  const jump=destination!==old ? game.board.jumps.find(j=>j.from===destination) : undefined;
  if(jump) destination=jump.to;
  const won=destination===game.board.finish;
  return {...game,positions:game.positions.map((n,i)=>i===player ? destination:n),die,lastPlayer:player,winner:won ? player:undefined,current:won ? player:(player+1)%game.names.length,
    message:`${game.names[player]} rolled ${die}. ${rolled>game.board.finish && game.exact ? `Needs an exact roll; stays at ${old}.` : jump ? `${jump.from<jump.to ? 'Ladder' : 'Snake'}: ${jump.from} → ${jump.to}.` : `${old} → ${destination}.`}${won ? ' Winner!':''}`};
}
export function cellPosition(square: number, finish: number): [number,number] {
  const row=Math.floor((square-1)/10), offset=(square-1)%10;
  return [row%2===0 ? offset : 9-offset,finish/10-1-row];
}
