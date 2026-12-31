// The order board: three neighbours who want something.
import { Text, View } from 'react-native';
import { boardOf, type Farm } from '../farm';
import { goods } from '../goods';
import { neighbours } from '../orders';
import { Btn, Coins, Icon, Row, Window, ink, s, time } from './parts';

type Props = { farm: Farm; now: number; deliver: (i: number) => void; decline: (i: number) => void; tools?: React.ReactNode; close: () => void };
export function Orders({ farm, now, deliver, decline, tools, close }: Props) {
  const { orders } = boardOf(farm, now);
  return (
    <Window wide title="Orders · अर्डर" icon="board" close={close} tools={tools}>
      <View style={s.wrap}>
        {orders.map((o, i) => {
          const wait = (o.at - now) / 1000;
          const can = Object.entries(o.wants).every(([id, n]) => (farm.stock[id] ?? 0) >= n);
          return (
            <View key={i} style={[s.card, { width: 216, minHeight: 176, transform: [{ rotate: [-1, 0.6, 1][i % 3] + 'deg' }] }]}>
              <Text style={s.name}>{neighbours[o.who]}</Text>
              {wait > 0 ? (
                <Text style={[s.text, { flex: 1, paddingTop: 40 }]}>New order in {time(wait)}</Text>
              ) : (
                <>
                  <View style={{ gap: 2, alignSelf: 'stretch' }}>
                    {Object.entries(o.wants).map(([id, n]) => {
                      const have = farm.stock[id] ?? 0;
                      return (
                        <Row key={id} style={{ gap: 5 }}>
                          <Icon id={id} size={30} />
                          <Text numberOfLines={1} style={[s.text, { flex: 1, textAlign: 'left' }]}>{goods[id].name}</Text>
                          <Text style={[s.text, { color: have >= n ? '#3B7A1E' : '#B3261E' }]}>{Math.min(have, 99)}/{n}</Text>
                        </Row>
                      );
                    })}
                  </View>
                  <Row style={{ gap: 10 }}>
                    <Coins amount={o.coins} size={15} color={ink} />
                    <Row><Icon id="star" size={18} /><Text style={s.text}>{o.xp} XP</Text></Row>
                  </Row>
                  <Row style={{ gap: 6 }}>
                    <Btn small title="No thanks" label={'Turn down ' + neighbours[o.who]} onPress={() => decline(i)} />
                    <Btn small bright title="Deliver" label={'Deliver to ' + neighbours[o.who]} disabled={!can} onPress={() => deliver(i)} />
                  </Row>
                </>
              )}
            </View>
          );
        })}
      </View>
    </Window>
  );
}
