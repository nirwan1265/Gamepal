// Choose how the house, barn, silo or water tank looks.
import { Text, View } from 'react-native';
import { buildings, type BuildingId } from '../buildings';
import type { Farm } from '../farm';
import { Btn, Card, Coins, Row, Shelf, s } from './parts';

type Props = { kind: BuildingId; farm: Farm; coins: number; choose: (style: string) => void; say: (t: string) => void; move: () => void; close: () => void };
export function StylePicker({ kind, farm, coins, choose, say, move, close }: Props) {
  const b = buildings[kind];
  const styles: Record<string, { name: string; cost: number }> = 'styles' in b ? b.styles : {};
  const now = farm.style[kind] ?? Object.keys(styles)[0];
  return (
    <Shelf
      close={close}
      head={
        <Row style={{ gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[s.title, { fontSize: 17 }]}>{b.name} · {b.np}</Text>
          </View>
          <Coins amount={coins} />
          <Btn small title="Move" onPress={move} />
        </Row>
      }
    >
      {Object.entries(styles).map(([id, style]) => {
        const mine = !style.cost || farm.owned.includes(kind + '.' + id),
          short = !mine && coins < style.cost;
        return (
          <Card
            key={id}
            icon={kind + '.' + id}
            name={style.name}
            price={id === now ? 'In use' : mine ? 'Use it' : style.cost}
            chosen={id === now}
            short={short}
            onPress={() => (id === now ? undefined : short ? say('You need ' + style.cost + ' coins') : choose(id))}
          />
        );
      })}
    </Shelf>
  );
}
