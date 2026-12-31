/** Fence styles round your land. The first is free; a style is paid for once. */
export const fences = ['Timber rails', 'Double gate', 'Pointed palisade', 'Hanging mesh', 'Braced gate', 'Arched gate', 'Stone posts', 'Rubble wall', 'Stone blocks', 'Cross gate', 'Stone and rail', 'Boulder rail', 'Low rails', 'Pickets', 'Diagonal rail', 'Split rail', 'Rope', 'White rails', 'Woven willow', 'Stake fence', 'Lattice', 'Crossbucks', 'Lashed poles', 'Plank fence', 'Cable'] as const;
export function fencePrice(f: { fence: number; ownedFences: number[] }, id: number) {
  return id === 0 || id === f.fence || f.ownedFences.includes(id) ? 0 : 10 + 5 * Math.floor(id / 3);
}
