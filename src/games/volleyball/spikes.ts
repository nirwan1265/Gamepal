// Order also defines the eight keyboard shortcuts and the in-match picker.
export const spikes = {
  Normal: { color: '#8bcfff', description: 'A straight, balanced spike with familiar timing.' },
  Fire: { color: '#ff8041', description: 'Blaze past defenders with a faster, flaming shot.' },
  Banana: { color: '#ffe25a', description: 'Bend slowly around the block and curve back onto your mark.' },
  Magic: { color: '#de95ff', description: 'Split into two balls. A decoy draws the receiver away.' },
  Frost: { color: '#69fafa', description: 'Briefly freeze one random defender. Teammates can cover.' },
  Drop: { color: '#a3ff77', description: 'Tip over the net to catch deep defenders off guard.' },
  Shadow: { color: '#bc98ff', description: 'Slip underground, then pop up for one second before dropping.' },
  Thunder: { color: '#ffdc52', description: 'Steer a secret target for 1.5 seconds and call down lightning.' },
} as const;
export type Spike = keyof typeof spikes;
export const spikeOrder = Object.keys(spikes) as Spike[];
