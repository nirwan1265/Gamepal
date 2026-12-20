import pitch from './pitch.json';

export const formations = ['2-2-2', '1-3-2', '3-2-1', '1-2-3'] as const;
export const tactics = ['Defend', 'Balance', 'Attack'] as const;
export type Tactic = (typeof tactics)[number];
export type Formation = (typeof formations)[number];
export type Role = 'keeper' | 'defender' | 'midfielder' | 'attacker';
export const teamSize = 7;
export const striker = teamSize - 1;
export const keeperLine = 1.3 - pitch.halfLength;

export function shape(name: Formation) {
  const [backs, mids, forwards] = name.split('-').map(Number);
  const slots = [{ role: 'keeper' as Role, kickoff: keeperLine + 0.25, lane: 0 }];
  function row(role: Role, count: number, kickoff: number, spread: number) {
    for (let i = 0; i < count; i++) {
      const lane = count === 1 ? 0 : ((i * 2) / (count - 1) - 1) * spread;
      slots.push({ role, kickoff, lane });
    }
  }
  row('defender', backs, -26, backs === 3 ? 12 : 8.5);
  row('midfielder', mids, -12, mids === 3 ? 15 : 12);
  row('attacker', forwards, -4, forwards === 3 ? 13 : 9);
  // Keep the studio player in the last slot and at the centre spot for the opening touch.
  if (forwards === 3) [slots[striker - 1], slots[striker]] = [slots[striker], slots[striker - 1]];
  return slots;
}
