export const cardSizeOptions = ['Small', 'Medium', 'Large'] as const;
export type CardSize = typeof cardSizeOptions[number];

function dimensions(width: number, height: number) {
  return { width, height };
}

// Short cards keep a 44-point target even when their printed faces are narrower.
export const cardSizes = {
  Small: {
    regular: dimensions(54, 76), compact: dimensions(44, 56), dense: dimensions(44, 58),
    short: dimensions(44, 46), shortFaceWidth: 36, mini: dimensions(32, 44),
  },
  Medium: {
    regular: dimensions(61, 86), compact: dimensions(47, 63), dense: dimensions(49, 65),
    short: dimensions(44, 51), shortFaceWidth: 40, mini: dimensions(36, 49),
  },
  Large: {
    regular: dimensions(68, 96), compact: dimensions(50, 70), dense: dimensions(54, 72),
    short: dimensions(44, 56), shortFaceWidth: 44, mini: dimensions(40, 54),
  },
};
