// "Ride out" of a bike shop: the shop asks, and the street outside puts you on the bike.
let asked = false;
export const askToRideOut = () => {
  asked = true;
};
/** True once after someone asked. */
export function ridingOut() {
  const yes = asked;
  asked = false;
  return yes;
}
