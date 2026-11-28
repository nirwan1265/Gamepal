import { boardRules, legalTokens, move, square, type Ludo } from './engine';
export type Difficulty = 'easy' | 'medium' | 'hard';

// All token positions are public. Strategies never select or predict a die roll.
export function chooseToken(game: Ludo, difficulty: Difficulty, random = Math.random): number {
  const legal = legalTokens(game);
  if (!legal.length) throw new Error('No legal token to choose.');
  if (difficulty === 'easy') return legal[Math.floor(random()*legal.length)];
  const {lane,finish,safe} = boardRules(game.boardSize);
  const seat = game.current;
  function risk(state: Ludo, progress: number): number {
    if(progress<0 || progress>=lane || safe.has(square(state.players[seat].color,progress,state.boardSize))) return 0;
    const target=square(state.players[seat].color,progress,state.boardSize);
    return state.players.reduce((total,p,i)=>total+(i===seat ? 0 : p.tokens.reduce((sum,t)=>{
      if(t<0 || t>=lane) return sum;
      const distance=(target-square(p.color,t,state.boardSize)+state.boardSize*13)%(state.boardSize*13);
      return sum+(distance>=1 && distance<=6 && t+distance<lane ? 1/6 : 0);
    },0)),0);
  }
  const values=legal.map(token=>{
    const before=game.players[seat].tokens[token];
    const after=move(game,token);
    const destination=after.players[seat].tokens[token];
    const captures=after.players.reduce((sum,p,i)=>sum+(i===seat ? 0 : p.tokens.filter((t,j)=>t===-1 && game.players[i].tokens[j]>=0).length),0);
    const protectedSquare=destination>=lane || safe.has(square(game.players[seat].color,destination,game.boardSize));
    let score=(destination===finish ? 100 : 0)+(before<0 ? 12 : 0)+destination/finish*5+(protectedSquare ? 8 : 0);
    if(difficulty==='medium') score+=captures*8-risk(after,destination)*12;
    else score+=captures*35+(risk(game,before)-risk(after,destination))*(30+destination/finish*35)+(destination>=lane ? 15 : 0);
    return {token,score};
  });
  const best=Math.max(...values.map(v=>v.score));
  const tied=values.filter(v=>Math.abs(v.score-best)<1e-9);
  return tied[Math.floor(random()*tied.length)].token;
}
