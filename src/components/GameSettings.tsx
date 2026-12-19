import { TableDesignPicker } from '@/src/components/TableDesignPicker';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dealers, tableBackgrounds, useTableScenery } from '@/src/components/TableScenery';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { PlayingCard } from '@/src/components/PlayingCard';
import { cardSizeOptions } from '@/src/components/cardSizes';
import { avatars, useAvatars } from '@/src/components/AvatarProfile';

export default function GameSettings({ children }: { children?: ReactNode }) {
  const { left, right, bottom } = useSafeAreaInsets();
  const { sound, vibration, ready, setPreference, cue } = useGameFeedback();
  const { avatarForSeat, equip, ready: avatarsReady } = useAvatars();
  const [seat, setSeat] = useState(0);

  const { dealer, selectDealer, theme, loading, selectTheme, cardSize, selectCardSize } = useTableScenery();

  return <ScrollView contentContainerStyle={[styles.page, {
    paddingLeft: 20 + left, paddingRight: 20 + right, paddingBottom: 40 + bottom,
  }]}>
    {children}
    <TableDesignPicker />
    <Text accessibilityRole="header" style={styles.title}>Card size</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel="Card size" style={styles.choices}>
      {cardSizeOptions.map(size => {
        const selected = size === cardSize;
        return <Pressable key={size} accessibilityRole="radio" accessibilityLabel={`${size} cards`}
          aria-checked={selected} disabled={loading} onPress={() => selectCardSize(size)}
          style={[styles.sizeChoice, selected && styles.selectedSize]}>
          <View pointerEvents="none" aria-hidden style={styles.sample}>
            <PlayingCard dense previewSize={size} card={{ rank: '10', suit: 'hearts', id: 'sample', deck: 1 }} />
          </View>
          <Text style={styles.sizeLabel}>{size}{selected ? ' ✓' : ''}</Text>
        </Pressable>;
      })}
    </View>
    <Text accessibilityRole="header" style={styles.title}>Card dealer</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel="Card dealer" style={styles.choices}>
      {(Object.keys(dealers) as (keyof typeof dealers)[]).map(key => (
        <Pressable key={key} accessibilityRole="radio" accessibilityLabel={`${dealers[key].label} dealer`}
          aria-checked={dealer === key} disabled={loading}
          onPress={() => selectDealer(key)} style={[styles.avatarChoice, dealer === key && styles.active]}>
          <Image source={dealers[key].idle} style={styles.dealerImage} />
          <Text style={styles.avatarLabel}>{dealers[key].label}{dealer === key ? ' ✓' : ''}</Text>
        </Pressable>
      ))}
    </View>
    <Text accessibilityRole="header" style={styles.title}>Player avatars</Text>
    <View style={styles.seatPicker}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous player seat" disabled={seat === 0}
        onPress={() => setSeat(value => value - 1)} style={[styles.seatButton, seat === 0 && styles.disabled]}>
        <Text style={styles.seatButtonText}>‹</Text>
      </Pressable>
      <Text style={styles.seatLabel}>Player seat {seat + 1}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next player seat" disabled={seat === 16}
        onPress={() => setSeat(value => value + 1)} style={[styles.seatButton, seat === 16 && styles.disabled]}>
        <Text style={styles.seatButtonText}>›</Text>
      </Pressable>
    </View>
    <View style={styles.choices}>
      {avatars.map(avatar => {
        const selected = avatarForSeat(seat).id === avatar.id;
        return <Pressable key={avatar.id} accessibilityRole="button" accessibilityLabel={`Equip ${avatar.label} for player seat ${seat + 1}`}
          aria-pressed={selected} accessibilityState={{ selected, disabled: !avatarsReady }} disabled={!avatarsReady}
          onPress={() => equip(seat, avatar.id)} style={[styles.avatarChoice, selected && styles.active]}>
          <Image source={avatar.image} style={styles.avatarImage} />
          <Text style={styles.avatarLabel}>{avatar.label}{selected ? ' ✓' : ''}</Text>
        </Pressable>;
      })}
    </View>
    <Text accessibilityRole="header" style={styles.title}>Card table background</Text>
    <View style={styles.choices}>
      {(Object.keys(tableBackgrounds) as (keyof typeof tableBackgrounds)[]).map(key => (
        <Pressable key={key} accessibilityRole="button" accessibilityLabel={tableBackgrounds[key].label}
          accessibilityState={{ selected: key === theme, disabled: loading }} disabled={loading} onPress={() => selectTheme(key)}
          style={[styles.theme, key === theme && styles.active]}>
          <Image source={tableBackgrounds[key].image} resizeMode="cover" style={styles.thumbnail} />
          <Text style={styles.themeLabel}>{tableBackgrounds[key].label}{key === theme ? ' ✓' : ''}</Text>
        </Pressable>
      ))}
    </View>
    <Text accessibilityRole="header" style={styles.title}>Game feedback</Text>
    <View style={styles.panel}>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.label}>Sound</Text>
          <Text style={styles.detail}>Card flicks, chip clinks, dice rolls, and board moves.</Text>
        </View>
        <Switch accessibilityLabel="Sound" disabled={!ready} value={sound} onValueChange={value => setPreference('sound', value)} />
      </View>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.label}>Vibration</Text>
          <Text style={styles.detail}>Short taps on devices with haptic feedback.</Text>
        </View>
        <Switch accessibilityLabel="Vibration" disabled={!ready} value={vibration} onValueChange={value => setPreference('vibration', value)} />
      </View>
    </View>
    <Pressable accessibilityRole="button" disabled={!sound && !vibration} onPress={() => cue('dice')}
      style={[styles.preview, !sound && !vibration && styles.disabled]}>
      <Text style={styles.previewText}>Try a dice roll</Text>
    </Pressable>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 16 },
  title: { color: '#211A54', fontSize: 30, fontWeight: '900' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sizeChoice: { flex: 1, maxWidth: 190, alignItems: 'center', paddingVertical: 8, gap: 6, borderWidth: 2,
    borderRadius: 12, borderColor: 'transparent', backgroundColor: '#4930A7' },
  selectedSize: { borderColor: '#E9B751', backgroundColor: '#252060' },
  sample: { height: 72, justifyContent: 'flex-end' },
  sizeLabel: { color: '#FFF8EA', fontSize: 14, fontWeight: '800' },
  seatPicker: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  seatButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#4930A7' },
  seatButtonText: { color: '#FFF8EA', fontSize: 30, lineHeight: 34, fontWeight: '700' },
  seatLabel: { color: '#211A54', fontSize: 18, fontWeight: '800', minWidth: 145, textAlign: 'center' },
  avatarChoice: { minHeight: 124, flexGrow: 1, flexBasis: 120, maxWidth: 190, alignItems: 'center', justifyContent: 'center', padding: 10, borderWidth: 2, borderRadius: 12, borderColor: '#C7CCEE', backgroundColor: '#FFFFFF' },
  dealerImage: { width: 96, height: 96, resizeMode: 'contain' },
  avatarImage: { width: 82, height: 82, borderRadius: 41 },
  avatarLabel: { color: '#211A54', fontSize: 14, fontWeight: '800', textAlign: 'center' },
  theme: { flexGrow: 1, flexBasis: 125, maxWidth: 230, overflow: 'hidden', borderWidth: 2, borderColor: '#C7CCEE', borderRadius: 12, backgroundColor: '#FFFFFF' },
  active: { borderColor: '#4930A7' },
  thumbnail: { width: '100%', height: 78 },
  themeLabel: { color: '#211A54', fontWeight: '800', padding: 9 },
  panel: { paddingHorizontal: 14, borderWidth: 1, borderColor: '#C7CCEE', backgroundColor: '#FFFFFF', borderRadius: 14 },
  row: { minHeight: 75, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  text: { flex: 1, gap: 4 },
  label: { color: '#211A54', fontSize: 17, fontWeight: '800' },
  detail: { color: '#434570', fontSize: 14 },
  preview: { minHeight: 48, backgroundColor: '#4930A7', borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  previewText: { color: '#FFF8EA', fontWeight: '800' },
  disabled: { opacity: 0.45 },
});
