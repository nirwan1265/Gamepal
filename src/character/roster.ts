// Cosmetic randomness stays outside the match simulation.
export function shuffled<T>(cast: readonly T[], random = Math.random): T[] {
  const order = [...cast];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// Route keys stay stable across turns and rematches. A fresh launch also
// gets a new seed when a deep link reuses the same initial route key.
const session = Math.floor(Math.random() * 4294967296);
export function seatOrder<T>(cast: readonly T[], key: string) {
  let seed = session;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return shuffled(cast, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
}
