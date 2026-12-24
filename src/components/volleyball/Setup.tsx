import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  difficulties,
  drills,
  formats,
  venues,
  type Options,
  stage,
  type Cup,
} from '../../games/volleyball/modes';
import { scenery } from './Court';
import type { TeamSize } from '../../games/volleyball/engine';
import type { ReactNode } from 'react';

const instructions = {
  Serve: 'Aim with the stick. Tap Float or jump and spike the toss.',
  Set: 'Get under the pass. Tap for a quick set or hold for up to a second.',
  Spike: 'Jump as your teammate’s set drops, then swing above your shoulders.',
  Block: 'Jump just before the attack. At peak height your block changes direction.',
};
function Choices<T extends string | number>({
  values,
  value,
  onChange,
  title,
  display = String,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
  title: string;
  display?: (item: T) => string;
}) {
  const { width, height } = useWindowDimensions();
  const inline = width >= 720 && height < 480;
  return (
    <View style={[s.group, inline && { flexDirection: 'row', alignItems: 'center' }]}>
      <Text style={[s.caption, inline && { width: 94 }]}>{title}</Text>
      <View style={[s.row, inline && { flex: 1 }]}>
        {values.map((v) => (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityLabel={display(v)}
            accessibilityState={{ checked: value === v }}
            onPress={() => onChange(v)}
            style={[s.chip, value === v && s.on]}
          >
            <Text style={[s.label, value === v && s.ink]}>{display(v)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function Setup({
  options: o,
  setOptions,
  size,
  setSize,
  tools,
  play,
}: {
  options: Options;
  setOptions: (o: Options) => void;
  size: TeamSize;
  setSize: (n: TeamSize) => void;
  tools: ReactNode;
  play: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const wide = width > height && width >= 590 && height >= 350;
  const practice = o.format === 'Training',
    cup = o.format === 'Tournament';
  const index = venues.indexOf(o.venue);
  function rotate(by: number) {
    setOptions({ ...o, venue: venues[(index + by + venues.length) % venues.length] });
  }
  const venue = (
    <View style={s.photo}>
      <Image
        resizeMode="cover"
        source={scenery[o.venue].image}
        style={{
          width: '100%',
          height: wide
            ? Math.max(
                48,
                Math.min(218, height - (practice && o.drill !== 'Serve' ? 218 : width >= 720 ? 268 : 298)),
              )
            : 125,
        }}
      />
      <View style={[s.row, { alignItems: 'center' }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous venue"
          onPress={() => rotate(-1)}
          style={s.arrow}
        >
          <Text style={s.name}>‹</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={s.name}>{o.venue}</Text>
          <View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
            {venues.map((v, i) => (
              <View
                key={v}
                style={{
                  width: i === index ? 16 : 5,
                  height: 5,
                  borderRadius: 4,
                  backgroundColor: i === index ? '#ffcd46' : '#7374b0',
                }}
              />
            ))}
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next venue"
          onPress={() => rotate(1)}
          style={s.arrow}
        >
          <Text style={s.name}>›</Text>
        </Pressable>
      </View>
    </View>
  );
  const extras = (
    <>
      {(!practice || o.drill === 'Serve') && (
        <Choices
          title="Serve style"
          values={['Standard', 'Ghost'] as const}
          value={o.ghost ? 'Ghost' : 'Standard'}
          onChange={(v) => setOptions({ ...o, ghost: v === 'Ghost' })}
        />
      )}
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel="Online, coming soon"
        accessibilityState={{ disabled: true }}
      >
        <Text style={[s.note, { textAlign: 'center' }]}>Online · Coming soon</Text>
      </View>
    </>
  );
  const action = (
    <Pressable accessibilityRole="button" onPress={play} style={s.start}>
      <Text style={s.startLabel}>{practice ? 'Practice ' + o.drill : cup ? 'Draw bracket' : 'Play match'}</Text>
    </Pressable>
  );
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.head}>
        {tools}
        <Text pointerEvents="none" style={s.title}>
          Volleyball
        </Text>
      </View>
      <View style={[s.content, wide && { flexDirection: 'row' }]}>
        {wide && (
          <View style={{ flex: 0.83, gap: 6, justifyContent: 'center' }}>
            {venue}
            {extras}
            {action}
          </View>
        )}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={s.sheet} showsVerticalScrollIndicator>
          <View style={s.row}>
            {formats.map((f) => (
              <Pressable
                key={f}
                accessibilityLabel={f}
                accessibilityRole="radio"
                accessibilityState={{ checked: o.format === f }}
                style={[s.chip, o.format === f && s.active]}
                onPress={() => setOptions({ ...o, format: f })}
              >
                <Text style={[s.label, o.format === f && s.ink]}>{f}</Text>
              </Pressable>
            ))}
          </View>
          {!wide && venue}
          {practice ? (
            <>
              <Choices
                values={drills}
                title="Practice drill"
                value={o.drill}
                onChange={(drill) => setOptions({ ...o, drill })}
              />
              <Text style={s.note}>{instructions[o.drill]} Unlimited attempts.</Text>
            </>
          ) : (
            <>
              {cup && (
                <Choices
                  title="Knockout field"
                  values={[8, 16] as const}
                  value={o.teams}
                  display={(n) => n + ' teams'}
                  onChange={(teams) => setOptions({ ...o, teams })}
                />
              )}
              {!cup && <Choices title="Match length" values={[0,3,5,7] as const} value={o.minutes ?? 0}
                display={n => n ? n + ' min' : 'Points'} onChange={minutes => setOptions({ ...o, minutes })}/>}
              {(cup || !o.minutes) && <Choices
                title="First to"
                values={[5, 10, 15, 25] as const}
                value={o.points}
                onChange={(points) => setOptions({ ...o, points })}
              />}
              <Choices
                title="Opponents"
                values={Object.keys(difficulties) as Options['difficulty'][]}
                value={o.difficulty}
                onChange={(difficulty) => setOptions({ ...o, difficulty })}
              />
            </>
          )}
          <Choices
            title="Team size"
            values={[3, 2] as const}
            display={(n) => n + 'v' + n}
            value={size}
            onChange={setSize}
          />
          {!wide && extras}
          {!practice && !cup && (
            <Text style={s.note}>
              {o.ghost ? 'Ghost serves vanish briefly in flight. ' : 'Float or jump serve. '}Special spikes
              recharge in 20 seconds. You can spike normally while charging.
            </Text>
          )}
        </ScrollView>
        {!wide && action}
      </View>
    </SafeAreaView>
  );
}

export function Bracket({ cup, start, back }: { cup: Cup; start: () => void; back: () => void }) {
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.head}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to setup" onPress={back} style={s.arrow}>
          <Text style={s.name}>‹</Text>
        </Pressable>
        <Text style={s.title}>{stage(cup)}</Text>
      </View>
      <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 8, padding: 12 }}>
        {cup.field.map(
          (team, i) =>
            i % 2 === 0 && (
              <View
                key={team}
                style={[
                  s.row,
                  {
                    maxWidth: 510,
                    width: '100%',
                    backgroundColor: i ? '#303064' : '#244eb6',
                    borderRadius: 16,
                    padding: 11,
                    alignItems: 'center',
                  },
                ]}
              >
                <Text style={[s.name, { flex: 1 }]}>{team}</Text>
                <Text style={s.caption}>vs</Text>
                <Text style={[s.name, { flex: 1 }]}>{cup.field[i + 1]}</Text>
              </View>
            ),
        )}
        <Text style={s.note}>Local tournament · Other fixtures are simulated</Text>
      </ScrollView>
      <Pressable
        style={[s.start, { margin: 12, maxWidth: 510, alignSelf: 'center', width: '90%' }]}
        accessibilityRole="button"
        onPress={start}
      >
        <Text style={s.startLabel}>Play {stage(cup).toLowerCase()}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#171538' },
  head: {
    height: 52,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    position: 'absolute',
    left: '17%',
    width: '66%',
    textAlign: 'center',
    fontFamily: 'Lilita',
    fontSize: 27,
    color: '#fff6d3',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 16,
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
  },
  photo: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#34306b',
    borderWidth: 2,
    borderColor: '#565582',
  },
  row: { flexDirection: 'row', gap: 6 },
  group: { gap: 5 },
  sheet: { gap: 12, paddingVertical: 6, paddingRight: 5 },
  chip: {
    minHeight: 44,
    flex: 1,
    borderRadius: 13,
    backgroundColor: '#343066',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#56558e',
  },
  label: { textAlign: 'center', fontFamily: 'Lilita', fontSize: 16, color: '#f9f8ff' },
  on: { backgroundColor: '#fff0c3', borderColor: '#ffb321' },
  active: { backgroundColor: '#68e6fa' },
  ink: { color: '#171538' },
  caption: { fontWeight: '900', fontSize: 15, color: '#eceaff' },
  arrow: { width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 19, fontFamily: 'Lilita', color: '#fff', textAlign: 'center' },
  note: { fontWeight: '600', fontSize: 14, color: '#cdceef', lineHeight: 20 },
  start: {
    minHeight: 48,
    borderRadius: 15,
    backgroundColor: '#ffc543',
    justifyContent: 'center',
    borderBottomColor: '#d48221',
    borderBottomWidth: 4,
  },
  startLabel: { fontFamily: 'Lilita', fontSize: 21, textAlign: 'center', color: '#201d4d' },
});
