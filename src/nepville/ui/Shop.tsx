// The farm shop on the bottom shelf: tabs of everything that can be sown, built or put down.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { buildings, decor } from '../buildings';
import { crops, trees, type CropId, type TreeId } from '../crops';
import { countOf, level, limit, type Farm } from '../farm';
import { fencePrice, fences } from '../fences';
import { homes } from '../homes';
import { iconOf } from '../icons';
import { previews } from '../previews';
import { stations } from '../stations';
import { Card, Coins, Icon, Row, Shelf, gold, ink, paper, time } from './parts';

export const shopTabs = { crops: ['Crops', 'field'], trees: ['Trees', 'tree.apple'], homes: ['Animals', 'coop'], mills: ['Mills', 'watermill'], food: ['Food', 'momo'], water: ['Water', 'well'], decor: ['Decor', 'chautari'], fences: ['Fences', 'flags'] } as const;
export type ShopTab = keyof typeof shopTabs;
export type ShopPick = { kind: 'seed'; what: CropId } | { kind: 'thing'; thing: string; what?: TreeId } | { kind: 'fence'; style: number };

type Props = { farm: Farm; coins: number; seed?: CropId; first?: ShopTab; pick: (p: ShopPick) => void; say: (text: string) => void; close: () => void };
export function Shop({ farm, coins, seed, first = 'crops', pick, say, close }: Props) {
  const [tab, setTab] = useState<ShopTab>(first);
  const lv = level(farm.xp);
  // On an upright phone only the open tab shows its name, so that all of them fit.
  const tight = useWindowDimensions().width < 600;
  const byLevel = <T extends { level: number }>(list: Record<string, T>) => Object.entries(list).sort((a, b) => a[1].level - b[1].level);

  /** A card for something that goes on the ground. */
  function thing(kind: string, item: { name: string; np: string; level: number; cost: number }, note?: string, what?: TreeId) {
    const have = countOf(farm, kind),
      most = limit(kind, lv);
    const full = have >= most,
      short = coins < item.cost;
    return (
      <Card
        key={what ?? kind}
        icon={iconOf(kind, what)}
        name={item.name}
        np={item.np}
        note={note}
        price={item.cost}
        locked={item.level > lv ? item.level : undefined}
        count={have + '/' + most}
        off={full}
        short={short}
        onPress={() =>
          item.level > lv ? say(item.name + ' opens at level ' + item.level) : full ? say('You have ' + have + '. More open as you level up') : short ? say('You need ' + item.cost + ' coins') : pick({ kind: 'thing', thing: kind, what })
        }
      />
    );
  }
  const cards = {
    crops: () => [
      thing('field', { name: 'Soil bed', np: 'बारी', level: 1, cost: 10 }, 'Put it down first'),
      ...(byLevel(crops) as [CropId, (typeof crops)[CropId]][]).map(([id, c]) => (
        <Card
          key={id}
          icon={id}
          name={c.name}
          np={c.np}
          note={time(c.seconds) + (c.drinks > 1 ? ' · water ×2' : '')}
          price={c.cost}
          chosen={id === seed}
          locked={c.level > lv ? c.level : undefined}
          onPress={() => (c.level > lv ? say(c.name + ' opens at level ' + c.level) : pick({ kind: 'seed', what: id }))}
        />
      )),
    ],
    trees: () => (byLevel(trees) as [TreeId, (typeof trees)[TreeId]][]).map(([id, t]) => thing('tree', t, 'Fruit in ' + time(t.seconds), id)),
    homes: () => byLevel(homes).map(([id, h]) => thing(id, h, h.room + ' ' + h.animal.toLowerCase() + (h.room > 1 && h.animal !== 'Sheep' ? 's' : ''))),
    mills: () => byLevel(stations).filter(([, q]) => q.kind === 'mill').map(([id, q]) => thing(id, q, q.note)),
    food: () => byLevel(stations).filter(([, q]) => q.kind === 'food').map(([id, q]) => thing(id, q, q.note)),
    water: () => (['well', 'tank'] as const).map((id) => thing(id, { ...buildings[id], cost: buildings[id].cost }, id === 'well' ? 'Fills by itself' : 'Holds 30 more')),
    decor: () => byLevel(decor).map(([id, d]) => thing(id, d)),
    fences: () =>
      fences.map((name, id) => {
        const price = fencePrice(farm, id),
          on = farm.fence === id;
        return <Card key={id} icon="" picture={previews[id]} name={name} price={on ? 'In use' : price || 'Use it'} chosen={on} short={price > coins} onPress={() => (on ? undefined : price > coins ? say('You need ' + price + ' coins') : pick({ kind: 'fence', style: id }))} />;
      }),
  };
  return (
    <Shelf
      close={close}
      scrollKey={tab}
      head={
        <Row style={{ gap: 8 }}>
          {!tight && <Coins amount={coins} />}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: tight ? 3 : 5 }}>
            {(Object.keys(shopTabs) as ShopTab[]).map((t) => (
              <Pressable key={t} accessibilityRole="tab" accessibilityLabel={shopTabs[t][0]} accessibilityState={{ selected: t === tab }} onPress={() => setTab(t)} style={[css.tab, tight && { paddingHorizontal: 5 }, t === tab && css.on]}>
                <Icon id={shopTabs[t][1]} size={26} />
                {(!tight || t === tab) && <Text style={[css.text, t === tab && { color: ink }]}>{shopTabs[t][0]}</Text>}
              </Pressable>
            ))}
          </ScrollView>
        </Row>
      }
    >
      {cards[tab]()}
    </Shelf>
  );
}
const css = StyleSheet.create({
  tab: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, paddingHorizontal: 8, borderRadius: 11, backgroundColor: '#7A4A2C' },
  on: { backgroundColor: gold },
  text: { fontFamily: 'Lilita', fontSize: 14, color: paper },
});
