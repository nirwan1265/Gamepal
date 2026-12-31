// An animal home: who lives there, what they eat, and what they give.
import { Text, View } from 'react-native';
import type { Farm, Thing } from '../farm';
import { goods } from '../goods';
import { homes, type HomeId } from '../homes';
import { Btn, Coins, Icon, Row, Window, s, time } from './parts';

type Props = { thing: Thing; farm: Farm; coins: number; now: number; buy: () => void; feed: () => void; collect: () => void; tools: React.ReactNode; close: () => void };
export function AnimalHome({ thing, farm, coins, now, buy, feed, collect, tools, close }: Props) {
  const h = homes[thing.kind as HomeId],
    here = thing.animals ?? [];
  const food = farm.stock[h.eats] ?? 0;
  const hungry = here.filter((a) => !a).length,
    ready = here.filter((a) => a && a <= now).length;
  return (
    <Window title={h.name + ' · ' + h.np} icon={thing.kind} close={close} tools={tools}>
      <View style={s.wrap}>
        {Array.from({ length: h.room }, (_, i) => {
          const when = here[i];
          return (
            <View key={i} style={[s.card, { width: 112 }]}>
              <Icon id={h.animal} size={62} dim={when === undefined} />
              {when === undefined ? (
                <Btn small bright title={String(h.price)} icon="coin" label={'Buy a ' + h.animal.toLowerCase() + ' for ' + h.price} disabled={i > here.length || coins < h.price} onPress={buy} />
              ) : (
                <>
                  <Text style={s.name}>{!when ? 'Hungry' : when <= now ? goods[h.gives].name + ' ready' : time((when - now) / 1000)}</Text>
                </>
              )}
            </View>
          );
        })}
      </View>
      <View style={[s.panel, { alignItems: 'center' }]}>
        <Row style={{ gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Row>
            <Text style={s.text}>Eats</Text>
            <Icon id={h.eats} size={32} />
            <Text style={s.text}>{goods[h.eats].name} (you have {food})</Text>
          </Row>
          <Row>
            <Text style={s.text}>Gives</Text>
            <Icon id={h.gives} size={32} />
            <Text style={s.text}>{goods[h.gives].name} in {time(h.seconds)}</Text>
            <Coins amount={h.sell} size={14} color="#432312" />
          </Row>
        </Row>
        <Row style={{ gap: 8 }}>
          <Btn bright title={hungry ? 'Feed ' + hungry : 'Feed'} icon={h.eats} disabled={!hungry || !food} onPress={feed} />
          <Btn bright title={ready ? 'Collect ' + ready : 'Collect'} icon={h.gives} disabled={!ready} onPress={collect} />
        </Row>
        {!!hungry && !food && <Text style={s.note}>Grow {goods[h.eats].name.toLowerCase()} to feed them.</Text>}
      </View>
    </Window>
  );
}
