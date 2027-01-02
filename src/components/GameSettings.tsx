import { WelcomeAgain } from '@/src/tutorial/WelcomeAgain';
import { DealerCharacter } from './DealerCharacter';
import { useJoystick } from '@/src/hooks/useJoystick';
import type { Game } from '@/src/data/games';
import { TableDesignPicker } from '@/src/components/TableDesignPicker';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dealers, tableDesigns, tableBackgrounds, useTableScenery } from '@/src/components/TableScenery';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { PlayingCard } from '@/src/components/PlayingCard';
import { cardSizeOptions } from '@/src/components/cardSizes';
import { avatars, useAvatars } from '@/src/components/AvatarProfile';

function ControlRow() {
  const [left, choose, ready, error] = useJoystick();
  const name = 'All sports';
  return (
    <View>
      <View accessibilityRole="radiogroup" accessibilityLabel={name + ' joystick'} style={styles.control}>
        <Text style={[styles.label, { flexGrow: 1 }]}>{name}</Text>
        <View style={styles.segment}>
          {['Left', 'Right'].map((side, i) => {
            const selected = left === (i === 0);
            return (
              <Pressable
                key={side}
                accessibilityRole="radio"
                accessibilityLabel={name + ' joystick ' + side}
                aria-checked={selected}
                disabled={!ready}
                onPress={() => choose(i === 0)}
                style={[styles.side, selected && styles.chosen]}
              >
                <Text style={[styles.sideText, selected && { color: '#fff' }]}>
                  {selected ? '✓ ' : ''}
                  {side}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {error && <Text accessibilityRole="alert">Couldn’t sync this setting on this device.</Text>}
    </View>
  );
}

function Section({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  const [open, toggle] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        onPress={() => toggle(!open)}
        style={[styles.panel, styles.section]}
      >
        <Text style={[styles.label, styles.text]}>{label}</Text>
        <Text style={styles.detail}>{value}</Text>
        <Text style={styles.title}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open && children}
    </>
  );
}

export default function GameSettings({ children, kind }: { children?: ReactNode; kind?: Game['kind'] }) {
  const { left, right, bottom } = useSafeAreaInsets();
  const { hints, autoShuffle, skipDeal, sound, vibration, ready, setPreference, cue } = useGameFeedback();
  const { avatarForSeat, equip, ready: avatarsReady } = useAvatars();
  const [seat, setSeat] = useState(1);

  const { design, dealer, selectDealer, theme, loading, selectTheme, cardSize, selectCardSize } =
    useTableScenery();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        {
          paddingLeft: 20 + left,
          paddingRight: 20 + right,
          paddingBottom: 40 + bottom,
        },
      ]}
    >
      {children}
      {kind === 'Card' && (
        <>
          <Section label="Shuffle and deal" value={[autoShuffle && 'Auto shuffle', skipDeal && 'Skip animations'].filter(Boolean).join(' · ') || 'Manual'}>
            {(['autoShuffle', 'skipDeal'] as const).map(key => {
              const label = key === 'autoShuffle' ? 'Auto shuffle' : 'Skip card preparation and deal animations';
              return <View key={key} style={styles.control}>
                <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
                <Switch accessibilityLabel={label} disabled={!ready} value={key === 'autoShuffle' ? autoShuffle : skipDeal}
                  onValueChange={enabled => setPreference(key, enabled)} />
              </View>;
            })}
          </Section>
          <View style={styles.control}><Text style={[styles.label, { flex: 1 }]}>Next move hints</Text>
            <Switch accessibilityLabel="Next move hints" disabled={!ready} value={hints} onValueChange={on => setPreference('hints', on)} />
          </View>
          <Section label="Card size" value={cardSize}>
            <View accessibilityRole="radiogroup" accessibilityLabel="Card size" style={styles.choices}>
              {cardSizeOptions.map((size) => {
                const selected = size === cardSize;
                return (
                  <Pressable
                    key={size}
                    accessibilityRole="radio"
                    accessibilityLabel={`${size} cards`}
                    aria-checked={selected}
                    disabled={loading}
                    onPress={() => selectCardSize(size)}
                    style={[styles.sizeChoice, selected && styles.selectedSize]}
                  >
                    <View pointerEvents="none" aria-hidden style={styles.sample}>
                      <PlayingCard
                        dense
                        previewSize={size}
                        card={{ rank: '10', suit: 'hearts', id: 'sample', deck: 1 }}
                      />
                    </View>
                    <Text style={styles.sizeLabel}>
                      {size}
                      {selected ? ' ✓' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Section>
          <Section label="Card dealer" value={dealers[dealer].label}>
            <View accessibilityRole="radiogroup" accessibilityLabel="Card dealer" style={styles.choices}>
              {(Object.keys(dealers) as (keyof typeof dealers)[]).map((key) => (
                <Pressable
                  key={key}
                  accessibilityRole="radio"
                  accessibilityLabel={`${dealers[key].label} dealer`}
                  aria-checked={dealer === key}
                  disabled={loading}
                  onPress={() => selectDealer(key)}
                  style={[styles.avatarChoice, dealer === key && styles.active]}
                >
                  <View style={{width:96,height:96}}><DealerCharacter host={key}/></View>
                  <Text style={styles.avatarLabel}>
                    {dealers[key].label}
                    {dealer === key ? ' ✓' : ''}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Section>
          <Section label="Card table" value={tableDesigns[design].label}>
            <TableDesignPicker />
          </Section>
          <Section label="Background" value={tableBackgrounds[theme].label}>
            <View style={styles.choices}>
              {(Object.keys(tableBackgrounds) as (keyof typeof tableBackgrounds)[]).map((key) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={tableBackgrounds[key].label}
                  accessibilityState={{ selected: key === theme, disabled: loading }}
                  disabled={loading}
                  onPress={() => selectTheme(key)}
                  style={[styles.theme, key === theme && styles.active]}
                >
                  <Image source={tableBackgrounds[key].image} resizeMode="cover" style={styles.thumbnail} />
                  <Text style={styles.themeLabel}>
                    {tableBackgrounds[key].label}
                    {key === theme ? ' ✓' : ''}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Section>
        </>
      )}
      {(kind === 'Board' || kind === 'Card') && (
        <Section label="Local player avatars" value="Solo opponents are randomized">
          <View style={styles.seatPicker}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous player seat"
              disabled={seat === 1}
              onPress={() => setSeat((value) => value - 1)}
              style={[styles.seatButton, seat === 1 && styles.disabled]}
            >
              <Text style={styles.seatButtonText}>‹</Text>
            </Pressable>
            <Text style={styles.seatLabel}>Other player {seat}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next player seat"
              disabled={seat === 16}
              onPress={() => setSeat((value) => value + 1)}
              style={[styles.seatButton, seat === 16 && styles.disabled]}
            >
              <Text style={styles.seatButtonText}>›</Text>
            </Pressable>
          </View>
          <View style={styles.choices}>
            {avatars.map((avatar) => {
              const selected = avatarForSeat(seat).id === avatar.id;
              return (
                <Pressable
                  key={avatar.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Equip ${avatar.label} for other player ${seat}`}
                  aria-pressed={selected}
                  accessibilityState={{ selected, disabled: !avatarsReady }}
                  disabled={!avatarsReady}
                  onPress={() => equip(seat, avatar.id)}
                  style={[styles.avatarChoice, selected && styles.active]}
                >
                  <Image source={avatar.image} style={styles.avatarImage} />
                  <Text style={styles.avatarLabel}>
                    {avatar.label}
                    {selected ? ' ✓' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
      )}
      <View style={styles.columns}>
        <View style={styles.column}>
          <Text accessibilityRole="header" style={styles.title}>
            Sound & vibration
          </Text>
          <View style={styles.panel}>
            <View style={styles.row}>
              <View style={styles.text}>
                <Text style={styles.label}>Sound</Text>
                <Text style={styles.detail}>Game sounds and effects.</Text>
              </View>
              <Switch
                accessibilityLabel="Sound"
                disabled={!ready}
                value={sound}
                onValueChange={(value) => setPreference('sound', value)}
              />
            </View>
            <View style={styles.row}>
              <View style={styles.text}>
                <Text style={styles.label}>Vibration</Text>
                <Text style={styles.detail}>Short taps on supported devices.</Text>
              </View>
              <Switch
                accessibilityLabel="Vibration"
                disabled={!ready}
                value={vibration}
                onValueChange={(value) => setPreference('vibration', value)}
              />
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={!sound && !vibration}
            onPress={() => cue('dice')}
            style={[styles.preview, !sound && !vibration && styles.disabled]}
          >
            <Text style={styles.previewText}>Try a dice roll</Text>
          </Pressable>
        </View>
        {!kind && (
          <View style={styles.column}>
            <Text accessibilityRole="header" style={styles.title}>
              Joystick position
            </Text>
            <View style={styles.panel}>
              <ControlRow />
            </View>
            <Text style={styles.detail}>
              Applies to Volleyball, Table Tennis and Football. The action buttons move to the opposite side.
            </Text>
            <WelcomeAgain style={styles.preview} text={styles.previewText} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 22 },
  column: { flexGrow: 1, flexBasis: 340, gap: 12 },
  control: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, paddingVertical: 8 },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 3, backgroundColor: '#eeefff' },
  side: {
    minHeight: 44,
    minWidth: 76,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  sideText: { fontWeight: '800', color: '#403a70' },
  chosen: { backgroundColor: '#4930A7' },
  section: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 54 },
  page: { alignSelf: 'center', width: '100%', maxWidth: 960, padding: 20, paddingBottom: 40, gap: 16 },
  title: { color: '#211A54', fontSize: 25, fontFamily: 'Lilita' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sizeChoice: {
    flex: 1,
    maxWidth: 190,
    alignItems: 'center',
    paddingVertical: 8,
    gap: 6,
    borderWidth: 2,
    borderRadius: 12,
    borderColor: 'transparent',
    backgroundColor: '#4930A7',
  },
  selectedSize: { borderColor: '#E9B751', backgroundColor: '#252060' },
  sample: { height: 72, justifyContent: 'flex-end' },
  sizeLabel: { color: '#FFF8EA', fontSize: 14, fontWeight: '800' },
  seatPicker: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  seatButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#4930A7',
  },
  seatButtonText: { color: '#FFF8EA', fontSize: 30, lineHeight: 34, fontWeight: '700' },
  seatLabel: { color: '#211A54', fontSize: 18, fontWeight: '800', minWidth: 145, textAlign: 'center' },
  avatarChoice: {
    minHeight: 124,
    flexGrow: 1,
    flexBasis: 120,
    maxWidth: 190,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderWidth: 2,
    borderRadius: 12,
    borderColor: '#C7CCEE',
    backgroundColor: '#FFFFFF',
  },
  dealerImage: { width: 96, height: 96, resizeMode: 'contain' },
  avatarImage: { width: 82, height: 82, borderRadius: 41 },
  avatarLabel: { color: '#211A54', fontSize: 14, fontWeight: '800', textAlign: 'center' },
  theme: {
    flexGrow: 1,
    flexBasis: 125,
    maxWidth: 230,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#C7CCEE',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  active: { borderColor: '#4930A7' },
  thumbnail: { width: '100%', height: 78 },
  themeLabel: { color: '#211A54', fontWeight: '800', padding: 9 },
  panel: {
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#C7CCEE',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
  },
  row: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  text: { flex: 1, gap: 4 },
  label: { color: '#211A54', fontSize: 17, fontWeight: '800' },
  detail: { color: '#434570', fontSize: 14 },
  preview: {
    minHeight: 48,
    backgroundColor: '#4930A7',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  previewText: { color: '#FFF8EA', fontWeight: '800' },
  disabled: { opacity: 0.45 },
});
