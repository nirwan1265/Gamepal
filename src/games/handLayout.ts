export function cardAdvance(availableWidth: number, cardWidth: number, count: number, gap: number) {
  if (availableWidth <= 0 || count < 2) return cardWidth + gap;
  return Math.min(cardWidth + gap, Math.max(0, (availableWidth - cardWidth) / (count - 1)));
}
