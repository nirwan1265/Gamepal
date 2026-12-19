import { useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { useProgress } from './ProgressProvider';
import { type Skill, skillKeys, cost, skills, tier, starPacks } from './training';
import { s, Raised, Lettering } from './Arcade';

export function StarPacks() {
  const {
    data: { training },
    ready,
  } = useProgress();
  return (
    <>
      <Text style={s.label}>★ {ready ? training.stars : '…'} stars</Text>
      <Text style={s.copy}>
        Train your Volleyball skills with stars from outdoor matches. Earn 25 per win and 10 per loss.
      </Text>
      <View style={t.packs}>
        {starPacks.map((p) => (
          <View key={p.usd} style={[s.box, t.pack]}>
            <Text style={t.star}>★</Text>
            <Text style={s.label}>{p.stars.toLocaleString()}</Text>
            <Text style={s.copy}>${p.usd} USD</Text>
          </View>
        ))}
      </View>
      <Text style={s.copy}>Preview only. Star purchases aren’t available yet.</Text>
    </>
  );
}
export function TrainingPanel({ shop, showUpgrade }: { shop: () => void; showUpgrade: () => void }) {
  const {
    data: {
      training: { ratings, stars },
    },
    ready,
    saveFailed,
    train,
  } = useProgress();
  const [selected, select] = useState<Skill>('power');
  if (!ready) return <Text style={s.copy}>Loading skills…</Text>;
  const [, ability, description] = skills[selected],
    level = ratings[selected],
    max = level === 100,
    price = cost(level),
    locked = max || stars < price || saveFailed;
  return (
    <>
      <View style={s.line}>
        <Text accessibilityLiveRegion="polite" style={[s.label, { flex: 1 }]}>
          ★ {stars} stars
        </Text>
        <Raised color="#6536cc" label="Star packs" style={{ paddingHorizontal: 12 }} onPress={shop}>
          <Lettering size={17}>Star packs</Lettering>
        </Raised>
      </View>
      {saveFailed && (
        <Text accessibilityRole="alert" style={s.copy}>
          Can’t save progress. Upgrades are paused.
        </Text>
      )}
      <View style={[s.box, { gap: 6 }]}>
        <View style={s.line}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{ability}</Text>
            <Text style={[s.copy, { fontSize: 14 }]}>
              {tier(level)} · {level} / 100
            </Text>
          </View>
          <Pressable
            disabled={locked}
            accessibilityRole="button"
            accessibilityLabel={
              max
                ? ability + ' maxed'
                : 'Upgrade ' + ability + ' to ' + (level + 1) + ' for ' + price + ' stars'
            }
            onPress={() => train(selected)}
            style={({ pressed }) => [t.buy, locked && t.locked, pressed && s.pressed]}
          >
            <Text style={[s.type, { color: locked ? '#ddd9ff' : '#241353', fontSize: 17 }]}>
              {max ? 'MAX' : '+1   ★ ' + price}
            </Text>
          </Pressable>
        </View>
        <Text style={s.copy}>{description}</Text>
      </View>
      <View>
        {skillKeys.map((key) => {
          const [name, skill] = skills[key],
            value = ratings[key],
            chosen = selected === key;
          return (
            <Pressable
              key={key}
              accessibilityLabel={skill + ', ' + name + ' ' + value + ' out of 100'}
              accessibilityRole="button"
              accessibilityState={{ selected: chosen }}
              onPress={() => {
                select(key);
                showUpgrade();
              }}
              style={[s.line, t.rating, chosen && t.chosen]}
            >
              <Text style={[s.copy, { flex: 1 }]}>{name}</Text>
              <Text style={[s.label, { fontSize: 18 }]}>{value}</Text>
              <View style={t.meter}>
                {Array.from({ length: 10 }, (_, i) => (
                  <View key={i} style={t.segment}>
                    <View
                      style={{
                        height: '100%',
                        width: `${Math.min(10, Math.max(0, value - i * 10)) * 10}%`,
                        backgroundColor: '#ffce3a',
                        borderTopWidth: 3,
                        borderColor: '#ffef9a',
                      }}
                    />
                  </View>
                ))}
              </View>
              <Text style={s.copy}>{chosen ? '✓' : '›'}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.copy}>
        Win 25 stars or earn 10 for a loss in either outdoor game. Each upgrade raises that skill’s next price
        by 10 stars.
      </Text>
      <Text style={s.copy}>
        Start at 50. Reach Skilled at 60, Advanced at 70, Expert at 85 and Elite at 100.
      </Text>
    </>
  );
}
const t = StyleSheet.create({
  rating: { minHeight: 46, paddingHorizontal: 10, borderRadius: 10 },
  chosen: { backgroundColor: '#503893' },
  meter: { width: '39%', flexDirection: 'row', gap: 3 },
  segment: { flex: 1, height: 13, backgroundColor: '#19123e', borderRadius: 2, overflow: 'hidden' },
  buy: {
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#ffcf41',
    borderRadius: 14,
  },
  locked: { backgroundColor: '#271952' },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  pack: { flexGrow: 1, alignItems: 'center', minWidth: 116 },
  star: {
    fontSize: 48,
    color: '#ffcd39',
    textShadowColor: '#b56815',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 1,
  },
});
