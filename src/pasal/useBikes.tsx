// What a bike shop sells and what its buttons do: sit on it, rent it for 6 hours, buy it, ride out.
import { StyleSheet, Text, View } from 'react-native';
import { vehicleNames, vehicles, type Vehicle } from '../vehicles/garage';
import { askToRideOut } from '../vehicles/rideOut';
import { ratings } from '../vehicles/specs';
import { useDeal } from '../vehicles/useDeal';
import type { Display } from './room';
import { action, type ShopFloor, type Wares } from './StoreScreen';

export function useBikes(_target: Display | undefined, { say, leave }: ShopFloor): Wares {
  const deals = {} as Record<Vehicle, ReturnType<typeof useDeal>>;
  for (const bike of vehicleNames) deals[bike] = useDeal(bike); // always the same bikes in the same order
  const bikeOf = (d: Display) => d.name as Vehicle;
  async function rideOut(bike: Vehicle) {
    if (!(await deals[bike].pick())) return say('Could not save that. Try again.');
    askToRideOut();
    leave();
  }
  return {
    kicker: (d) => vehicles[bikeOf(d)].kind.toUpperCase(),
    name: (d) => vehicles[bikeOf(d)].name,
    detail: (d) => vehicles[bikeOf(d)].detail,
    status: (d) => deals[bikeOf(d)].status.toUpperCase(),
    tryOn: { on: 'Sit on it', off: 'Display', hint: 'See yourself on this bike' },
    extra: (d) => <Ratings bike={bikeOf(d)} />,
    buttons: (d) => {
      const bike = bikeOf(d),
        deal = deals[bike],
        { name } = vehicles[bike];
      return (
        <>
          {deal.held && action('Ride out', () => rideOut(bike), true)}
          {!deal.held && action(deal.rent.label, async () => say((await deal.rent.go()) ? name + ' is yours for 6 hours.' : 'Could not save the rental.'), true, undefined, !deal.rent.ok)}
          {!deal.owned && action(deal.buy.label, async () => say((await deal.buy.go()) ? 'Dhanyabad! ' + name + ' is yours for good.' : 'Could not complete the purchase.'), false, undefined, !deal.buy.ok)}
        </>
      );
    },
  };
}

function Ratings({ bike }: { bike: Vehicle }) {
  return (
    <View style={s.grid}>
      {ratings(bike).map(({ label, value, note }) => (
        <View key={label} style={s.cell} accessible accessibilityLabel={label + ' ' + (note ?? Math.round(value * 10) + ' of 10')}>
          <Text style={s.label}>
            {label}
            {note ? ' · ' + note : ''}
          </Text>
          <View style={s.track}>
            <View style={[s.bar, { width: `${Math.round(value * 100)}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 5 },
  cell: { flexBasis: '45%', flexGrow: 1 },
  label: { color: '#f3e3cd', fontSize: 11, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, backgroundColor: '#49382a', marginTop: 2, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#ffbb44' },
});
