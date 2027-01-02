import { target } from '../tutorial/targets';
import type { ReactNode, Ref, ComponentRef } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { gloss } from './art';

export function Raised({ children, label, onPress, color, style, selected, mark }: {
  children: ReactNode; label: string; onPress: () => void; color: string; style?: StyleProp<ViewStyle>; selected?: boolean;
  /** Its name for the tutorial's ring. */ mark?: string;
}) {
  return <Pressable ref={target(mark)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
    style={({ pressed }) => [s.edge, style, pressed && s.pressed]}>
    <View style={[s.face, { backgroundColor: color }]}>
      <Image source={gloss} resizeMode="stretch" style={s.fill} />
    </View>
    {children}
  </Pressable>;
}

export function Lettering({ children, size, color = 'white' }: { children: string; size: number; color?: string }) {
  const d = Math.max(1, Math.round(size / 17));
  return <View style={{ flexShrink: 1 }}>
    {[[0, d * 2], [-d, 0], [d, 0], [0, -d], [0, 0]].map(([x,y], i) =>
      <Text key={i} aria-hidden={i !== 4} style={[s.type, {
        fontSize: size, color: i === 4 ? color : '#241753',
        transform: [{ translateX: x }, { translateY: y }],
      }, i !== 4 && StyleSheet.absoluteFill]}>{children}</Text>)}
  </View>;
}

export function Popup({ title, close, children, scrollRef }: { scrollRef?: Ref<ComponentRef<typeof ScrollView>>; title: string; close: () => void; children: ReactNode }) {
  return <Modal supportedOrientations={['landscape']} visible transparent animationType="fade" onRequestClose={close}>
    <SafeAreaView style={s.dimmer}>
      <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={close} />
      <View accessibilityViewIsModal style={s.dialog}>
        <View style={s.top}>
          <Text accessibilityRole="header" style={[s.type, s.heading]}>{title}</Text>
          <Raised label="Close" onPress={close} color="#da315f" style={s.square}><Text style={s.icon}>×</Text></Raised>
        </View>
        <ScrollView ref={scrollRef} contentContainerStyle={s.body}>{children}</ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

export const s = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  type: { fontFamily: 'Lilita', textAlign: 'center', color: 'white' },
  edge: { borderRadius: 20, borderWidth: 2, borderBottomWidth: 6, borderColor: '#281856', backgroundColor: '#281856',
    alignItems: 'center', justifyContent: 'center', minHeight: 48, minWidth: 44,
    boxShadow: '0px 4px 0px rgba(18, 15, 78, 0.18)' },
  face: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: 17, borderWidth: 2, borderColor: '#ffffff70' },
  pressed: { transform: [{translateY: 3}, {scale: 0.98}], boxShadow: 'none' },
  square: { width: 48, height: 50 },
  icon: { color: 'white', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  dimmer: { flex: 1, padding: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#100c3ab8' },
  dialog: { maxWidth: 500, width: '100%', maxHeight: '98%', borderWidth: 3, borderRadius: 26,
    backgroundColor: '#231554', borderColor: '#ae8aff', overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#472392' },
  heading: { flexShrink: 1, fontSize: 26, textAlign: 'left' },
  body: { padding: 16, gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  box: { backgroundColor: '#3d2879', borderColor: '#7552be', borderWidth: 1.5, borderRadius: 16, padding: 12 },
  label: { fontFamily: 'Lilita', color: '#ffdb63', fontSize: 21 },
  copy: { fontWeight: '600', fontSize: 16, lineHeight: 22, color: '#f1efff' },
});
