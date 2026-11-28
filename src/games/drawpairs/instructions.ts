import type {Mode} from './engine';
export function turnInstruction(mode:Mode,drawn:boolean){
  if(mode==='jutpatti')return drawn?'Discard one card, or declare Jut if all six cards form three pairs.':'Draw one card to try to complete three pairs.';
  return drawn?'Discard one card or a same-rank set.':'Draw a card, or call Dhumbal before drawing if your total is 5 or less.';
}
export function discardInstruction(mode:Mode){return mode==='jutpatti'?'Choose exactly one card to discard. Keep your pairs in hand.':'Choose one card or a same-rank set to discard.';}
