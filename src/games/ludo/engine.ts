export const LUDO_RULES = { id: 'nepali-ludo-v1', finish: 56, entry: 6, thirdSixForfeits: true, captureBonus: true, homeBonus: true, blockades: false } as const;
export const COLORS = ['Red', 'Green', 'Yellow', 'Blue'] as const;
export const SAFE = new Set([0,8,13,21,26,34,39,47]);
export type Player = { name: string; color: number; tokens: number[] };
export type Ludo = { players: Player[]; current: number; die?: number; sixes: number; winner?: number; message: string };
export function createLudo(names: string[], first = 0): Ludo {
  if(names.length<2 || names.length>4 || !Number.isInteger(first) || first<0 || first>=names.length) throw new Error('Choose 2–4 players and a valid first seat.');
  return {players:names.map((name,i)=>({name:name.trim() || `Player ${i+1}`,color:names.length===2 ? i*2 : i,tokens:[-1,-1,-1,-1]})),current:first,sixes:0,message:'Roll to begin. A six opens the yard.'};
}
export function square(color: number, progress: number) { return (color*13+progress)%52; }
export function legalTokens(game: Ludo): number[] {
  if(!game.die || game.winner!==undefined) return [];
  return game.players[game.current].tokens.flatMap((p,i)=>p===-1 ? game.die===6 ? [i]:[] : p<56 && p+game.die!<=56 ? [i]:[]);
}
function next(game: Ludo): Ludo { return {...game,current:(game.current+1)%game.players.length,die:undefined,sixes:0}; }
export function roll(game: Ludo, face: number): Ludo {
  if(game.die || game.winner!==undefined || !Number.isInteger(face) || face<1 || face>6) throw new Error('Cannot roll now.');
  const sixes=face===6 ? game.sixes+1 : 0;
  if(sixes===3) return next({...game,message:`${game.players[game.current].name} rolled a third six. Turn forfeited; earlier moves stay.`});
  const rolled={...game,die:face,sixes,message:`${game.players[game.current].name} rolled ${face}. Choose a token.`};
  return legalTokens(rolled).length ? rolled : next({...rolled,message:`${game.players[game.current].name} rolled ${face}: no legal move. Turn passed.`});
}
export function move(game: Ludo, token: number): Ludo {
  if(!legalTokens(game).includes(token)) throw new Error('That token cannot move.');
  const players=game.players.map(p=>({...p,tokens:[...p.tokens]}));
  const player=players[game.current];
  const destination=player.tokens[token]===-1 ? 0 : player.tokens[token]+game.die!;
  player.tokens[token]=destination;
  let captured=0;
  if(destination<=50 && !SAFE.has(square(player.color,destination))) {
    players.forEach((p,i)=>{if(i!==game.current) p.tokens=p.tokens.map(pos=>{
      if(pos>=0 && pos<=50 && square(p.color,pos)===square(player.color,destination)) {captured++;return -1;} return pos;
    });});
  }
  const won=player.tokens.every(p=>p===56);
  const bonus=game.die===6 || captured>0 || destination===56;
  const message=`${player.name} moved token ${token+1}.${captured ? ` Captured ${captured} token(s).`:''}${destination===56 ? ' Token home!':''}${won ? ' All four home — winner!' : bonus ? ' Roll again.' : ' Next player.'}`;
  const updated={...game,players,die:undefined,message,winner:won ? game.current : undefined};
  return won || bonus ? updated : next(updated);
}
