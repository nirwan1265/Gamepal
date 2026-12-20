import type { Spike } from '../volleyball/spikes';

// Use the same positions on the power pad in both sports. Each sport equips its own move.
export type Shot = Exclude<Spike, 'Tornado' | 'Meteor'>;
export const shots: Record<Shot, string> = {
  Normal: 'Hold for a curling drive toward the top corner. Always available.',
  Fire: 'Launch a fast, flaming strike through the gap.',
  Banana: 'Curl around defenders and back inside the post.',
  Magic: 'Send a decoy toward the opposite corner to fool the keeper.',
  Frost: 'Freeze one nearby outfield defender for a second.',
  Drop: 'Chip over the defence and dip under the bar.',
  Shadow: 'Ghost through outfield players. The keeper can still save it.',
  Thunder: 'A lightning strike that swerves twice on its way to goal.',
};
export const shotOrder = Object.keys(shots) as Shot[];
export const bibs = {
  home: { color: '#ffff14', shorts: '#14143f' },
  away: { color: '#ff6106', shorts: '#fffaf0' },
} as const;
export const kits = {
  Royal: { shirt: '#1749f7', trim: '#fff069' },
  Mint: { shirt: '#00886e', trim: '#9affc5' },
  Midnight: { shirt: '#251859', trim: '#e397ff' },
};
