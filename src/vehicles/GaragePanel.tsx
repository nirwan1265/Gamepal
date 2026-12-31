// What the bike button opens in every world: your bikes to ride, and bikes to rent for 6 hours.
// Buying happens at the shop, and each card says which one.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Button, ui } from '../account/Controls';
import { useWallet } from '../arcade/WalletProvider';
import { BikePicture } from './BikePicture';
import { vehicleNames, vehicles, type Vehicle } from './garage';
import { useDeal } from './useDeal';
import { useGarage } from './useGarage';

type Props = {
  /** On a bike right now. */
  riding: boolean;
  /** Get on (this bike) or off. */
  mount: (on: boolean, model?: Vehicle) => void;
  /** True where motorbikes are not allowed. */
  footpath?: boolean;
};

function Card({ bike, selected, onPress, wide }: { bike: Vehicle; selected: boolean; onPress: () => void; wide: boolean }) {
  const v = vehicles[bike],
    deal = useDeal(bike);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={v.name + ', ' + v.kind + ', ' + deal.status}
      onPress={onPress}
      style={[
        ui.row,
        { flexBasis: wide ? '31%' : '100%', flexGrow: 1, flexWrap: 'nowrap', borderRadius: 12, padding: 6, borderWidth: 2 },
        { borderColor: selected ? '#FFC552' : '#443774', backgroundColor: selected ? '#49368C' : '#292454' },
      ]}
    >
      <BikePicture bike={bike} />
      <View style={{ flex: 1 }}>
        <Text style={[ui.bold, { textAlign: 'left' }]}>{v.name}</Text>
        <Text style={ui.text}>
          {v.kind} · {Math.round(v.speed * 3.6)} km/h
        </Text>
        <Text style={ui.note}>{deal.status}</Text>
      </View>
    </Pressable>
  );
}

export function GaragePanel({ mount, riding, footpath = false }: Props) {
  const wide = useWindowDimensions().width >= 650;
  const { wallet } = useWallet(),
    { mine, rides } = useGarage();
  // Yours first, in the order they had when the list opened so nothing jumps under your finger.
  const [listed] = useState(() => [...new Set([...rides.map((r) => r.model), ...vehicleNames])]);
  const [chosen, choose] = useState<Vehicle>(mine?.model ?? 'rani'),
    [ending, confirmEnd] = useState(false),
    [failed, fail] = useState(false);
  const deal = useDeal(chosen),
    v = vehicles[chosen];
  const kept = footpath && v.motor,
    on = deal.current && riding;
  async function go() {
    if (on) return mount(false);
    const ok = deal.held ? await deal.pick() : await deal.rent.go();
    if (ok) mount(true, chosen);
    else fail(true);
  }
  return (
    <>
      <Text style={ui.text}>
        You can rent one bicycle and one motorbike at a time · {wallet.coins.toLocaleString('en-US')} coins
      </Text>
      <ScrollView>
        <View style={{ gap: 6, flexDirection: 'row', flexWrap: 'wrap' }}>
          {listed.map((bike) => (
            <Card
              key={bike}
              bike={bike}
              wide={wide}
              selected={bike === chosen}
              onPress={() => {
                choose(bike);
                confirmEnd(false);
                fail(false);
              }}
            />
          ))}
        </View>
      </ScrollView>
      {failed && <Text style={ui.note}>Couldn’t save that. Try again.</Text>}
      {!deal.owned && (
        <Text style={ui.text}>
          Buy it for {v.price.toLocaleString('en-US')} coins at {deal.shop} and it is yours for good.
        </Text>
      )}
      {ending && deal.end.ok ? (
        <>
          <Text style={ui.note}>End the {v.name} rental now? Unused time isn’t refunded.</Text>
          <View style={ui.row}>
            <Button label="Keep it" onPress={() => confirmEnd(false)} />
            <Button danger label="End rental" onPress={async () => ((await deal.end.go()) ? confirmEnd(false) : fail(true))} />
          </View>
        </>
      ) : (
        <View style={ui.row}>
          <View style={{ flex: 1 }}>
            <Button
              primary
              disabled={on ? false : kept || (!deal.held && !deal.rent.ok)}
              label={on ? 'Get off' : kept ? 'No motorbikes here' : deal.held ? 'Ride ' + v.name : deal.rent.label}
              onPress={go}
            />
          </View>
          {deal.end.ok && <Button label="End rental" onPress={() => confirmEnd(true)} />}
        </View>
      )}
    </>
  );
}
