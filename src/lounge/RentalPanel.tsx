import { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useWallet } from '../arcade/WalletProvider';
import { Button, ui } from '../account/Controls';
import { vehicles, type Vehicle, type Rental } from './rentals';

function Preview({ model }: { model: Vehicle }) {
  const { color, motor } = vehicles[model];
  return (
    <Svg width={78} height={46} viewBox="0 0 90 52">
      {[18, 72].map((x) => (
        <Circle
          key={x}
          cx={x}
          cy={34}
          r={14}
          stroke={motor ? '#9996BD' : '#DDD9FF'}
          strokeWidth={motor ? 6 : 3}
          fill="#151432"
        />
      ))}
      <Path
        d="M18 34L33 17L41 34H18M41 34L62 12L72 34M62 12L33 17"
        stroke={color}
        strokeWidth={motor ? 6 : 3.3}
        strokeLinejoin="round"
        fill="none"
      />
      {motor && (
        <>
          <Path d="M31 16Q53 -3 60 16L52 24H31Z" fill={color} />
          <Path d="M11 39H42L50 27" stroke="silver" strokeWidth={5} fill="none" />
          <Circle cx={67} cy={12} r={4} fill="#FFDD83" />
        </>
      )}
      <Path d="M58 6H64L61 12M33 17L30 10H24H36" fill="none" stroke="#FFF4D7" strokeWidth={3} />
    </Svg>
  );
}

export function RentalPanel({
  rental,
  remaining,
  mount,
  riding,
  scroll = false,
}: {
  scroll?: boolean;
  rental?: Rental;
  remaining: string;
  mount: (on: boolean) => void;
  riding: boolean;
}) {
  const wide = useWindowDimensions().width >= 650;
  const { rent, wallet, ready, busy } = useWallet();
  const [chosen, choose] = useState<Vehicle>('city');
  const [error, setError] = useState(false);
  if (rental)
    return (
      <>
        <View style={ui.row}>
          <Preview model={rental.model} />
          <Text style={ui.note}>{vehicles[rental.model].name}</Text>
        </View>
        <Text style={ui.text}>
          {remaining} left · Use the cycle button to switch between riding and walking. You can rent another ride
          when this one expires.
        </Text>
        <Button primary label={riding ? 'Dismount' : 'Ride now'} onPress={() => mount(!riding)} />
      </>
    );
  const cost = vehicles[chosen].price;
  const short = wallet.coins < cost;
  const options = (
    <View style={{ gap: 6, flexDirection: 'row', flexWrap: 'wrap' }}>
      {(Object.keys(vehicles) as Vehicle[]).map((id) => {
        const v = vehicles[id],
          selected = id === chosen;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={v.name + ', ' + v.price + ' coins'}
            onPress={() => choose(id)}
            style={[
              ui.row,
              {
                flexBasis: wide ? '31%' : '100%',
                flexGrow: 1,
                flexWrap: 'nowrap',
                borderRadius: 12,
                padding: 5,
                borderWidth: 2,
                borderColor: selected ? '#FFC552' : '#443774',
                backgroundColor: selected ? '#49368C' : '#292454',
              },
            ]}
          >
            <Preview model={id} />
            <View style={{ flex: 1 }}>
              <Text style={[ui.bold, { textAlign: 'left' }]}>
                {selected ? '✓ ' : ''}
                {v.name}
              </Text>
              <Text style={ui.text}>
                {wide ? '' : v.motor ? 'Motorbike · ' : 'Bicycle · '}
                {Math.round(v.speed * 3.6)} km/h
              </Text>
              <Text style={ui.note}>{v.price} coins</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <>
      <Text style={ui.text}>
        One rental · 6 hours including time away · {wallet.coins.toLocaleString()} coins available
      </Text>
      {scroll ? <ScrollView>{options}</ScrollView> : options}
      {error && <Text style={ui.note}>Couldn’t save your rental. Try again.</Text>}
      <Button
        primary
        disabled={busy || !ready || short}
        label={short ? 'Need ' + (cost - wallet.coins) + ' more coins' : 'Rent & ride · ' + cost + ' coins'}
        onPress={async () => {
          if (await rent(chosen)) mount(true);
          else setError(true);
        }}
      />
    </>
  );
}
