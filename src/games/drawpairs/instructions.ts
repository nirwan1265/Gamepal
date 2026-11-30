import type {Mode} from './engine';
export function turnInstruction(mode:Mode,drawn:boolean){
  if(mode==='jutpatti')return drawn?'Double-tap or drag a card to discard it. Declare Jut if all six cards form three pairs.':'Tap a pile or drag a card into your hand to draw. Aim for three pairs.';
  return drawn?'Double-tap or drag a card to discard it. For a same-rank set, select the cards and tap Discard selected.':'Tap a pile or drag a card into your hand. Call Dhumbal before drawing if your total is 5 or less.';
}
export function discardInstruction(mode:Mode){return mode==='jutpatti'?'Choose exactly one card to discard. Keep your pairs in hand.':'Choose one card or a same-rank set to discard.';}
