import { useEffect, useRef, useState } from 'react';
import {
  Modal, Pressable, ScrollView, Platform,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type PointerEvent,
} from 'react-native';
import { choices, directions, items, rechargeSeconds, shortcuts, type Item, type Loadout } from '../../games/football/frenzy';

const options = ['left', 'up', 'right'] as const;
const arrows = ['←', '↑', '→'];
type Move = typeof options[number] | 'pick';
type Props = {
  equipped: Loadout;
  timers: number[];
  ready: boolean[];
  disabled: boolean;
  size: number;
  swapped: boolean;
  perform: (index: number) => void;
  open: () => void;
};

export function PowerButton({ equipped, timers, ready, disabled, size, swapped, perform, open }: Props) {
  const actions = directions.map((name, i) => ({name, label: name + ' ' + equipped[i] + (timers[i] ? ' ' + timers[i] + ' seconds' : '')}));
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const [choice, setChoice] = useState<Move | 'cancel'>();
  function clear() {
    finger.current = null;
    setChoice(undefined);
  }
  useEffect(() => {
    if (disabled) clear();
    if (Platform.OS !== 'web') return;
    window.addEventListener('blur', clear);
    return () => window.removeEventListener('blur', clear);
  }, [disabled]);

  const width = Math.min(240, size * 3.35);
  const shift = (swapped ? -1 : 1) * size * 0.43;
  function pick(dx: number, dy: number): Move | 'cancel' {
    if (Math.hypot(dx, dy) < size * 0.34) return 'pick';
    // Both quick directional flicks and dragging up onto a visible tile work.
    if (dy < -size * 0.85) {
      if (dx < Math.min(-size * 0.34, shift - width / 6)) return 'left';
      if (dx > Math.max(size * 0.34, shift + width / 6)) return 'right';
      return 'up';
    }
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'up' : 'cancel';
  }
  // Pick on release so the other thumb can keep steering. Measure from
  // touchdown, not from the centre of the button, even on an edge tap.
  function track(id: number, x: number, y: number, phase: 'start' | 'move' | 'end' | 'cancel') {
    if (disabled) return;
    if (phase === 'start' && !finger.current) finger.current = { id, x, y };
    const origin = finger.current;
    if (!origin || id !== origin.id) return;
    if (phase === 'cancel') return clear();
    const dx = x - origin.x,
      dy = y - origin.y;
    const next = pick(dx, dy);
    if (phase !== 'end') return setChoice(next);
    clear();
    if (next === 'pick') open();
    else if (next !== 'cancel') perform(options.indexOf(next));
  }
  function pointer(e: PointerEvent, phase: 'start' | 'move' | 'end' | 'cancel') {
    const { pointerId, clientX, clientY } = e.nativeEvent;
    if (!disabled && phase === 'start')
      (e.currentTarget as unknown as HTMLElement).setPointerCapture(pointerId);
    track(pointerId, clientX, clientY, phase);
  }
  function touch(e: GestureResponderEvent, phase: 'start' | 'move' | 'end' | 'cancel') {
    for (const t of e.nativeEvent.changedTouches) track(t.identifier, t.pageX, t.pageY, phase);
  }
  const tap = () => {
    if (!disabled) open();
  };
  return (
    <>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel="Powers"
        accessibilityState={{ disabled }}
        accessibilityHint="Tap to equip powers. Swipe left to defend, up to pass, right to shoot or down to cancel."
        accessibilityActions={actions}
        onAccessibilityAction={({ nativeEvent }) => {
          const move = nativeEvent.actionName;
          if (!disabled && actions.some((a) => a.name === move)) perform(actions.findIndex(a => a.name === move));
        }}
        style={[styles.button, disabled && styles.disabled, choice && styles.pressed]}
        {...(Platform.OS === 'web'
          ? {
              onPointerDown: (e: PointerEvent) => pointer(e, 'start'),
              onPointerMove: (e: PointerEvent) => pointer(e, 'move'),
              onPointerUp: (e: PointerEvent) => pointer(e, 'end'),
              onPointerCancel: (e: PointerEvent) => pointer(e, 'cancel'),
              onClick: (e: GestureResponderEvent) => {
                if ('detail' in e.nativeEvent && e.nativeEvent.detail === 0) tap();
              },
            }
          : {
              onTouchStart: (e: GestureResponderEvent) => touch(e, 'start'),
              onTouchMove: (e: GestureResponderEvent) => touch(e, 'move'),
              onTouchEnd: (e: GestureResponderEvent) => touch(e, 'end'),
              onTouchCancel: (e: GestureResponderEvent) => touch(e, 'cancel'),
              onAccessibilityTap: tap,
            })}
      >
        <View style={styles.orb}>
          <Text style={{fontSize: size * 0.39, color: '#fff'}} >⚡</Text>
          <Text style={styles.power}>Power</Text>
        </View>
        {!choice && <View pointerEvents="none" style={[styles.clocks, { left: (size - width * 0.78) / 2 }]}>
          {equipped.map((item,i) => <View key={i} style={[styles.clock, {width: width * 0.26,
            borderColor: i === 0 ? '#51e6ac' : '#ff8479', opacity: ready[i] || timers[i] ? 1 : 0.72}]}>
            <Text style={styles.key}>{shortcuts[i]} {timers[i] ? timers[i] + 's' : items[item][0]}</Text>
          </View>)}
        </View>}
      </View>
      {choice && (
        <View pointerEvents="none" style={[styles.tray, { width, left: (size - width) / 2 + shift }]}>
          <View style={styles.row}>
            {options.map((move, i) => (
              <View key={move} style={[styles.option, choice === move && styles.selected]}>
                <Text style={[styles.arrow, choice === move && styles.dark]}>{arrows[i]} {items[equipped[i]][0]}</Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.label, choice === move && styles.dark]}
                >
                  {directions[i]} · {timers[i] ? timers[i] + 's' : shortcuts[i]}
                </Text>
              </View>
            ))}
          </View>
          <Text style={styles.caption}>{choice === 'cancel' ? 'Cancel' : choice === 'pick' ? 'Tap to equip' : equipped[options.indexOf(choice)]}</Text>
        </View>
      )}
    </>
  );
}
export function PowerPicker({equipped, choose, close}: {
  equipped: Loadout; choose: (slot: number, item: Item) => void; close: () => void;
}) {
  const [slot, setSlot] = useState(0);
  return <Modal transparent onRequestClose={close} animationType="fade" supportedOrientations={['landscape','portrait']}>
    <View style={styles.scrim}>
      <View style={styles.panel}>
        <View style={[styles.row,{alignItems:'center',justifyContent:'space-between'}]}>
          <Text style={styles.title}>Choose powers</Text>
          <Pressable accessibilityRole="button" onPress={close} style={styles.done}><Text style={[styles.title,styles.dark]}>Done</Text></Pressable>
        </View>
        <View style={styles.row}>
          {directions.map((d,i) => <Pressable key={d} accessibilityRole="tab" accessibilityState={{selected: i===slot}}
            onPress={() => setSlot(i)} style={[styles.tab,i===slot && styles.active]}>
            <Text style={styles.heading}>{arrows[i]} {d} · {shortcuts[i]}</Text>
            <Text style={styles.name}>{items[equipped[i]][0]} {equipped[i]}</Text>
          </Pressable>)}
        </View>
        <ScrollView key={slot} contentContainerStyle={styles.grid}>
          {choices(slot).map(item => {
            const selected = equipped[slot] === item;
            const taken = !selected && equipped.includes(item);
            const [icon, kind] = items[item];
            return <Pressable key={item} accessibilityRole="radio" accessibilityState={{checked:selected,disabled:taken}}
              disabled={taken} onPress={() => choose(slot,item)}
              style={[styles.card, selected && styles.selected, taken && styles.disabled]}>
              <Text style={[styles.heading,selected && styles.dark]}>{icon} {item} {selected && '✓'}</Text>
              <Text style={[styles.name,selected && styles.dark]}>{taken ? 'On ' + directions[equipped.indexOf(item)] : kind} · {rechargeSeconds[slot]}s</Text>
            </Pressable>;
          })}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  orb: { flex:1, alignItems:'center',justifyContent:'center',borderRadius:99,borderWidth:2,borderColor:'#ffdf66',backgroundColor:'#39207ee8',boxShadow:'0 0 8px #ffc74294' },
  power: {fontFamily:'Lilita', fontSize:11,color:'#fff3a9'},
  clocks:{position:'absolute',bottom:'109%',flexDirection:'row'},
  clock:{alignItems:'center',borderWidth:1,borderRadius:10,backgroundColor:'#100e31',paddingVertical:3},
  key:{fontWeight:'900',color:'white',fontSize:11},
  scrim:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#07061ec9',padding:12},
  panel:{width:'96%',maxWidth:620,maxHeight:'98%',padding:12,borderRadius:22,backgroundColor:'#201b50',gap:9,borderWidth:1,borderColor:'#8c7ed2'},
  title:{fontFamily:'Lilita',color:'#fff',fontSize:22},
  done:{backgroundColor:'#ffcf42',borderRadius:14,minHeight:44,justifyContent:'center',paddingHorizontal:22},
  tab:{flex:1,alignItems:'center',justifyContent:'center',minHeight:56,borderRadius:12,marginHorizontal:2,backgroundColor:'#322e64'},
  active:{backgroundColor:'#5747aa',borderWidth:2,borderColor:'#8cf2fd'},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingBottom:4},
  card:{backgroundColor:'#3a3672',borderRadius:12,padding:8,minWidth:124,flexGrow:1,alignItems:'center'},
  heading:{fontFamily:'Lilita',fontSize:16,color:'white'},
  name:{color:'#edeaff',fontSize:13,fontWeight:'700'},
  button: { ...StyleSheet.absoluteFill, ...{ touchAction: 'none' }, userSelect: 'none' },
  disabled: { opacity: 0.46 },
  pressed: { transform: [{ scale: 0.94 }] },
  tray: {
    position: 'absolute',
    bottom: '108%',
    padding: 3,
    borderRadius: 16,
    backgroundColor: '#091432ed',
    borderWidth: 1,
    borderColor: '#fff5',
  },
  row: { flexDirection: 'row' },
  option: { flex: 1, alignItems: 'center', paddingVertical: 3, borderRadius: 12 },
  selected: { backgroundColor: '#ffe365' },
  arrow: { fontSize: 19, fontWeight: '900', color: '#fff' },
  label: { fontFamily: 'Lilita', fontSize: 12, color: '#fff' },
  dark: { color: '#0c183b' },
  caption: { fontFamily: 'Lilita', fontSize: 13, color: '#ffe365', textAlign: 'center', paddingVertical: 2 },
});
