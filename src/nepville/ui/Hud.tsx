// What is always on screen: level, water and storage at the top, and the buttons at the bottom.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CropId } from '../crops';
import { crops } from '../crops';
import { boardOf, capacity, level, stored, wants, waterRoom, xpFor, type Farm } from '../farm';
import { homes, type HomeId } from '../homes';
import { iconOf } from '../icons';
import { Bar, Btn, Icon, Row, gold, paper, s, wood } from './parts';

export function LevelBadge({ farm, name, low }: { farm: Farm; name: string; low: boolean }) {
  const lv = level(farm.xp),
    from = xpFor(lv),
    to = xpFor(lv + 1);
  return (
    <View style={[css.level, low && { flexDirection: 'row', gap: 8 }]}>
      <Text numberOfLines={1} style={[s.title, { fontSize: 18 }]}>{name}</Text>
      <Row>
        <Icon id="star" size={18} />
        <Text style={css.small}>Level {lv}</Text>
        <Bar part={(farm.xp - from) / (to - from)} width={low ? 54 : 74} />
        {!low && <Text style={css.small}>{farm.xp - from}/{to - from}</Text>}
      </Row>
    </View>
  );
}
type ChipsProps = { farm: Farm; open: (store: 'silo' | 'barn') => void; water: () => void };
export function Chips({ farm, open, water }: ChipsProps) {
  const chip = (label: string, icon: string, n: number, room: number, press: () => void, warn: boolean) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label + ', ' + n + ' of ' + room} onPress={press} style={[css.chip, warn && { borderColor: '#FF6A4A' }]}>
      <Icon id={icon} size={26} />
      <Text style={[css.small, { color: paper }]}>{n}/{room}</Text>
    </Pressable>
  );
  const store = (id: 'silo' | 'barn', label: string) => chip(label, iconOf(id, farm.style[id]), stored(farm, id), capacity(farm, id), () => open(id), stored(farm, id) >= capacity(farm, id));
  return (
    <>
      {chip('Water', 'waterDrop', farm.water, waterRoom(farm), water, farm.water < 1)}
      {store('silo', 'Silo')}
      {store('barn', 'Barn')}
    </>
  );
}

type DockProps = {
  farm: Farm;
  now: number;
  seed?: CropId;
  dropSeed: () => void;
  shop: () => void;
  storage: () => void;
  orders: () => void;
  all: (type: 'water' | 'collect' | 'feed' | 'sow', ids: number[]) => void;
  narrow: boolean;
};
/** The bottom buttons. The "all" buttons only show while there is something for them to do. */
export function Dock({ farm, now, seed, dropSeed, shop, storage, orders, all, narrow }: DockProps) {
  const need = (n: ReturnType<typeof wants>) => farm.things.filter((t) => wants(t, now) === n);
  const dry = need('water'),
    ready = need('collect').filter((t) => t.kind !== 'well' || farm.water < waterRoom(farm)),
    hungry = need('feed').filter((t) => farm.stock[homes[t.kind as HomeId].eats]),
    empty = need('sow');
  const can = boardOf(farm, now).orders.filter((o) => o.at <= now && Object.entries(o.wants).every(([id, n]) => (farm.stock[id] ?? 0) >= n)).length;
  const ids = (list: typeof dry) => list.map((t) => t.id);
  const rush = [
    ready.length > 1 && <Btn key="collect" small bright icon="egg" title={'Collect all ' + ready.length} onPress={() => all('collect', ids(ready))} />,
    dry.length > 1 && farm.water > 0 && <Btn key="water" small bright icon="waterDrop" title={'Water all ' + dry.length} onPress={() => all('water', ids(dry))} />,
    hungry.length > 1 && <Btn key="feed" small bright icon="hungry" title={'Feed all ' + hungry.length} onPress={() => all('feed', ids(hungry))} />,
    seed && empty.length > 1 && <Btn key="sow" small bright icon={seed} title={'Sow all ' + empty.length} onPress={() => all('sow', ids(empty))} />,
    seed && <Btn key="seed" small icon={seed} title="✕" label={'Stop sowing ' + crops[seed].name} onPress={dropSeed} />,
  ].filter(Boolean);
  return (
    <View pointerEvents="box-none" style={{ alignItems: 'center', gap: 7 }}>
      {rush.length > 0 && <View pointerEvents="box-none" style={[s.wrap, { gap: 6 }]}>{rush}</View>}
      <Row style={{ gap: 7 }}>
        <Btn bright icon="field" title="Shop" label="Farm shop" onPress={shop} />
        <Btn icon={iconOf('barn', farm.style.barn)} title={narrow ? '' : 'Storage'} label="Storage" onPress={storage} />
        <Btn icon="board" title={narrow ? '' : 'Orders'} label="Orders" badge={can} onPress={orders} />
      </Row>
    </View>
  );
}
const css = StyleSheet.create({
  level: { backgroundColor: wood, borderColor: '#F7C979', borderWidth: 2, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 4, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  small: { fontSize: 12, fontWeight: '800', color: gold },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 36, paddingHorizontal: 7, borderRadius: 12, borderWidth: 2, borderColor: '#E8AF60', backgroundColor: '#552B19E8' },
});
