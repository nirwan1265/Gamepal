import pitch from './pitch.json';

export const formations = ['2-2-2', '1-3-2', '3-2-1', '1-2-3'] as const;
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
  row('defender', backs, -21, backs === 3 ? 10 : 7);
  row('midfielder', mids, -10, mids === 3 ? 13 : 10);
  row('attacker', forwards, -4, forwards === 3 ? 11 : 8);
  // Keep the studio player in the last slot and at the centre spot for the opening touch.
  if (forwards === 3) [slots[striker - 1], slots[striker]] = [slots[striker], slots[striker - 1]];
  return slots;
}
