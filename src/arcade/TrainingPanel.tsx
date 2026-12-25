import { useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { useProgress } from './ProgressProvider';
import { type Skill, footballKeys, volleyballKeys, cost, skills, tier, starPacks } from './training';
import { s, Raised, Lettering } from './Arcade';

import { useWallet } from './WalletProvider';
import { exchangePacks, type Currency } from './shop';

export function StarPacks() {
  const { wallet, exchange, ready, busy } = useWallet();
  const { saveFailed } = useProgress();
  const [choice, choose] = useState<{ pack: (typeof exchangePacks)[number]; currency: Currency }>();
  const [notice, setNotice] = useState('');
  const num = (n: number) => n.toLocaleString('en-US');
  if (choice) {
    const { currency, pack } = choice;
    const price = pack[currency];
    return (
      <View style={s.box}>
        <Text style={s.label}>
          Exchange {num(price)} {currency} for {pack.stars} stars?
        </Text>
        <Text style={s.copy}>
          Remaining balance · {num(wallet[currency] - price)} {currency}
        </Text>
        <View style={t.packs}>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            style={t.buy}
            onPress={() => choose(undefined)}
          >
            <Text style={t.price}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy || saveFailed}
            style={t.buy}
            onPress={async () => {
              if (await exchange(currency, pack.stars)) {
                setNotice('★ ' + pack.stars + ' stars added');
                choose(undefined);
              }
            }}
          >
            <Text style={t.price}>{busy ? 'Saving…' : 'Confirm exchange'}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <>
      <Text style={s.label}>Exchange coins or cash</Text>
      <Text accessibilityLiveRegion="polite" style={s.copy}>
        {saveFailed
          ? 'Saving unavailable. Exchanges paused.'
          : notice ||
            'Earn 25 stars per outdoor win or 10 per loss. Spend them in Football or Volleyball Skills.'}
      </Text>
      {exchangePacks.map((pack) => (
        <View key={pack.stars} style={t.offer}>
          <Text style={[s.label, { color: '#ffda49', flex: 1 }]}>★ {pack.stars}</Text>
          {(['coins', 'cash'] as const).map((currency) => {
            const locked = !ready || busy || saveFailed || wallet[currency] < pack[currency];
            return (
              <Pressable
                key={currency}
                accessibilityRole="button"
                disabled={locked}
                accessibilityLabel={pack.stars + ' stars for ' + num(pack[currency]) + ' ' + currency}
                accessibilityState={{ disabled: locked }}
                style={[
                  t.buy,
                  t.pay,
                  currency === 'cash' && { backgroundColor: '#67ffca' },
                  locked && t.locked,
                ]}
                onPress={() => {
                  setNotice('');
                  choose({ pack, currency });
                }}
              >
                <Text style={[t.price, locked && { color: '#cbc6e8' }]}>
                  {num(pack[currency])} {currency}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={s.label}>Dollar packs · Preview only</Text>
      <Text style={s.copy}>Real-money purchases aren’t available yet.</Text>
      <View style={t.packs}>
        {starPacks.map((p) => (
          <View key={p.usd} style={[s.box, t.pack]}>
            <Text style={[s.label, { color: '#ffda49' }]}>★ {num(p.stars)}</Text>
            <Text style={s.copy}>${p.usd} USD</Text>
          </View>
        ))}
      </View>
    </>
  );
}
export function TrainingPanel({
  football,
  shop,
  showUpgrade,
}: {
  football: boolean;
  shop: () => void;
  showUpgrade: () => void;
}) {
  const {
    data: {
      training: { ratings, stars },
    },
    ready,
    saveFailed,
    train,
  } = useProgress();
  const skillKeys = football ? footballKeys : volleyballKeys;
  const [selected, select] = useState<Skill>(skillKeys[0]);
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
      {football && <Text style={s.copy}>Team skills · Upgrade once for every player on your team.</Text>}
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
        Win 25 stars or earn 10 for a loss in any outdoor game. Each upgrade raises that skill’s next price by
        10 stars.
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
  price: { color: '#241353', textAlign: 'center', fontWeight: '900', fontSize: 15 },
  offer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#33266c',
    padding: 7,
    borderRadius: 15,
  },
  pay: { flex: 1.5, paddingHorizontal: 3 },
});
