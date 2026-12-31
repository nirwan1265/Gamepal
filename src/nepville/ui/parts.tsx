// The look of Nepville's menus: wood and paper, pictures, buttons, cards, the bottom shelf and
// the window. Every menu in this folder is made of these.
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { iconAt, sheetColumns, sheets } from '../icons';

export const wood = '#552B19',
  paper = '#FFF3D0',
  gold = '#FFCD4C',
  ink = '#432312',
  tan = '#E7BB78';
const pictures = { goods: require('../../../assets/nepville/goods.png'), farm: require('../../../assets/nepville/farm.png') };

export function Icon({ id, size, dim }: { id: string; size: number; dim?: boolean }) {
  const at = iconAt[id];
  if (!at) return <View style={{ width: size, height: size }} />;
  const rows = Math.ceil(sheets[at.sheet].length / sheetColumns);
  return (
    <View pointerEvents="none" style={{ width: size, height: size, overflow: 'hidden', opacity: dim ? 0.38 : 1 }}>
      <Image
        source={pictures[at.sheet]}
        resizeMode="stretch"
        fadeDuration={0}
        style={{ position: 'absolute', width: size * sheetColumns, height: size * rows, left: -(at.index % sheetColumns) * size, top: -Math.floor(at.index / sheetColumns) * size }}
      />
    </View>
  );
}
export function time(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm' + (s % 60 ? ' ' + (s % 60) + 's' : '');
  return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm';
}

