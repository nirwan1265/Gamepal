// The silo and the barn: what is inside, selling it, and making more room.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { biggest, capacity, stored, upgradePrice, type Farm } from '../farm';
import { goods } from '../goods';
import { iconOf } from '../icons';
import { Bar, Btn, Coins, Icon, Row, Window, ink, s } from './parts';

type Store = 'silo' | 'barn';
type Props = { store: Store; farm: Farm; coins: number; show: (s: Store) => void; sell: (what: string, amount: number) => void; upgrade: () => void; /** Change how it looks, or move it. */ looks: () => void; close: () => void };
export function Storage({ store, farm, coins, show, sell, upgrade, looks, close }: Props) {
  const [chosen, choose] = useState<string>();
  const inside = Object.keys(goods).filter((id) => goods[id].store === store && farm.stock[id]);
  const full = stored(farm, store),
    room = capacity(farm, store),
    price = upgradePrice(farm[store]);
  const picked = chosen && farm.stock[chosen] && goods[chosen].store === store ? chosen : undefined;
  const amount = picked ? farm.stock[picked] : 0;
  return (
    <Window
      wide
      title={store === 'silo' ? 'Silo · भकारी' : 'Barn · भण्डार'}
      icon={iconOf(store, farm.style[store])}
      right={<Coins amount={coins} />}
      close={close}
      tools={
        picked ? (
          <>
            <Icon id={picked} size={40} />
            <Text style={[s.text, { alignSelf: 'center' }]}>{goods[picked].name} ×{amount}</Text>
            {[1, 10, amount].filter((n, i, all) => n <= amount && all.indexOf(n) === i).map((n) => (
              <Btn key={n} bright title={(n === amount && n > 1 ? 'Sell all ' : 'Sell ' + n + ' ') + '· ' + n * goods[picked].sell} onPress={() => sell(picked, n)} />
            ))}
          </>
        ) : undefined
      }
    >
      <Row style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Btn small bright={store === 'silo'} title="Silo: crops" onPress={() => show('silo')} />
        <Btn small bright={store === 'barn'} title="Barn: food and goods" onPress={() => show('barn')} />
        <Btn small title="Style or move" onPress={looks} />
      </Row>
      <View style={[s.panel, { alignItems: 'center' }]}>
        <Row style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Text style={s.text}>{full} of {room}</Text>
          <Bar part={full / room} width={120} color={full >= room ? '#D8372A' : '#6FAE36'} />
          {farm[store] < biggest ? <Btn small title={'More room · ' + price} icon="coin" disabled={coins < price} onPress={upgrade} /> : <Text style={s.note}>Biggest size</Text>}
        </Row>
      </View>
      {!inside.length && <Text style={s.text}>{store === 'silo' ? 'Empty. Pick crops and fruit to fill it.' : 'Empty. Milk, eggs, flour and cooked food go here.'}</Text>}
      <View style={s.wrap}>
        {inside.map((id) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={goods[id].name + ', ' + farm.stock[id]} onPress={() => choose(id)} style={[s.card, { width: 92 }, id === picked && s.chosen]}>
            <Icon id={id} size={52} />
            <Text numberOfLines={1} style={[s.name, { fontSize: 13 }]}>{goods[id].name}</Text>
            <Row style={{ gap: 7 }}>
              <Text style={s.name}>×{farm.stock[id]}</Text>
              <Coins amount={goods[id].sell} size={12} color={ink} />
            </Row>
          </Pressable>
        ))}
      </View>
    </Window>
  );
}
