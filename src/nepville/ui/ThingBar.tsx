// The small bar about the thing you tapped, and the bar for placing something.
import { Text, View } from 'react-native';
import { crops } from '../crops';
import { fixed, growth, inWell, nameOf, priceOf, stage, stageNames, well, type Farm, type Thing } from '../farm';
import { iconOf } from '../icons';
import { Bar, Btn, Icon, Row, paper, s, time, wood } from './parts';

/** What a thing is doing, in a few words. */
export function doing(t: Thing, now: number): { text: string; part?: number } {
  if (t.plant) {
    const g = growth(t.plant, now);
    return { text: g.done >= 1 ? 'Ripe' : g.thirsty ? 'Needs water' : stageNames[stage(g.done)] + ' · ' + time(g.left), part: g.done };
  }
  if (t.kind === 'field') return { text: 'Empty soil' };
  if (t.kind === 'tree') return { text: t.until === undefined ? 'Needs water' : t.until <= now ? 'Fruit is ripe' : 'Fruit in ' + time((t.until - now) / 1000) };
  if (t.kind === 'well') return { text: inWell(t, now) + ' of ' + well.holds + ' water', part: inWell(t, now) / well.holds };
  return { text: '' };
}
type Props = { thing: Thing; farm: Farm; now: number; move: () => void; sell: () => void; close: () => void };
export function ThingBar({ thing, farm, now, move, sell, close }: Props) {
  const { text, part } = doing(thing, now);
  return (
    <View style={bar}>
      <Icon id={thing.plant?.what ?? iconOf(thing.kind, thing.what ?? farm.style[thing.kind as 'tank'])} size={38} />
      <View style={{ gap: 3 }}>
        <Text style={[s.btnText, { textAlign: 'left' }]}>{thing.plant ? crops[thing.plant.what].name : nameOf(thing)}</Text>
        {!!text && (
          <Row style={{ gap: 7 }}>
            <Text style={{ color: '#FFDE86', fontSize: 12, fontWeight: '800' }}>{text}</Text>
            {part !== undefined && <Bar part={part} />}
          </Row>
        )}
      </View>
      <ThingTools thing={thing} move={move} sell={sell} />
      <Btn small title="✕" label="Close" onPress={close} />
    </View>
  );
}
/** Move and Sell, shared by the bar and the windows. */
export function ThingTools({ thing, move, sell }: { thing: Thing; move: () => void; sell: () => void }) {
  const busy = !!thing.plant || !!thing.animals?.length || !!thing.jobs?.length;
  return (
    <Row style={{ gap: 6 }}>
      <Btn small title="Move" onPress={move} />
      {!fixed(thing.kind) && !busy && <Btn small title={'Sell ' + Math.floor(priceOf(thing.kind, thing.what) / 2)} icon="coin" onPress={sell} />}
    </Row>
  );
}
type PlaceProps = { name: string; price?: number; ok: boolean; why: string; place: () => void; turn?: () => void; cancel: () => void };
export function PlaceBar({ name, price, ok, why, place, turn, cancel }: PlaceProps) {
  return (
    <View style={{ alignItems: 'center', gap: 5 }}>
      <Text style={[s.btnText, { backgroundColor: '#2C1B10D6', color: paper, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9, overflow: 'hidden', fontSize: 14 }]}>{ok ? name + ': drag it to its place' : why}</Text>
      <Row style={{ gap: 8 }}>
        <Btn title="✕ Cancel" label="Cancel" onPress={cancel} />
        {turn && <Btn title="↻ Turn" label="Turn it" onPress={turn} />}
        <Btn bright title={'✓ ' + (price === undefined ? 'Put here' : 'Place · ' + price)} label="Place it" disabled={!ok} onPress={place} />
      </Row>
    </View>
  );
}
const bar = { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: wood, borderColor: '#E8AF60', borderWidth: 2, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5 } as const;