type Press = { title: string; label?: string; icon?: string; onPress: () => void; bright?: boolean; disabled?: boolean; badge?: number; small?: boolean };
export function Btn({ title, label, icon, onPress, bright, disabled, badge, small }: Press) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, small && s.small, bright && s.bright, disabled && { opacity: 0.55 }, pressed && { transform: [{ translateY: 2 }] }]}
    >
      {icon && <Icon id={icon} size={small ? 22 : 30} />}
      {!!title && <Text style={[s.btnText, small && { fontSize: 14 }, bright && { color: ink }]}>{title}</Text>}
      {!!badge && (
        <View style={s.badge}>
          <Text style={s.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}
export const Row = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => <View style={[s.row, style]}>{children}</View>;
export function Coins({ amount, color = paper, size = 17 }: { amount: number; color?: string; size?: number }) {
  return (
    <Row>
      <Icon id="coin" size={size + 3} />
      <Text style={{ color, fontFamily: 'Lilita', fontSize: size }}>{amount.toLocaleString()}</Text>
    </Row>
  );
}
export function Bar({ part, color = gold, width = 64 }: { part: number; color?: string; width?: number }) {
  return (
    <View style={[s.bar, { width }]}>
      <View style={{ width: width * Math.max(0, Math.min(1, part)), height: 6, backgroundColor: color, borderRadius: 3 }} />
    </View>
  );
}

/** One thing in the shop. */
export type CardProps = {
  icon: string;
  picture?: number;
  name: string;
  np?: string;
  note?: string;
  /** Coins, or a word such as "Free". */
  price?: number | string;
  /** The level that opens it, when it is still locked. */
  locked?: number;
  /** "1/2": how many there are and may be. */
  count?: string;
  chosen?: boolean;
  /** It cannot be bought just now: the farm is full of them, or coins are short. */
  off?: boolean;
  short?: boolean;
  onPress: () => void;
};
export function Card({ icon, picture, name, np, note, price, locked, count, chosen, off, short, onPress }: CardProps) {
  const { height } = useWindowDimensions();
  const low = height < 480;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name + (locked ? ', opens at level ' + locked : '')}
      accessibilityState={{ selected: chosen, disabled: !!locked || off }}
      onPress={onPress}
      style={({ pressed }) => [s.card, low && { width: 104, paddingVertical: 4 }, chosen && s.chosen, !!locked && s.locked, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      {picture !== undefined ? <Image source={picture} resizeMode="contain" style={{ width: 92, height: low ? 48 : 62, opacity: locked ? 0.4 : 1 }} /> : <Icon id={icon} size={low ? 56 : 74} dim={!!locked} />}
      <Text numberOfLines={1} style={s.name}>{name}</Text>
      {!low && !!np && <Text numberOfLines={1} style={s.np}>{np}</Text>}
      {!!note && <Text numberOfLines={low ? 1 : 2} style={s.note}>{note}</Text>}
      {locked ? (
        <View style={s.lock}>
          <Text style={s.lockText}>Level {locked}</Text>
        </View>
      ) : typeof price === 'number' ? (
        <View style={[s.price, (off || short) && { backgroundColor: '#C9B08A' }]}>
          <Coins amount={price} size={15} color={short ? '#A3271B' : ink} />
        </View>
      ) : (
        <View style={[s.price, chosen && { backgroundColor: '#8FC63F' }]}>
          <Text style={[s.btnText, { fontSize: 14, color: ink }]}>{price ?? 'Free'}</Text>
        </View>
      )}
      {!!count && !locked && (
        <View style={s.count}>
          <Text style={s.badgeText}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** The shelf along the bottom: a title bar and a row of cards to scroll through. */
export function Shelf({ head, close, children, scrollKey }: { head: ReactNode; close: () => void; children: ReactNode; scrollKey?: string }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={[s.shelf, { paddingBottom: inset.bottom + 4 }]}>
      <View style={[s.head, { paddingLeft: inset.left + 8, paddingRight: inset.right + 8 }]}>
        <View style={{ flex: 1 }}>{head}</View>
        <Btn title="✕" label="Close" small onPress={close} />
      </View>
      <ScrollView key={scrollKey} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, padding: 7, paddingLeft: inset.left + 8, paddingRight: inset.right + 8, alignItems: 'stretch' }}>
        {children}
      </ScrollView>
    </View>
  );
}
/** A window in the middle of the screen. */
export function Window({ title, icon, right, tools, close, children, wide }: { title: string; icon?: string; right?: ReactNode; tools?: ReactNode; close: () => void; children: ReactNode; wide?: boolean }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={[s.shade, { paddingTop: inset.top + 6, paddingBottom: inset.bottom + 6, paddingLeft: inset.left + 6, paddingRight: inset.right + 6 }]}>
      <View accessibilityViewIsModal style={[s.window, { maxWidth: wide ? 900 : 560 }]}>
        <View style={s.head}>
          {icon && <Icon id={icon} size={36} />}
          <Text numberOfLines={1} style={[s.title, { flex: 1 }]}>{title}</Text>
          {right}
          <Btn title="✕" label="Close" small onPress={close} />
        </View>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={s.body}>{children}</ScrollView>
        {tools && <View style={s.tools}>{tools}</View>}
      </View>
    </View>
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, width: '100%' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 44, minWidth: 44, paddingHorizontal: 11, borderRadius: 14, borderWidth: 2, borderBottomWidth: 4, borderColor: '#E8AF60', backgroundColor: wood },
  small: { minHeight: 36, minWidth: 38, paddingHorizontal: 8, borderRadius: 11 },
  bright: { backgroundColor: gold, borderColor: '#B55D15' },
  btnText: { fontFamily: 'Lilita', fontSize: 16, color: paper, textAlign: 'center' },
  badge: { position: 'absolute', top: -8, right: -6, minWidth: 22, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: '#D8372A', borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#30191088', overflow: 'hidden' },
  card: { width: 122, borderRadius: 13, padding: 6, gap: 2, alignItems: 'center', justifyContent: 'space-between', backgroundColor: paper, borderWidth: 2, borderColor: '#B37237' },
  chosen: { borderColor: '#567320', backgroundColor: '#F4FFBE' },
  locked: { backgroundColor: '#CFC8BC', borderColor: '#978F83' },
  name: { fontFamily: 'Lilita', fontSize: 15, color: ink, textAlign: 'center' },
  np: { fontSize: 12, fontWeight: '600', color: '#7A4A2C', textAlign: 'center' },
  note: { fontSize: 12, fontWeight: '700', color: wood, textAlign: 'center' },
  text: { fontSize: 14, fontWeight: '700', color: ink, textAlign: 'center' },
  price: { alignSelf: 'stretch', alignItems: 'center', backgroundColor: gold, borderRadius: 8, paddingVertical: 2 },
  lock: { alignSelf: 'stretch', alignItems: 'center', backgroundColor: '#7E776D', borderRadius: 8, paddingVertical: 3 },
  lockText: { color: '#fff', fontFamily: 'Lilita', fontSize: 14 },
  count: { position: 'absolute', top: 4, right: 4, backgroundColor: '#2F7F42', borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 },
  shelf: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 4, backgroundColor: tan, borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: wood, paddingHorizontal: 8, paddingVertical: 4 },
  title: { fontFamily: 'Lilita', fontSize: 20, color: paper },
  shade: { ...StyleSheet.absoluteFill, zIndex: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#22153088' },
  window: { width: '100%', maxHeight: '100%', borderRadius: 18, borderWidth: 4, borderColor: wood, backgroundColor: tan, overflow: 'hidden' },
  body: { padding: 9, gap: 8, alignItems: 'center' },
  tools: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, padding: 6, backgroundColor: '#D5A25F' },
  panel: { width: '100%', borderRadius: 13, borderWidth: 2, borderColor: '#B37237', backgroundColor: paper, padding: 8, gap: 6 },
});
