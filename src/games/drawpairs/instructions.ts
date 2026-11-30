import type {Mode} from './engine';
export function turnInstruction(mode:Mode,drawn:boolean){
  if(mode==='jutpatti')return drawn?'Drag a card to the discard pile or select it and tap Discard selected. Declare Jut if all six cards form three pairs.':'Tap a pile or drag a card into your hand to draw. Aim for three pairs.';
  return drawn?'Drag a card to the discard pile, or select one card or a same-rank set and tap Discard selected.':'Tap a pile or drag a card into your hand. Call Dhumbal before drawing if your total is 5 or less.';
}
export function discardInstruction(mode:Mode){return mode==='jutpatti'?'Choose exactly one card to discard. Keep your pairs in hand.':'Choose one card or a same-rank set to discard.';}
