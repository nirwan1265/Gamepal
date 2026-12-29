// Kathmandu taxis: a short list of drop-offs and a fare that grows with distance.
// The bus stays the cheap way round; a taxi is quicker and goes to more places.

/** Where a taxi can take you. Each key is resolved to a spot and a view in the Kathmandu screen. */
export const taxiStops = [
  { key: "park", name: "Swayambhu bus park" },
  { key: "summit", name: "Swayambhu temple top" },
  { key: "jamal", name: "Jamal" },
  { key: "ason", name: "Ason" },
  { key: "janbahal", name: "Janbahal" },
  { key: "statue", name: "Durbar Marg statue" },
  { key: "mall", name: "Durbar Mall" },
  { key: "clothing", name: "Gamepal Clothing" },
  { key: "jewellery", name: "Gamepal Jewellery" },
  { key: "hotel", name: "Soltini Hotel" },
] as const;
export type TaxiKey = (typeof taxiStops)[number]["key"];

/** Flag fall of 40 coins plus 25 coins per 100 game metres, 50 to 300 coins. */
export function fare(metres: number) {
  return Math.min(
    300,
    Math.max(50, Math.round((40 + metres * 0.25) / 10) * 10),
  );
}
/** Too close to bother with a taxi. */
export const walkable = (metres: number) => metres < 30;
/** How long the ride takes on screen, in milliseconds. */
export const rideTime = (metres: number) => Math.min(3200, 1400 + metres * 2.5);
