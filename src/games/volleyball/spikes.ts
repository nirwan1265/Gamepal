// Order also defines the ten keyboard shortcuts and the in-match picker.
export const spikes = {
  Normal: { color: '#8bcfff', description: 'A straight, balanced spike with familiar timing.' },
  Fire: {
    color: '#ff8041',
    description: 'A fast shot burns the defender’s hands on contact. They can’t move for 2 seconds.',
  },
  Banana: { color: '#ffe25a', description: 'Bend slowly around the block and curve back onto your mark.' },
  Magic: { color: '#de95ff', description: 'Split into two balls. A decoy draws the receiver away.' },
  Frost: { color: '#69fafa', description: 'Briefly freeze one random defender. Teammates can cover.' },
  Drop: { color: '#a3ff77', description: 'Tip over the net to catch deep defenders off guard.' },
  Shadow: {
    color: '#bc98ff',
    description: 'Zigzag underground to a random spot, then pop up for 1.5 seconds.',
  },
  Thunder: {
    color: '#ffdc52',
    description: 'Aim for 1.5 seconds. Twin bolts descend for 1.5 seconds. Only yours carries the ball.',
  },
  Tornado: { color:'#48f6dd', description:'Two swerves in 1.5 seconds to a random spot on the court.' },
  Meteor: { color:'#ffa069', description:'Two meteors plunge from above. Only one carries the ball.' },
} as const;
export type Spike = keyof typeof spikes;
export const spikeOrder = Object.keys(spikes) as Spike[];
