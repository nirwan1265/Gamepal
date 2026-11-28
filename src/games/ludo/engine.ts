export const LUDO_RULES = { id: 'nepali-ludo-v1', finish: 56, entry: 6, thirdSixForfeits: true, captureBonus: true, homeBonus: true, blockades: false } as const;
export const COLORS = ['Red', 'Green', 'Yellow', 'Blue','Purple','Orange'] as const;
export const SAFE = new Set([0,8,13,21,26,34,39,47]);
export type Player = { name: string; color: number; tokens: number[] };
export type BoardSize = 4 | 6;
export const boardRules = (size: BoardSize) => ({ id: size===4 ? 'nepali-ludo-v1' : 'gamepal-six-arm-v1', ring: size*13, lane: size*13-1, finish: size*13+4, safe: new Set(Array.from({length:size},(_,i)=>[i*13,i*13+8]).flat()) });
export type Ludo = { boardSize: BoardSize; players: Player[]; current: number; die?: number; sixes: number; winner?: number; message: string };
export type TokenMove = { seat: number; token: number; from: number; to: number };
export function createLudo(names: string[], first = 0, boardSize: BoardSize = names.length>4 ? 6 : 4): Ludo {
  if(![4,6].includes(boardSize) || names.length<2 || names.length>boardSize || !Number.isInteger(first) || first<0 || first>=names.length) throw new Error('Choose 2–6 players within the board capacity and a valid first seat.');
  return {boardSize,players:names.map((name,i)=>({name:name.trim() || `Player ${i+1}`,color:names.length===2 ? boardSize/2*i : i,tokens:[-1,-1,-1,-1]})),current:first,sixes:0,message:'Roll to begin. A six opens the yard.'};
}
export function square(color: number, progress: number, size: BoardSize = 4) { return (color*13+progress)%(size*13); }
export function legalTokens(game: Ludo): number[] {
  if(!game.die || game.winner!==undefined) return [];
  const {finish}=boardRules(game.boardSize);
  return game.players[game.current].tokens.flatMap((p,i)=>p===-1 ? game.die===6 ? [i]:[] : p<finish && p+game.die!<=finish ? [i]:[]);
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
  return resolveMove(game, token).next;
}

export function resolveMove(game: Ludo, token: number) {
  if(!legalTokens(game).includes(token)) throw new Error('That token cannot move.');
  const players=game.players.map(p=>({...p,tokens:[...p.tokens]}));
  const player=players[game.current];
  const start = player.tokens[token];
  const destination = start === -1 ? 0 : start + game.die!;
  player.tokens[token]=destination;
  const {lane,finish,safe}=boardRules(game.boardSize);
  const captured: TokenMove[] = [];
  if(destination<lane && !safe.has(square(player.color,destination,game.boardSize))) {
    players.forEach((p,i)=>{if(i!==game.current) p.tokens=p.tokens.map((pos, index)=>{
      if(pos>=0 && pos<lane && square(p.color,pos,game.boardSize)===square(player.color,destination,game.boardSize)) {
        captured.push({ seat: i, token: index, from: pos, to: -1 });
        return -1;
      }
      return pos;
    });});
  }
  const won=player.tokens.every(p=>p===finish);
  const bonus=game.die===6 || captured.length>0 || destination===finish;
  const message=`${player.name} moved token ${token+1}.${captured.length ? ` Captured ${captured.length} token(s).`:''}${destination===finish ? ' Token home!':''}${won ? ' All four home — winner!' : bonus ? ' Roll again.' : ' Next player.'}`;
  const updated={...game,players,die:undefined,message,winner:won ? game.current : undefined};
  return {
    next: won || bonus ? updated : next(updated),
    steps: Array.from({ length: destination - start }, (_, i): TokenMove => ({
      seat: game.current, token, from: start + i, to: start + i + 1,
    })),
    captured,
  };
}
